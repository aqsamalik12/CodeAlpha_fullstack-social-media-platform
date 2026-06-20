import { NextRequest, NextResponse } from 'next/server';
import { getDb, saveDb, Story } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const db = getDb();
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    // Filter stories created within active 24-hour bracket
    const activeStories = db.stories.filter(s => new Date(s.createdAt) > oneDayAgo);
    
    return NextResponse.json({ success: true, stories: activeStories });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Error fetching story tray.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action } = body;
    const db = getDb();

    if (action === 'create') {
      const { userId, mediaUrl, type } = body;
      if (!userId || !mediaUrl) {
        return NextResponse.json({ error: 'Missing story upload parameters.' }, { status: 400 });
      }

      const user = db.users.find(u => u.id === userId);
      if (!user) {
        return NextResponse.json({ error: 'User profiles not found.' }, { status: 404 });
      }

      const newStory: Story = {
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
      saveDb();

      return NextResponse.json({ success: true, story: newStory });
    }

    if (action === 'view') {
      const { storyId, userId } = body;
      const story = db.stories.find(s => s.id === storyId);
      if (story) {
        if (!story.views) story.views = [];
        if (!story.views.includes(userId)) {
          story.views.push(userId);
          saveDb();
        }
      }
      return NextResponse.json({ success: true, views: story?.views || [] });
    }

    if (action === 'react') {
      const { storyId, reactionType } = body; // e.g. 🔥, ❤️, 😮
      const story = db.stories.find(s => s.id === storyId);
      if (!story) {
        return NextResponse.json({ error: 'Story not found.' }, { status: 404 });
      }

      const rx = story.reactions.find(r => r.type === reactionType);
      if (rx) {
        rx.count++;
      } else {
        story.reactions.push({ type: reactionType, count: 1 });
      }

      saveDb();
      return NextResponse.json({ success: true, reactions: story.reactions });
    }

    return NextResponse.json({ error: 'Invalid story action.' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Error managing stories.' }, { status: 500 });
  }
}
