import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import os from 'os';

// Types representing our database schema
export interface User {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  name: string;
  avatar: string;
  coverPhoto: string;
  bio: string;
  skills: string[];
  location: string;
  website: string;
  socialLinks: {
    twitter?: string;
    linkedin?: string;
    github?: string;
    instagram?: string;
  };
  role: 'admin' | 'user';
  status: 'active' | 'suspended' | 'banned';
  isVerified: boolean;
  followers: string[]; // List of user IDs
  following: string[]; // List of user IDs
  profileViews: number;
  createdAt: string;
}

export interface Post {
  id: string;
  userId: string;
  authorName: string;
  authorUsername: string;
  authorAvatar: string;
  authorVerified: boolean;
  content: string;
  type: 'text' | 'image' | 'video' | 'poll' | 'link' | 'gif';
  mediaUrls: string[];
  pollOptions?: { id: string; text: string; votes: string[] }[]; // votes stores user IDs
  scheduleDate?: string;
  isPinned: boolean;
  status: 'published' | 'draft';
  shares: number;
  reposts: number;
  saves: string[]; // List of user IDs who bookmarked
  commentsCount: number;
  reactions: {
    like: string[]; // user IDs
    love: string[];
    haha: string[];
    wow: string[];
    sad: string[];
    angry: string[];
  };
  hashtags: string[];
  groupId?: string;
  createdAt: string;
}

export interface Comment {
  id: string;
  postId: string;
  userId: string;
  authorName: string;
  authorAvatar: string;
  content: string;
  parentId?: string; // For nested replies
  likes: string[]; // user IDs
  createdAt: string;
}

export interface Story {
  id: string;
  userId: string;
  authorName: string;
  authorAvatar: string;
  mediaUrl: string;
  type: 'image' | 'video';
  views: string[]; // user IDs
  reactions: { type: string; count: number }[];
  createdAt: string;
}

export interface Message {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  chatRoomId: string;
  content: string;
  type: 'text' | 'image' | 'audio' | 'video' | 'file';
  status: 'sent' | 'delivered' | 'seen';
  createdAt: string;
}

export interface ChatRoom {
  id: string;
  name: string;
  type: 'direct' | 'group';
  avatar?: string;
  members: string[]; // user IDs
  admins: string[]; // user IDs for group admins
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: 'follow' | 'like' | 'comment' | 'reply' | 'mention' | 'message' | 'post';
  actorId: string;
  actorName: string;
  actorAvatar: string;
  entityId: string; // ID of post, comment, message, etc.
  isRead: boolean;
  message: string;
  createdAt: string;
}

export interface Group {
  id: string;
  name: string;
  description: string;
  avatar: string;
  cover: string;
  members: string[]; // user IDs
  admins: string[]; // user IDs
  moderators: string[]; // user IDs
  posts: string[]; // post IDs
  createdAt: string;
}

export interface Report {
  id: string;
  reporterId: string;
  reporterName: string;
  entityType: 'post' | 'user' | 'comment';
  entityId: string;
  entityPreview: string;
  reason: string;
  status: 'pending' | 'resolved' | 'banned';
  createdAt: string;
}

export interface Advertisement {
  id: string;
  sponsorName: string;
  logo: string;
  text: string;
  mediaUrl: string;
  linkUrl: string;
  clicks: number;
  impressions: number;
  budget: number;
  createdAt: string;
}

// Global In-Memory and JSON file Database Management
interface Schema {
  users: User[];
  posts: Post[];
  comments: Comment[];
  stories: Story[];
  messages: Message[];
  chatRooms: ChatRoom[];
  notifications: Notification[];
  groups: Group[];
  reports: Report[];
  ads: Advertisement[];
}

// Path to persistent data
const DB_FILE_PATH = path.join(os.tmpdir(), 'social_db_v1.json');

// Password crypto utils
export function hashPassword(password: string): string {
  return crypto.createHmac('sha256', 'super-secret-social-salt').update(password).digest('hex');
}

export function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}

// Set up gorgeous mock seed accounts and content on creation
const generateInitialSeed = (): Schema => {
  const adminPasswordHash = hashPassword('admin123');
  const userPasswordHash = hashPassword('user123');

  const users: User[] = [
    {
      id: 'usr-admin',
      username: 'alex_dev',
      email: 'admin@startup.io',
      passwordHash: adminPasswordHash,
      name: 'Alex Rivera (Admin)',
      avatar: 'https://picsum.photos/seed/alex/150/150',
      coverPhoto: 'https://picsum.photos/seed/alexcover/800/400',
      bio: 'Lead Architect @ NextGen Labs. Building the future of real-time decentralized interfaces. Admin and Tech Architect of our network.',
      skills: ['TypeScript', 'Next.js', 'WebOS', 'Framer Motion'],
      location: 'San Francisco, CA',
      website: 'https://alexrivera.dev',
      socialLinks: { twitter: 'alexrivera_dev', linkedin: 'alex-rivera-architect' },
      role: 'admin',
      status: 'active',
      isVerified: true,
      followers: ['usr-2', 'usr-3', 'usr-4'],
      following: ['usr-2', 'usr-3'],
      profileViews: 1420,
      createdAt: '2026-01-10T12:00:00Z'
    },
    {
      id: 'usr-2',
      username: 'elena_design',
      email: 'elena@creative.co',
      passwordHash: userPasswordHash,
      name: 'Elena Rostova',
      avatar: 'https://picsum.photos/seed/elena/150/150',
      coverPhoto: 'https://picsum.photos/seed/elenacover/800/400',
      bio: 'UI/UX Visual Craftsperson. Obsidian setups enthusiast. Loving high-contrast typography, interactive bento grids, and dark interfaces.',
      skills: ['Framer UI', 'Design Systems', 'Bento Layouts', 'Figma'],
      location: 'London, UK',
      website: 'https://elena.design',
      socialLinks: { instagram: 'elena.visuals', linkedin: 'elena-rostova-ux' },
      role: 'user',
      status: 'active',
      isVerified: true,
      followers: ['usr-admin', 'usr-3'],
      following: ['usr-admin', 'usr-4'],
      profileViews: 984,
      createdAt: '2026-02-14T09:30:00Z'
    },
    {
      id: 'usr-3',
      username: 'sarah_m',
      email: 'sarah@ventures.com',
      passwordHash: userPasswordHash,
      name: 'Sarah Mercer',
      avatar: 'https://picsum.photos/seed/sarah/150/150',
      coverPhoto: 'https://picsum.photos/seed/sarahcover/800/400',
      bio: 'General Partner @ Horizon Ventures. Sourcing & scaling zero-to-one startups globally. Ex-Director PM @ Stripe. Always online.',
      skills: ['Venture Capital', 'Product Strategy', 'SaaS Growth', 'Scale'],
      location: 'New York, NY',
      website: 'https://horizon.vc',
      socialLinks: { twitter: 'sarah_ventures', linkedin: 'sarah-mercer-vc' },
      role: 'user',
      status: 'active',
      isVerified: true,
      followers: ['usr-admin', 'usr-2', 'usr-4'],
      following: ['usr-admin', 'usr-2'],
      profileViews: 2540,
      createdAt: '2026-03-01T15:45:00Z'
    },
    {
      id: 'usr-4',
      username: 'leo_code',
      email: 'leo@compiler.tech',
      passwordHash: userPasswordHash,
      name: 'Leo Chen',
      avatar: 'https://picsum.photos/seed/leo/150/150',
      coverPhoto: 'https://picsum.photos/seed/leocover/800/400',
      bio: 'Compiler Engineer. Writing kernel hacks in Rust. Building open source projects. Speed is a feature.',
      skills: ['Rust', 'Zig', 'Compilers', 'Kernel Assembly', 'Performance'],
      location: 'Tokyo, JP',
      website: 'https://leochen.is',
      socialLinks: { github: 'leochen-rust', twitter: 'leo_rust_dev' },
      role: 'user',
      status: 'active',
      isVerified: false,
      followers: ['usr-2'],
      following: ['usr-admin', 'usr-3'],
      profileViews: 341,
      createdAt: '2026-04-18T10:15:00Z'
    }
  ];

  const posts: Post[] = [
    {
      id: 'post-1',
      userId: 'usr-admin',
      authorName: 'Alex Rivera (Admin)',
      authorUsername: 'alex_dev',
      authorAvatar: 'https://picsum.photos/seed/alex/150/150',
      authorVerified: true,
      content: 'Just deployed the Next.js 15 template core engine! Harnessing direct Tailwind v4 imports, server-side content caching, and native React 19 hooks. The rendering pipeline speed feels incredibly smooth compared to legacy standards. What tech stack are you starting your next startup with? Let us poll! 🦾🚀 #nextjs15 #tailwindv4 #saas',
      type: 'poll',
      mediaUrls: [],
      pollOptions: [
        { id: 'opt-1', text: 'Next.js + Tailwind + Serverless', votes: ['usr-admin', 'usr-2'] },
        { id: 'opt-2', text: 'Ruby on Rails + Hotwire', votes: ['usr-4'] },
        { id: 'opt-3', text: 'Rust Backend + Vite SPA', votes: ['usr-3'] },
        { id: 'opt-4', text: 'Laravel + Inertia + Vue', votes: [] }
      ],
      isPinned: true,
      status: 'published',
      shares: 12,
      reposts: 5,
      saves: ['usr-2', 'usr-3'],
      commentsCount: 2,
      reactions: {
        like: ['usr-2', 'usr-3'],
        love: ['usr-2'],
        haha: [],
        wow: ['usr-4'],
        sad: [],
        angry: []
      },
      hashtags: ['nextjs15', 'tailwindv4', 'saas'],
      createdAt: '2026-06-08T10:00:00Z'
    },
    {
      id: 'post-2',
      userId: 'usr-2',
      authorName: 'Elena Rostova',
      authorUsername: 'elena_design',
      authorAvatar: 'https://picsum.photos/seed/elena/150/150',
      authorVerified: true,
      content: 'Crafting the ultimate Bento Grid dashboard layout for a new web app. It is a mix of glassy overlays, soft outer glows, and high-impact monospace numbers. Here is a preview slice! Feel free to provide constructive design feedback. ✨📐 #ux #productdesign #uidesign',
      type: 'image',
      mediaUrls: ['https://picsum.photos/seed/bentouipreview/1200/800'],
      isPinned: false,
      status: 'published',
      shares: 4,
      reposts: 2,
      saves: ['usr-admin'],
      commentsCount: 1,
      reactions: {
        like: ['usr-admin', 'usr-3', 'usr-4'],
        love: ['usr-admin', 'usr-3'],
        haha: [],
        wow: ['usr-4'],
        sad: [],
        angry: []
      },
      hashtags: ['ux', 'productdesign', 'uidesign'],
      createdAt: '2026-06-08T14:20:00Z'
    },
    {
      id: 'post-3',
      userId: 'usr-3',
      authorName: 'Sarah Mercer',
      authorUsername: 'sarah_m',
      authorAvatar: 'https://picsum.photos/seed/sarah/150/150',
      authorVerified: true,
      content: 'A reminder that zero-to-one traction is rarely about perfect software architecture, and almost always about relentless developer output and obsession over customer conversation. Build fast, test assumptions, and deploy hourly. The market does not wait.',
      type: 'text',
      mediaUrls: [],
      isPinned: false,
      status: 'published',
      shares: 34,
      reposts: 10,
      saves: ['usr-admin', 'usr-4'],
      commentsCount: 1,
      reactions: {
        like: ['usr-admin', 'usr-2'],
        love: ['usr-2'],
        haha: [],
        wow: [],
        sad: [],
        angry: []
      },
      hashtags: ['startup', 'founder', 'growth'],
      createdAt: '2026-06-08T16:30:00Z'
    }
  ];

  const comments: Comment[] = [
    {
      id: 'comm-1',
      postId: 'post-1',
      userId: 'usr-2',
      authorName: 'Elena Rostova',
      authorAvatar: 'https://picsum.photos/seed/elena/150/150',
      content: 'The direct Tailwind v4 package looks hyper clean! No extra tailwind.config file needed, and editing directly in globals.css makes setup feel incredibly integrated.',
      likes: ['usr-admin'],
      createdAt: '2026-06-08T10:15:00Z'
    },
    {
      id: 'comm-2',
      postId: 'post-1',
      userId: 'usr-4',
      authorName: 'Leo Chen',
      authorAvatar: 'https://picsum.photos/seed/leo/150/150',
      content: 'Option 3 is my absolute go-to for raw speed, but Next.js Server Components has really bridged the gap for developer speed and indexing. Outstanding work, Alex!',
      likes: ['usr-admin', 'usr-2'],
      createdAt: '2026-06-08T11:02:00Z'
    },
    {
      id: 'comm-3',
      postId: 'post-2',
      userId: 'usr-admin',
      authorName: 'Alex Rivera (Admin)',
      authorAvatar: 'https://picsum.photos/seed/alex/150/150',
      content: 'This glassmorphic blur aspect ratio is exceptional. What is the background backdrop-filter blur spec in Tailwind classes?',
      likes: ['usr-2'],
      createdAt: '2026-06-08T14:45:00Z'
    }
  ];

  const stories: Story[] = [
    {
      id: 'story-1',
      userId: 'usr-admin',
      authorName: 'Alex R.',
      authorAvatar: 'https://picsum.photos/seed/alex/150/150',
      mediaUrl: 'https://picsum.photos/seed/storytech/1080/1920',
      type: 'image',
      views: ['usr-2', 'usr-3'],
      reactions: [{ type: '🔥', count: 2 }],
      createdAt: new Date().toISOString()
    },
    {
      id: 'story-2',
      userId: 'usr-2',
      authorName: 'Elena R.',
      authorAvatar: 'https://picsum.photos/seed/elena/150/150',
      mediaUrl: 'https://picsum.photos/seed/storyart/1080/1920',
      type: 'image',
      views: ['usr-admin', 'usr-4'],
      reactions: [{ type: '❤️', count: 1 }, { type: '✨', count: 1 }],
      createdAt: new Date().toISOString()
    },
    {
      id: 'story-3',
      userId: 'usr-3',
      authorName: 'Sarah M.',
      authorAvatar: 'https://picsum.photos/seed/sarah/150/150',
      mediaUrl: 'https://picsum.photos/seed/storyoffice/1080/1920',
      type: 'image',
      views: ['usr-admin'],
      reactions: [{ type: '🚀', count: 1 }],
      createdAt: new Date().toISOString()
    }
  ];

  const chatRooms: ChatRoom[] = [
    {
      id: 'room-1',
      name: 'General Developer Room',
      type: 'group',
      avatar: 'https://picsum.photos/seed/devgroup/150/150',
      members: ['usr-admin', 'usr-2', 'usr-3', 'usr-4'],
      admins: ['usr-admin'],
      createdAt: '2026-06-01T00:00:00Z'
    },
    {
      id: 'room-2',
      name: 'Elena & Alex Chat',
      type: 'direct',
      members: ['usr-admin', 'usr-2'],
      admins: [],
      createdAt: '2026-06-02T12:00:00Z'
    }
  ];

  const messages: Message[] = [
    {
      id: 'msg-1',
      senderId: 'usr-admin',
      senderName: 'Alex Rivera (Admin)',
      senderAvatar: 'https://picsum.photos/seed/alex/150/150',
      chatRoomId: 'room-1',
      content: 'Welcome everyone! This is our real-time channel for coordinating technical roadmap features.',
      type: 'text',
      status: 'seen',
      createdAt: '2026-06-01T08:00:00Z'
    },
    {
      id: 'msg-2',
      senderId: 'usr-2',
      senderName: 'Elena Rostova',
      senderAvatar: 'https://picsum.photos/seed/elena/150/150',
      chatRoomId: 'room-1',
      content: 'Pumped to be here. Working on styling some clean cards. How is everyone doing?',
      type: 'text',
      status: 'seen',
      createdAt: '2026-06-01T08:32:00Z'
    },
    {
      id: 'msg-3',
      senderId: 'usr-admin',
      senderName: 'Alex Rivera',
      senderAvatar: 'https://picsum.photos/seed/alex/150/150',
      chatRoomId: 'room-2',
      content: 'Hey Elena, do you mind taking a quick peak at the sidebar layout to make sure it handles responsiveness elegantly?',
      type: 'text',
      status: 'seen',
      createdAt: '2026-06-02T12:15:00Z'
    },
    {
      id: 'msg-4',
      senderId: 'usr-2',
      senderName: 'Elena Rostova',
      senderAvatar: 'https://picsum.photos/seed/elena/150/150',
      chatRoomId: 'room-2',
      content: 'Absolutely. Adding standard touch size parameters and full layout collapse properties on md breakpoints!',
      type: 'text',
      status: 'seen',
      createdAt: '2026-06-02T12:18:00Z'
    }
  ];

  const notifications: Notification[] = [
    {
      id: 'notif-1',
      userId: 'usr-admin',
      type: 'like',
      actorId: 'usr-2',
      actorName: 'Elena Rostova',
      actorAvatar: 'https://picsum.photos/seed/elena/150/150',
      entityId: 'post-1',
      isRead: false,
      message: 'liked your pinned post on Next.js 15.',
      createdAt: '2026-06-08T10:16:00Z'
    },
    {
      id: 'notif-2',
      userId: 'usr-admin',
      type: 'comment',
      actorId: 'usr-4',
      actorName: 'Leo Chen',
      actorAvatar: 'https://picsum.photos/seed/leo/150/150',
      entityId: 'post-1',
      isRead: false,
      message: 'commented on your next.js roadmap poll.',
      createdAt: '2026-06-08T11:02:00Z'
    }
  ];

  const groups: Group[] = [
    {
      id: 'grp-1',
      name: 'Next.js Mavericks',
      description: 'A community for developers pioneering the Next-gen App Router paradigms, Server Actions, and high-performance server components.',
      avatar: 'https://picsum.photos/seed/nextgrp/300/300',
      cover: 'https://picsum.photos/seed/nextgrpcover/800/300',
      members: ['usr-admin', 'usr-2', 'usr-3', 'usr-4'],
      admins: ['usr-admin'],
      moderators: ['usr-2'],
      posts: ['post-1'],
      createdAt: '2026-05-10T12:00:00Z'
    },
    {
      id: 'grp-2',
      name: 'Startup Unicorns 🦄',
      description: 'Exchange actionable insights on pre-seed funding, organic viral strategies, and fast-paced developer execution cycles.',
      avatar: 'https://picsum.photos/seed/startupgrp/300/300',
      cover: 'https://picsum.photos/seed/startupcover/800/300',
      members: ['usr-admin', 'usr-3'],
      admins: ['usr-3'],
      moderators: [],
      posts: ['post-3'],
      createdAt: '2026-05-20T12:00:00Z'
    }
  ];

  const reports: Report[] = [
    {
      id: 'rep-1',
      reporterId: 'usr-3',
      reporterName: 'Sarah Mercer',
      entityType: 'post',
      entityId: 'post-2',
      entityPreview: 'Crafting the ultimate Bento Grid dashboard layout for a new web app...',
      reason: 'Low quality mockup submission simulation tests',
      status: 'pending',
      createdAt: '2026-06-08T15:00:00Z'
    }
  ];

  const ads: Advertisement[] = [
    {
      id: 'ad-1',
      sponsorName: 'Linear Labs',
      logo: 'https://picsum.photos/seed/linear/80/80',
      text: 'Re-engineer your development tracker. Lightning fast tasks, keyboard shortcuts, robust visual cycles. Plan less, build more.',
      mediaUrl: 'https://picsum.photos/seed/linearad/600/350',
      linkUrl: 'https://linear.app',
      clicks: 341,
      impressions: 4890,
      budget: 500,
      createdAt: '2026-06-01T12:00:00Z'
    },
    {
      id: 'ad-2',
      sponsorName: 'Vercel Ship',
      logo: 'https://picsum.photos/seed/vercel/80/80',
      text: 'Push to git. Instant global deployments. Edge functions responsive in milliseconds. Start building free today.',
      mediaUrl: 'https://picsum.photos/seed/vercelad/600/350',
      linkUrl: 'https://vercel.com',
      clicks: 582,
      impressions: 9120,
      budget: 1200,
      createdAt: '2026-06-02T12:00:00Z'
    }
  ];

  return { users, posts, comments, stories, messages, chatRooms, notifications, groups, reports, ads };
};

// Database state accessor
class DbEngine {
  private schema: Schema | null = null;

  constructor() {
    this.init();
  }

  private init() {
    try {
      if (fs.existsSync(DB_FILE_PATH)) {
        const fileContent = fs.readFileSync(DB_FILE_PATH, 'utf-8');
        this.schema = JSON.parse(fileContent);
      } else {
        const directory = path.dirname(DB_FILE_PATH);
        if (!fs.existsSync(directory)) {
          fs.mkdirSync(directory, { recursive: true });
        }
        this.schema = generateInitialSeed();
        this.save();
      }
    } catch (e) {
      console.error('Error initializing db file:', e);
      this.schema = generateInitialSeed();
    }
  }

  public save() {
    if (!this.schema) return;
    try {
      fs.writeFileSync(DB_FILE_PATH, JSON.stringify(this.schema, null, 2), 'utf-8');
    } catch (e) {
      console.error('Error saving database:', e);
    }
  }

  public get(): Schema {
    if (!this.schema) {
      this.init();
    }
    return this.schema!;
  }
}

// Instantiate database engine
const dbEngine = new DbEngine();

export const getDb = () => dbEngine.get();
export const saveDb = () => dbEngine.save();
