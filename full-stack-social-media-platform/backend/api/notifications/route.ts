import { NextRequest, NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: 'userId parameter is required.' }, { status: 400 });
    }

    const db = getDb();
    const notifications = db.notifications.filter(n => n.userId === userId);
    
    // Sort with unread first, then newest
    notifications.sort((a, b) => {
      if (a.isRead && !b.isRead) return 1;
      if (!a.isRead && b.isRead) return -1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return NextResponse.json({ success: true, notifications });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Error fetching notifications.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, userId, notificationId } = body;
    const db = getDb();

    if (action === 'mark-all-read') {
      db.notifications.forEach(n => {
        if (n.userId === userId) {
          n.isRead = true;
        }
      });
      saveDb();
      return NextResponse.json({ success: true });
    }

    if (action === 'mark-read') {
      const notif = db.notifications.find(n => n.id === notificationId);
      if (notif) {
        notif.isRead = true;
        saveDb();
      }
      return NextResponse.json({ success: true });
    }

    if (action === 'delete-all') {
      db.notifications = db.notifications.filter(n => n.userId !== userId);
      saveDb();
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Invalid notification action.' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Error editing notifications.' }, { status: 500 });
  }
}
