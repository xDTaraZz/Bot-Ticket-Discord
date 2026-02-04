const { REST, Routes, SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const config = require('./config');

const commands = [
    new SlashCommandBuilder()
        .setName('panel')
        .setDescription('Create a ticket panel')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addChannelOption(opt => opt.setName('channel').setDescription('Channel to send the panel to').setRequired(false)),
    new SlashCommandBuilder()
        .setName('adduser')
        .setDescription('Add a user to the ticket')
        .addUserOption(opt => opt.setName('user').setDescription('User to add to the ticket').setRequired(true)),
    new SlashCommandBuilder()
        .setName('removeuser')
        .setDescription('Remove a user from the ticket')
        .addUserOption(opt => opt.setName('user').setDescription('User to remove from the ticket').setRequired(true))
].map(cmd => cmd.toJSON());

const rest = new REST({ version: '10' }).setToken(config.token);

(async () => {
    try {
        console.log('🔄 Registering slash commands...');
        await rest.put(Routes.applicationGuildCommands(config.clientId, config.guildId), { body: commands });
        console.log('✅ Successfully registered slash commands!');
    } catch (err) {
        console.error('❌ Error:', err);
    }
})();
