"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express = __importStar(require("express"));
const db_1 = require("../lib/db");
const router = express.Router();
// AI automated reply generation if messaging static/mock figures from the system
async function generateAiUserReply(recipientId, messageContent, history) {
    const db = (0, db_1.getDb)();
    const recipient = db.users.find(u => u.id === recipientId);
    if (!recipient)
        return "User is offline.";
    // Simple mock replies (no external AI service)
    const defaultReplies = [
        "Thanks for the message! I am currently working on the new UI components. What's on your mind?",
        "Hey! That sounds super interesting. I will check the codebase and get back to you shortly.",
        "Indeed, modular design patterns make things much cleaner! Let me know if you want to pair program.",
        "Just finished looking at the logs. Looks like we have some latency in our telemetry pipes, but overall solid."
    ];
    return defaultReplies[Math.floor(Math.random() * defaultReplies.length)];
}
// GET /api/chat
router.get('/', async (req, res) => {
    try {
        const userId = req.query.userId;
        const roomId = req.query.roomId;
        if (!userId) {
            return res.status(400).json({ error: 'Missing userId parameter.' });
        }
        const db = (0, db_1.getDb)();
        if (roomId) {
            // Return specific room messages
            const messages = db.messages.filter(m => m.chatRoomId === roomId);
            messages.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
            return res.json({ success: true, messages });
        }
        // Return all rooms the user is member of
        const rooms = db.chatRooms.filter(r => r.members.includes(userId));
        return res.json({ success: true, rooms });
    }
    catch (error) {
        return res.status(500).json({ error: error.message || 'Error fetching chat records.' });
    }
});
// POST /api/chat
router.post('/', async (req, res) => {
    try {
        const { action } = req.body;
        const db = (0, db_1.getDb)();
        if (action === 'start') {
            const { userId, targetId } = req.body;
            if (!userId || !targetId) {
                return res.status(400).json({ error: 'Missing user credentials.' });
            }
            const sender = db.users.find(u => u.id === userId);
            const receiver = db.users.find(u => u.id === targetId);
            if (!sender || !receiver) {
                return res.status(404).json({ error: 'User thread participants not found.' });
            }
            // Check if room already exists
            let room = db.chatRooms.find(r => r.type === 'direct' &&
                r.members.includes(userId) &&
                r.members.includes(targetId));
            if (!room) {
                room = {
                    id: `room-${Date.now()}`,
                    name: receiver.name,
                    avatar: receiver.avatar,
                    members: [userId, targetId],
                    admins: [],
                    type: 'direct',
                    createdAt: new Date().toISOString()
                };
                db.chatRooms.push(room);
                (0, db_1.saveDb)();
            }
            return res.json({ success: true, roomId: room.id });
        }
        if (action === 'send-message') {
            const { chatRoomId, senderId, content } = req.body;
            if (!chatRoomId || !senderId || !content) {
                return res.status(400).json({ error: 'Missing message body content.' });
            }
            const db = (0, db_1.getDb)();
            const sender = db.users.find(u => u.id === senderId);
            if (!sender)
                return res.status(404).json({ error: 'Sender not found.' });
            const newMessage = {
                id: `msg-${Date.now()}`,
                senderId,
                senderName: sender.name,
                senderAvatar: sender.avatar,
                chatRoomId,
                content,
                type: 'text',
                status: 'sent',
                createdAt: new Date().toISOString()
            };
            db.messages.push(newMessage);
            (0, db_1.saveDb)();
            // Trigger background simulated AI reply if sending to a mock system user
            const room = db.chatRooms.find(r => r.id === chatRoomId);
            if (room && room.type === 'direct') {
                const recipientId = room.members.find(id => id !== senderId);
                // Elena Rostova (usr-2) or Leo Vance (usr-3)
                if (recipientId && (recipientId === 'usr-2' || recipientId === 'usr-3' || recipientId.startsWith('usr-'))) {
                    const lastMessages = db.messages
                        .filter(m => m.chatRoomId === chatRoomId && m.id !== newMessage.id)
                        .slice(-10)
                        .map(m => ({
                        sender: m.senderId === senderId ? 'User' : 'Self',
                        content: m.content
                    }));
                    // Background task for simulated AI reply (typing latency)
                    setTimeout(async () => {
                        try {
                            const staticDb = (0, db_1.getDb)();
                            const receiver = staticDb.users.find(u => u.id === recipientId);
                            if (receiver) {
                                const aiText = await generateAiUserReply(recipientId, newMessage.content, lastMessages);
                                const aiMessage = {
                                    id: `msg-ai-${Date.now()}`,
                                    senderId: recipientId,
                                    senderName: receiver.name,
                                    senderAvatar: receiver.avatar,
                                    chatRoomId,
                                    content: aiText,
                                    type: 'text',
                                    status: 'delivered',
                                    createdAt: new Date().toISOString()
                                };
                                staticDb.messages.push(aiMessage);
                                staticDb.notifications.push({
                                    id: `notif-${Date.now()}-ai-msg`,
                                    userId: senderId,
                                    type: 'message',
                                    actorId: recipientId,
                                    actorName: receiver.name,
                                    actorAvatar: receiver.avatar,
                                    entityId: chatRoomId,
                                    isRead: false,
                                    message: `sent you a direct message: "${aiText.slice(0, 30)}..."`,
                                    createdAt: new Date().toISOString()
                                });
                                (0, db_1.saveDb)();
                            }
                        }
                        catch (err) {
                            console.error('Simulated AI messaging latency wrapper error:', err);
                        }
                    }, 1500);
                }
            }
            return res.json({ success: true, message: newMessage });
        }
        return res.status(400).json({ error: 'Invalid action parameter specified.' });
    }
    catch (error) {
        return res.status(500).json({ error: error.message || 'Error processing message.' });
    }
});
exports.default = router;
