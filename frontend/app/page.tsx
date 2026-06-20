'use client';

import React, { useState, useEffect } from 'react';
import LandingView from '@/components/LandingView';
import Dashboard from '@/components/Dashboard';

export default function Home() {
  const [activeUser, setActiveUser] = useState<any | null>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('workspace_user');
      if (stored) {
        try {
          return JSON.parse(stored);
        } catch (e) {
          return null;
        }
      }
    }
    return null;
  });
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setHydrated(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const handleLoginSuccess = (user: any) => {
    setActiveUser(user);
  };

  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('workspace_user');
    }
    setActiveUser(null);
  };

  // Prevent hydration mismatches by returning simple slate until hydrated
  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#07070a] text-slate-100 flex items-center justify-center font-mono text-xs uppercase tracking-widest leading-none">
        Booting Secure Workspace Terminal Operating Cache...
      </div>
    );
  }

  return (
    <main className="min-h-screen select-none overflow-x-hidden">
      {activeUser ? (
        <Dashboard user={activeUser} onLogout={handleLogout} />
      ) : (
        <LandingView onLoginSuccess={handleLoginSuccess} />
      )}
    </main>
  );
}
