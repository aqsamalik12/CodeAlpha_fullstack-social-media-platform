import { Router, Request, Response } from 'express';
import { getDb, saveDb } from '../lib/db';

const router = Router();

// GET /api/notifications
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = req.query.userId as string;
    if (!userId) {
      return res.status(400).json({ error: 'userId parameter is required.' });
    }

    const db = getDb();
    const notifications = db.notifications.filter(n => n.userId === userId);
    
    notifications.sort((a, b) => {
      if (a.isRead && !b.isRead) return 1;
      if (!a.isRead && b.isRead) return -1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return res.json({ success: true, notifications });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Error fetching notifications.' });
  }
});

// POST /api/notifications
router.post('/', async (req: Request, res: Response) => {
  try {
    const { action, userId, notificationId } = req.body;
    const db = getDb();

    if (action === 'mark-all-read') {
      db.notifications.forEach(n => {
        if (n.userId === userId) {
          n.isRead = true;
        }
      });
      saveDb();
      return res.json({ success: true });
    }

    if (action === 'mark-read') {
      const notif = db.notifications.find(n => n.id === notificationId);
      if (notif) {
        notif.isRead = true;
        saveDb();
      }
      return res.json({ success: true });
    }

    if (action === 'delete-all') {
      db.notifications = db.notifications.filter(n => n.userId !== userId);
      saveDb();
      return res.json({ success: true });
    }

    return res.status(400).json({ error: 'Invalid notification action.' });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Error editing notifications.' });
  }
});

export default router;
