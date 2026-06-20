"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const db_1 = require("../lib/db");
const router = (0, express_1.Router)();
// GET /api/comments
router.get('/', async (req, res) => {
    try {
        const postId = req.query.postId;
        if (!postId) {
            return res.status(400).json({ error: 'postId parameter is required.' });
        }
        const db = (0, db_1.getDb)();
        const comments = db.comments.filter(c => c.postId === postId);
        comments.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        return res.json({ success: true, comments });
    }
    catch (error) {
        return res.status(500).json({ error: error.message || 'Error fetching comments.' });
    }
});
// POST /api/comments
router.post('/', async (req, res) => {
    try {
        const { action } = req.body;
        const db = (0, db_1.getDb)();
        if (action === 'create') {
            const { postId, userId, content, parentId } = req.body;
            if (!postId || !userId || !content) {
                return res.status(400).json({ error: 'Missing comment parameters.' });
            }
            const user = db.users.find(u => u.id === userId);
            const post = db.posts.find(p => p.id === postId);
            if (!user || !post) {
                return res.status(404).json({ error: 'User or target post not found.' });
            }
            const newComment = {
                id: `comm-${Date.now()}`,
                postId,
                userId,
                authorName: user.name,
                authorAvatar: user.avatar,
                content: content.trim(),
                parentId: parentId || undefined,
                likes: [],
                createdAt: new Date().toISOString()
            };
            db.comments.push(newComment);
            post.commentsCount = (post.commentsCount || 0) + 1;
            if (post.userId !== userId) {
                db.notifications.push({
                    id: `notif-${Date.now()}`,
                    userId: post.userId,
                    type: 'comment',
                    actorId: userId,
                    actorName: user.name,
                    actorAvatar: user.avatar,
                    entityId: post.id,
                    isRead: false,
                    message: `commented: "${content.slice(0, 30)}${content.length > 30 ? '...' : ''}"`,
                    createdAt: new Date().toISOString()
                });
            }
            if (parentId) {
                const parentComment = db.comments.find(c => c.id === parentId);
                if (parentComment && parentComment.userId !== userId) {
                    db.notifications.push({
                        id: `notif-${Date.now()}-reply`,
                        userId: parentComment.userId,
                        type: 'reply',
                        actorId: userId,
                        actorName: user.name,
                        actorAvatar: user.avatar,
                        entityId: post.id,
                        isRead: false,
                        message: `replied to your comment: "${content.slice(0, 30)}${content.length > 30 ? '...' : ''}"`,
                        createdAt: new Date().toISOString()
                    });
                }
            }
            (0, db_1.saveDb)();
            return res.json({ success: true, comment: newComment });
        }
        if (action === 'like') {
            const { commentId, userId } = req.body;
            const comment = db.comments.find(c => c.id === commentId);
            if (!comment) {
                return res.status(404).json({ error: 'Comment not found.' });
            }
            if (!comment.likes)
                comment.likes = [];
            const likedIndex = comment.likes.indexOf(userId);
            let isLiked = false;
            if (likedIndex > -1) {
                comment.likes.splice(likedIndex, 1);
            }
            else {
                comment.likes.push(userId);
                isLiked = true;
            }
            (0, db_1.saveDb)();
            return res.json({ success: true, isLiked, likes: comment.likes });
        }
        if (action === 'delete') {
            const { commentId, userId } = req.body;
            const index = db.comments.findIndex(c => c.id === commentId);
            if (index === -1) {
                return res.status(404).json({ error: 'Comment not found.' });
            }
            const comment = db.comments[index];
            const user = db.users.find(u => u.id === userId);
            const post = db.posts.find(p => p.id === comment.postId);
            if (comment.userId !== userId && user?.role !== 'admin' && post?.userId !== userId) {
                return res.status(403).json({ error: 'Unauthorized to delete this comment.' });
            }
            db.comments.splice(index, 1);
            if (post && post.commentsCount > 0) {
                post.commentsCount--;
            }
            (0, db_1.saveDb)();
            return res.json({ success: true });
        }
        return res.status(400).json({ error: 'Invalid action parameter specified.' });
    }
    catch (error) {
        return res.status(500).json({ error: error.message || 'Error managing comments.' });
    }
});
exports.default = router;
