"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const db_1 = require("../lib/db");
const router = (0, express_1.Router)();
router.post('/', async (req, res) => {
    try {
        const { action } = req.body;
        const db = (0, db_1.getDb)();
        if (action === 'register') {
            const { username, email, password, name } = req.body;
            if (!username || !email || !password || !name) {
                return res.status(400).json({ error: 'Missing required registration parameters.' });
            }
            const normUsername = username.toLowerCase().trim();
            const normEmail = email.toLowerCase().trim();
            const exists = db.users.find(u => u.username === normUsername || u.email === normEmail);
            if (exists) {
                return res.status(400).json({ error: 'Username or email already exists!' });
            }
            const passwordHash = (0, db_1.hashPassword)(password);
            const newUser = {
                id: `usr-${Date.now()}`,
                username: normUsername,
                email: normEmail,
                passwordHash,
                name: name.trim(),
                avatar: `https://picsum.photos/seed/${normUsername}/150/150`,
                coverPhoto: `https://picsum.photos/seed/${normUsername}cover/800/400`,
                bio: 'Just joined the platform! Premium startup spaces await.',
                skills: [],
                location: 'Earth',
                website: '',
                socialLinks: {},
                role: 'user',
                status: 'active',
                isVerified: false,
                followers: [],
                following: [],
                profileViews: 1,
                createdAt: new Date().toISOString()
            };
            db.users.push(newUser);
            (0, db_1.saveDb)();
            const { passwordHash: _, ...safeUser } = newUser;
            return res.status(201).json({ success: true, user: safeUser });
        }
        if (action === 'login') {
            const { email, password } = req.body;
            if (!email || !password) {
                return res.status(400).json({ error: 'Please enter direct credentials.' });
            }
            const normEmail = email.toLowerCase().trim();
            const user = db.users.find(u => u.email === normEmail || u.username === normEmail);
            if (!user) {
                return res.status(401).json({ error: 'Invalid username or password.' });
            }
            if (user.status === 'banned') {
                return res.status(403).json({ error: 'This account has been permanently banned by an admin.' });
            }
            if (user.status === 'suspended') {
                return res.status(403).json({ error: 'This account has been temporarily suspended by an admin.' });
            }
            const matches = (0, db_1.verifyPassword)(password, user.passwordHash);
            if (!matches) {
                return res.status(401).json({ error: 'Invalid username or password.' });
            }
            const { passwordHash: _, ...safeUser } = user;
            return res.json({ success: true, user: safeUser, token: `mock-jwt-token-for-${user.id}` });
        }
        if (action === 'update') {
            const { userId, name, bio, skills, location, website, socialLinks, avatar, coverPhoto } = req.body;
            const user = db.users.find(u => u.id === userId);
            if (!user) {
                return res.status(404).json({ error: 'User not found.' });
            }
            if (name)
                user.name = name.trim();
            if (bio !== undefined)
                user.bio = bio.trim();
            if (location !== undefined)
                user.location = location.trim();
            if (website !== undefined)
                user.website = website.trim();
            if (skills !== undefined)
                user.skills = Array.isArray(skills) ? skills : [];
            if (socialLinks !== undefined)
                user.socialLinks = socialLinks;
            if (avatar)
                user.avatar = avatar;
            if (coverPhoto)
                user.coverPhoto = coverPhoto;
            (0, db_1.saveDb)();
            const { passwordHash: _, ...safeUser } = user;
            return res.json({ success: true, user: safeUser });
        }
        if (action === 'toggle-follow') {
            const { userId, targetId } = req.body;
            if (userId === targetId) {
                return res.status(400).json({ error: 'You cannot follow yourself.' });
            }
            const actor = db.users.find(u => u.id === userId);
            const target = db.users.find(u => u.id === targetId);
            if (!actor || !target) {
                return res.status(404).json({ error: 'One of the target user accounts was not found.' });
            }
            const isFollowing = actor.following.includes(targetId);
            if (isFollowing) {
                actor.following = actor.following.filter(id => id !== targetId);
                target.followers = target.followers.filter(id => id !== userId);
            }
            else {
                actor.following.push(targetId);
                target.followers.push(userId);
                db.notifications.push({
                    id: `notif-${Date.now()}`,
                    userId: targetId,
                    type: 'follow',
                    actorId: userId,
                    actorName: actor.name,
                    actorAvatar: actor.avatar,
                    entityId: userId,
                    isRead: false,
                    message: 'started following you.',
                    createdAt: new Date().toISOString()
                });
            }
            (0, db_1.saveDb)();
            const { passwordHash: __, ...safeUser } = actor;
            return res.json({ success: true, user: safeUser, targetFollowed: !isFollowing });
        }
        if (action === 'increment-views') {
            const { targetId } = req.body;
            const user = db.users.find(u => u.id === targetId);
            if (user) {
                user.profileViews = (user.profileViews || 0) + 1;
                (0, db_1.saveDb)();
            }
            return res.json({ success: true, views: user?.profileViews || 0 });
        }
        return res.status(400).json({ error: 'Invalid action parameter specified.' });
    }
    catch (error) {
        return res.status(500).json({ error: error.message || 'Server error occurred.' });
    }
});
exports.default = router;
