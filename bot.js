const { Client, GatewayIntentBits, Partials, EmbedBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, StringSelectMenuBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionFlagsBits } = require('discord.js');
const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { exec } = require('child_process');
const config = require('./config');

const DIRS = { tickets: './tickets', logs: './logs' };
Object.values(DIRS).forEach(dir => !fs.existsSync(dir) && fs.mkdirSync(dir, { recursive: true }));

const generateToken = () => {return crypto.randomBytes(64).toString('hex');};

class DB {
    constructor() {
        this.ticketsDir = DIRS.tickets;
        this.logsDir = DIRS.logs;
    }

    createTicket(id, userId, channelId, category) {
        const ticket = { 
            ticketId: id, 
            userId, 
            channelId, 
            category, 
            status: 'open', 
            staffReplied: false, 
            createdAt: Date.now(), 
            closedAt: null, 
            closedBy: null,
            transcriptToken: generateToken()
        };
        fs.writeFileSync(path.join(this.ticketsDir, `${id}.json`), JSON.stringify(ticket, null, 2));
        fs.writeFileSync(path.join(this.logsDir, `${id}.txt`), '');
        return ticket;
    }

    getTicket(id) {
        const file = path.join(this.ticketsDir, `${id}.json`);
        return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
    }

    getTicketByChannel(channelId) {
        const files = fs.readdirSync(this.ticketsDir);
        for (const file of files) {
            const ticket = JSON.parse(fs.readFileSync(path.join(this.ticketsDir, file), 'utf8'));
            if (ticket.channelId === channelId) return ticket;
        }
        return null;
    }

    getUserTickets(userId, status = 'open') {
        return fs.readdirSync(this.ticketsDir)
            .map(file => JSON.parse(fs.readFileSync(path.join(this.ticketsDir, file), 'utf8')))
            .filter(t => t.userId === userId && t.status === status);
    }

    closeTicket(id, closedBy) {
        const ticket = this.getTicket(id);
        if (ticket) {
            ticket.status = 'closed';
            ticket.closedAt = Date.now();
            ticket.closedBy = closedBy;
            fs.writeFileSync(path.join(this.ticketsDir, `${id}.json`), JSON.stringify(ticket, null, 2));
        }
    }

    reopenTicket(id) {
        const ticket = this.getTicket(id);
        if (ticket) {
            ticket.status = 'open';
            ticket.closedAt = null;
            ticket.closedBy = null;
            fs.writeFileSync(path.join(this.ticketsDir, `${id}.json`), JSON.stringify(ticket, null, 2));
        }
    }

    updateStaffReplied(id) {
        const ticket = this.getTicket(id);
        if (ticket && !ticket.staffReplied) {
            ticket.staffReplied = true;
            fs.writeFileSync(path.join(this.ticketsDir, `${id}.json`), JSON.stringify(ticket, null, 2));
        }
    }

    addMessage(id, userId, username, content) {
        const log = `[${new Date().toLocaleString('th-TH')}] ${username} (${userId}): ${content}\n`;
        fs.appendFileSync(path.join(this.logsDir, `${id}.txt`), log);
    }

    getLog(id) {
        const file = path.join(this.logsDir, `${id}.txt`);
        return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
    }

    getTotalTickets() {
        return fs.readdirSync(this.ticketsDir).length;
    }

    migrateTickets() {
        const files = fs.readdirSync(this.ticketsDir);
        let updated = 0;
        for (const file of files) {
            const ticketPath = path.join(this.ticketsDir, file);
            const ticket = JSON.parse(fs.readFileSync(ticketPath, 'utf8'));
            if (!ticket.transcriptToken) {
                ticket.transcriptToken = generateToken();
                fs.writeFileSync(ticketPath, JSON.stringify(ticket, null, 2));
                updated++;
            }
        }
    }
}

const embed = (color, title, desc) => new EmbedBuilder().setColor(color).setTitle(title).setDescription(desc).setTimestamp();

const embeds = {
    success: (title, desc) => embed(config.color.success, `${config.emoji.success} ${title}`, desc),
    error: (title, desc) => embed(config.color.danger, `${config.emoji.error} ${title}`, desc),
    info: (title, desc) => embed(config.color.primary, `${config.emoji.info} ${title}`, desc),
    panel: () => {
        const e = embed(config.color.primary, `${config.emoji.ticket} ${config.messages.panel.title}`, config.messages.panel.description);
        if (config.messages.panel.image) e.setImage(config.messages.panel.image);
        return e;
    },
    ticketCreated: (cat, num, reason) => {
        const e = embed(config.color.success, `${config.emoji.ticket} ${config.messages.ticketCreated.title.replace('{num}', num)}`, `**${config.messages.ticketCreated.categoryLabel}:** ${cat}\n**${config.messages.ticketCreated.reasonLabel}:** ${reason}`).addFields({ name: 'Status', value: config.messages.ticketCreated.statusPending });
        if (config.messages.ticketCreated.image) e.setImage(config.messages.ticketCreated.image);
        return e;
    },
    ticketClosed: (by, reason) => embed(config.color.danger, `${config.emoji.close} ${config.messages.ticketClosed.title}`, `**${config.messages.ticketClosed.closedByLabel}:** ${by}\n**${config.messages.ticketClosed.reasonLabel}:** ${reason || config.messages.ticketClosed.noReason}`),
    ticketReopened: (by) => embed(config.color.success, `${config.emoji.success} ${config.messages.ticketReopened.title}`, `**${config.messages.ticketReopened.reopenedByLabel}:** ${by}\n\n${config.messages.ticketReopened.description}`)
};

const app = express();

const webTemplate = (ticket, log) => `<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Transcript - ${ticket.ticketId}</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,sans-serif;background:#0a0a0a;min-height:100vh;padding:40px 20px;color:#e0e0e0}
.container{max-width:1000px;margin:0 auto;background:#1a1a1a;border-radius:16px;overflow:hidden;border:1px solid #2a2a2a}
.header{background:linear-gradient(135deg,#1e1e1e 0%,#2a2a2a 100%);padding:48px 40px;border-bottom:1px solid #333}
.header-content{display:flex;align-items:center;gap:20px}
.header-text h1{font-size:28px;font-weight:600;color:#fff;margin-bottom:6px}
.header-text p{color:#888;font-size:14px}
.info-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:1px;background:#2a2a2a;border-bottom:1px solid #2a2a2a}
.info-item{background:#1a1a1a;padding:24px 20px;text-align:center}
.info-label{font-size:11px;color:#666;text-transform:uppercase;letter-spacing:1.2px;margin-bottom:8px;font-weight:600}
.info-value{font-size:15px;font-weight:500;color:#e0e0e0}
.status-open{color:#57F287}
.status-closed{color:#ED4245}
.log-section{padding:40px}
.log-header{display:flex;align-items:center;gap:12px;margin-bottom:24px;padding-bottom:16px;border-bottom:1px solid #2a2a2a}
.log-title{font-size:18px;font-weight:600;color:#fff}
.log-content{background:#0f0f0f;border:1px solid #2a2a2a;border-radius:12px;padding:24px;font-family:Monaco,Menlo,monospace;font-size:13px;line-height:1.8;color:#b0b0b0;white-space:pre-wrap;word-wrap:break-word;max-height:600px;overflow-y:auto}
.log-content::-webkit-scrollbar{width:8px}
.log-content::-webkit-scrollbar-track{background:transparent}
.log-content::-webkit-scrollbar-thumb{background:#333;border-radius:4px}
.log-content::-webkit-scrollbar-thumb:hover{background:#444}
.empty-log{text-align:center;color:#555;padding:60px 20px;font-size:14px}
.footer{text-align:center;padding:24px;color:#555;font-size:12px;border-top:1px solid #2a2a2a}
@media(max-width:600px){
body{padding:20px 10px}
.header{padding:32px 24px}
.header-content{flex-direction:column;text-align:center}
.header-text h1{font-size:22px}
.log-section{padding:24px 20px}
.info-grid{grid-template-columns:1fr}
}
</style>
</head>
<body>
<div class="container">
<div class="header">
<div class="header-content">
<div class="header-text">
<h1>${ticket.ticketId}</h1>
<p>Ticket Transcript</p>
</div>
</div>
</div>
<div class="info-grid">
<div class="info-item">
<div class="info-label">User ID</div>
<div class="info-value">${ticket.userId}</div>
</div>
<div class="info-item">
<div class="info-label">Category</div>
<div class="info-value">${ticket.category}</div>
</div>
<div class="info-item">
<div class="info-label">Status</div>
<div class="info-value ${ticket.status==='open'?'status-open':'status-closed'}">${ticket.status.toUpperCase()}</div>
</div>
<div class="info-item">
<div class="info-label">Created</div>
<div class="info-value">${new Date(ticket.createdAt).toLocaleString('th-TH',{dateStyle:'short',timeStyle:'short'})}</div>
</div>
</div>
<div class="log-section">
<div class="log-header">
<div class="log-title">Chat History</div>
</div>
${log?`<div class="log-content">${log}</div>`:'<div class="empty-log">No messages found</div>'}
</div>
<div class="footer">xDTara - Ticket Bot • ${new Date().toLocaleString('th-TH')}</div>
</div>
</body>
</html>`;

app.get('/transcript/:ticketId/:token', (req, res) => {
    const ticket = db.getTicket(req.params.ticketId);
    const errorPage = (title, desc) => `<!DOCTYPE html><html lang="th"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>${title}</title><style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,sans-serif;background:#0a0a0a;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px}.container{max-width:500px;background:#1a1a1a;border-radius:16px;padding:48px;text-align:center;border:1px solid #2a2a2a}.error-icon{width:80px;height:80px;background:#ED4245;border-radius:16px;display:flex;align-items:center;justify-content:center;font-size:40px;margin:0 auto 24px}h1{color:#fff;font-size:24px;font-weight:600;margin-bottom:12px}p{color:#888;font-size:14px;margin-bottom:8px}.ticket-id{color:#b0b0b0;font-family:monospace;font-size:13px;background:#0f0f0f;padding:8px 16px;border-radius:6px;display:inline-block;margin-top:16px;border:1px solid #2a2a2a}</style></head><body><div class="container"><div class="error-icon">❌</div><h1>${title}</h1><p>${desc}</p><div class="ticket-id">${req.params.ticketId}</div></div></body></html>`;
    
    if (!ticket) {
        return res.status(404).send(errorPage('Ticket Not Found', 'The ticket you\'re looking for doesn\'t exist'));
    }
    
    if (ticket.transcriptToken !== req.params.token) {
        return res.status(403).send(errorPage('Access Denied', 'Invalid transcript token'));
    }
    
    res.send(webTemplate(ticket, db.getLog(req.params.ticketId)));
});

const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent, GatewayIntentBits.GuildMembers],
    partials: [Partials.Channel, Partials.Message, Partials.User]
});

const db = new DB();

client.once('ready', () => {
    console.log(`✅ Logged in as ${client.user.tag}`);
    console.log(`🌐 Web server running on ${config.Url}`);
    
    db.migrateTickets();
    
    client.user.setPresence({ activities: [{ name: 'Make by xDTaraZ : https://discord.gg/FEZZNqgUYx' }], status: 'online' });
    console.log('🚀 Bot is ready!');

    console.log('Make by xDTaraZ : https://discord.gg/FEZZNqgUYx');
    
    const discordInvite = 'https://discord.gg/FEZZNqgUYx';
    const platform = process.platform;
    const command = platform === 'win32' ? `start ${discordInvite}` :  platform === 'darwin' ? `open ${discordInvite}` : `xdg-open ${discordInvite}`;
    
    exec(command, () => {});
});

client.on('messageCreate', async (msg) => {
    if (msg.author.bot) return;
    const ticket = db.getTicketByChannel(msg.channel.id);
    if (!ticket) return;
    
    db.addMessage(ticket.ticketId, msg.author.id, msg.author.tag, msg.content || '[No content]');
    
    const isStaff = msg.member && (
        (config.ticket.support && msg.member.roles.cache.has(config.ticket.support)) ||
        msg.member.permissions.has(PermissionFlagsBits.Administrator)
    );
    
    if (isStaff && ticket.userId !== msg.author.id && !ticket.staffReplied) {
        db.updateStaffReplied(ticket.ticketId);
        try {
            const channel = await msg.guild.channels.fetch(ticket.channelId);
            const messages = await channel.messages.fetch({ limit: 100 });
            const firstMsg = messages.filter(m => m.author.bot && m.embeds.length > 0).last();
            if (firstMsg) {
                const newEmbed = EmbedBuilder.from(firstMsg.embeds[0]).setFields({ name: 'Status', value: config.messages.ticketCreated.statusResponding });
                await firstMsg.edit({ embeds: [newEmbed] });
            }
        } catch (err) {
            console.error('Error updating ticket embed:', err);
        }
    }
});

client.on('interactionCreate', async (int) => {
    try {
        if (int.isChatInputCommand()) {
            if (int.commandName === 'panel') {
                const ch = int.options.getChannel('channel') || int.channel;
                await ch.send({ 
                    embeds: [embeds.panel()], 
                    components: [new ActionRowBuilder().addComponents(
                        new ButtonBuilder().setCustomId('createticket').setLabel(config.messages.buttons.createTicket).setEmoji(config.emoji.ticket).setStyle(ButtonStyle.Primary)
                    )]
                });
                await int.reply({ embeds: [embeds.success(config.messages.success.panelCreated.title, config.messages.success.panelCreated.description.replace('{channel}', ch))], ephemeral: true });
            } else if (int.commandName === 'adduser') {
                const ticket = db.getTicketByChannel(int.channel.id);
                if (!ticket) return int.reply({ embeds: [embeds.error(config.messages.error.notTicketChannel.title, config.messages.error.notTicketChannel.description)], ephemeral: true });

                const isStaff = (config.ticket.support && int.member.roles.cache.has(config.ticket.support)) || int.member.permissions.has(PermissionFlagsBits.Administrator);
                if (!isStaff) return int.reply({ embeds: [embeds.error(config.messages.error.noPermission.title, config.messages.error.noPermission.description)], ephemeral: true });

                const user = int.options.getUser('user');
                if (user.bot) return int.reply({ embeds: [embeds.error(config.messages.error.cannotAddBot.title, config.messages.error.cannotAddBot.description)], ephemeral: true });

                try {
                    await int.channel.permissionOverwrites.edit(user.id, {
                        ViewChannel: true,
                        SendMessages: true,
                        ReadMessageHistory: true,
                        AttachFiles: true
                    });

                    await int.reply({ embeds: [embeds.success(config.messages.success.userAdded.title, config.messages.success.userAdded.description.replace('{user}', user))] });
                    db.addMessage(ticket.ticketId, int.user.id, int.user.tag, `[SYSTEM] Added ${user.tag} to the ticket`);
                } catch (err) {
                    console.error('Error adding user:', err);
                    await int.reply({ embeds: [embeds.error(config.messages.error.addUserFailed.title, config.messages.error.addUserFailed.description)], ephemeral: true });
                }
            } else if (int.commandName === 'removeuser') {
                const ticket = db.getTicketByChannel(int.channel.id);
                if (!ticket) return int.reply({ embeds: [embeds.error(config.messages.error.notTicketChannel.title, config.messages.error.notTicketChannel.description)], ephemeral: true });

                const isStaff = (config.ticket.support && int.member.roles.cache.has(config.ticket.support)) || int.member.permissions.has(PermissionFlagsBits.Administrator);
                if (!isStaff) return int.reply({ embeds: [embeds.error(config.messages.error.noPermission.title, config.messages.error.noPermission.description)], ephemeral: true });

                const user = int.options.getUser('user');
                if (user.id === ticket.userId) return int.reply({ embeds: [embeds.error(config.messages.error.cannotRemoveOwner.title, config.messages.error.cannotRemoveOwner.description)], ephemeral: true });

                try {
                    await int.channel.permissionOverwrites.delete(user.id);

                    await int.reply({ embeds: [embeds.success(config.messages.success.userRemoved.title, config.messages.success.userRemoved.description.replace('{user}', user))] });
                    db.addMessage(ticket.ticketId, int.user.id, int.user.tag, `[SYSTEM] Removed ${user.tag} from the ticket`);
                } catch (err) {
                    console.error('Error removing user:', err);
                    await int.reply({ embeds: [embeds.error(config.messages.error.removeUserFailed.title, config.messages.error.removeUserFailed.description)], ephemeral: true });
                }
            }
        }
        
        else if (int.isButton()) {
            if (int.customId === 'createticket') {
                const menu = new StringSelectMenuBuilder()
                    .setCustomId('ticket_category')
                    .setPlaceholder('Select a ticket category')
                    .addOptions(config.category.map(c => ({ label: c.name, description: c.description, value: c.name, emoji: c.emoji })));
                await int.reply({ embeds: [embeds.info(config.messages.info.selectCategory.title, config.messages.info.selectCategory.description)], components: [new ActionRowBuilder().addComponents(menu)], ephemeral: true });
            } else if (int.customId === 'closeticket') {
                const ticket = db.getTicketByChannel(int.channel.id);
                if (!ticket) return int.reply({ embeds: [embeds.error(config.messages.error.notTicket.title, config.messages.error.notTicket.description)], ephemeral: true });

                const isStaff = (config.ticket.support && int.member.roles.cache.has(config.ticket.support)) || int.member.permissions.has(PermissionFlagsBits.Administrator);
                const isOwner = ticket.userId === int.user.id;
                if (!isStaff && !isOwner) return int.reply({ embeds: [embeds.error(config.messages.error.cannotClose.title, config.messages.error.cannotClose.description)], ephemeral: true });

                const modal = new ModalBuilder().setCustomId('closemodal').setTitle(config.messages.modal.closeTicket.title);
                const input = new TextInputBuilder().setCustomId('closereason').setLabel(config.messages.modal.closeTicket.reasonLabel).setStyle(TextInputStyle.Short).setPlaceholder(config.messages.modal.closeTicket.reasonPlaceholder).setRequired(false).setMaxLength(200);
                modal.addComponents(new ActionRowBuilder().addComponents(input));
                await int.showModal(modal);
            } else if (int.customId === 'reopenticket') {
                const ticket = db.getTicketByChannel(int.channel.id);
                if (!ticket) return int.reply({ embeds: [embeds.error(config.messages.error.notTicket.title, config.messages.error.notTicket.description)], ephemeral: true });

                const isStaff = (config.ticket.support && int.member.roles.cache.has(config.ticket.support)) || int.member.permissions.has(PermissionFlagsBits.Administrator);
                if (!isStaff) return int.reply({ embeds: [embeds.error(config.messages.error.noPermission.title, config.messages.error.noPermission.description)], ephemeral: true });

                await int.deferReply();

                try {
                    db.reopenTicket(ticket.ticketId);

                    await int.channel.permissionOverwrites.edit(ticket.userId, {
                        ViewChannel: true,
                        SendMessages: true,
                        ReadMessageHistory: true,
                        AttachFiles: true
                    });

                    if (config.ticket.category) {
                        await int.channel.setParent(config.ticket.category);
                    }

                    await int.channel.send({
                        content: `@everyone`,
                        embeds: [embeds.ticketReopened(int.user.tag)],
                        components: [new ActionRowBuilder().addComponents(
                            new ButtonBuilder().setCustomId('closeticket').setLabel(config.messages.buttons.closeTicket).setEmoji(config.emoji.close).setStyle(ButtonStyle.Danger)
                        )]
                    });

                    await int.editReply({ embeds: [embeds.success(config.messages.success.ticketReopened.title, config.messages.success.ticketReopened.description)] });

                    db.addMessage(ticket.ticketId, int.user.id, int.user.tag, `[SYSTEM] Ticket reopened by ${int.user.tag}`);
                } catch (err) {
                    console.error('Error reopening ticket:', err);
                    await int.editReply({ embeds: [embeds.error(config.messages.error.general.title, config.messages.error.general.description)] });
                }
            }
        }
        
        else if (int.isStringSelectMenu()) {
            if (int.customId === 'ticket_category') {
                const cat = int.values[0];
                const modal = new ModalBuilder().setCustomId(`ticketmodal_${cat}`).setTitle(config.messages.modal.createTicket.title.replace('{category}', cat));
                const input = new TextInputBuilder().setCustomId('reason').setLabel(config.messages.modal.createTicket.reasonLabel).setStyle(TextInputStyle.Paragraph).setPlaceholder(config.messages.modal.createTicket.reasonPlaceholder).setRequired(true).setMinLength(10).setMaxLength(500);
                modal.addComponents(new ActionRowBuilder().addComponents(input));
                await int.showModal(modal);
            }
        }
        
        else if (int.isModalSubmit()) {
            if (int.customId.startsWith('ticketmodal_')) {
                const cat = int.customId.replace('ticketmodal_', '');
                const reason = int.fields.getTextInputValue('reason');
                await int.deferReply({ ephemeral: true });

                const existing = db.getUserTickets(int.user.id, 'open');
                if (existing.length >= config.ticket.MaxTicketUser) {
                    return int.editReply({ embeds: [embeds.error(config.messages.error.maxTickets.title, config.messages.error.maxTickets.description.replace('{max}', config.ticket.MaxTicketUser))] });
                }

                const num = db.getTotalTickets() + 1;
                const ticketId = `ticket-${num.toString().padStart(4, '0')}`;

                const perms = [
                    { id: int.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
                    { id: int.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles] }
                ];
                if (config.ticket.support) {
                    perms.push({ id: config.ticket.support, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.ManageChannels] });
                }

                const ch = await int.guild.channels.create({
                    name: ticketId,
                    type: ChannelType.GuildText,
                    parent: config.ticket.category,
                    permissionOverwrites: perms
                });

                const ticketData = db.createTicket(ticketId, int.user.id, ch.id, cat);

                await ch.send({
                    content: config.ticket.support ? `@everyone | <@&${config.ticket.support}>` : `@everyone`,
                    embeds: [embeds.ticketCreated(cat, num, reason)],
                    components: [new ActionRowBuilder().addComponents(
                        new ButtonBuilder().setCustomId('closeticket').setLabel(config.messages.buttons.closeTicket).setEmoji(config.emoji.close).setStyle(ButtonStyle.Danger)
                    )]
                });

                await int.editReply({ embeds: [embeds.success(config.messages.success.ticketCreated.title, config.messages.success.ticketCreated.description.replace('{channel}', ch))] });
            } else if (int.customId === 'closemodal') {
                const reason = int.fields.getTextInputValue('closereason');
                await int.deferReply();

                const ticket = db.getTicketByChannel(int.channel.id);
                if (!ticket) return int.editReply({ embeds: [embeds.error(config.messages.error.ticketNotFound.title, config.messages.error.ticketNotFound.description)] });

                const transCh = int.guild.channels.cache.get(config.ticket.transcript);
                if (transCh) {
                    await transCh.send({
                        embeds: [embeds.info(config.messages.transcript.title, 
                            `**${config.messages.transcript.ticketLabel}:** ${ticket.ticketId}\n` +
                            `**${config.messages.transcript.userLabel}:** <@${ticket.userId}>\n` +
                            `**${config.messages.transcript.categoryLabel}:** ${ticket.category}\n` +
                            `**${config.messages.transcript.closedByLabel}:** ${int.user}\n` +
                            `**${config.messages.transcript.reasonLabel}:** ${reason || config.messages.ticketClosed.noReason}\n\n` +
                            config.messages.info.transcriptInfo.description
                        )],
                        components: [new ActionRowBuilder().addComponents(
                            new ButtonBuilder().setLabel(config.messages.buttons.viewTranscript).setEmoji('🌐').setStyle(ButtonStyle.Link).setURL(`${config.Url}/transcript/${ticket.ticketId}/${ticket.transcriptToken}`)
                        )]
                    });
                }

                db.closeTicket(ticket.ticketId, int.user.id);
                await int.editReply({ embeds: [embeds.ticketClosed(int.user.tag, reason)], components: [] });

                if (config.ticket.deleteAfterClose) {
                    setTimeout(() => int.channel.delete().catch(() => {}), config.ticket.DeleteTime);
                } else {
                    setTimeout(async () => {
                        try {
                            const channel = int.channel;
                            
                            await channel.permissionOverwrites.edit(ticket.userId, {
                                ViewChannel: false
                            });

                            if (config.ticket.closedCategory) {
                                await channel.setParent(config.ticket.closedCategory);
                            }

                            await channel.send({
                                embeds: [embeds.info('Ticket Locked', config.messages.ticketClosed.locked)],
                                components: [new ActionRowBuilder().addComponents(
                                    new ButtonBuilder()
                                        .setCustomId('reopenticket')
                                        .setLabel(config.messages.buttons.reopenTicket)
                                        .setStyle(ButtonStyle.Success)
                                )]
                            });

                        } catch (err) {
                            console.error('Error locking ticket:', err);
                        }
                    }, config.ticket.DeleteTime);
                }
            }
        }
    } catch (err) {
        console.error('Interaction error:', err);
        const reply = { embeds: [embeds.error(config.messages.error.general.title, config.messages.error.general.description)], ephemeral: true };
        if (int.replied || int.deferred) await int.followUp(reply).catch(() => {});
        else await int.reply(reply).catch(() => {});
    }
});

process.on('unhandledRejection', err => console.error('Unhandled promise rejection:', err));
process.on('SIGINT', () => {
    console.log('Shutting down...');
    process.exit(0);
});

app.listen(config.Port, () => console.log(`🌐 Web server started on port ${config.Port}`));
client.login(config.token);
