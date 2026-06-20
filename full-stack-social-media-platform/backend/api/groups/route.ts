import { NextRequest, NextResponse } from 'next/server';
import { getDb, saveDb, Group, Post } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const db = getDb();
    return NextResponse.json({ success: true, groups: db.groups });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Error fetching groups.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action } = body;
    const db = getDb();

    if (action === 'create') {
      const { userId, name, description, avatar, cover } = body;
      if (!userId || !name || !description) {
        return NextResponse.json({ error: 'Missing core group parameters.' }, { status: 400 });
      }

      const formattedName = name.replace(/\s+/g, '');
      const newGroup: Group = {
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
      saveDb();

      return NextResponse.json({ success: true, group: newGroup });
    }

    if (action === 'toggle-join') {
      const { groupId, userId } = body;
      const group = db.groups.find(g => g.id === groupId);
      if (!group) {
        return NextResponse.json({ error: 'Group workspace not found.' }, { status: 404 });
      }

      if (!group.members) group.members = [];
      const index = group.members.indexOf(userId);
      let joined = false;

      if (index > -1) {
        // Leave
        if (group.admins.includes(userId) && group.admins.length === 1) {
          return NextResponse.json({ error: 'You are the sole Admin. Pass admin rights before leaving.' }, { status: 400 });
        }
        group.members.splice(index, 1);
        group.admins = group.admins.filter(id => id !== userId);
        group.moderators = group.moderators.filter(id => id !== userId);
      } else {
        // Join
        group.members.push(userId);
        joined = true;
      }

      saveDb();
      return NextResponse.json({ success: true, joined, members: group.members });
    }

    return NextResponse.json({ error: 'Invalid group action.' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Error managing groups.' }, { status: 500 });
  }
}
