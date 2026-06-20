"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GET = GET;
exports.POST = POST;
const server_1 = require("next/server");
const db_1 = require("@/lib/db");
async function GET(req) {
    try {
        const { searchParams } = new URL(req.url);
        const postId = searchParams.get('postId');
        if (!postId) {
            return server_1.NextResponse.json({ error: 'postId parameter is required.' }, { status: 400 });
        }
        const db = (0, db_1.getDb)();
        const comments = db.comments.filter(c => c.postId === postId);
        comments.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        return server_1.NextResponse.json({ success: true, comments });
    }
    catch (error) {
        return server_1.NextResponse.json({ error: error.message || 'Error fetching comments.' }, { status: 500 });
    }
}
async function POST(req) {
    try {
        const body = await req.json();
        const { action } = body;
        const db = (0, db_1.getDb)();
        if (action === 'create') {
            const { postId, userId, content, parentId } = body;
            if (!postId || !userId || !content) {
                return server_1.NextResponse.json({ error: 'Missing comment parameters.' }, { status: 400 });
            }
            const user = db.users.find(u => u.id === userId);
            const post = db.posts.find(p => p.id === postId);
            if (!user || !post) {
                return server_1.NextResponse.json({ error: 'User or target post not found.' }, { status: 404 });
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
            // Increment comment count on the original post
            post.commentsCount = (post.commentsCount || 0) + 1;
            // Notify post author (unless it was self-commenting)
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
            // If it is a reply, also notify original comment author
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
            return server_1.NextResponse.json({ success: true, comment: newComment });
        }
        if (action === 'like') {
            const { commentId, userId } = body;
            const comment = db.comments.find(c => c.id === commentId);
            if (!comment) {
                return server_1.NextResponse.json({ error: 'Comment not found.' }, { status: 404 });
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
            return server_1.NextResponse.json({ success: true, isLiked, likes: comment.likes });
        }
        if (action === 'delete') {
            const { commentId, userId } = body;
            const index = db.comments.findIndex(c => c.id === commentId);
            if (index === -1) {
                return server_1.NextResponse.json({ error: 'Comment not found.' }, { status: 404 });
            }
            const comment = db.comments[index];
            const user = db.users.find(u => u.id === userId);
            const post = db.posts.find(p => p.id === comment.postId);
            if (comment.userId !== userId && user?.role !== 'admin' && post?.userId !== userId) {
                return server_1.NextResponse.json({ error: 'Unauthorized to delete this comment.' }, { status: 403 });
            }
            db.comments.splice(index, 1);
            // Decrement counter on post if post exists
            if (post && post.commentsCount > 0) {
                post.commentsCount--;
            }
            (0, db_1.saveDb)();
            return server_1.NextResponse.json({ success: true });
        }
        return server_1.NextResponse.json({ error: 'Invalid action parameter specified.' }, { status: 400 });
    }
    catch (error) {
        return server_1.NextResponse.json({ error: error.message || 'Error managing comments.' }, { status: 500 });
    }
}
