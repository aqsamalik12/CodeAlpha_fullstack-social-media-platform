"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const db_1 = require("../lib/db");
const router = (0, express_1.Router)();
// GET /api/groups
router.get('/', async (req, res) => {
    try {
        const db = (0, db_1.getDb)();
        return res.json({ success: true, groups: db.groups });
    }
    catch (error) {
        return res.status(500).json({ error: error.message || 'Error fetching groups.' });
    }
});
// POST /api/groups
router.post('/', async (req, res) => {
    try {
        const { action } = req.body;
        const db = (0, db_1.getDb)();
        if (action === 'create') {
            const { userId, name, description, avatar, cover } = req.body;
            if (!userId || !name || !description) {
                return res.status(400).json({ error: 'Missing core group parameters.' });
            }
            const formattedName = name.replace(/\s+/g, '');
            const newGroup = {
                id: `grp-${Date.now()}`,
                name: name.trim(),
                description: description.trim(),
                avatar: avatar || `https://picsum.photos/seed/${formattedName}/300/300`,
                cover: cover || `https://picsum.photos/seed/${formattedName}cover/800/300`,
                members: [userId],
                admins: [userId],
                moderators: [],
                posts: [],
                createdAt: new Date().toISOString()
            };
            db.groups.push(newGroup);
            (0, db_1.saveDb)();
            return res.json({ success: true, group: newGroup });
        }
        if (action === 'toggle-join') {
            const { groupId, userId } = req.body;
            const group = db.groups.find(g => g.id === groupId);
            if (!group) {
                return res.status(404).json({ error: 'Group workspace not found.' });
            }
            if (!group.members)
                group.members = [];
            const index = group.members.indexOf(userId);
            let joined = false;
            if (index > -1) {
                if (group.admins.includes(userId) && group.admins.length === 1) {
                    return res.status(400).json({ error: 'You are the sole Admin. Pass admin rights before leaving.' });
                }
                group.members.splice(index, 1);
                group.admins = group.admins.filter(id => id !== userId);
                group.moderators = group.moderators.filter(id => id !== userId);
            }
            else {
                group.members.push(userId);
                joined = true;
            }
            (0, db_1.saveDb)();
            return res.json({ success: true, joined, members: group.members });
        }
        return res.status(400).json({ error: 'Invalid group action.' });
    }
    catch (error) {
        return res.status(500).json({ error: error.message || 'Error managing groups.' });
    }
});
exports.default = router;
