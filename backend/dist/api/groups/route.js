"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GET = GET;
exports.POST = POST;
const server_1 = require("next/server");
const db_1 = require("@/lib/db");
async function GET(req) {
    try {
        const db = (0, db_1.getDb)();
        return server_1.NextResponse.json({ success: true, groups: db.groups });
    }
    catch (error) {
        return server_1.NextResponse.json({ error: error.message || 'Error fetching groups.' }, { status: 500 });
    }
}
async function POST(req) {
    try {
        const body = await req.json();
        const { action } = body;
        const db = (0, db_1.getDb)();
        if (action === 'create') {
            const { userId, name, description, avatar, cover } = body;
            if (!userId || !name || !description) {
                return server_1.NextResponse.json({ error: 'Missing core group parameters.' }, { status: 400 });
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
            return server_1.NextResponse.json({ success: true, group: newGroup });
        }
        if (action === 'toggle-join') {
            const { groupId, userId } = body;
            const group = db.groups.find(g => g.id === groupId);
            if (!group) {
                return server_1.NextResponse.json({ error: 'Group workspace not found.' }, { status: 404 });
            }
            if (!group.members)
                group.members = [];
            const index = group.members.indexOf(userId);
            let joined = false;
            if (index > -1) {
                // Leave
                if (group.admins.includes(userId) && group.admins.length === 1) {
                    return server_1.NextResponse.json({ error: 'You are the sole Admin. Pass admin rights before leaving.' }, { status: 400 });
                }
                group.members.splice(index, 1);
                group.admins = group.admins.filter(id => id !== userId);
                group.moderators = group.moderators.filter(id => id !== userId);
            }
            else {
                // Join
                group.members.push(userId);
                joined = true;
            }
            (0, db_1.saveDb)();
            return server_1.NextResponse.json({ success: true, joined, members: group.members });
        }
        return server_1.NextResponse.json({ error: 'Invalid group action.' }, { status: 400 });
    }
    catch (error) {
        return server_1.NextResponse.json({ error: error.message || 'Error managing groups.' }, { status: 500 });
    }
}
