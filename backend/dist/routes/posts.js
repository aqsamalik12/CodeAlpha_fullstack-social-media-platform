"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const db_1 = require("../lib/db");
const router = (0, express_1.Router)();
// Optional AI Moderation API Helper
async function moderateContent(text) {
    // Simple keyword-based moderation fallback (no external AI service)
    const blacklisted = ['cheat-codes', 'make-money-fast-now', 'scamspam'];
    const matched = blacklisted.some(word => text.toLowerCase().includes(word));
    return { clean: !matched, feedback: matched ? 'Content was flagged for potential spam.' : undefined };
}
// GET /api/posts
router.get('/', async (req, res) => {
    try {
        const feedType = req.query.feed || 'global';
        const userId = req.query.userId;
        const authorId = req.query.authorId;
        const groupId = req.query.groupId;
        const db = (0, db_1.getDb)();
        let posts = [...db.posts];
        const nowStr = new Date().toISOString();
        posts = posts.filter(p => {
            if (p.status === 'draft')
                return p.userId === userId;
            if (p.scheduleDate && p.scheduleDate > nowStr)
                return p.userId === userId;
            return true;
        });
        if (authorId) {
            posts = posts.filter(p => p.userId === authorId);
        }
        if (groupId) {
            posts = posts.filter(p => p.groupId === groupId);
        }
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
            posts.sort((a, b) => {
                const scoreA = Object.values(a.reactions || {}).reduce((sum, list) => sum + (list?.length || 0), 0) + (a.commentsCount * 2) + (a.shares || 0);
                const scoreB = Object.values(b.reactions || {}).reduce((sum, list) => sum + (list?.length || 0), 0) + (b.commentsCount * 2) + (b.shares || 0);
                return scoreB - scoreA;
            });
        }
        else if (feedType === 'latest') {
            posts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        }
        else {
            posts.sort((a, b) => {
                if (a.isPinned && !b.isPinned)
                    return -1;
                if (!a.isPinned && b.isPinned)
                    return 1;
                return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            });
        }
        return res.json({ success: true, posts });
    }
    catch (error) {
        return res.status(500).json({ error: error.message || 'Error fetching posts.' });
    }
});
// POST /api/posts
router.post('/', async (req, res) => {
    try {
        const { action } = req.body;
        const db = (0, db_1.getDb)();
        if (action === 'create') {
            const { userId, content, type, mediaUrls, pollOptions, scheduleDate, status, groupId } = req.body;
            const user = db.users.find(u => u.id === userId);
            if (!user) {
                return res.status(404).json({ error: 'User profile not found.' });
            }
            const modResult = await moderateContent(content);
            if (!modResult.clean) {
                return res.status(412).json({ error: `Flagged content: ${modResult.feedback || 'community guidelines violation'}` });
            }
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
                groupId: groupId || undefined,
                createdAt: new Date().toISOString()
            };
            db.posts.unshift(newPost);
            (0, db_1.saveDb)();
            return res.json({ success: true, post: newPost });
        }
        if (action === 'react') {
            const { postId, userId, reactionType } = req.body;
            const post = db.posts.find(p => p.id === postId);
            if (!post) {
                return res.status(404).json({ error: 'Post not found.' });
            }
            const user = db.users.find(u => u.id === userId);
            if (!user) {
                return res.status(404).json({ error: 'Reacting user not found.' });
            }
            if (!post.reactions) {
                post.reactions = { like: [], love: [], haha: [], wow: [], sad: [], angry: [] };
            }
            const activeReactionList = post.reactions[reactionType];
            if (!activeReactionList) {
                return res.status(400).json({ error: 'Invalid reaction type.' });
            }
            let removedPrev = false;
            Object.keys(post.reactions).forEach(key => {
                const arr = post.reactions[key];
                if (arr.includes(userId)) {
                    post.reactions[key] = arr.filter(id => id !== userId);
                    removedPrev = true;
                }
            });
            let addedNew = false;
            if (!removedPrev || activeReactionList.includes(userId) === false) {
                post.reactions[reactionType].push(userId);
                addedNew = true;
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
            return res.json({ success: true, reactions: post.reactions });
        }
        if (action === 'vote') {
            const { postId, optionId, userId } = req.body;
            const post = db.posts.find(p => p.id === postId);
            if (!post || !post.pollOptions) {
                return res.status(404).json({ error: 'Poll post not found.' });
            }
            post.pollOptions.forEach(opt => {
                opt.votes = opt.votes.filter(id => id !== userId);
            });
            const targetOption = post.pollOptions.find(opt => opt.id === optionId);
            if (targetOption) {
                targetOption.votes.push(userId);
            }
            (0, db_1.saveDb)();
            return res.json({ success: true, pollOptions: post.pollOptions });
        }
        if (action === 'bookmark') {
            const { postId, userId } = req.body;
            const post = db.posts.find(p => p.id === postId);
            if (!post)
                return res.status(404).json({ error: 'Post not found.' });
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
            return res.json({ success: true, isBookmarked, count: post.saves.length });
        }
        if (action === 'pin') {
            const { postId, userId } = req.body;
            const post = db.posts.find(p => p.id === postId);
            if (!post)
                return res.status(404).json({ error: 'Post not found.' });
            if (post.userId !== userId) {
                return res.status(403).json({ error: 'Unauthorized to pin this post.' });
            }
            db.posts.forEach(p => {
                if (p.userId === userId && p.id !== postId) {
                    p.isPinned = false;
                }
            });
            post.isPinned = !post.isPinned;
            (0, db_1.saveDb)();
            return res.json({ success: true, isPinned: post.isPinned });
        }
        if (action === 'repost') {
            const { postId, userId } = req.body;
            const post = db.posts.find(p => p.id === postId);
            const user = db.users.find(u => u.id === userId);
            if (!post || !user) {
                return res.status(404).json({ error: 'Post or user not found.' });
            }
            post.reposts = (post.reposts || 0) + 1;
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
            return res.json({ success: true, post: repostedPost });
        }
        if (action === 'delete') {
            const { postId, userId } = req.body;
            const index = db.posts.findIndex(p => p.id === postId);
            if (index === -1) {
                return res.status(404).json({ error: 'Post not found.' });
            }
            const post = db.posts[index];
            const user = db.users.find(u => u.id === userId);
            if (post.userId !== userId && user?.role !== 'admin') {
                return res.status(403).json({ error: 'Unauthorized credentials.' });
            }
            db.posts.splice(index, 1);
            db.comments = db.comments.filter(c => c.postId !== postId);
            (0, db_1.saveDb)();
            return res.json({ success: true });
        }
        return res.status(400).json({ error: 'Invalid action parameter specified.' });
    }
    catch (error) {
        return res.status(500).json({ error: error.message || 'Error executing post action.' });
    }
});
exports.default = router;
