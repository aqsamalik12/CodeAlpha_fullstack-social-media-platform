'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Compass, Shield, Zap, RefreshCw, MessageCircle, BarChart3, Users, 
  Sparkles, Layers, Award, ArrowRight, UserPlus, LogIn, Lock, Mail, User
} from 'lucide-react';

interface LandingViewProps {
  onLoginSuccess: (user: any) => void;
}

export default function LandingView({ onLoginSuccess }: LandingViewProps) {
  const [isRegister, setIsRegister] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    email: 'admin@startup.io',
    password: 'admin123',
    name: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');
  const [showForgot, setShowForgot] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccessMsg('');

    try {
      if (isRegister) {
        // Register API Call
        const response = await fetch('/api/auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'register',
            username: formData.username,
            email: formData.email,
            password: formData.password,
            name: formData.name
          })
        });
        const data = await response.json();
        if (!response.ok || data.error) {
          setError(data.error || 'Registration failed.');
        } else {
          setSuccessMsg('Registration successful! Please log in now.');
          setIsRegister(false);
          setFormData(prev => ({ ...prev, password: '' }));
        }
      } else {
        // Login API Call
        const response = await fetch('/api/auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'login',
            email: formData.email, // can be email or username
            password: formData.password
          })
        });
        const data = await response.json();
        if (!response.ok || data.error) {
          setError(data.error || 'Invalid credentials.');
        } else {
          localStorage.setItem('workspace_user', JSON.stringify(data.user));
          onLoginSuccess(data.user);
        }
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotPasswordEmail) return;
    setLoading(true);
    setTimeout(() => {
      setSuccessMsg(`Reset link successfully generated & simulated to ${forgotPasswordEmail}`);
      setShowForgot(false);
      setLoading(false);
    }, 1000);
  };

  return (
    <div className="relative min-h-screen bg-[#07070a] text-slate-100 flex flex-col justify-between overflow-hidden">
      {/* Decorative Blur Backgrounds */}
      <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-purple-900/10 rounded-full blur-[150px] animate-glow-purple pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-blue-900/10 rounded-full blur-[150px] animate-glow-blue pointer-events-none" />

      {/* Header */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-violet-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-indigo-500/10">
            <Compass className="w-5 h-5 text-white animate-spin-slow" />
          </div>
          <div>
            <span className="font-mono text-xs tracking-[0.2em] uppercase text-violet-400 font-semibold block leading-none">The Workspace</span>
            <span className="font-sans font-bold text-lg tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">Multi-Network Console</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={() => {
              setIsRegister(false);
              document.getElementById('auth-card')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="text-xs font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            Sign In
          </button>
          <button 
            onClick={() => {
              setIsRegister(true);
              document.getElementById('auth-card')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="text-xs font-semibold bg-white text-[#07070a] px-4 py-2 rounded-lg hover:bg-slate-200 transition-all cursor-pointer shadow-lg shadow-white/5 active:scale-95"
          >
            Register Now
          </button>
        </div>
      </header>

      {/* Hero Body */}
      <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-6 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left Side: Pitch */}
        <div className="lg:col-span-7 space-y-8 text-left">
          <motion.div 
            initial={{ opacity: 0, y: 15 }} 
            animate={{ opacity: 1, y: 0 }} 
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-300 text-xs font-mono"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Billion-Dollar Startup Grade Social Grid
          </motion.div>

          <motion.h1 
            initial={{ opacity: 0, y: 15 }} 
            animate={{ opacity: 1, y: 0 }} 
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl md:text-5xl lg:text-6xl font-sans font-extrabold tracking-tight leading-[1.05] bg-gradient-to-br from-white via-slate-100 to-slate-500 bg-clip-text text-transparent"
          >
            Professional. <br />
            Visual. Rapid. <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 via-indigo-400 to-cyan-400">All Networks In One.</span>
          </motion.h1>

          <motion.p 
            initial={{ opacity: 0, y: 15 }} 
            animate={{ opacity: 1, y: 0 }} 
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-slate-400 text-base md:text-lg max-w-xl font-sans font-normal leading-relaxed"
          >
            Workspace unifies the immediate reach of X, the visual charm of Instagram, the community depth of Facebook groups, and the verified skill maps of LinkedIn. Powered by serverless structures & Advanced automated moderation.
          </motion.p>

          {/* Micro Grid Indicators (Anti-Slop Clean Data) */}
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            transition={{ duration: 0.8, delay: 0.3 }}
            className="grid grid-cols-3 gap-6 pt-4 border-t border-slate-800/60 max-w-lg"
          >
            <div>
              <span className="block text-xl md:text-2xl font-bold font-mono text-white">4.8M+</span>
              <span className="text-xxs uppercase tracking-wider text-slate-500 font-semibold font-mono">Shared Nodes</span>
            </div>
            <div>
              <span className="block text-xl md:text-2xl font-bold font-mono text-violet-400">99.98%</span>
              <span className="text-xxs uppercase tracking-wider text-slate-500 font-semibold font-mono">Uptime Stream</span>
            </div>
            <div>
              <span className="block text-xl md:text-2xl font-bold font-mono text-cyan-400">&lt; 14ms</span>
              <span className="text-xxs uppercase tracking-wider text-slate-500 font-semibold font-mono">Global Latency</span>
            </div>
          </motion.div>

          {/* Quick Pillars */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-xl pt-2">
            <div className="flex gap-3.5 p-3.5 rounded-xl bg-slate-900/50 border border-slate-800/40 hover:border-violet-500/20 transition-all group">
              <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-400 group-hover:bg-purple-500/20">
                <Users className="w-4.5 h-4.5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-slate-200">Interactive Stories & Groups</h4>
                <p className="text-slate-400 text-xs">Instagram-grade story bubbles and private team parameters.</p>
              </div>
            </div>

            <div className="flex gap-3.5 p-3.5 rounded-xl bg-slate-900/50 border border-slate-800/40 hover:border-cyan-500/20 transition-all group">
              <div className="w-10 h-10 rounded-lg bg-cyan-500/10 flex items-center justify-center text-cyan-400 group-hover:bg-cyan-500/20">
                <MessageCircle className="w-4.5 h-4.5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-slate-200">Interactive Private Messaging</h4>
                <p className="text-slate-400 text-xs">Direct threads with responsive AI-assisted characters.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Auth Deck */}
        <div id="auth-card" className="lg:col-span-5 relative">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="w-full relative rounded-2xl border border-slate-800 bg-[#0e0e13]/90 backdrop-blur-xl p-6 md:p-8 shadow-2xl shadow-indigo-500/5 flex flex-col gap-6"
          >
            {/* Top Info */}
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-bold tracking-tight text-white">
                {showForgot ? 'Forgot Password?' : isRegister ? 'Create Workspace Profile' : 'Access Your Studio'}
              </h2>
              <p className="text-xs text-slate-400">
                {showForgot 
                  ? 'We will simulate sending a recovery authorization token link.'
                  : isRegister 
                  ? 'Secure registered details can be customized at any point in console.' 
                  : 'Welcome back! Log in with test account: admin@startup.io / admin123'}
              </p>
            </div>

            {error && (
              <div className="text-xs p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-300 font-mono text-center">
                {error}
              </div>
            )}

            {successMsg && (
              <div className="text-xs p-3 rounded-lg bg-green-500/10 border border-green-500/20 text-green-300 font-mono text-center">
                {successMsg}
              </div>
            )}

            {showForgot ? (
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div className="space-y-1.5 text-left">
                  <label className="text-xs font-mono uppercase text-slate-400 tracking-wider">Email Address</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
                      <Mail className="w-4 h-4" />
                    </span>
                    <input 
                      type="email" 
                      required
                      placeholder="e.g. you@startup.io" 
                      value={forgotPasswordEmail}
                      onChange={(e) => setForgotPasswordEmail(e.target.value)}
                      className="w-full bg-slate-950/60 border border-slate-800 rounded-lg py-2.5 pl-10 pr-4 text-sm text-white focus:outline-none focus:border-violet-500/80 transition-all font-sans"
                    />
                  </div>
                </div>

                <button 
                  type="submit" 
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-medium text-sm py-2.5 rounded-lg active:scale-[0.98] transition-all hover:opacity-90 disabled:opacity-50 cursor-pointer shadow-lg shadow-indigo-500/20"
                >
                  {loading ? 'Simulating Sending...' : 'Get Simulated Reset Password Link'}
                </button>

                <p className="text-center text-xs text-slate-400">
                  Remember password?{' '}
                  <button 
                    type="button" 
                    onClick={() => setShowForgot(false)}
                    className="text-violet-400 hover:underline font-semibold cursor-pointer"
                  >
                    Back to Sign In
                  </button>
                </p>
              </form>
            ) : (
              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {isRegister && (
                  <>
                    <div className="space-y-1.5 text-left">
                      <label className="text-xs font-mono uppercase text-slate-400 tracking-wider block">Full Name</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
                          <User className="w-4 h-4" />
                        </span>
                        <input 
                          type="text" 
                          name="name"
                          required
                          placeholder="e.g. Ada Lovelace" 
                          value={formData.name}
                          onChange={handleInputChange}
                          className="w-full bg-slate-950/60 border border-slate-800 rounded-lg py-2.5 pl-10 pr-4 text-sm text-white focus:outline-none focus:border-violet-500 hover:border-slate-800 transition-all"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5 text-left">
                      <label className="text-xs font-mono uppercase text-slate-400 tracking-wider block">Desired Username</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
                          <Compass className="w-4 h-4" />
                        </span>
                        <input 
                          type="text" 
                          name="username"
                          required
                          placeholder="e.g. adalovelace" 
                          value={formData.username}
                          onChange={handleInputChange}
                          className="w-full bg-slate-950/60 border border-slate-800 rounded-lg py-2.5 pl-10 pr-4 text-sm text-white focus:outline-none focus:border-violet-500 hover:border-slate-800 transition-all font-mono"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div className="space-y-1.5 text-left">
                  <label className="text-xs font-mono uppercase text-slate-400 tracking-wider block">Email Address</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
                      <Mail className="w-4 h-4" />
                    </span>
                    <input 
                      type="text" 
                      name="email"
                      required
                      placeholder="e.g. admin@startup.io or alex_dev" 
                      value={formData.email}
                      onChange={handleInputChange}
                      className="w-full bg-slate-950/60 border border-slate-800 rounded-lg py-2.5 pl-10 pr-4 text-sm text-white focus:outline-none focus:border-violet-500 hover:border-slate-800 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1.5 text-left">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-mono uppercase text-slate-400 tracking-wider">Secret Password</label>
                    {!isRegister && (
                      <button 
                        type="button" 
                        onClick={() => setShowForgot(true)}
                        className="text-xxs font-sans text-rose-400 hover:underline cursor-pointer"
                      >
                        Forgot?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
                      <Lock className="w-4 h-4" />
                    </span>
                    <input 
                      type="password" 
                      name="password"
                      required
                      placeholder="••••••••" 
                      value={formData.password}
                      onChange={handleInputChange}
                      className="w-full bg-slate-950/60 border border-slate-800 rounded-lg py-2.5 pl-10 pr-4 text-sm text-white focus:outline-none focus:border-violet-500 hover:border-slate-800 transition-all font-sans"
                    />
                  </div>
                </div>

                <button 
                  type="submit" 
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-medium text-sm py-2.5 rounded-lg active:scale-[0.98] transition-all hover:opacity-90 disabled:opacity-50 mt-2 cursor-pointer shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-1.5"
                >
                  {isRegister ? <UserPlus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
                  {loading ? 'Processing Node...' : isRegister ? 'Register Workspace Node' : 'Initialize Workspace'}
                </button>

                <div className="text-center text-xs text-slate-400 pt-1">
                  {isRegister ? (
                    <>
                      Already configured a node?{' '}
                      <button 
                        type="button" 
                        onClick={() => setIsRegister(false)}
                        className="text-violet-400 hover:underline font-semibold cursor-pointer"
                      >
                        Sign In
                      </button>
                    </>
                  ) : (
                    <>
                      New to Workspace?{' '}
                      <button 
                        type="button" 
                        onClick={() => setIsRegister(true)}
                        className="text-violet-400 hover:underline font-semibold cursor-pointer"
                      >
                        Create Account
                      </button>
                    </>
                  )}
                </div>
              </form>
            )}

            {/* Simulated Live User Preview Slider */}
            <div className="border-t border-slate-800/80 pt-4 flex items-center justify-between text-left text-slate-400">
              <span className="text-xxs font-mono uppercase tracking-wider text-slate-500">Live Characters Connected:</span>
              <div className="flex gap-1">
                <div className="w-5 h-5 rounded-full border border-slate-700 bg-[url('https://picsum.photos/seed/elena/50/50')] bg-cover" title="Elena" />
                <div className="w-5 h-5 rounded-full border border-slate-700 bg-[url('https://picsum.photos/seed/sarah/50/50')] bg-cover" title="Sarah" />
                <div className="w-5 h-5 rounded-full border border-slate-700 bg-[url('https://picsum.photos/seed/leo/50/50')] bg-cover" title="Leo" />
              </div>
            </div>
          </motion.div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full text-center py-5 border-t border-slate-900 bg-slate-950/50 text-xxs font-mono text-slate-500 tracking-wider">
        WORKSPACE NETWORK OPERATING CONSOLE • BUILD v2.4 SERVER-SIDE MULTI-TRANSITION ACTIVE
      </footer>
    </div>
  );
}
