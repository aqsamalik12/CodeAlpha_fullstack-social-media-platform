"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const db_1 = require("../lib/db");
const router = (0, express_1.Router)();
// GET /api/reports
router.get('/', async (req, res) => {
    try {
        const roleId = req.query.role;
        const db = (0, db_1.getDb)();
        if (roleId !== 'admin') {
            return res.status(403).json({ error: 'Unauthorized and restricted admin access.' });
        }
        return res.json({
            success: true,
            reports: db.reports,
            ads: db.ads,
            users: db.users.map(({ passwordHash, ...safe }) => safe)
        });
    }
    catch (error) {
        return res.status(500).json({ error: error.message || 'Error loading analytics admin.' });
    }
});
// POST /api/reports
router.post('/', async (req, res) => {
    try {
        const { action } = req.body;
        const db = (0, db_1.getDb)();
        if (action === 'submit-report') {
            const { reporterId, entityType, entityId, reason } = req.body;
            const reporter = db.users.find(u => u.id === reporterId);
            if (!reporter)
                return res.status(444).json({ error: 'Reporter ID not found.' });
            let entityPreview = 'Dynamic resource preview';
            if (entityType === 'post') {
                const p = db.posts.find(x => x.id === entityId);
                if (p)
                    entityPreview = p.content.slice(0, 100);
            }
            else if (entityType === 'user') {
                const u = db.users.find(x => x.id === entityId);
                if (u)
                    entityPreview = `@${u.username} - ${u.name}`;
            }
            else if (entityType === 'comment') {
                const c = db.comments.find(x => x.id === entityId);
                if (c)
                    entityPreview = c.content.slice(0, 100);
            }
            const report = {
                id: `rep-${Date.now()}`,
                reporterId,
                reporterName: reporter.name,
                entityType,
                entityId,
                entityPreview,
                reason: reason || 'Inappropriate content',
                status: 'pending',
                createdAt: new Date().toISOString()
            };
            db.reports.push(report);
            (0, db_1.saveDb)();
            return res.json({ success: true, report });
        }
        if (action === 'resolve-report') {
            const { reportId, status, actorId } = req.body;
            const admin = db.users.find(u => u.id === actorId);
            if (!admin || admin.role !== 'admin') {
                return res.status(403).json({ error: 'Unauthorized moderator access.' });
            }
            const report = db.reports.find(r => r.id === reportId);
            if (!report)
                return res.status(404).json({ error: 'Report not found.' });
            report.status = status;
            if (status === 'banned') {
                if (report.entityType === 'post') {
                    db.posts = db.posts.filter(p => p.id !== report.entityId);
                }
                else if (report.entityType === 'user') {
                    const usr = db.users.find(u => u.id === report.entityId);
                    if (usr)
                        usr.status = 'banned';
                }
                else if (report.entityType === 'comment') {
                    db.comments = db.comments.filter(c => c.id !== report.entityId);
                }
            }
            (0, db_1.saveDb)();
            return res.json({ success: true, report });
        }
        if (action === 'admin-toggle-status') {
            const { adminId, targetUserId, newStatus } = req.body;
            const admin = db.users.find(u => u.id === adminId);
            if (!admin || admin.role !== 'admin') {
                return res.status(403).json({ error: 'Unauthorized credentials.' });
            }
            const target = db.users.find(u => u.id === targetUserId);
            if (!target)
                return res.status(404).json({ error: 'Target user not found.' });
            target.status = newStatus;
            (0, db_1.saveDb)();
            return res.json({ success: true, user: target });
        }
        if (action === 'track-ad-click') {
            const { adId } = req.body;
            const ad = db.ads.find(a => a.id === adId);
            if (ad) {
                ad.clicks = (ad.clicks || 0) + 1;
                (0, db_1.saveDb)();
            }
            return res.json({ success: true, clicks: ad?.clicks || 0 });
        }
        if (action === 'create-ad') {
            const { adminId, sponsorName, text, mediaUrl, linkUrl, budget } = req.body;
            const admin = db.users.find(u => u.id === adminId);
            if (!admin || admin.role !== 'admin')
                return res.status(403).json({ error: 'Unauthorized.' });
            const newAd = {
                id: `ad-${Date.now()}`,
                sponsorName,
                logo: `https://picsum.photos/seed/${sponsorName.replace(/\s+/g, '')}/80/80`,
                text,
                mediaUrl,
                linkUrl,
                clicks: 0,
                impressions: 1,
                budget: Number(budget) || 100,
                createdAt: new Date().toISOString()
            };
            db.ads.push(newAd);
            (0, db_1.saveDb)();
            return res.json({ success: true, ad: newAd });
        }
        return res.status(400).json({ error: 'Invalid operation.' });
    }
    catch (error) {
        return res.status(500).json({ error: error.message || 'Error managing reviews.' });
    }
});
exports.default = router;
