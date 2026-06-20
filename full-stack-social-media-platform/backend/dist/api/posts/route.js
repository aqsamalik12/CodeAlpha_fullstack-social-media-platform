"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GET = GET;
exports.POST = POST;
const server_1 = require("next/server");
const db_1 = require("@/lib/db");
const genai_1 = require("@google/genai");
// Optional AI Moderation API Helper
async function moderateContent(text) {
    const apiKey = process.env.AI_API_KEY || process.env.GEMINI_API_KEY;
    if (!apiKey) {
        // Basic local keyword moderation filter if API key isn't provided or set
        const blacklisted = ['cheat-codes', 'make-money-fast-now', 'scamspam'];
        const matched = blacklisted.some(word => text.toLowerCase().includes(word));
        return { clean: !matched, feedback: matched ? 'Content was flagged for potential spam.' : undefined };
    }
    try {
        const ai = new genai_1.GoogleGenAI({ apiKey });
        const response = await ai.models.generateContent({
            model: 'gemini-3.5-flash',
            contents: `You are an AI automated content moderator for our high-end social media platform. Analyse the following user post and determine if it violates community guidelines (harassment, dangerous content, extreme hate speech, explicit fraud/spam). Return a strict JSON response in this exact format: {"clean": boolean, "feedback": "reason if not clean else empty"}. Text: "${text}"`,
            config: {
                responseMimeType: 'application/json'
            }
        });
        if (response?.text) {
            const result = JSON.parse(response.text.trim());
            return { clean: result.clean, feedback: result.feedback };
        }
    }
    catch (e) {
        console.error('Gemini content moderation failed, continuing securely:', e);
    }
    return { clean: true };
}
async function GET(req) {
    try {
        const { searchParams } = new URL(req.url);
        const feedType = searchParams.get('feed') || 'global'; // global, following, trending, latest, user, bookmarks
        const userId = searchParams.get('userId');
        const authorId = searchParams.get('authorId');
        const groupId = searchParams.get('groupId');
        const db = (0, db_1.getDb)();
        let posts = [...db.posts];
        // Initial Filter out drafts or scheduled ones that are not ready yet (unless requested by matching author for viewing drafts)
        const nowStr = new Date().toISOString();
        posts = posts.filter(p => {
            if (p.status === 'draft')
                return p.userId === userId;
            if (p.scheduleDate && p.scheduleDate > nowStr)
                return p.userId === userId;
            return true;
        });
        // Filter by author if viewing profile
        if (authorId) {
            posts = posts.filter(p => p.userId === authorId);
        }
        // Advanced feed logic
        if (feedType === 'following' && userId) {
            const user = db.users.find(u => u.id === userId);
            if (user) {
                const followingList = user.following;
                posts = posts.filter(p => followingList.includes(p.userId) || p.userId === userId);
            }
        }
        else if (feedType === 'bookmarks' && userId) {
            posts = posts.filter(p => p.saves && p.saves.includes(userId));
        }
        else if (feedType === 'trending') {
            // Sort by total reaction counts & comment weight
            posts.sort((a, b) => {
                const scoreA = Object.values(a.reactions).reduce((sum, list) => sum + list.length, 0) + (a.commentsCount * 2) + a.shares;
                const scoreB = Object.values(b.reactions).reduce((sum, list) => sum + list.length, 0) + (b.commentsCount * 2) + b.shares;
                return scoreB - scoreA;
            });
        }
        else if (feedType === 'latest') {
            posts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        }
        else {
            // Global feed default sorting: pin posts on top, then newest
            posts.sort((a, b) => {
                if (a.isPinned && !b.isPinned)
                    return -1;
                if (!a.isPinned && b.isPinned)
                    return 1;
                return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            });
        }
        return server_1.NextResponse.json({ success: true, posts });
    }
    catch (error) {
        return server_1.NextResponse.json({ error: error.message || 'Error fetching posts.' }, { status: 500 });
    }
}
async function POST(req) {
    try {
        const body = await req.json();
        const { action } = body;
        const db = (0, db_1.getDb)();
        if (action === 'create') {
            const { userId, content, type, mediaUrls, pollOptions, scheduleDate, status } = body;
            const user = db.users.find(u => u.id === userId);
            if (!user) {
                return server_1.NextResponse.json({ error: 'User profile not found.' }, { status: 404 });
            }
            // Check content moderation
            const modResult = await moderateContent(content);
            if (!modResult.clean) {
                return server_1.NextResponse.json({ error: `Flagged content: ${modResult.feedback || 'community guidelines violation'}` }, { status: 412 });
            }
            // Extract hashtags
            const hashtags = [];
            const tagMatches = content.match(/#\w+/g);
            if (tagMatches) {
                tagMatches.forEach((tag) => {
                    const formatted = tag.replace('#', '').toLowerCase().trim();
                    if (!hashtags.includes(formatted))
                        hashtags.push(formatted);
                });
            }
            const newPost = {
                id: `post-${Date.now()}`,
                userId,
                authorName: user.name,
                authorUsername: user.username,
                authorAvatar: user.avatar,
                authorVerified: user.isVerified || false,
                content,
                type: type || 'text',
                mediaUrls: Array.isArray(mediaUrls) ? mediaUrls : [],
                pollOptions: Array.isArray(pollOptions)
                    ? pollOptions.map((opt) => ({ id: `opt-${Math.random().toString(36).substr(2, 9)}`, text: opt, votes: [] }))
                    : undefined,
                scheduleDate: scheduleDate || undefined,
                isPinned: false,
                status: status || 'published',
                shares: 0,
                reposts: 0,
                saves: [],
                commentsCount: 0,
                reactions: {
                    like: [],
                    love: [],
                    haha: [],
                    wow: [],
                    sad: [],
                    angry: []
                },
                hashtags,
                createdAt: new Date().toISOString()
            };
            db.posts.unshift(newPost);
            (0, db_1.saveDb)();
            return server_1.NextResponse.json({ success: true, post: newPost });
        }
        if (action === 'react') {
            const { postId, userId, reactionType } = body; // like, love, haha, wow, sad, angry
            const post = db.posts.find(p => p.id === postId);
            if (!post) {
                return server_1.NextResponse.json({ error: 'Post not found.' }, { status: 404 });
            }
            // Find user who is reacting to provide beautiful notification activity
            const user = db.users.find(u => u.id === userId);
            if (!user) {
                return server_1.NextResponse.json({ error: 'Reacting user not found.' }, { status: 404 });
            }
            if (!post.reactions) {
                post.reactions = { like: [], love: [], haha: [], wow: [], sad: [], angry: [] };
            }
            const activeReactionList = post.reactions[reactionType];
            if (!activeReactionList) {
                return server_1.NextResponse.json({ error: 'Invalid reaction type.' }, { status: 400 });
            }
            // Determine if they had reacted before. Remove all other reactions from this user on this post.
            let removedPrev = false;
            Object.keys(post.reactions).forEach(key => {
                const arr = post.reactions[key];
                if (arr.includes(userId)) {
                    post.reactions[key] = arr.filter(id => id !== userId);
                    removedPrev = true;
                }
            });
            // If they clicked the same reaction type, toggling off means they removed their reaction.
            // If they clicked a new or different reaction type, add them to it.
            let addedNew = false;
            if (!removedPrev || activeReactionList.includes(userId) === false) {
                post.reactions[reactionType].push(userId);
                addedNew = true;
                // Trigger notification to author (unless self)
                if (post.userId !== userId) {
                    db.notifications.push({
                        id: `notif-${Date.now()}`,
                        userId: post.userId,
                        type: 'like',
                        actorId: userId,
                        actorName: user.name,
                        actorAvatar: user.avatar,
                        entityId: post.id,
                        isRead: false,
                        message: `reacted with "${reactionType}" to your post.`,
                        createdAt: new Date().toISOString()
                    });
                }
            }
            (0, db_1.saveDb)();
            return server_1.NextResponse.json({ success: true, reactions: post.reactions });
        }
        if (action === 'vote') {
            const { postId, optionId, userId } = body;
            const post = db.posts.find(p => p.id === postId);
            if (!post || !post.pollOptions) {
                return server_1.NextResponse.json({ error: 'Poll post not found.' }, { status: 404 });
            }
            // Remove previous vote from any option in this poll
            post.pollOptions.forEach(opt => {
                opt.votes = opt.votes.filter(id => id !== userId);
            });
            // Add vote to target option
            const targetOption = post.pollOptions.find(opt => opt.id === optionId);
            if (targetOption) {
                targetOption.votes.push(userId);
            }
            (0, db_1.saveDb)();
            return server_1.NextResponse.json({ success: true, pollOptions: post.pollOptions });
        }
        if (action === 'bookmark') {
            const { postId, userId } = body;
            const post = db.posts.find(p => p.id === postId);
            if (!post)
                return server_1.NextResponse.json({ error: 'Post not found.' }, { status: 404 });
            if (!post.saves)
                post.saves = [];
            const savedIndex = post.saves.indexOf(userId);
            let isBookmarked = false;
            if (savedIndex > -1) {
                post.saves.splice(savedIndex, 1);
            }
            else {
                post.saves.push(userId);
                isBookmarked = true;
            }
            (0, db_1.saveDb)();
            return server_1.NextResponse.json({ success: true, isBookmarked, count: post.saves.length });
        }
        if (action === 'pin') {
            const { postId, userId } = body;
            const post = db.posts.find(p => p.id === postId);
            if (!post)
                return server_1.NextResponse.json({ error: 'Post not found.' }, { status: 404 });
            if (post.userId !== userId) {
                return server_1.NextResponse.json({ error: 'Unauthorized to pin this post.' }, { status: 403 });
            }
            // Unpin all other posts from this user
            db.posts.forEach(p => {
                if (p.userId === userId && p.id !== postId) {
                    p.isPinned = false;
                }
            });
            post.isPinned = !post.isPinned;
            (0, db_1.saveDb)();
            return server_1.NextResponse.json({ success: true, isPinned: post.isPinned });
        }
        if (action === 'repost') {
            const { postId, userId } = body;
            const post = db.posts.find(p => p.id === postId);
            const user = db.users.find(u => u.id === userId);
            if (!post || !user) {
                return server_1.NextResponse.json({ error: 'Post or user not found.' }, { status: 404 });
            }
            post.reposts = (post.reposts || 0) + 1;
            // Create new post referencing the original
            const repostedPost = {
                id: `post-repost-${Date.now()}`,
                userId,
                authorName: user.name,
                authorUsername: user.username,
                authorAvatar: user.avatar,
                authorVerified: user.isVerified || false,
                content: `🔄 Reposted from @${post.authorUsername}:\n\n${post.content}`,
                type: post.type,
                mediaUrls: post.mediaUrls,
                isPinned: false,
                status: 'published',
                shares: 0,
                reposts: 0,
                saves: [],
                commentsCount: 0,
                reactions: { like: [], love: [], haha: [], wow: [], sad: [], angry: [] },
                hashtags: post.hashtags,
                createdAt: new Date().toISOString()
            };
            db.posts.unshift(repostedPost);
            (0, db_1.saveDb)();
            return server_1.NextResponse.json({ success: true, post: repostedPost });
        }
        if (action === 'delete') {
            const { postId, userId } = body;
            const index = db.posts.findIndex(p => p.id === postId);
            if (index === -1) {
                return server_1.NextResponse.json({ error: 'Post not found.' }, { status: 404 });
            }
            const post = db.posts[index];
            const user = db.users.find(u => u.id === userId);
            // Verify ownership or admin privileges
            if (post.userId !== userId && user?.role !== 'admin') {
                return server_1.NextResponse.json({ error: 'Unauthorized credentials.' }, { status: 403 });
            }
            db.posts.splice(index, 1);
            // Clean up comments relating to this post
            db.comments = db.comments.filter(c => c.postId !== postId);
            (0, db_1.saveDb)();
            return server_1.NextResponse.json({ success: true });
        }
        return server_1.NextResponse.json({ error: 'Invalid action parameter specified.' }, { status: 400 });
    }
    catch (error) {
        return server_1.NextResponse.json({ error: error.message || 'Error executing post action.' }, { status: 500 });
    }
}
