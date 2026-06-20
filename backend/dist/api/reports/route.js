"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GET = GET;
exports.POST = POST;
const server_1 = require("next/server");
const db_1 = require("@/lib/db");
async function GET(req) {
    try {
        const { searchParams } = new URL(req.url);
        const roleId = searchParams.get('role'); // admin trigger
        const db = (0, db_1.getDb)();
        if (roleId !== 'admin') {
            return server_1.NextResponse.json({ error: 'Unauthorized and restricted admin access.' }, { status: 403 });
        }
        return server_1.NextResponse.json({
            success: true,
            reports: db.reports,
            ads: db.ads,
            users: db.users.map(({ passwordHash, ...safe }) => safe)
        });
    }
    catch (error) {
        return server_1.NextResponse.json({ error: error.message || 'Error loading analytics admin.' }, { status: 500 });
    }
}
async function POST(req) {
    try {
        const body = await req.json();
        const { action } = body;
        const db = (0, db_1.getDb)();
        if (action === 'submit-report') {
            const { reporterId, entityType, entityId, reason } = body;
            const reporter = db.users.find(u => u.id === reporterId);
            if (!reporter)
                return server_1.NextResponse.json({ error: 'Reporter ID not found.' }, { status: 444 });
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
            return server_1.NextResponse.json({ success: true, report });
        }
        if (action === 'resolve-report') {
            const { reportId, status, actorId } = body; // status can be: resolved, banned
            const admin = db.users.find(u => u.id === actorId);
            if (!admin || admin.role !== 'admin') {
                return server_1.NextResponse.json({ error: 'Unauthorized moderator access.' }, { status: 403 });
            }
            const report = db.reports.find(r => r.id === reportId);
            if (!report)
                return server_1.NextResponse.json({ error: 'Report not found.' }, { status: 404 });
            report.status = status; // resolved or banned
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
            return server_1.NextResponse.json({ success: true, report });
        }
        // Toggle user status (Admin management)
        if (action === 'admin-toggle-status') {
            const { adminId, targetUserId, newStatus } = body; // active, suspended, banned
            const admin = db.users.find(u => u.id === adminId);
            if (!admin || admin.role !== 'admin') {
                return server_1.NextResponse.json({ error: 'Unauthorized credentials.' }, { status: 403 });
            }
            const target = db.users.find(u => u.id === targetUserId);
            if (!target)
                return server_1.NextResponse.json({ error: 'Target user not found.' }, { status: 404 });
            target.status = newStatus;
            (0, db_1.saveDb)();
            return server_1.NextResponse.json({ success: true, user: target });
        }
        // Manage Ads Impressions/Clicks Clickthrough tracking
        if (action === 'track-ad-click') {
            const { adId } = body;
            const ad = db.ads.find(a => a.id === adId);
            if (ad) {
                ad.clicks = (ad.clicks || 0) + 1;
                (0, db_1.saveDb)();
            }
            return server_1.NextResponse.json({ success: true, clicks: ad?.clicks || 0 });
        }
        if (action === 'create-ad') {
            const { adminId, sponsorName, text, mediaUrl, linkUrl, budget } = body;
            const admin = db.users.find(u => u.id === adminId);
            if (!admin || admin.role !== 'admin')
                return server_1.NextResponse.json({ error: 'Unauthorized.' }, { status: 403 });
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
            return server_1.NextResponse.json({ success: true, ad: newAd });
        }
        return server_1.NextResponse.json({ error: 'Invalid operation.' }, { status: 400 });
    }
    catch (error) {
        return server_1.NextResponse.json({ error: error.message || 'Error managing reviews.' }, { status: 500 });
    }
}
