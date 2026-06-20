"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GET = GET;
exports.POST = POST;
const server_1 = require("next/server");
const db_1 = require("@/lib/db");
async function GET(req) {
    try {
        const { searchParams } = new URL(req.url);
        const userId = searchParams.get('userId');
        if (!userId) {
            return server_1.NextResponse.json({ error: 'userId parameter is required.' }, { status: 400 });
        }
        const db = (0, db_1.getDb)();
        const notifications = db.notifications.filter(n => n.userId === userId);
        // Sort with unread first, then newest
        notifications.sort((a, b) => {
            if (a.isRead && !b.isRead)
                return 1;
            if (!a.isRead && b.isRead)
                return -1;
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });
        return server_1.NextResponse.json({ success: true, notifications });
    }
    catch (error) {
        return server_1.NextResponse.json({ error: error.message || 'Error fetching notifications.' }, { status: 500 });
    }
}
async function POST(req) {
    try {
        const body = await req.json();
        const { action, userId, notificationId } = body;
        const db = (0, db_1.getDb)();
        if (action === 'mark-all-read') {
            db.notifications.forEach(n => {
                if (n.userId === userId) {
                    n.isRead = true;
                }
            });
            (0, db_1.saveDb)();
            return server_1.NextResponse.json({ success: true });
        }
        if (action === 'mark-read') {
            const notif = db.notifications.find(n => n.id === notificationId);
            if (notif) {
                notif.isRead = true;
                (0, db_1.saveDb)();
            }
            return server_1.NextResponse.json({ success: true });
        }
        if (action === 'delete-all') {
            db.notifications = db.notifications.filter(n => n.userId !== userId);
            (0, db_1.saveDb)();
            return server_1.NextResponse.json({ success: true });
        }
        return server_1.NextResponse.json({ error: 'Invalid notification action.' }, { status: 400 });
    }
    catch (error) {
        return server_1.NextResponse.json({ error: error.message || 'Error editing notifications.' }, { status: 500 });
    }
}
