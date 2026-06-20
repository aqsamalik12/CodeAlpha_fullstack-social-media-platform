"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GET = GET;
exports.POST = POST;
const server_1 = require("next/server");
const db_1 = require("@/lib/db");
async function GET(req) {
    try {
        const db = (0, db_1.getDb)();
        const now = new Date();
        const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        // Filter stories created within active 24-hour bracket
        const activeStories = db.stories.filter(s => new Date(s.createdAt) > oneDayAgo);
        return server_1.NextResponse.json({ success: true, stories: activeStories });
    }
    catch (error) {
        return server_1.NextResponse.json({ error: error.message || 'Error fetching story tray.' }, { status: 500 });
    }
}
async function POST(req) {
    try {
        const body = await req.json();
        const { action } = body;
        const db = (0, db_1.getDb)();
        if (action === 'create') {
            const { userId, mediaUrl, type } = body;
            if (!userId || !mediaUrl) {
                return server_1.NextResponse.json({ error: 'Missing story upload parameters.' }, { status: 400 });
            }
            const user = db.users.find(u => u.id === userId);
            if (!user) {
                return server_1.NextResponse.json({ error: 'User profiles not found.' }, { status: 404 });
            }
            const newStory = {
                id: `story-${Date.now()}`,
                userId,
                authorName: user.name,
                authorAvatar: user.avatar,
                mediaUrl,
                type: type || 'image',
                views: [],
                reactions: [],
                createdAt: new Date().toISOString()
            };
            db.stories.push(newStory);
            (0, db_1.saveDb)();
            return server_1.NextResponse.json({ success: true, story: newStory });
        }
        if (action === 'view') {
            const { storyId, userId } = body;
            const story = db.stories.find(s => s.id === storyId);
            if (story) {
                if (!story.views)
                    story.views = [];
                if (!story.views.includes(userId)) {
                    story.views.push(userId);
                    (0, db_1.saveDb)();
                }
            }
            return server_1.NextResponse.json({ success: true, views: story?.views || [] });
        }
        if (action === 'react') {
            const { storyId, reactionType } = body; // e.g. 🔥, ❤️, 😮
            const story = db.stories.find(s => s.id === storyId);
            if (!story) {
                return server_1.NextResponse.json({ error: 'Story not found.' }, { status: 404 });
            }
            const rx = story.reactions.find(r => r.type === reactionType);
            if (rx) {
                rx.count++;
            }
            else {
                story.reactions.push({ type: reactionType, count: 1 });
            }
            (0, db_1.saveDb)();
            return server_1.NextResponse.json({ success: true, reactions: story.reactions });
        }
        return server_1.NextResponse.json({ error: 'Invalid story action.' }, { status: 400 });
    }
    catch (error) {
        return server_1.NextResponse.json({ error: error.message || 'Error managing stories.' }, { status: 500 });
    }
}
