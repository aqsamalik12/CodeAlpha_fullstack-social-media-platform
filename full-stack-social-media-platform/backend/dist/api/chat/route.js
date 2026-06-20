"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GET = GET;
exports.POST = POST;
const server_1 = require("next/server");
const db_1 = require("@/lib/db");
const genai_1 = require("@google/genai");
// AI automated reply generation if messaging static/mock figures from the system
async function generateAiUserReply(recipientId, messageContent, history) {
    const db = (0, db_1.getDb)();
    const recipient = db.users.find(u => u.id === recipientId);
    const apiKey = process.env.AI_API_KEY || process.env.GEMINI_API_KEY;
    if (!recipient)
        return "User is offline.";
    const systemPrompt = `You are playing the role of ${recipient.name} (@${recipient.username}) on a premium social media platform.
  Their profile bio is: "${recipient.bio}"
  Their skills include: ${recipient.skills.join(', ')}
  Their location: ${recipient.location}

  Formulate a short, realistic, intelligent, highly conversational reply (1-3 sentences) to this private message. Keep standard human conversational posture. Stay fully in character.
  `;
    const conversationHistory = history
        .map(h => `${h.sender}: ${h.content}`)
        .join('\n') + `\nGuest: ${messageContent}`;
    if (!apiKey) {
        // Elegant fallback simulated replies based on profile context
        if (recipientId === 'usr-2') {
            return `Hey! I love that thought. I was actually just tweaking some backdrop-filter layers for the Glassmorphism panels! Talk about perfect timing. Let's build a prototype together. ✨📐`;
        }
        if (recipientId === 'usr-3') {
            return `Interesting perspective. At Horizon Ventures, we look closely at this exact cadence. How does this impact your user stickiness and zero-to-one retention loop? Let's discuss further. 📈`;
        }
        if (recipientId === 'usr-4') {
            return `Valid. I actually optimized a standard compilation loop in our core pipeline yesterday. Speed is literally the only feature that matters! Let me know if you want to inspect our Rust backend repository. 🔬🔩`;
        }
        return `Hey there! That sounds like an awesome project. I'm currently running some test iterations, but let's connect of course! Let's build.`;
    }
    try {
        const ai = new genai_1.GoogleGenAI({ apiKey });
        const response = await ai.models.generateContent({
            model: 'gemini-3.5-flash',
            contents: `${systemPrompt}\n\nRecent Conversation:\n${conversationHistory}\n\nReply in character as ${recipient.name}:`
        });
        if (response?.text) {
            return response.text.trim();
        }
    }
    catch (e) {
        console.error('Gemini direct chat reply generation failed, continuing with fallback:', e);
    }
    return `Thanks for reaching out! Let's schedule a brief sync to refine this dashboard aspect.`;
}
async function GET(req) {
    try {
        const { searchParams } = new URL(req.url);
        const userId = searchParams.get('userId');
        const roomId = searchParams.get('roomId');
        if (!userId) {
            return server_1.NextResponse.json({ error: 'userId parameter is required.' }, { status: 400 });
        }
        const db = (0, db_1.getDb)();
        // Fetch rooms that user belongs to
        const myRooms = db.chatRooms.filter(r => r.members.includes(userId));
        if (roomId) {
            const activeRoom = myRooms.find(r => r.id === roomId);
            if (!activeRoom) {
                return server_1.NextResponse.json({ error: 'Room not found or unauthorized access.' }, { status: 403 });
            }
            // Fetch messages for active room
            const messages = db.messages.filter(m => m.chatRoomId === roomId);
            messages.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
            // Mark messages as seen
            messages.forEach(m => {
                if (m.senderId !== userId && m.status !== 'seen') {
                    m.status = 'seen';
                }
            });
            (0, db_1.saveDb)();
            return server_1.NextResponse.json({ success: true, room: activeRoom, messages });
        }
        return server_1.NextResponse.json({ success: true, rooms: myRooms });
    }
    catch (error) {
        return server_1.NextResponse.json({ error: error.message || 'Error fetching chats.' }, { status: 500 });
    }
}
async function POST(req) {
    try {
        const body = await req.json();
        const { action } = body;
        const db = (0, db_1.getDb)();
        if (action === 'create-room') {
            const { user1, user2, name, type, avatar } = body; // user1 is active creator, user2 is recipient if direct
            if (type === 'direct') {
                // Look for existing direct room
                let existing = db.chatRooms.find(r => r.type === 'direct' &&
                    r.members.includes(user1) &&
                    r.members.includes(user2));
                if (existing) {
                    return server_1.NextResponse.json({ success: true, room: existing });
                }
                const person2 = db.users.find(u => u.id === user2);
                const newRoom = {
                    id: `room-${Date.now()}`,
                    name: person2 ? person2.name : 'Private Conversation',
                    type: 'direct',
                    members: [user1, user2],
                    admins: [],
                    createdAt: new Date().toISOString()
                };
                db.chatRooms.push(newRoom);
                (0, db_1.saveDb)();
                return server_1.NextResponse.json({ success: true, room: newRoom });
            }
            else {
                // Group Room
                if (!name)
                    return server_1.NextResponse.json({ error: 'Group name is required.' }, { status: 400 });
                const newRoom = {
                    id: `room-group-${Date.now()}`,
                    name: name.trim(),
                    type: 'group',
                    avatar: avatar || `https://picsum.photos/seed/${name.replace(/\s+/g, '')}/150/150`,
                    members: [user1, ...(body.members || [])],
                    admins: [user1],
                    createdAt: new Date().toISOString()
                };
                db.chatRooms.push(newRoom);
                (0, db_1.saveDb)();
                return server_1.NextResponse.json({ success: true, room: newRoom });
            }
        }
        if (action === 'send-message') {
            const { chatRoomId, senderId, content, type } = body;
            if (!chatRoomId || !senderId || !content) {
                return server_1.NextResponse.json({ error: 'Missing message parameters.' }, { status: 400 });
            }
            const activeRoom = db.chatRooms.find(r => r.id === chatRoomId);
            const sender = db.users.find(u => u.id === senderId);
            if (!activeRoom || !sender) {
                return server_1.NextResponse.json({ error: 'Room or Sender not found.' }, { status: 404 });
            }
            const messageId = `msg-${Date.now()}`;
            const newMessage = {
                id: messageId,
                senderId,
                senderName: sender.name,
                senderAvatar: sender.avatar,
                chatRoomId,
                content: content.trim(),
                type: type || 'text',
                status: 'sent',
                createdAt: new Date().toISOString()
            };
            db.messages.push(newMessage);
            (0, db_1.saveDb)();
            // Implement AI interactive chat reply if Direct Message with static mock creator (anyone other than admin alex)
            if (activeRoom.type === 'direct') {
                const recipientId = activeRoom.members.find(id => id !== senderId);
                // Let's generate reply only if sending from Admin/User to other mock figures (usr-2, usr-3, usr-4)
                if (recipientId && recipientId.startsWith('usr-') && recipientId !== senderId) {
                    // Grab small conversational history
                    const lastMessages = db.messages
                        .filter(m => m.chatRoomId === chatRoomId)
                        .slice(-5)
                        .map(m => ({
                        sender: m.senderId === senderId ? 'Guest' : 'Character',
                        content: m.content
                    }));
                    // Trigger automated background-style reply (simulating typing latency) using Next 15 after()
                    (0, server_1.after)(async () => {
                        // Wait 1.5 seconds typing simulated latency
                        await new Promise(resolve => setTimeout(resolve, 1500));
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
                                // Also trigger follow-up notification in real time so the top-bar notification rings!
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
                    });
                }
            }
            return server_1.NextResponse.json({ success: true, message: newMessage });
        }
        return server_1.NextResponse.json({ error: 'Invalid action.' }, { status: 400 });
    }
    catch (error) {
        return server_1.NextResponse.json({ error: error.message || 'Error managing messaging system.' }, { status: 500 });
    }
}
