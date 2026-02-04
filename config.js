module.exports = {
    token: "", // Bot Token
    clientId: "", // Bot Client ID
    guildId: "", // Guild ID
    
    Port: 3000, // Port
    Url: "http://localhost:3000", // URL
    
    color: {
        primary: "#5865F2",
        success: "#57F287",
        danger: "#ED4245"
    },
    
    emoji: {
        ticket: "🎫",
        close: "🔐",
        success: "✅",
        error: "❌",
        info: "ℹ️"
    },
    
    ticket: {
        category: "",            // ID หมวดหมู่สำหรับ ticket channels ที่เปิดอยู่
        closedCategory: "",                         // ID หมวดหมู่สำหรับ ticket ที่ปิดแล้ว (ใส่ถ้า deleteAfterClose = false)
        transcript: "",          // ID ช่องสำหรับส่ง transcript
        support: "",                                // ID Role ของ staff (ถ้าไม่มีให้เว้นว่าง "")
        MaxTicketUser: 1,                           // จำนวน ticket สูงสุดต่อคน
        deleteAfterClose: true,                     // ลบช่องหลังปิด ticket (true = ลบ, false = ล็อคและย้ายไปหมวดหมู่ closed)
        DeleteTime: 5000                            // เวลารอก่อนลบช่อง 5000 = 5 วินาที
    },
    
    category: [

        {
            name: "Other",
            emoji: "📝",
            description: "Other questions or concerns"
        },

        {
            name: "ซื้อสคริปต์/ติดต่อสอบถาม",
            emoji: "💬",
            description: "ซื้อสคริปต์/ติดต่อสอบถาม"
        }

    ],
    
    messages: {
        panel: {
            title: "Ticket Panel",
            description: "Click the button below to open a ticket",
            image: "https://i.pinimg.com/originals/43/1c/e5/431ce5d15aab86f66a91ec9a07c9114f.gif"  // ใส่ URL รูปภาพที่นี่ ถ้าต้องการแสดงรูป
        },
        ticketCreated: {
            title: "Ticket #{num}",
            categoryLabel: "หมวดหมู่",
            reasonLabel: "เหตุผล",
            statusPending: "⏳ กรุณารอการตอบกลับจากผู้ดูแลระบบ",
            statusResponding: "✅ ผู้ดูแลระบบตอบกลับแล้ว",
            image: "https://i.pinimg.com/736x/f9/88/53/f98853f278caa268f72f1b324e34bcb5.jpg"  // ใส่ URL รูปภาพที่นี่ ถ้าต้องการแสดงรูป
        },
        ticketClosed: {
            title: "Ticket ถูกปิดลงแล้ว",
            closedByLabel: "ปิดโดย ",
            reasonLabel: "เหตุผล",
            noReason: "ไม่มีเหตุผล",
            locked: "🔒 Ticket ถูกปิดลงแล้ว\nเฉพาะผู้ดูแลระบบเท่านั้นที่สามารถดูช่องนี้ได้"
        },
        ticketReopened: {
            title: "Ticket ถูกเปิดอีกครั้ง",
            reopenedByLabel: "เปิดโดย ",
            description: "Ticket ถูกเปิดอีกครั้ง"
        },
        transcript: {
            title: "Ticket Transcript",
            ticketLabel: "Ticket",
            userLabel: "ผู้ใช้งาน",
            categoryLabel: "หมวดหมู่",
            closedByLabel: "ปิดโดย ",
            reasonLabel: "เหตุผล",
            viewButton: "View Transcript"
        },
        success: {
            panelCreated: {
                title: "Panel ถูกสร้างแล้ว",
                description: "Ticket panel ถูกส่งไปยัง {channel}"
            },
            ticketCreated: {
                title: "Ticket ถูกสร้างแล้ว",
                description: "Your ticket: {channel}"
            },
            ticketReopened: {
                title: "Ticket ถูกเปิดอีกครั้ง",
                description: "Ticket ถูกเปิดอีกครั้งแล้ว"
            },
            userAdded: {
                title: "User Added",
                description: "{user} ถูกเพิ่มไปยัง Ticket"
            },
            userRemoved: {
                title: "User Removed",
                description: "{user} ถูกลบออกจาก Ticket"
            }
        },
        error: {
            notTicketChannel: {
                title: "Error",
                description: "คำสั่งนี้สามารถใช้ได้เฉพาะในช่อง Ticket เท่านั้น"
            },
            noPermission: {
                title: "No Permission",
                description: "เฉพาะผู้ดูแลระบบเท่านั้นที่สามารถใช้คำสั่งนี้ได้"
            },
            cannotAddBot: {
                title: "Error",
                description: "ไม่สามารถเพิ่มบอทไปยัง Ticket ได้"
            },
            cannotRemoveOwner: {
                title: "Error",
                description: "ไม่สามารถลบผู้ใช้งานของ Ticket ได้"
            },
            addUserFailed: {
                title: "Error",
                description: "ไม่สามารถเพิ่มผู้ใช้งานไปยัง Ticket ได้"
            },
            removeUserFailed: {
                title: "Error",
                description: "ไม่สามารถลบผู้ใช้งานออกจาก Ticket ได้"
            },
            maxTickets: {
                title: "จำนวน Ticket สูงสุด",
                description: "คุณสามารถมีได้เพียง {max} Ticket ที่เปิดอยู่พร้อมกัน"
            },
            ticketNotFound: {
                title: "Error",
                description: "Ticket ไม่พบ"
            },
            cannotClose: {
                title: "No Permission",
                description: "คุณไม่สามารถปิด Ticket นี้ได้"
            },
            notTicket: {
                title: "Error",
                description: "ช่องนี้ไม่ใช่ช่อง Ticket"
            },
            general: {
                title: "Error",
                description: "เกิดข้อผิดพลาด"
            }
        },
        info: {
            selectCategory: {
                title: "Create Ticket",
                description: "กรุณาเลือกหมวดหมู่ :"
            },
            transcriptInfo: {
                title: "Transcript Ticket",
                description: "🌐 คลิกปุ่มด้านล่างเพื่อดู Transcript ทั้งหมด"
            }
        },
        buttons: {
            createTicket: "Create Ticket",
            closeTicket: "Close",
            reopenTicket: "Reopen",
            viewTranscript: "View Transcript"
        },
        modal: {
            closeTicket: {
                title: "Close Ticket",
                reasonLabel: "เหตุผลที่ต้องการปิด Ticket",
                reasonPlaceholder: "อธิบายเหตุผลที่ต้องการปิด Ticket..."
            },
            createTicket: {
                title: "Create {category} Ticket",
                reasonLabel: "หัวข้อที่ต้องการสอบถาม",
                reasonPlaceholder: "อธิบายปัญหาที่ต้องการสอบถาม..."
            }
        }
    }
};