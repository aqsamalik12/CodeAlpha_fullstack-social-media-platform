"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.POST = POST;
const server_1 = require("next/server");
const db_1 = require("@/lib/db");
async function POST(req) {
    try {
        const body = await req.json();
        const { action } = body;
        const db = (0, db_1.getDb)();
        if (action === 'register') {
            const { username, email, password, name } = body;
            if (!username || !email || !password || !name) {
                return server_1.NextResponse.json({ error: 'Missing required registration parameters.' }, { status: 400 });
            }
            const normUsername = username.toLowerCase().trim();
            const normEmail = email.toLowerCase().trim();
            const exists = db.users.find(u => u.username === normUsername || u.email === normEmail);
            if (exists) {
                return server_1.NextResponse.json({ error: 'Username or email already exists!' }, { status: 400 });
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
            // Mask security fields
            const { passwordHash: _, ...safeUser } = newUser;
            return server_1.NextResponse.json({ success: true, user: safeUser }, { status: 201 });
        }
        if (action === 'login') {
            const { email, password } = body;
            if (!email || !password) {
                return server_1.NextResponse.json({ error: 'Please enter direct credentials.' }, { status: 400 });
            }
            const normEmail = email.toLowerCase().trim();
            const user = db.users.find(u => u.email === normEmail || u.username === normEmail);
            if (!user) {
                return server_1.NextResponse.json({ error: 'Invalid username or password.' }, { status: 401 });
            }
            if (user.status === 'banned') {
                return server_1.NextResponse.json({ error: 'This account has been permanently banned by an admin.' }, { status: 403 });
            }
            if (user.status === 'suspended') {
                return server_1.NextResponse.json({ error: 'This account has been temporarily suspended by an admin.' }, { status: 403 });
            }
            const matches = (0, db_1.verifyPassword)(password, user.passwordHash);
            if (!matches) {
                return server_1.NextResponse.json({ error: 'Invalid username or password.' }, { status: 401 });
            }
            const { passwordHash: _, ...safeUser } = user;
            return server_1.NextResponse.json({ success: true, user: safeUser, token: `mock-jwt-token-for-${user.id}` });
        }
        if (action === 'update') {
            const { userId, name, bio, skills, location, website, socialLinks, avatar, coverPhoto } = body;
            const user = db.users.find(u => u.id === userId);
            if (!user) {
                return server_1.NextResponse.json({ error: 'User not found.' }, { status: 404 });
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
            return server_1.NextResponse.json({ success: true, user: safeUser });
        }
        if (action === 'toggle-follow') {
            const { userId, targetId } = body;
            if (userId === targetId) {
                return server_1.NextResponse.json({ error: 'You cannot follow yourself.' }, { status: 400 });
            }
            const actor = db.users.find(u => u.id === userId);
            const target = db.users.find(u => u.id === targetId);
            if (!actor || !target) {
                return server_1.NextResponse.json({ error: 'One of the target user accounts was not found.' }, { status: 404 });
            }
            const isFollowing = actor.following.includes(targetId);
            if (isFollowing) {
                actor.following = actor.following.filter(id => id !== targetId);
                target.followers = target.followers.filter(id => id !== userId);
            }
            else {
                actor.following.push(targetId);
                target.followers.push(userId);
                // Notify target of follow event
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
            return server_1.NextResponse.json({ success: true, user: safeUser, targetFollowed: !isFollowing });
        }
        if (action === 'increment-views') {
            const { targetId } = body;
            const user = db.users.find(u => u.id === targetId);
            if (user) {
                user.profileViews = (user.profileViews || 0) + 1;
                (0, db_1.saveDb)();
            }
            return server_1.NextResponse.json({ success: true, views: user?.profileViews || 0 });
        }
        return server_1.NextResponse.json({ error: 'Invalid action parameter specified.' }, { status: 400 });
    }
    catch (error) {
        return server_1.NextResponse.json({ error: error.message || 'Server error occurred.' }, { status: 500 });
    }
}
