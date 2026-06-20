"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const db_1 = require("../lib/db");
const router = (0, express_1.Router)();
// GET /api/notifications
router.get('/', async (req, res) => {
    try {
        const userId = req.query.userId;
        if (!userId) {
            return res.status(400).json({ error: 'userId parameter is required.' });
        }
        const db = (0, db_1.getDb)();
        const notifications = db.notifications.filter(n => n.userId === userId);
        notifications.sort((a, b) => {
            if (a.isRead && !b.isRead)
                return 1;
            if (!a.isRead && b.isRead)
                return -1;
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });
        return res.json({ success: true, notifications });
    }
    catch (error) {
        return res.status(500).json({ error: error.message || 'Error fetching notifications.' });
    }
});
// POST /api/notifications
router.post('/', async (req, res) => {
    try {
        const { action, userId, notificationId } = req.body;
        const db = (0, db_1.getDb)();
        if (action === 'mark-all-read') {
            db.notifications.forEach(n => {
                if (n.userId === userId) {
                    n.isRead = true;
                }
            });
            (0, db_1.saveDb)();
            return res.json({ success: true });
        }
        if (action === 'mark-read') {
            const notif = db.notifications.find(n => n.id === notificationId);
            if (notif) {
                notif.isRead = true;
                (0, db_1.saveDb)();
            }
            return res.json({ success: true });
        }
        if (action === 'delete-all') {
            db.notifications = db.notifications.filter(n => n.userId !== userId);
            (0, db_1.saveDb)();
            return res.json({ success: true });
        }
        return res.status(400).json({ error: 'Invalid notification action.' });
    }
    catch (error) {
        return res.status(500).json({ error: error.message || 'Error editing notifications.' });
    }
});
exports.default = router;
