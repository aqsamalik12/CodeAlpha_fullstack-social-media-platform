"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const db_1 = require("../lib/db");
const router = (0, express_1.Router)();
// GET /api/stories
router.get('/', async (req, res) => {
    try {
        const db = (0, db_1.getDb)();
        const now = new Date();
        const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        const activeStories = db.stories.filter(s => new Date(s.createdAt) > oneDayAgo);
        return res.json({ success: true, stories: activeStories });
    }
    catch (error) {
        return res.status(500).json({ error: error.message || 'Error fetching story tray.' });
    }
});
// POST /api/stories
router.post('/', async (req, res) => {
    try {
        const { action } = req.body;
        const db = (0, db_1.getDb)();
        if (action === 'create') {
            const { userId, mediaUrl, type } = req.body;
            if (!userId || !mediaUrl) {
                return res.status(400).json({ error: 'Missing story upload parameters.' });
            }
            const user = db.users.find(u => u.id === userId);
            if (!user) {
                return res.status(404).json({ error: 'User profiles not found.' });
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
            return res.json({ success: true, story: newStory });
        }
        if (action === 'view') {
            const { storyId, userId } = req.body;
            const story = db.stories.find(s => s.id === storyId);
            if (story) {
                if (!story.views)
                    story.views = [];
                if (!story.views.includes(userId)) {
                    story.views.push(userId);
                    (0, db_1.saveDb)();
                }
            }
            return res.json({ success: true, views: story?.views || [] });
        }
        if (action === 'react') {
            const { storyId, reactionType } = req.body;
            const story = db.stories.find(s => s.id === storyId);
            if (!story) {
                return res.status(404).json({ error: 'Story not found.' });
            }
            const rx = story.reactions.find(r => r.type === reactionType);
            if (rx) {
                rx.count++;
            }
            else {
                story.reactions.push({ type: reactionType, count: 1 });
            }
            (0, db_1.saveDb)();
            return res.json({ success: true, reactions: story.reactions });
        }
        return res.status(400).json({ error: 'Invalid story action.' });
    }
    catch (error) {
        return res.status(500).json({ error: error.message || 'Error managing stories.' });
    }
});
exports.default = router;
