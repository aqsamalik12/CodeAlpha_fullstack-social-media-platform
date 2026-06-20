'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Compass, Users, MessageSquare, Bell, BarChart3, Settings, ShieldAlert,
  LogOut, Plus, Share2, Heart, MessageCircle, Bookmark, Flame, Sparkles,
  MapPin, Globe, Award, Calendar, ChevronRight, Send, Image as ImageIcon,
  CheckCircle2, AlertTriangle, Play, HelpCircle, ArrowUpRight, TrendingUp, X
} from 'lucide-react';

interface DashboardProps {
  user: any;
  onLogout: () => void;
}

export default function Dashboard({ user, onLogout }: DashboardProps) {
  // Session Configuration
  const [activeUser, setActiveUser] = useState<any>(user);
  const [activeTab, setActiveTab] = useState<'feed' | 'groups' | 'chat' | 'analytics' | 'admin' | 'profile' | 'settings'>('feed');
  const [feedFilter, setFeedFilter] = useState<'global' | 'following' | 'trending' | 'latest' | 'bookmarks'>('global');
  
  // App State Data
  const [posts, setPosts] = useState<any[]>([]);
  const [stories, setStories] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [ads, setAds] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);

  // Search Engine
  const [searchQuery, setSearchQuery] = useState('');
  
  // UI states
  const [loading, setLoading] = useState(false);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const [activeStory, setActiveStory] = useState<any | null>(null);
  const [storyProg, setStoryProg] = useState(0);
  const storyIntervalRef = useRef<any>(null);

  // New Post Submission Form
  const [newPostText, setNewPostText] = useState('');
  const [newPostType, setNewPostType] = useState<'text' | 'image' | 'poll' | 'gif'>('text');
  const [newPostMedia, setNewPostMedia] = useState('');
  const [pollChoices, setPollChoices] = useState<string[]>(['', '']);
  const [scheduleDate, setScheduleDate] = useState('');
  const [isDraft, setIsDraft] = useState(false);
  const [postSubmitting, setPostSubmitting] = useState(false);
  const [postError, setPostError] = useState('');

  // Active Direct Chat state
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);

  // Comments State per post
  const [postComments, setPostComments] = useState<{ [postId: string]: any[] }>({});
  const [commentInputs, setCommentInputs] = useState<{ [postId: string]: string }>({});

  // Story Creation State
  const [storyMedia, setStoryMedia] = useState('');
  const [storyUploading, setStoryUploading] = useState(false);
  const [showStoryCreator, setShowStoryCreator] = useState(false);

  // Groups Creation State
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [submittingGroup, setSubmittingGroup] = useState(false);

  // Ads Submission Form
  const [adSponsor, setAdSponsor] = useState('');
  const [adText, setAdText] = useState('');
  const [adLink, setAdLink] = useState('');
  const [adMedia, setAdMedia] = useState('');
  const [adBudget, setAdBudget] = useState('200');

  // Load overall datasets
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      // Fetch Posts
      const postRes = await fetch(`/api/posts?feed=${feedFilter}&userId=${activeUser.id}`);
      const postData = await postRes.json();
      if (postData.success) setPosts(postData.posts);

      // Fetch Stories
      const storyRes = await fetch('/api/stories');
      const storyData = await storyRes.json();
      if (storyData.success) setStories(storyData.stories);

      // Fetch Groups
      const groupRes = await fetch('/api/groups');
      const groupData = await groupRes.json();
      if (groupData.success) setGroups(groupData.groups);

      // Fetch ChatRooms
      const roomRes = await fetch(`/api/chat?userId=${activeUser.id}`);
      const roomData = await roomRes.json();
      if (roomData.success) setRooms(roomData.rooms);

      // Fetch Notifications
      const notifRes = await fetch(`/api/notifications?userId=${activeUser.id}`);
      const notifData = await notifRes.json();
      if (notifData.success) setNotifications(notifData.notifications);

      // If Admin, also retrieve administration reports and analytic users
      if (activeUser.role === 'admin') {
        const adminRes = await fetch(`/api/reports?role=admin`);
        const adminData = await adminRes.json();
        if (adminData.success) {
          setReports(adminData.reports);
          setAds(adminData.ads);
          setUsers(adminData.users);
        }
      }
    } catch (e) {
      console.error('Core workspace fetch error:', e);
    } finally {
      setLoading(false);
    }
  }, [feedFilter, activeUser.id, activeUser.role]);

  // Poll intervals to simulate real time notifications & chat increments safely
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData();
    }, 0);
    const interval = setInterval(() => {
      // Quiet background check of latest messages & notifications activity
      fetch(`/api/notifications?userId=${activeUser.id}`)
        .then(res => res.json())
        .then(data => {
          if (data.success) setNotifications(data.notifications);
        });

      if (activeTab === 'chat' && activeRoomId) {
        fetch(`/api/chat?userId=${activeUser.id}&roomId=${activeRoomId}`)
          .then(res => res.json())
          .then(data => {
            if (data.success) setChatMessages(data.messages);
          });
      }
    }, 6000);

    return () => {
      clearInterval(interval);
      clearTimeout(timer);
    };
  }, [activeTab, feedFilter, activeRoomId, activeUser.id, fetchData]);

  // Handle post double click like burst effect
  const [popHeartPostId, setPopHeartPostId] = useState<string | null>(null);
  const handlePostDoubleClick = async (postId: string) => {
    setPopHeartPostId(postId);
    await handlePostReaction(postId, 'like');
    setTimeout(() => setPopHeartPostId(null), 850);
  };

  // Post Reactions dispatcher
  const handlePostReaction = async (postId: string, type: 'like' | 'love' | 'haha' | 'wow' | 'sad' | 'angry') => {
    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'react', postId, userId: activeUser.id, reactionType: type })
      });
      const data = await res.json();
      if (data.success) {
        setPosts(prev => prev.map(p => p.id === postId ? { ...p, reactions: data.reactions } : p));
      }
    } catch (e) {
      console.error('Reaction error:', e);
    }
  };

  // Save/Bookmark toggle
  const handleBookmarkToggle = async (postId: string) => {
    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'bookmark', postId, userId: activeUser.id })
      });
      const data = await res.json();
      if (data.success) {
        setPosts(prev => prev.map(p => p.id === postId ? { 
          ...p, 
          saves: data.isBookmarked ? [...(p.saves || []), activeUser.id] : (p.saves || []).filter((id: string) => id !== activeUser.id) 
        } : p));
      }
    } catch (e) {
      console.error('Bookmark error:', e);
    }
  };

  // Pin Post
  const handlePinPost = async (postId: string) => {
    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'pin', postId, userId: activeUser.id })
      });
      const data = await res.json();
      if (data.success) {
        setPosts(prev => prev.map(p => {
          if (p.id === postId) return { ...p, isPinned: data.isPinned };
          if (p.userId === activeUser.id) return { ...p, isPinned: false };
          return p;
        }));
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Repost
  const handleRepost = async (postId: string) => {
    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'repost', postId, userId: activeUser.id })
      });
      const data = await res.json();
      if (data.success) {
        setPosts(prev => [data.post, ...prev]);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Delete Post
  const handleDeletePost = async (postId: string) => {
    if (!confirm('Are you absolutely sure you want to delete this post?')) return;
    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', postId, userId: activeUser.id })
      });
      const data = await res.json();
      if (data.success) {
        setPosts(prev => prev.filter(p => p.id !== postId));
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Create post submission handler
  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPostText.trim()) return;

    setPostSubmitting(true);
    setPostError('');

    try {
      const prepOptions = newPostType === 'poll' ? pollChoices.filter(x => x.trim()) : undefined;
      const mediaUrls = newPostMedia.trim() ? [newPostMedia.trim()] : [];

      const payload = {
        action: 'create',
        userId: activeUser.id,
        content: newPostText,
        type: newPostType,
        mediaUrls,
        pollOptions: prepOptions,
        scheduleDate: scheduleDate || undefined,
        status: isDraft ? 'draft' : 'published'
      };

      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        setPostError(data.error || 'Publish failed.');
      } else {
        // Success
        setNewPostText('');
        setNewPostMedia('');
        setPollChoices(['', '']);
        setScheduleDate('');
        setIsDraft(false);
        setNewPostType('text');
        
        // Refresh Feed
        setPosts(prev => [data.post, ...prev]);
      }
    } catch (err: any) {
      setPostError(err.message || 'Error occurred.');
    } finally {
      setPostSubmitting(false);
    }
  };

  // Handle Poll Vote
  const handlePollVote = async (postId: string, optionId: string) => {
    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'vote', postId, optionId, userId: activeUser.id })
      });
      const data = await res.json();
      if (data.success) {
        setPosts(prev => prev.map(p => p.id === postId ? { ...p, pollOptions: data.pollOptions } : p));
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Load and Toggle Comments View
  const toggleComments = async (postId: string) => {
    if (postComments[postId]) {
      // already loaded, toggle off
      const updated = { ...postComments };
      delete updated[postId];
      setPostComments(updated);
      return;
    }

    try {
      const res = await fetch(`/api/comments?postId=${postId}`);
      const data = await res.json();
      if (data.success) {
        setPostComments(prev => ({ ...prev, [postId]: data.comments }));
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Add Comment Submission
  const handleAddComment = async (postId: string, parentCommentId?: string) => {
    const text = commentInputs[postId]?.trim();
    if (!text) return;

    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          postId,
          userId: activeUser.id,
          content: text,
          parentId: parentCommentId
        })
      });
      const data = await res.json();
      if (data.success) {
        setCommentInputs(prev => ({ ...prev, [postId]: '' }));
        // Refresh comments list
        setPostComments(prev => ({
          ...prev,
          [postId]: [...(prev[postId] || []), data.comment]
        }));
        // Update commentsCount on specific post
        setPosts(prev => prev.map(p => p.id === postId ? { ...p, commentsCount: (p.commentsCount || 0) + 1 } : p));
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Like a comment
  const handleLikeComment = async (postId: string, commentId: string) => {
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'like', commentId, userId: activeUser.id })
      });
      const data = await res.json();
      if (data.success) {
        setPostComments(prev => ({
          ...prev,
          [postId]: prev[postId].map(c => c.id === commentId ? { ...c, likes: data.likes } : c)
        }));
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Chat - Join or Load Chat Room
  const handleSelectRoom = async (roomId: string) => {
    try {
      setActiveRoomId(roomId);
      const res = await fetch(`/api/chat?userId=${activeUser.id}&roomId=${roomId}`);
      const data = await res.json();
      if (data.success) {
        setChatMessages(data.messages);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Send Direct Chat Message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !activeRoomId) return;

    setSendingMessage(true);
    const contentToSend = chatInput;
    setChatInput('');

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'send-message',
          chatRoomId: activeRoomId,
          senderId: activeUser.id,
          content: contentToSend
        })
      });
      const data = await res.json();
      if (data.success) {
        setChatMessages(prev => [...prev, data.message]);
        // Also trigger background poll delay to allow AI character simulation loop
        setTimeout(async () => {
          const checkRes = await fetch(`/api/chat?userId=${activeUser.id}&roomId=${activeRoomId}`);
          const checkData = await checkRes.json();
          if (checkData.success) setChatMessages(checkData.messages);
        }, 1600);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSendingMessage(false);
    }
  };

  // Initialize a Direct Message Conversation with mock user
  const handleStartDirectMessage = async (targetUserId: string) => {
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create-room',
          user1: activeUser.id,
          user2: targetUserId,
          type: 'direct'
        })
      });
      const data = await res.json();
      if (data.success) {
        setRooms(prev => {
          if (prev.some(r => r.id === data.room.id)) return prev;
          return [data.room, ...prev];
        });
        setActiveTab('chat');
        handleSelectRoom(data.room.id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Stories Watch Popover Carousel Flow
  const launchStoryWatcher = (story: any) => {
    setActiveStory(story);
    setStoryProg(0);
    // Track story view on backend
    fetch('/api/stories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'view', storyId: story.id, userId: activeUser.id })
    });

    if (storyIntervalRef.current) clearInterval(storyIntervalRef.current);
    storyIntervalRef.current = setInterval(() => {
      setStoryProg(p => {
        if (p >= 100) {
          clearInterval(storyIntervalRef.current);
          setActiveStory(null);
          return 0;
        }
        return p + 4;
      });
    }, 150);
  };

  const handleStoryReaction = async (storyId: string, rxSymbol: string) => {
    try {
      await fetch('/api/stories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'react', storyId, reactionType: rxSymbol })
      });
      // Increment local visual reaction state
      setActiveStory((prev: any) => {
        if (!prev) return prev;
        const exists = prev.reactions.find((r: any) => r.type === rxSymbol);
        const updatedRx = exists 
          ? prev.reactions.map((r: any) => r.type === rxSymbol ? { ...r, count: r.count + 1 } : r)
          : [...prev.reactions, { type: rxSymbol, count: 1 }];
        return { ...prev, reactions: updatedRx };
      });
    } catch (e) {
      console.error(e);
    }
  };

  // Create/Upload Story Component
  const handleCreateStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storyMedia.trim()) return;
    setStoryUploading(true);

    try {
      const res = await fetch('/api/stories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          userId: activeUser.id,
          mediaUrl: storyMedia.trim(),
          type: 'image'
        })
      });
      const data = await res.json();
      if (data.success) {
        setStories(prev => [data.story, ...prev]);
        setStoryMedia('');
        setShowStoryCreator(false);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setStoryUploading(false);
    }
  };

  // Group - Join/Leave Toggle
  const handleToggleJoinGroup = async (groupId: string) => {
    try {
      const res = await fetch('/api/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle-join', groupId, userId: activeUser.id })
      });
      const data = await res.json();
      if (data.success) {
        setGroups(prev => prev.map(g => g.id === groupId ? { ...g, members: data.members } : g));
      } else if (data.error) {
        alert(data.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Create Group workspace
  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim() || !groupDesc.trim()) return;
    setSubmittingGroup(true);

    try {
      const res = await fetch('/api/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          userId: activeUser.id,
          name: groupName,
          description: groupDesc
        })
      });
      const data = await res.json();
      if (data.success) {
        setGroups(prev => [...prev, data.group]);
        setGroupName('');
        setGroupDesc('');
        setActiveTab('groups');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSubmittingGroup(false);
    }
  };

  // Notifications mark all read
  const handleMarkNotificationsAllRead = async () => {
    try {
      await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'mark-all-read', userId: activeUser.id })
      });
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (e) {
      console.error(e);
    }
  };

  // Report Inappropriate content
  const handleReportPost = async (postId: string, reason: string) => {
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'submit-report',
          reporterId: activeUser.id,
          entityType: 'post',
          entityId: postId,
          reason
        })
      });
      const data = await res.json();
      if (data.success) {
        alert('Post flagged and reported. Workspace admin team is notified.');
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Admin: Resolve report queue
  const handleResolveReport = async (reportId: string, statusType: 'resolved' | 'banned') => {
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'resolve-report',
          reportId,
          status: statusType,
          actorId: activeUser.id
        })
      });
      const data = await res.json();
      if (data.success) {
        setReports(prev => prev.map(r => r.id === reportId ? { ...r, status: statusType } : r));
        fetchData(); // reload datasets to reflect ban deletions if applicable
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Admin: Toggle Target user active / suspend / ban
  const handleAdminToggleUserStatus = async (targetUserId: string, newStatus: string) => {
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'admin-toggle-status',
          adminId: activeUser.id,
          targetUserId,
          newStatus
        })
      });
      const data = await res.json();
      if (data.success) {
        setUsers(prev => prev.map(u => u.id === targetUserId ? { ...u, status: newStatus } : u));
        alert(`User status is now: ${newStatus.toUpperCase()}`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Track Sponsored Advertisement Clicks
  const handleAdClick = async (adId: string) => {
    try {
      await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'track-ad-click', adId })
      });
    } catch (e) {
      console.error(e);
    }
  };

  // Admin Publish Ad
  const handlePublishAd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adSponsor || !adText || !adLink) return;

    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create-ad',
          adminId: activeUser.id,
          sponsorName: adSponsor,
          text: adText,
          mediaUrl: adMedia || 'https://picsum.photos/seed/sponsor/600/350',
          linkUrl: adLink,
          budget: adBudget
        })
      });
      const data = await res.json();
      if (data.success) {
        setAds(prev => [...prev, data.ad]);
        setAdSponsor('');
        setAdText('');
        setAdLink('');
        setAdMedia('');
        alert('Sponsored Ad Workspace asset uploaded successfully!');
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Profile Edit Submission
  const [profileEditForm, setProfileEditForm] = useState({
    name: activeUser.name,
    bio: activeUser.bio || '',
    website: activeUser.website || '',
    location: activeUser.location || '',
    avatar: activeUser.avatar || '',
    coverPhoto: activeUser.coverPhoto || '',
    skills: activeUser.skills?.join(', ') || ''
  });

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const parsedSkills = profileEditForm.skills.split(',').map((s: string) => s.trim()).filter((s: string) => s);
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update',
          userId: activeUser.id,
          name: profileEditForm.name,
          bio: profileEditForm.bio,
          website: profileEditForm.website,
          location: profileEditForm.location,
          avatar: profileEditForm.avatar,
          coverPhoto: profileEditForm.coverPhoto,
          skills: parsedSkills
        })
      });
      const data = await res.json();
      if (data.success) {
        setActiveUser(data.user);
        localStorage.setItem('workspace_user', JSON.stringify(data.user));
        alert('Workspace secure credentials saved!');
        setActiveTab('profile');
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Follow/Unfollow dispatcher
  const handleToggleFollow = async (targetId: string) => {
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle-follow', userId: activeUser.id, targetId })
      });
      const data = await res.json();
      if (data.success) {
        setActiveUser(data.user);
        localStorage.setItem('workspace_user', JSON.stringify(data.user));
        // refresh profile pages
        fetchData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Search filter implementation
  const filteredPosts = posts.filter(post => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase().trim();
    return (
      post.content.toLowerCase().includes(query) ||
      post.authorName.toLowerCase().includes(query) ||
      post.authorUsername.toLowerCase().includes(query) ||
      post.hashtags?.some((h: string) => h.toLowerCase().includes(query))
    );
  });

  const filteredGroups = groups.filter(g => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase().trim();
    return g.name.toLowerCase().includes(query) || g.description.toLowerCase().includes(query);
  });

  const safeAvatar = (url: string) => url || 'https://picsum.photos/seed/userplaceholder/150/150';

  return (
    <div className="min-h-screen bg-[#07070a] text-slate-100 flex flex-col justify-between overflow-x-hidden relative">
      {/* Dynamic Background Glow circles */}
      <div className="absolute top-[-100px] left-[-100px] w-[500px] h-[500px] bg-purple-900/5 rounded-full blur-[120px] pointer-events-none animate-glow-purple" />
      <div className="absolute bottom-[200px] right-[-100px] w-[400px] h-[400px] bg-blue-900/5 rounded-full blur-[120px] pointer-events-none animate-glow-blue" />

      {/* Primary Workspace Top Bar Nav */}
      <header className="relative z-20 bg-[#0d0d12]/95 border-b border-slate-800/80 backdrop-blur-md px-4 py-3.5 flex items-center justify-between shadow-sm sticky top-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded bg-gradient-to-tr from-violet-600 to-indigo-500 flex items-center justify-center">
            <Compass className="w-4.5 h-4.5 text-white animate-spin-slow" />
          </div>
          <div className="hidden sm:block text-left">
            <span className="font-sans font-extrabold text-[#ffffff] tracking-tight text-base leading-none block">WORKSPACE</span>
            <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-violet-400 block font-semibold">Active Node</span>
          </div>
        </div>

        {/* Universal Hub Wide search Input */}
        <div className="flex-1 max-w-md mx-6 relative">
          <input 
            type="text" 
            placeholder="Search platform index... posts, hashtags, creators..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#111116] border border-slate-800 rounded-lg py-1.5 pl-3.5 pr-8 text-xs text-slate-200 focus:outline-none focus:border-violet-500 hover:border-slate-800 transition-all placeholder:text-slate-500 font-sans"
          />
          <Compass className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* Global Action items */}
        <div className="flex items-center gap-3">
          {/* Notifications bell */}
          <div className="relative">
            <button 
              onClick={() => {
                setShowNotificationsModal(!showNotificationsModal);
                if (!showNotificationsModal) handleMarkNotificationsAllRead();
              }}
              className="p-2 rounded-lg bg-[#14141a] border border-slate-800/80 hover:border-slate-700 hover:text-white transition-all text-slate-400 relative active:scale-95 cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {notifications.some(n => !n.isRead) && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-4 ring-[#0d0d12]" />
              )}
            </button>

            {/* Notifications Dropdown Tray overlay */}
            <AnimatePresence>
              {showNotificationsModal && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute right-0 mt-2.5 w-80 rounded-xl bg-[#0f0f15] border border-slate-800/90 shadow-2xl p-4 z-50 flex flex-col gap-3 text-left"
                >
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-xs font-bold text-white tracking-tight">Activity Log</span>
                    <span className="text-xxs font-mono text-slate-500 uppercase">{notifications.length} alerts</span>
                  </div>
                  <div className="max-h-60 overflow-y-auto space-y-2">
                    {notifications.length === 0 ? (
                      <p className="text-xxs text-slate-500 font-mono text-center py-6">No notifications on this terminal key.</p>
                    ) : (
                      notifications.map(n => (
                        <div key={n.id} className="flex gap-2.5 p-2 rounded bg-slate-900/40 text-left items-start text-xs border border-transparent hover:border-slate-800/60 transition-all">
                          <img src={safeAvatar(n.actorAvatar)} alt="" className="w-7 h-7 rounded-full border border-slate-800 object-cover mt-0.5" />
                          <div className="flex-1">
                            <span className="font-semibold text-slate-200 block text-xs leading-tight">{n.actorName}</span>
                            <p className="text-slate-400 font-sans text-xxs mt-0.5 leading-normal">{n.message}</p>
                            <span className="text-[9px] font-mono text-slate-500 block mt-1">{new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* User badge preview */}
          <div onClick={() => setActiveTab('profile')} className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#14141a]/90 hover:bg-[#1c1c24] border border-slate-800/80 transition-all cursor-pointer active:scale-95">
            <img src={safeAvatar(activeUser.avatar)} alt="" className="w-6.5 h-6.5 rounded-full border border-slate-800 object-cover" />
            <div className="hidden md:block text-left">
              <span className="text-xs font-bold text-slate-200 block leading-none">{activeUser.name}</span>
              <span className="text-[9px] font-mono text-slate-400 tracking-wider">@{activeUser.username}</span>
            </div>
          </div>

          {/* Logout Action */}
          <button 
            onClick={onLogout}
            className="p-2 rounded-lg bg-red-950/20 border border-red-900/30 hover:bg-red-900/30 hover:text-red-300 transition-all text-red-400 cursor-pointer"
            title="Disconnect Terminal Console"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Container Workspace layout */}
      <div className="flex-1 w-full max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 relative z-10">
        
        {/* Left column sidebar directory */}
        <aside className="lg:col-span-3 flex flex-col gap-5 text-left">
          
          {/* Quick Profile Widget Card */}
          <div className="rounded-xl border border-slate-800/80 bg-[#0d0d12]/90 backdrop-blur-md p-4 relative overflow-hidden shadow-sm flex flex-col gap-3">
            <div className="h-14 w-full absolute top-0 left-0 bg-cover bg-center opacity-40" style={{ backgroundImage: `url(${activeUser.coverPhoto || 'https://picsum.photos/seed/defaultcover/400/100'})` }} />
            
            <div className="relative pt-6 flex flex-col items-center gap-2">
              <img src={safeAvatar(activeUser.avatar)} alt="" className="w-16 h-16 rounded-full border-2 border-indigo-500 object-cover shadow-md bg-slate-950" />
              <div className="text-center">
                <h3 className="text-sm font-bold text-white tracking-tight flex items-center justify-center gap-1">
                  {activeUser.name}
                  {activeUser.isVerified && <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 fill-blue-400/10" />}
                </h3>
                <span className="text-xxs font-mono text-indigo-400 tracking-wider">@{activeUser.username}</span>
              </div>
            </div>

            <p className="text-xxs text-slate-400 text-center line-clamp-2 leading-relaxed font-sans">{activeUser.bio}</p>

            <div className="grid grid-cols-3 gap-2 border-t border-slate-800/70 pt-3 text-center">
              <div>
                <span className="block text-xs font-bold font-mono text-white">{activeUser.following?.length || 0}</span>
                <span className="text-[9px] uppercase tracking-wider text-slate-500 font-mono font-medium">Following</span>
              </div>
              <div>
                <span className="block text-xs font-bold font-mono text-white">{activeUser.followers?.length || 0}</span>
                <span className="text-[9px] uppercase tracking-wider text-slate-500 font-mono font-medium">Followers</span>
              </div>
              <div>
                <span className="block text-xs font-bold font-mono text-violet-400">{activeUser.profileViews || 0}</span>
                <span className="text-[9px] uppercase tracking-wider text-slate-500 font-mono font-medium">Views</span>
              </div>
            </div>
          </div>

          {/* Directory Navigation menu */}
          <nav className="rounded-xl border border-slate-800/80 bg-[#0d0d12]/90 backdrop-blur-md p-2.5 shadow-sm flex flex-col gap-1">
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-slate-500 pl-3.5 pt-1.5 pb-1 block font-semibold border-b border-slate-800/30 mb-1">Navigation Directory</span>
            
            <button 
              onClick={() => { setActiveTab('feed'); setFeedFilter('global'); }}
              className={`flex items-center justify-between px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer transition-all ${activeTab === 'feed' ? 'bg-gradient-to-r from-violet-600/20 to-indigo-600/10 text-white border-l-2 border-indigo-500' : 'text-slate-400 hover:text-slate-100'}`}
            >
              <div className="flex items-center gap-2.5">
                <Compass className="w-4 h-4" />
                <span>Primary Social Feed</span>
              </div>
              <span className="text-[10px] font-mono font-bold text-slate-500 bg-slate-900 px-1.5 rounded uppercase tracking-wider scale-90">Live</span>
            </button>

            <button 
              onClick={() => setActiveTab('groups')}
              className={`flex items-center justify-between px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer transition-all ${activeTab === 'groups' ? 'bg-gradient-to-r from-violet-600/20 to-indigo-600/10 text-white border-l-2 border-indigo-500' : 'text-slate-400 hover:text-slate-100'}`}
            >
              <div className="flex items-center gap-2.5">
                <Users className="w-4 h-4" />
                <span>Group Workspaces</span>
              </div>
              <span className="text-[10px] font-mono text-slate-500 bg-slate-900 px-1.5 rounded">{groups.length}</span>
            </button>

            <button 
              onClick={() => { setActiveTab('chat'); if (rooms.length > 0 && !activeRoomId) handleSelectRoom(rooms[0].id); }}
              className={`flex items-center justify-between px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer transition-all ${activeTab === 'chat' ? 'bg-gradient-to-r from-violet-600/20 to-indigo-600/10 text-white border-l-2 border-indigo-500' : 'text-slate-400 hover:text-slate-100'}`}
            >
              <div className="flex items-center gap-2.5">
                <MessageSquare className="w-4 h-4" />
                <span>Direct & Group Chat</span>
              </div>
              <span className="text-[10px] font-mono text-rose-400 bg-rose-950/20 border border-rose-900/30 px-1.5 rounded font-bold">Active</span>
            </button>

            <button 
              onClick={() => setActiveTab('analytics')}
              className={`flex items-center justify-between px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer transition-all ${activeTab === 'analytics' ? 'bg-gradient-to-r from-violet-600/20 to-indigo-600/10 text-white border-l-2 border-indigo-500' : 'text-slate-400 hover:text-slate-100'}`}
            >
              <div className="flex items-center gap-2.5">
                <BarChart3 className="w-4 h-4" />
                <span>Analytics Dashboard</span>
              </div>
              <span className="text-[10px] font-mono text-cyan-400 bg-slate-900 px-1.5 rounded">Chart</span>
            </button>

            <button 
              onClick={() => setActiveTab('profile')}
              className={`flex items-center justify-between px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer transition-all ${activeTab === 'profile' ? 'bg-gradient-to-r from-violet-600/20 to-indigo-600/10 text-white border-l-2 border-indigo-500' : 'text-slate-400 hover:text-slate-100'}`}
            >
              <div className="flex items-center gap-2.5">
                <Award className="w-4 h-4" />
                <span>My Profile Node</span>
              </div>
              <span className="text-[9px] font-mono text-slate-500 uppercase">Verify</span>
            </button>

            <button 
              onClick={() => setActiveTab('settings')}
              className={`flex items-center justify-between px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer transition-all ${activeTab === 'settings' ? 'bg-gradient-to-r from-violet-600/20 to-indigo-600/10 text-white border-l-2 border-indigo-500' : 'text-slate-400 hover:text-slate-100'}`}
            >
              <div className="flex items-center gap-2.5">
                <Settings className="w-4 h-4" />
                <span>Terminal Preferences</span>
              </div>
            </button>

            {activeUser.role === 'admin' && (
              <button 
                onClick={() => setActiveTab('admin')}
                className={`flex items-center justify-between px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer transition-all border border-rose-900/45 ${activeTab === 'admin' ? 'bg-rose-950/20 text-rose-200 border-l-2 border-rose-500' : 'text-rose-450 hover:text-rose-100 bg-rose-950/5'}`}
              >
                <div className="flex items-center gap-2.5 text-rose-400">
                  <ShieldAlert className="w-4 h-4" />
                  <span className="font-bold">Admin Panel Moderation</span>
                </div>
                {reports.some(r => r.status === 'pending') && (
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                )}
              </button>
            )}
          </nav>

          {/* Quick Stats sidebar footer (Anti-AI-Slop Clean, human labels) */}
          <div className="rounded-xl border border-slate-800/40 bg-slate-950/60 p-3.5 text-slate-500">
            <span className="text-[9px] font-mono uppercase tracking-wider block font-bold text-slate-400">Platform Specifications:</span>
            <div className="grid grid-cols-2 gap-2 pt-2 text-[10px] font-mono">
              <div>DB Engine: <span className="text-slate-300">File JSON</span></div>
              <div>AI Layer: <span className="text-slate-300">Enterprise AI</span></div>
              <div>Socket: <span className="text-slate-300">Sim. Immediate</span></div>
              <div>Mode: <span className="text-slate-300">Standalone</span></div>
            </div>
          </div>
        </aside>

        {/* Center/Main Dynamic Layout Area (Handles Tab selections) */}
        <section className="lg:col-span-9 flex flex-col gap-6">

          {/* RENDERING ACTIVE TAB: FEED */}
          {activeTab === 'feed' && (
            <>
              {/* Instagram-style circular Stories Tray */}
              <div className="flex flex-col gap-2 shadow-sm rounded-xl border border-slate-800/80 bg-[#0d0d12]/80 backdrop-blur-md p-4 mb-1">
                <div className="flex items-center justify-between pb-1.5 border-b border-slate-800/35">
                  <span className="text-xs font-bold text-slate-200 tracking-tight flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-yellow-400" />
                    Interactive Highlight Stories
                  </span>
                  <button 
                    onClick={() => setShowStoryCreator(!showStoryCreator)}
                    className="text-xxs font-semibold bg-violet-600/10 text-violet-400 px-2.5 py-1 rounded hover:bg-violet-600/20 border border-violet-500/20 active:scale-95 transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    Publish Story
                  </button>
                </div>

                {showStoryCreator && (
                  <motion.form 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="py-3 px-1 border-b border-slate-800 space-y-3"
                    onSubmit={handleCreateStory}
                  >
                    <div className="space-y-1">
                      <label className="text-xxs font-mono uppercase text-slate-400">Story Landscape/Portrait Image URL:</label>
                      <input 
                        type="text" 
                        required
                        placeholder="e.g. https://picsum.photos/seed/mystory/1080/1920" 
                        value={storyMedia}
                        onChange={(e) => setStoryMedia(e.target.value)}
                        className="w-full bg-slate-950/80 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-violet-500"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button 
                        type="button" 
                        onClick={() => setShowStoryCreator(false)}
                        className="text-xxs text-slate-400 py-1 px-2.5"
                      >
                        Cancel
                      </button>
                      <button 
                        type="submit" 
                        disabled={storyUploading}
                        className="text-xxs bg-violet-600 text-white font-medium py-1 px-3 rounded hover:bg-violet-500 active:scale-95 transition-all"
                      >
                        {storyUploading ? 'Uploading...' : 'Publish Story'}
                      </button>
                    </div>
                  </motion.form>
                )}

                <div className="flex gap-4 overflow-x-auto py-2 px-1 scrollbar-thin">
                  {/* Self Add Story trigger bubble */}
                  <div className="flex flex-col items-center gap-1.5 select-none relative shrink-0">
                    <button 
                      onClick={() => setShowStoryCreator(true)}
                      className="w-13 h-13 rounded-full border border-dashed border-slate-700 hover:border-violet-500 flex items-center justify-center text-slate-400 hover:text-white transition-all bg-[#14141a]/60 active:scale-95 cursor-pointer"
                    >
                      <Plus className="w-5 h-5" />
                    </button>
                    <span className="text-[10px] text-slate-400 font-sans">Add Story</span>
                  </div>

                  {/* Rendered active highlights bubble */}
                  {stories.map(story => (
                    <div 
                      key={story.id} 
                      onClick={() => launchStoryWatcher(story)}
                      className="flex flex-col items-center gap-1.5 select-none shrink-0 cursor-pointer group active:scale-95 transition-all"
                    >
                      <div className="w-13 h-13 rounded-full p-[2px] bg-gradient-to-tr from-yellow-400 via-rose-500 to-purple-600 shadow-sm group-hover:scale-105 transition-all">
                        <img 
                          src={safeAvatar(story.authorAvatar)} 
                          alt="" 
                          className="w-full h-full rounded-full border-2 border-[#0d0d12] object-cover" 
                        />
                      </div>
                      <span className="text-[10px] text-slate-300 group-hover:text-white font-sans max-w-[65px] truncate">{story.authorName}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Advanced Feed Navigation tabs row */}
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-2 flex-wrap gap-2">
                <div className="flex items-center gap-1 pt-1">
                  <button 
                    onClick={() => { setFeedFilter('global'); }}
                    className={`text-xs font-mono px-3 py-1.5 rounded-lg border tracking-tight cursor-pointer transition-all ${feedFilter === 'global' ? 'bg-white text-[#07070a] border-white font-bold shadow-md shadow-white/5' : 'text-slate-400 border-slate-800 hover:text-slate-100 bg-[#0d0d12]/50'}`}
                  >
                    Global
                  </button>
                  <button 
                    onClick={() => { setFeedFilter('following'); }}
                    className={`text-xs font-mono px-3 py-1.5 rounded-lg border tracking-tight cursor-pointer transition-all ${feedFilter === 'following' ? 'bg-white text-[#07070a] border-white font-bold' : 'text-slate-400 border-slate-800 hover:text-slate-100 bg-[#0d0d12]/50'}`}
                  >
                    Following Feed
                  </button>
                  <button 
                    onClick={() => { setFeedFilter('trending'); }}
                    className={`text-xs font-mono px-3 py-1.5 rounded-lg border tracking-tight cursor-pointer transition-all ${feedFilter === 'trending' ? 'bg-white text-[#07070a] border-white font-bold' : 'text-slate-400 border-slate-800 hover:text-slate-100 bg-[#0d0d12]/50'}`}
                  >
                    Trending algorithm
                  </button>
                  <button 
                    onClick={() => { setFeedFilter('latest'); }}
                    className={`text-xs font-mono px-3 py-1.5 rounded-lg border tracking-tight cursor-pointer transition-all ${feedFilter === 'latest' ? 'bg-white text-[#07070a] border-white font-bold' : 'text-slate-400 border-slate-800 hover:text-slate-100 bg-[#0d0d12]/50'}`}
                  >
                    Latest Releases
                  </button>
                  <button 
                    onClick={() => { setFeedFilter('bookmarks'); }}
                    className={`text-xs font-mono px-3 py-1.5 rounded-lg border tracking-tight cursor-pointer transition-all ${feedFilter === 'bookmarks' ? 'bg-white text-[#07070a] border-white font-bold' : 'text-slate-400 border-slate-800 hover:text-slate-100 bg-[#0d0d12]/50'}`}
                  >
                    Bookmarks
                  </button>
                </div>

                <div className="text-xxs font-mono uppercase text-slate-500 font-semibold pt-1">
                  Indexed Stream: <span className="text-violet-400 font-bold">{filteredPosts.length} matches</span>
                </div>
              </div>

              {/* Post Publisher Deck */}
              <div className="rounded-xl border border-slate-800/80 bg-[#0d0d12]/90 backdrop-blur-md p-4 shadow-sm flex flex-col gap-4 text-left">
                <div className="flex items-center gap-3">
                  <img src={safeAvatar(activeUser.avatar)} alt="" className="w-10 h-10 rounded-full border border-slate-800 object-cover bg-slate-900" />
                  <div className="flex-1">
                    <span className="text-xs font-bold text-slate-200">Broadcast your thoughts...</span>
                    <span className="text-[10px] text-slate-400 block font-normal leading-relaxed">Select content template widgets: text, images, schedules, polls</span>
                  </div>
                </div>

                {postError && (
                  <div className="text-xxs p-2 rounded bg-amber-500/10 border border-amber-500/20 text-amber-300 font-mono flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>AI Moderation Notification: {postError}</span>
                  </div>
                )}

                <form onSubmit={handleCreatePost} className="space-y-4">
                  <div>
                    <textarea 
                      required
                      placeholder="Start writing startup milestones... use hashtags to group indexing instantly #saas #growth!" 
                      rows={3}
                      value={newPostText}
                      onChange={(e) => setNewPostText(e.target.value)}
                      className="w-full bg-[#111116] border border-slate-800/80 rounded-lg p-3 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-violet-500/80 resize-none font-sans"
                    />
                  </div>

                  {/* Rendering conditional input widgets based on action */}
                  {newPostType === 'image' && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-1">
                      <label className="text-[10px] font-mono uppercase text-slate-400">Public Media/Image URL:</label>
                      <input 
                        type="text" 
                        placeholder="e.g. https://picsum.photos/seed/tech/1200/800"
                        value={newPostMedia}
                        onChange={(e) => setNewPostMedia(e.target.value)}
                        className="w-full bg-[#111116] border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-violet-500"
                      />
                    </motion.div>
                  )}

                  {newPostType === 'poll' && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
                      <span className="text-[10px] font-mono uppercase text-slate-400 block">Poll Choices Options:</span>
                      {pollChoices.map((choice, idx) => (
                        <div key={idx} className="flex gap-2">
                          <input 
                            type="text" 
                            placeholder={`Choice ${idx + 1}`}
                            required
                            value={choice}
                            onChange={(e) => {
                              const updated = [...pollChoices];
                              updated[idx] = e.target.value;
                              setPollChoices(updated);
                            }}
                            className="w-full bg-[#111116] border border-slate-800 rounded px-2.5 py-1 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-violet-500"
                          />
                          {pollChoices.length > 2 && (
                            <button 
                              type="button" 
                              onClick={() => setPollChoices(pollChoices.filter((_, i) => i !== idx))}
                              className="text-xxs text-rose-450 hover:underline"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      ))}
                      <button 
                        type="button" 
                        onClick={() => setPollChoices([...pollChoices, ''])}
                        className="text-xxs text-violet-400 underline"
                      >
                        + Add Choice Option
                      </button>
                    </motion.div>
                  )}

                  {newPostType === 'gif' && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-1">
                      <label className="text-[10px] font-mono uppercase text-slate-400">GIF Address URL:</label>
                      <input 
                        type="text" 
                        placeholder="e.g. https://media.giphy.com/media/LmN8OYUiZKaxROSbQl/giphy.gif"
                        value={newPostMedia}
                        onChange={(e) => setNewPostMedia(e.target.value)}
                        className="w-full bg-[#111116] border border-slate-800 rounded px-2.5 py-1.5 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-violet-500"
                      />
                    </motion.div>
                  )}

                  <div className="flex items-center justify-between border-t border-slate-800/50 pt-3 flex-wrap gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button 
                        type="button" 
                        onClick={() => { setNewPostType('text'); setNewPostMedia(''); }}
                        className={`px-2.5 py-1 text-xxs font-mono rounded cursor-pointer transition-all ${newPostType === 'text' ? 'bg-slate-800 text-white' : 'text-slate-400 border border-transparent hover:border-slate-800'}`}
                      >
                        Text Post
                      </button>
                      <button 
                        type="button" 
                        onClick={() => setNewPostType('image')}
                        className={`px-2.5 py-1 text-xxs font-mono rounded cursor-pointer transition-all ${newPostType === 'image' ? 'bg-slate-800 text-white' : 'text-slate-400 border border-transparent hover:border-slate-800'}`}
                      >
                        Image Media
                      </button>
                      <button 
                        type="button" 
                        onClick={() => setNewPostType('poll')}
                        className={`px-2.5 py-1 text-xxs font-mono rounded cursor-pointer transition-all ${newPostType === 'poll' ? 'bg-slate-800 text-white' : 'text-slate-400 border border-transparent hover:border-slate-800'}`}
                      >
                        Add Poll
                      </button>
                      <button 
                        type="button" 
                        onClick={() => setNewPostType('gif')}
                        className={`px-2.5 py-1 text-xxs font-mono rounded cursor-pointer transition-all ${newPostType === 'gif' ? 'bg-slate-800 text-white' : 'text-slate-350 border border-transparent hover:border-slate-800'}`}
                      >
                        GIF Card
                      </button>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1">
                        <input 
                          type="checkbox" 
                          id="is_draft_check" 
                          checked={isDraft} 
                          onChange={(e) => setIsDraft(e.target.checked)}
                          className="scale-90"
                        />
                        <label htmlFor="is_draft_check" className="text-xxs font-mono text-slate-400 cursor-pointer">Save Draft</label>
                      </div>

                      <button 
                        type="submit" 
                        disabled={postSubmitting}
                        className="bg-white text-slate-950 text-xs font-semibold px-4 py-2 rounded-lg hover:bg-slate-200 cursor-pointer transition-all active:scale-95 flex items-center gap-1 shadow-md shadow-white/5 active:opacity-90 disabled:opacity-50"
                      >
                        <Compass className="w-3.5 h-3.5" />
                        {postSubmitting ? 'Verifying AI moderation...' : isDraft ? 'Save Draft' : 'Broadcast'}
                      </button>
                    </div>
                  </div>
                </form>
              </div>

              {/* Rendered Feeds Post Listings Deck */}
              <div className="space-y-4">
                {filteredPosts.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-800 p-12 text-center text-slate-500 font-mono text-xs">
                    No active updates found matching index params.
                  </div>
                ) : (
                  filteredPosts.map(post => {
                    const totalReactions = Object.values(post.reactions || {}).reduce((sum: number, list: any) => sum + (list?.length || 0), 0);
                    const isLikedByMe = post.reactions?.like?.includes(activeUser.id);
                    const isSavedByMe = post.saves?.includes(activeUser.id);

                    return (
                      <motion.div 
                        key={post.id}
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="rounded-xl border border-slate-800/80 bg-[#0d0d12]/95 backdrop-blur-md p-5 text-left duration-200 relative overflow-hidden flex flex-col gap-4 shadow-sm"
                      >
                        {/* Double click heart explosion visual animation */}
                        {popHeartPostId === post.id && (
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
                            <Heart className="w-24 h-24 text-rose-500 fill-rose-500 animate-burst" />
                          </div>
                        )}

                        {/* Card header */}
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <img 
                              src={safeAvatar(post.authorAvatar)} 
                              alt="" 
                              onClick={() => handleStartDirectMessage(post.userId)}
                              className="w-9 h-9 rounded-full border border-slate-800 object-cover bg-slate-900 cursor-pointer hover:opacity-80 transition-opacity" 
                            />
                            <div>
                              <h4 className="text-xs font-bold text-slate-200 flex items-center gap-1 cursor-pointer hover:underline" onClick={() => handleStartDirectMessage(post.userId)}>
                                {post.authorName}
                                {post.authorVerified && <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 fill-blue-400/10" />}
                              </h4>
                              <span className="text-[10px] font-mono text-slate-500 block leading-none">@{post.authorUsername}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {/* Pinned indicators */}
                            {post.isPinned && (
                              <span className="text-[9px] font-mono text-cyan-400 bg-cyan-950/20 border border-cyan-950 outline-none px-1.5 py-0.5 rounded font-bold uppercase tracking-wider scale-90">Pinned BY Creator</span>
                            )}
                            {post.status === 'draft' && (
                              <span className="text-[9px] font-mono text-amber-400 bg-amber-950/20 border border-amber-950 px-1.5 py-0.5 rounded uppercase tracking-wider scale-90">Draft Archive</span>
                            )}

                            {/* Options popup */}
                            {post.userId === activeUser.id && (
                              <button onClick={() => handlePinPost(post.id)} className="text-xxs bg-slate-900 border border-slate-800 text-slate-400 hover:text-white px-2 py-0.5 rounded cursor-pointer">
                                {post.isPinned ? 'Unpin' : 'Pin'}
                              </button>
                            )}

                            {(post.userId === activeUser.id || activeUser.role === 'admin') && (
                              <button onClick={() => handleDeletePost(post.id)} className="text-xxs bg-rose-950/10 border border-rose-900/30 text-rose-450 hover:bg-rose-950/30 px-2 py-0.5 rounded cursor-pointer">
                                Delete
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Content text */}
                        <p 
                          onDoubleClick={() => handlePostDoubleClick(post.id)}
                          className="text-xs text-slate-200 leading-relaxed font-sans whitespace-pre-wrap select-none focus:outline-none"
                        >
                          {post.content}
                        </p>

                        {/* Rendering dynamic media formats */}
                        {post.type === 'image' && post.mediaUrls?.[0] && (
                          <div 
                            onDoubleClick={() => handlePostDoubleClick(post.id)}
                            className="rounded-lg overflow-hidden border border-slate-800/80 bg-slate-950 relative max-h-96 select-none"
                          >
                            <img src={post.mediaUrls[0]} alt="Post visual source" className="w-full h-full object-cover" />
                          </div>
                        )}

                        {post.type === 'gif' && post.mediaUrls?.[0] && (
                          <div 
                            onDoubleClick={() => handlePostDoubleClick(post.id)}
                            className="rounded-lg overflow-hidden border border-slate-800/80 bg-slate-950 max-h-80 select-none"
                          >
                            <img src={post.mediaUrls[0]} alt="Gif animation" className="w-full h-full object-cover" />
                          </div>
                        )}

                        {/* Poll System implementation */}
                        {post.type === 'poll' && post.pollOptions && (
                          <div className="space-y-2.5 bg-slate-950/60 p-4 rounded-lg border border-slate-800">
                            {post.pollOptions.map((opt: any) => {
                              const totalVotes = post.pollOptions.reduce((acc: number, item: any) => acc + (item.votes?.length || 0), 0);
                              const hasVoted = post.pollOptions.some((item: any) => item.votes?.includes(activeUser.id));
                              const percentage = totalVotes > 0 ? Math.round((opt.votes?.length / totalVotes) * 100) : 0;
                              const amIVotedInThisOpt = opt.votes?.includes(activeUser.id);

                              return (
                                <div 
                                  key={opt.id} 
                                  onClick={() => handlePollVote(post.id, opt.id)}
                                  className="group relative h-10 border border-slate-800/70 hover:border-slate-700 bg-[#0f0f15]/80 py-2.5 px-3.5 rounded-lg flex items-center justify-between cursor-pointer overflow-hidden transition-all text-xs"
                                >
                                  {/* Vote Percentage filler overlay slide */}
                                  <div 
                                    className="absolute left-0 top-0 bottom-0 bg-violet-600/10 pointer-events-none transition-all duration-500 ease-out"
                                    style={{ width: `${percentage}%` }}
                                  />

                                  <span className="relative z-10 text-slate-200 block truncate max-w-xs">{opt.text}</span>
                                  
                                  <div className="relative z-10 flex items-center gap-2">
                                    {amIVotedInThisOpt && <CheckCircle2 className="w-4 h-4 text-violet-400" />}
                                    <span className="font-mono text-xxs font-bold text-slate-400">{percentage}% ({opt.votes?.length || 0})</span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Hashtags display indicators */}
                        {post.hashtags && post.hashtags.length > 0 && (
                          <div className="flex gap-1.5 flex-wrap">
                            {post.hashtags.map((tag: string) => (
                              <span 
                                key={tag} 
                                onClick={() => setSearchQuery(`#${tag}`)}
                                className="text-[10px] font-mono text-indigo-400 bg-indigo-950/20 px-2 py-0.5 rounded border border-indigo-900/30 hover:bg-indigo-950 hover:text-white transition-all cursor-pointer"
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Interactive reaction toolbar */}
                        <div className="flex items-center justify-between border-t border-b border-slate-800/35 py-2 flex-wrap gap-2.5">
                          <div className="flex items-center gap-2">
                            {/* Standard like button */}
                            <button 
                              onClick={() => handlePostReaction(post.id, 'like')}
                              className={`flex items-center gap-1 px-2 py-1 rounded text-xs transition-all active:scale-90 cursor-pointer ${isLikedByMe ? 'text-rose-500 font-bold bg-rose-500/10' : 'text-slate-400 hover:text-rose-500 hover:bg-rose-500/5'}`}
                            >
                              <Heart className="w-4 h-4" />
                              <span className="font-mono text-xxs">{post.reactions?.like?.length || 0}</span>
                            </button>

                            {/* Inline quick popover reaction triggers */}
                            <div className="flex gap-1 border-l border-slate-800/70 pl-2">
                              <button onClick={() => handlePostReaction(post.id, 'love')} className="text-xxs hover:scale-125 transition-all outline-none" title="Love">❤️ {post.reactions?.love?.length || 0}</button>
                              <button onClick={() => handlePostReaction(post.id, 'haha')} className="text-xxs hover:scale-125 transition-all outline-none" title="Haha">😆 {post.reactions?.haha?.length || 0}</button>
                              <button onClick={() => handlePostReaction(post.id, 'wow')} className="text-xxs hover:scale-125 transition-all outline-none" title="Wow">😮 {post.reactions?.wow?.length || 0}</button>
                              <button onClick={() => handlePostReaction(post.id, 'sad')} className="text-xxs hover:scale-125 transition-all outline-none" title="Sad">😢 {post.reactions?.sad?.length || 0}</button>
                              <button onClick={() => handlePostReaction(post.id, 'angry')} className="text-xxs hover:scale-125 transition-all outline-none" title="Angry">😡 {post.reactions?.angry?.length || 0}</button>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <button 
                              onClick={() => toggleComments(post.id)}
                              className="flex items-center gap-1.5 text-slate-400 hover:text-slate-100 text-xs cursor-pointer active:scale-95"
                            >
                              <MessageCircle className="w-4 h-4" />
                              <span className="font-mono text-xxs">{post.commentsCount || 0} Comments</span>
                            </button>

                            <button 
                              onClick={() => handleRepost(post.id)}
                              className="flex items-center gap-1 text-slate-400 hover:text-white text-xs cursor-pointer"
                              title="Repost on timeline"
                            >
                              <Share2 className="w-4 h-4" />
                              <span className="text-xxs font-mono">{post.reposts || 0}</span>
                            </button>

                            <button 
                              onClick={() => handleBookmarkToggle(post.id)}
                              className={`p-1 rounded cursor-pointer ${isSavedByMe ? 'text-yellow-500' : 'text-slate-450 hover:text-yellow-500'}`}
                            >
                              <Bookmark className="w-4 h-4" />
                            </button>

                            <button 
                              onClick={() => {
                                const r = prompt('Report Reason: e.g. spam, harassment');
                                if (r) handleReportPost(post.id, r);
                              }}
                              className="text-xxs text-slate-500 hover:text-slate-350 cursor-pointer"
                              title="Report Spam Content"
                            >
                              Report
                            </button>
                          </div>
                        </div>

                        {/* Dropdown comments list */}
                        {postComments[post.id] && (
                          <motion.div 
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            className="bg-slate-950/20 border border-slate-800/40 p-3 rounded-lg flex flex-col gap-3 text-xs"
                          >
                            <span className="text-[10px] font-mono uppercase text-slate-500 block">Comments thread backlog</span>
                            
                            {postComments[post.id].length === 0 ? (
                              <p className="text-xxs text-slate-600 font-mono py-2 py-4">Be the first to provide feedback on this node.</p>
                            ) : (
                              <div className="space-y-3.5">
                                {postComments[post.id].map((comm: any) => (
                                  <div key={comm.id} className="flex gap-2.5 items-start">
                                    <img src={safeAvatar(comm.authorAvatar)} alt="" className="w-6.5 h-6.5 rounded-full object-cover mt-0.5 border border-slate-800" />
                                    <div className="flex-1">
                                      <div className="flex items-center gap-1.5">
                                        <span className="font-bold text-slate-300 transform-none text-xxs leading-none">{comm.authorName}</span>
                                        <span className="text-[9px] font-mono text-slate-500">{new Date(comm.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                      </div>
                                      <p className="text-slate-300 font-sans mt-0.5 whitespace-pre-wrap leading-relaxed">{comm.content}</p>
                                      
                                      <button 
                                        onClick={() => handleLikeComment(post.id, comm.id)}
                                        className={`text-[9px] font-mono mt-1 flex items-center gap-1 hover:text-white ${comm.likes?.includes(activeUser.id) ? 'text-rose-500 font-bold' : 'text-slate-500'}`}
                                      >
                                        <Heart className="w-2.5 h-2.5" />
                                        Liked by {comm.likes?.length || 0}
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Add inline comment form */}
                            <div className="flex gap-2 pt-2 border-t border-slate-900">
                              <input 
                                type="text" 
                                placeholder="Add comments, mention @alex_dev..." 
                                value={commentInputs[post.id] || ''}
                                onChange={(e) => setCommentInputs({ ...commentInputs, [post.id]: e.target.value })}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleAddComment(post.id);
                                }}
                                className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-violet-500"
                              />
                              <button 
                                onClick={() => handleAddComment(post.id)}
                                className="bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 px-3 py-1 rounded text-xs active:scale-95 cursor-pointer"
                              >
                                Submit
                              </button>
                            </div>
                          </motion.div>
                        )}
                      </motion.div>
                    );
                  })
                )}
              </div>
            </>
          )}

          {/* RENDERING ACTIVE TAB: GROUPS */}
          {activeTab === 'groups' && (
            <div className="space-y-6 text-left">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <h2 className="text-xl font-bold text-white tracking-tight">Active Group Workspaces</h2>
                  <p className="text-xs text-slate-400">Collaborative community environments sharing posts and directories.</p>
                </div>
              </div>

              {/* Create Group Form layout */}
              <div className="rounded-xl border border-slate-800/80 bg-[#0d0d12]/90 p-5 flex flex-col gap-4 shadow-sm">
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-cyan-400 font-bold">Deploy New Community Node Workspace</span>
                <form onSubmit={handleCreateGroup} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xxs font-mono uppercase text-slate-400">Group Name</label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. Next.js Mavericks" 
                      value={groupName}
                      onChange={(e) => setGroupName(e.target.value)}
                      className="w-full bg-[#111116] border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xxs font-mono uppercase text-slate-400">Brief Purpose Description</label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. A community exchange on React 19 core servers..." 
                      value={groupDesc}
                      onChange={(e) => setGroupDesc(e.target.value)}
                      className="w-full bg-[#111116] border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div className="col-span-1 md:col-span-2 flex justify-end">
                    <button 
                      type="submit" 
                      disabled={submittingGroup}
                      className="bg-white text-slate-950 font-bold text-xs py-2 px-4 rounded-lg hover:bg-slate-200 cursor-pointer transition-all active:scale-[0.98]"
                    >
                      {submittingGroup ? 'Deploying...' : 'Deploy Group Community'}
                    </button>
                  </div>
                </form>
              </div>

              {/* Grid listings */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredGroups.map(grp => {
                  const isMember = grp.members?.includes(activeUser.id);
                  const isCreator = grp.admins?.includes(activeUser.id);

                  return (
                    <motion.div 
                      key={grp.id}
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="rounded-xl border border-slate-800/80 bg-[#0d0d12]/90 p-5 relative overflow-hidden flex flex-col justify-between gap-4 shadow-sm"
                    >
                      <div className="absolute top-0 left-0 right-0 h-10 opacity-30 bg-center bg-cover" style={{ backgroundImage: `url(${grp.cover})` }} />
                      
                      <div className="relative pt-4 flex gap-3.5 items-start">
                        <img src={grp.avatar} alt="" className="w-12 h-12 rounded bg-slate-900 border border-slate-800 object-cover shrink-0" />
                        <div>
                          <h3 className="text-sm font-bold text-white tracking-tight flex items-center gap-1">
                            {grp.name}
                            {isCreator && <span className="text-[9px] font-mono uppercase text-indigo-400 bg-indigo-950/20 px-1 hover:border rounded">Creator</span>}
                          </h3>
                          <p className="text-xxs text-slate-400 font-sans mt-1 line-clamp-2 leading-relaxed">{grp.description}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-slate-800 pb-1 pt-3">
                        <span className="text-xxs font-mono text-slate-500 uppercase">{grp.members?.length || 0} Connected Members</span>
                        
                        <div className="flex gap-2">
                          <button 
                            onClick={() => handleToggleJoinGroup(grp.id)}
                            className={`text-xxs px-3 py-1.5 rounded cursor-pointer font-semibold active:scale-95 transition-all ${isMember ? 'bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400' : 'bg-white text-slate-950 hover:bg-slate-200'}`}
                          >
                            {isMember ? 'Leave Workspace' : 'Join Workspace'}
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}

          {/* RENDERING ACTIVE TAB: CHAT */}
          {activeTab === 'chat' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 text-left h-[500px]">
              
              {/* Rooms Left sidebar directory */}
              <div className="md:col-span-4 rounded-xl border border-slate-800/80 bg-[#0d0d12]/90 p-3 flex flex-col gap-3 h-full overflow-y-auto">
                <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 pl-1 block font-bold border-b border-indigo-900 pb-1">Conversations Log</span>
                <div className="space-y-1.5 flex-1">
                  {rooms.length === 0 ? (
                    <p className="text-xxs text-slate-500 font-mono text-center py-10 uppercase">No active secure threads. Select a post author avatar to open message loop.</p>
                  ) : (
                    rooms.map(room => (
                      <div 
                        key={room.id}
                        onClick={() => handleSelectRoom(room.id)}
                        className={`p-2.5 rounded-lg border text-xs cursor-pointer transition-all flex items-center gap-2.5 ${activeRoomId === room.id ? 'bg-[#14141d] border-indigo-500/30' : 'bg-slate-950/20 border-transparent hover:bg-slate-900/40 hover:text-white text-slate-450'}`}
                      >
                        <div className="w-8 h-8 rounded bg-gradient-to-tr from-violet-600 to-indigo-500 flex items-center justify-center text-white text-xxs font-bold shrink-0">
                          {room.avatar ? <img src={room.avatar} alt="" className="w-full h-full rounded object-cover" /> : room.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="flex-1 truncate">
                          <span className="font-semibold text-slate-200 block text-xs truncate leading-normal text-left">{room.name}</span>
                          <span className="text-[9px] font-mono text-violet-400 block tracking-wider uppercase">{room.type} Thread</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Chat Content Panel */}
              <div className="md:col-span-8 rounded-xl border border-slate-800/80 bg-[#0d0d12]/95 backdrop-blur-md flex flex-col h-full overflow-hidden justify-between relative shadow-sm">
                {activeRoomId ? (
                  <>
                    {/* Active room header */}
                    <div className="bg-[#121218]/80 border-b border-slate-800/80 p-3 flex items-center justify-between">
                      <div>
                        <span className="text-xs font-bold text-slate-200 block">Thread Operator Connection Established</span>
                        <span className="text-[9px] font-mono text-indigo-400 block uppercase">Encryption Standard State</span>
                      </div>
                      <span className="text-[10px] font-mono bg-violet-950/20 text-violet-400 border border-violet-900/40 px-2 py-0.5 rounded font-bold uppercase tracking-wider">Dynamic Node Link</span>
                    </div>

                    {/* Messages Scroll area */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-3.5 scrollbar-thin">
                      {chatMessages.length === 0 ? (
                        <p className="text-xxs text-slate-500 font-mono text-center py-20">NO MESSAGE ENVELOPE BACKLOG IN ROOM YET.</p>
                      ) : (
                        chatMessages.map(msg => {
                          const isMe = msg.senderId === activeUser.id;
                          return (
                            <div key={msg.id} className={`flex gap-2 text-xs text-left items-start max-w-sm ${isMe ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}>
                              <img src={safeAvatar(msg.senderAvatar)} alt="" className="w-7 h-7 rounded-full object-cover shrink-0 mt-0.5 border border-slate-800" />
                              <div className={`p-2.5 rounded-xl border ${isMe ? 'bg-violet-600 border-violet-500/30 text-white rounded-tr-none' : 'bg-slate-900 border-slate-800 text-slate-300 rounded-tl-none'}`}>
                                <span className="font-bold block text-[10px] opacity-80 leading-none mb-1">{msg.senderName}</span>
                                <p className="font-sans text-xs leading-normal leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                                <span className="text-[9px] block text-right mt-1 opacity-60 font-mono">{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Text entry block */}
                    <form onSubmit={handleSendMessage} className="bg-[#111116]/80 p-3 border-t border-slate-800/85 flex gap-2">
                      <input 
                        type="text" 
                        required
                        placeholder="Type encrypted message... simulated AI recipients Elena & Leo will reply instantly!" 
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-violet-500"
                      />
                      <button 
                        type="submit" 
                        disabled={sendingMessage}
                        className="bg-white text-slate-950 py-2 px-4 rounded-lg hover:bg-slate-200 cursor-pointer active:scale-95 transition-all flex items-center justify-center font-bold text-xs"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-500 space-y-3">
                    <MessageSquare className="w-12 h-12 text-slate-600 animate-pulse" />
                    <div>
                      <h4 className="text-sm font-bold text-slate-400">Secure Comm-Terminal Empty</h4>
                      <p className="text-xxs text-slate-500 max-w-xs font-mono mt-1 leading-normal">Open a private session with user nodes. Click an author&apos;s name on a feed post to create a direct chat thread with interactive AI feedback!</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* RENDERING ACTIVE TAB: ANALYTICS */}
          {activeTab === 'analytics' && (
            <div className="space-y-6 text-left">
              <div className="border-b border-slate-800 pb-3">
                <h2 className="text-xl font-bold text-white tracking-tight">Active Analytics Performance</h2>
                <p className="text-xs text-slate-400">Continuous telemetry charts monitoring account interactions and engagement logs.</p>
              </div>

              {/* Bento grid indicators */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="rounded-xl border border-slate-800/80 bg-[#0d0d12]/90 p-4 shadow-sm relative">
                  <span className="text-xxs font-mono uppercase tracking-wider text-slate-500 block font-semibold leading-normal">Engagement Node reach</span>
                  <span className="text-2xl font-bold font-mono text-white block mt-1">11,489</span>
                  <span className="text-[10px] font-mono text-emerald-400 font-semibold block mt-1">▲ 14.8% growth this term</span>
                </div>
                <div className="rounded-xl border border-slate-800/80 bg-[#0d0d12]/90 p-4 shadow-sm relative">
                  <span className="text-xxs font-mono uppercase tracking-wider text-slate-500 block font-semibold leading-normal">Profile clicks visits</span>
                  <span className="text-2xl font-bold font-mono text-white block mt-1">{activeUser.profileViews || 1420}</span>
                  <span className="text-[10px] font-mono text-emerald-400 font-semibold block mt-1">▲ 24% growth</span>
                </div>
                <div className="rounded-xl border border-slate-800/80 bg-[#0d0d12]/90 p-4 shadow-sm relative">
                  <span className="text-xxs font-mono uppercase tracking-wider text-slate-500 block font-semibold leading-normal">Shared Repost multiplier</span>
                  <span className="text-2xl font-bold font-mono text-white block mt-1">294</span>
                  <span className="text-[10px] font-mono text-indigo-400 block mt-1">Stable pipeline state</span>
                </div>
                <div className="rounded-xl border border-slate-800/80 bg-[#0d0d12]/90 p-4 shadow-sm relative">
                  <span className="text-xxs font-mono uppercase tracking-wider text-slate-500 block font-semibold leading-normal">Reaction Score index</span>
                  <span className="text-2xl font-bold font-mono text-white block mt-1">8,419</span>
                  <span className="text-[10px] font-mono text-emerald-400 block mt-1">▲ 3.2% growth</span>
                </div>
              </div>

              {/* Glowing Custom Responsive SVG chart overlay (Anti-Slop Craftsmanship) */}
              <div className="rounded-xl border border-slate-800/80 bg-[#0d0d12]/95 p-5 shadow-sm">
                <h3 className="text-xs font-bold font-mono text-slate-300 uppercase tracking-tighter pb-3 flex items-center justify-between border-b border-slate-800">
                  <span>Interactive telemetries metrics: Profile Traffic Node Engagement</span>
                  <span className="text-emerald-400 lowercase text-xxs tracking-normal font-sans">Active telemetry updating...</span>
                </h3>
                
                <div className="h-48 flex items-end justify-between pt-6 px-1 relative">
                  {/* Decorative faint horizontal grids */}
                  <div className="absolute inset-x-0 top-1/4 border-t border-slate-900" />
                  <div className="absolute inset-x-0 top-2/4 border-t border-slate-900" />
                  <div className="absolute inset-x-0 top-3/4 border-t border-slate-900" />

                  {/* SVG glowing graphic line representation overlay */}
                  <svg className="absolute inset-0 w-full h-full p-4 pointer-events-none" viewBox="0 0 400 100" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="chart-grad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.4" />
                        <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path d="M0,80 Q50,40 100,55 T200,30 T300,45 T400,15 L400,100 L0,100 Z" fill="url(#chart-grad)" />
                    <path d="M0,80 Q50,40 100,55 T200,30 T300,45 T400,15" fill="none" stroke="#8b5cf6" strokeWidth="2" strokeLinecap="round" />
                  </svg>

                  {/* Columns representation */}
                  <div className="text-center z-10 w-11"><span className="text-white font-bold font-mono block text-xs">1.2k</span><span className="text-slate-500 font-mono text-[9px] block">JAN</span></div>
                  <div className="text-center z-10 w-11"><span className="text-white font-bold font-mono block text-xs">2.4k</span><span className="text-slate-500 font-mono text-[9px] block">FEB</span></div>
                  <div className="text-center z-10 w-11"><span className="text-[#a78bfa] font-bold font-mono block text-xs">4.2k</span><span className="text-slate-500 font-mono text-[9px] block">MAR</span></div>
                  <div className="text-center z-10 w-11"><span className="text-white font-bold font-mono block text-xs">3.8k</span><span className="text-slate-500 font-mono text-[9px] block">APR</span></div>
                  <div className="text-center z-10 w-11"><span className="text-white font-bold font-mono block text-xs">5.9k</span><span className="text-slate-500 font-mono text-[9px] block">MAY</span></div>
                  <div className="text-center z-10 w-11"><span className="text-[#38bdf8] font-bold font-mono block text-xs">11.4k</span><span className="text-slate-500 font-mono text-[9px] block">JUN</span></div>
                </div>
              </div>
            </div>
          )}

          {/* RENDERING ACTIVE TAB: PROFILE */}
          {activeTab === 'profile' && (
            <div className="space-y-6 text-left">
              <div className="border-b border-slate-800 pb-3">
                <h2 className="text-xl font-bold text-white tracking-tight">Modify System Profile Credentials</h2>
                <p className="text-xs text-slate-400">Update workspace visual identities, public avatar files, social hyperlinks, location nodes, and skill sets.</p>
              </div>

              <div className="rounded-xl border border-slate-800/80 bg-[#0d0d12]/95 p-5 shadow-sm">
                <form onSubmit={handleProfileSave} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xxs font-mono uppercase text-slate-400">Public Full Name</label>
                      <input 
                        type="text" 
                        required
                        value={profileEditForm.name}
                        onChange={(e) => setProfileEditForm({ ...profileEditForm, name: e.target.value })}
                        className="w-full bg-[#111116] border border-slate-800 rounded p-2 text-xs text-white focus:outline-none focus:border-violet-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xxs font-mono uppercase text-slate-400">Location Coordinate Node</label>
                      <input 
                        type="text" 
                        value={profileEditForm.location}
                        onChange={(e) => setProfileEditForm({ ...profileEditForm, location: e.target.value })}
                        className="w-full bg-[#111116] border border-slate-800 rounded p-2 text-xs text-white focus:outline-none focus:border-violet-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xxs font-mono uppercase text-slate-400">Avatar Image URL (Pre-seeded mockup)</label>
                      <input 
                        type="text" 
                        value={profileEditForm.avatar}
                        onChange={(e) => setProfileEditForm({ ...profileEditForm, avatar: e.target.value })}
                        className="w-full bg-[#111116] border border-slate-800 rounded p-2 text-xs text-white focus:outline-none focus:border-violet-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xxs font-mono uppercase text-slate-400">Cover Backdrop Image URL</label>
                      <input 
                        type="text" 
                        value={profileEditForm.coverPhoto}
                        onChange={(e) => setProfileEditForm({ ...profileEditForm, coverPhoto: e.target.value })}
                        className="w-full bg-[#111116] border border-slate-800 rounded p-2 text-xs text-white focus:outline-none focus:border-violet-500"
                      />
                    </div>

                    <div className="space-y-1 col-span-1 md:col-span-2">
                      <label className="text-xxs font-mono uppercase text-slate-400">Short Identity Biography</label>
                      <textarea 
                        rows={2}
                        value={profileEditForm.bio}
                        onChange={(e) => setProfileEditForm({ ...profileEditForm, bio: e.target.value })}
                        className="w-full bg-[#111116] border border-slate-800 rounded p-2 text-xs text-white focus:outline-none focus:border-violet-500 resize-none"
                      />
                    </div>

                    <div className="space-y-1 col-span-1 md:col-span-2">
                      <label className="text-xxs font-mono uppercase text-slate-400">Skills Tags (comma separated)</label>
                      <input 
                        type="text" 
                        placeholder="TypeScript, Next.js, Engineering"
                        value={profileEditForm.skills}
                        onChange={(e) => setProfileEditForm({ ...profileEditForm, skills: e.target.value })}
                        className="w-full bg-[#111116] border border-slate-800 rounded p-2 text-xs text-white focus:outline-none focus:border-violet-500"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-3">
                    <button 
                      type="submit"
                      className="bg-white text-slate-950 font-bold text-xs py-2 px-4 rounded-lg hover:bg-slate-200 active:scale-95 cursor-pointer transition-all"
                    >
                      Save Secure Metadata Changes
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* RENDERING ACTIVE TAB: SETTINGS */}
          {activeTab === 'settings' && (
            <div className="space-y-6 text-left">
              <div className="border-b border-slate-800 pb-3">
                <h2 className="text-xl font-bold text-white tracking-tight">System Preferences Terminal</h2>
                <p className="text-xs text-slate-400">Tweak performance settings, caching intervals, and authentication modes.</p>
              </div>

              <div className="rounded-xl border border-slate-800/80 bg-[#0d0d12]/95 p-5 shadow-sm space-y-4">
                <span className="text-xxs font-mono uppercase text-amber-400 font-bold block">Simulation Configurations</span>
                <p className="text-xs text-slate-350">Since the application runs inside the cloud container sandbox context, all databases are pre-cached in path `/tmp/social_db_v1.json` to retain configurations during refresh. Offline mode features remain operational in standard instances.</p>
                <div className="border-t border-slate-800/50 pt-3 flex items-center justify-between">
                  <span className="text-xs text-slate-300">Database Engine State:</span>
                  <span className="text-xxs font-mono bg-emerald-950 text-emerald-450 border border-emerald-900 px-2 py-0.5 rounded uppercase font-bold">Online</span>
                </div>
              </div>
            </div>
          )}

          {/* RENDERING ACTIVE TAB: ADMIN MODERATION */}
          {activeTab === 'admin' && activeUser.role === 'admin' && (
            <div className="space-y-6 text-left">
              <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-rose-450 tracking-tight">Workspace Moderator Admin Deck</h2>
                  <p className="text-xs text-slate-400">Review flagged user posts, manage user status, or publish Sponsored Posts.</p>
                </div>
                <span className="text-xxs font-mono bg-rose-950 text-rose-400 border border-rose-900 px-2 py-0.5 rounded uppercase tracking-wider font-bold">Root Credentials active</span>
              </div>

              {/* Upload Sponsored post */}
              <div className="rounded-xl border border-slate-800/80 bg-[#0d0d12]/95 p-5 shadow-sm flex flex-col gap-4">
                <span className="text-xxs font-mono uppercase text-cyan-400 font-bold">Deploy New Sponsored Advertisement Asset</span>
                <form onSubmit={handlePublishAd} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xxs font-mono uppercase text-slate-400">Sponsor/Brand Name</label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. Linear Devices" 
                      value={adSponsor}
                      onChange={(e) => setAdSponsor(e.target.value)}
                      className="w-full bg-[#111116] border border-slate-800 rounded p-1.5 text-xs text-white focus:outline-none focus:border-violet-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xxs font-mono uppercase text-slate-400">Target Hyperlink URL</label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. https://linear.app" 
                      value={adLink}
                      onChange={(e) => setAdLink(e.target.value)}
                      className="w-full bg-[#111116] border border-slate-800 rounded p-1.5 text-xs text-white focus:outline-none focus:border-violet-500"
                    />
                  </div>
                  <div className="space-y-1 col-span-1 md:col-span-2">
                    <label className="text-xxs font-mono uppercase text-slate-400">Ad Campaign text</label>
                    <input 
                      type="text" 
                      required
                      placeholder="Re-engineer your task management system..." 
                      value={adText}
                      onChange={(e) => setAdText(e.target.value)}
                      className="w-full bg-[#111116] border border-slate-800 rounded p-1.5 text-xs text-white focus:outline-none focus:border-violet-500"
                    />
                  </div>
                  <div className="flex justify-end col-span-1 md:col-span-2">
                    <button 
                      type="submit"
                      className="bg-white text-slate-950 font-bold text-xs py-2 px-4 rounded hover:bg-slate-200 active:scale-95 transition-all"
                    >
                      Publish Campaign Asset
                    </button>
                  </div>
                </form>
              </div>

              {/* Reports Moderator list */}
              <div className="rounded-xl border border-slate-800/80 bg-[#0d0d12]/95 p-5 shadow-sm space-y-4">
                <span className="text-xxs font-mono uppercase text-rose-400 font-bold block">User Abuse/Spam Flag Reports Queue ({reports.length})</span>
                
                {reports.length === 0 ? (
                  <p className="text-xxs text-slate-500 font-mono py-6">All reports cleared on this session loop.</p>
                ) : (
                  <div className="space-y-3.5">
                    {reports.map((rep: any) => (
                      <div key={rep.id} className="p-3 bg-slate-900/60 rounded border border-slate-800 flex flex-col md:flex-row justify-between md:items-center gap-3">
                        <div>
                          <span className="text-xxs font-mono text-slate-500 uppercase">Reporter: {rep.reporterName}</span>
                          <span className="block text-xs font-bold text-white mt-0.5">Reason: {rep.reason}</span>
                          <div className="bg-[#111116] border border-slate-800 rounded p-2 text-xxs font-mono text-slate-400 mt-2 max-w-sm block">
                            Preview: &quot;{rep.entityPreview}&quot;
                          </div>
                        </div>

                        <div className="flex gap-2.5">
                          <button 
                            onClick={() => handleResolveReport(rep.id, 'resolved')}
                            className="bg-emerald-950 border border-emerald-900 text-emerald-400 font-mono font-semibold text-xxs px-2.5 py-1 rounded cursor-pointer mt-1"
                          >
                            Mark Cleared
                          </button>
                          <button 
                            onClick={() => handleResolveReport(rep.id, 'banned')}
                            className="bg-rose-950 border border-rose-900 text-rose-450 font-mono font-semibold text-xxs px-2.5 py-1 rounded cursor-pointer mt-1"
                          >
                            Ban Asset Item
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

        </section>
      </div>

      {/* Stories overlay popup frame watch */}
      <AnimatePresence>
        {activeStory && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#000000]/95 backdrop-blur-md z-50 flex items-center justify-center p-4"
          >
            {/* Click block wrapper */}
            <div className="relative w-full max-w-sm aspect-[9/16] rounded-2xl overflow-hidden border border-slate-800 bg-black flex flex-col justify-between">
              
              {/* Image source layer */}
              <img src={activeStory.mediaUrl} alt="" className="absolute inset-0 w-full h-full object-cover z-0 opacity-90" />
              
              {/* Dynamic story linear progress bar */}
              <div className="absolute top-3 inset-x-3 h-1 bg-white/20 rounded z-20 overflow-hidden">
                <div className="h-full bg-white rounded transition-all duration-100 ease-linear" style={{ width: `${storyProg}%` }} />
              </div>

              {/* Story visual metadata */}
              <div className="relative z-10 p-4 pt-6 bg-gradient-to-b from-black/80 via-transparent to-transparent flex items-center justify-between text-white">
                <div className="flex items-center gap-2">
                  <img src={safeAvatar(activeStory.authorAvatar)} alt="" className="w-8 h-8 rounded-full border border-slate-700 object-cover" />
                  <div>
                    <span className="block text-xs font-bold text-slate-100">{activeStory.authorName}</span>
                    <span className="block text-[9px] font-mono text-white/60">Story highlight</span>
                  </div>
                </div>

                <button 
                  onClick={() => {
                    if (storyIntervalRef.current) clearInterval(storyIntervalRef.current);
                    setActiveStory(null);
                  }}
                  className="p-1 rounded bg-black/40 text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Botton row reacting triggers and feedback stats */}
              <div className="relative z-10 p-5 bg-gradient-to-t from-black/90 to-transparent space-y-3.5">
                <div className="flex justify-center gap-4">
                  <button onClick={() => handleStoryReaction(activeStory.id, '🔥')} className="text-xl hover:scale-135 active:scale-95 transition-all outline-none">🔥</button>
                  <button onClick={() => handleStoryReaction(activeStory.id, '❤️')} className="text-xl hover:scale-135 active:scale-95 transition-all outline-none">❤️</button>
                  <button onClick={() => handleStoryReaction(activeStory.id, '👏')} className="text-xl hover:scale-135 active:scale-95 transition-all outline-none">👏</button>
                  <button onClick={() => handleStoryReaction(activeStory.id, '😮')} className="text-xl hover:scale-135 active:scale-95 transition-all outline-none">😮</button>
                </div>

                {/* Listing active votes/reactions count bubble */}
                <div className="text-center font-mono text-xxs text-slate-400">
                  Total reactions received:{' '}
                  <span className="text-white font-bold">
                    {activeStory.reactions?.reduce((acc: number, item: any) => acc + item.count, 0) || 0}
                  </span>
                </div>
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Global Interactive sponsored banner overlay inside primary stream footer */}
      {ads.length > 0 && activeTab === 'feed' && (
        <div className="w-full max-w-lg mx-auto px-4 pb-6">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="rounded-xl border border-dashed border-cyan-900/60 bg-cyan-950/5 p-4 text-xs text-left"
          >
            <div className="flex items-center justify-between pointer-events-none mb-2">
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-cyan-400 font-bold block">Sponsored workspace asset</span>
              <span className="text-[9px] font-sans font-medium text-slate-500">Linear Network Integration</span>
            </div>

            <div className="flex gap-3 items-start">
              <img src={ads[0].logo} alt="" className="w-9 h-9 rounded object-cover border border-slate-800" />
              <div className="flex-1">
                <span className="font-bold text-slate-300 block leading-tight">{ads[0].sponsorName}</span>
                <p className="text-slate-400 text-xxs leading-relaxed mt-1">{ads[0].text}</p>
                <a 
                  href={ads[0].linkUrl} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  onClick={() => handleAdClick(ads[0].id)}
                  className="inline-flex items-center gap-1.5 text-xxs text-cyan-400 hover:text-white mt-2 cursor-pointer font-semibold underline"
                >
                  <Compass className="w-3.5 h-3.5" />
                  Learn More Link
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Main Terminal footer */}
      <footer className="z-10 bg-[#0d0d12]/90 border-t border-slate-900 text-center py-4 text-xxs font-mono text-slate-600 tracking-wider">
        WORKSPACE CORE CLOUD RUN CLIENT MODULE v2.4 • CONNECTED SECURE NODE: {activeUser.name.toUpperCase()}
      </footer>
    </div>
  );
}
