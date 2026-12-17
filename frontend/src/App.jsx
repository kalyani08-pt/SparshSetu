import React, { useState, useEffect } from 'react';
import { useUser, useAuth } from '@clerk/react';
import Preview from './components/Preview';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import DocumentScanner from './components/DocumentScanner';
import HelpBoard from './components/HelpBoard';

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const { getToken } = useAuth();
  const { user, isSignedIn } = useUser();

  const [access, setAccess] = useState(null);
  const [retry, setRetry] = useState(0);
  const id = isSignedIn ? user?.id : null;
  const status = id && access?.id === id ? access.status : 'preview';
  const member = status === 'member';

  useEffect(() => {
    if (!id) { setAccess(null); return; }
    const controller = new AbortController();
    const finish = status => {
      if (!controller.signal.aborted) setAccess({ id, status });
    };
    async function sync() {
      try {
        const token = await getToken();
        if (!token) throw new Error();
        const response = await fetch('/api/users/sync', {
          method: 'POST', signal: controller.signal,
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
          body: JSON.stringify({
            full_name: user.fullName || user.username || 'Anonymous User',
            email: user.primaryEmailAddress?.emailAddress || '',
            profile_image_url: user.imageUrl || ''
          })
        });
        const data = await response.json();
        if (response.status === 403 && data.code === 'approval_required') finish('restricted');
        else finish(response.ok && data.success ? 'member' : 'error');
      } catch { finish('error'); }
    }
    sync();
    return () => controller.abort();
  }, [id, user, getToken, retry]);

  const preview = <Preview tab={activeTab} setTab={setActiveTab}
    status={status} retry={() => setRetry(n => n + 1)} />;

  return (
    <div className="min-h-screen flex flex-col justify-between bg-gradient-to-br from-slate-100 via-indigo-50/40 to-rose-50/30 text-slate-900 font-sans relative overflow-x-hidden">
      
      {/* Background Decorative Shapes */}
      <div className="absolute top-20 left-10 w-96 h-96 bg-indigo-400/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute top-96 right-10 w-[500px] h-[500px] bg-rose-400/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-1/3 left-1/4 w-80 h-80 bg-amber-400/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="relative z-10">
        <Navbar member={member} activeTab={activeTab} setActiveTab={setActiveTab} />

        <main key={id || "guest"} className="flex-grow my-6">
          {activeTab === 'home' && (
            <>
              <HeroSection setActiveTab={setActiveTab} />
              <div className="mt-16">
                {member ? <HelpBoard /> : preview}
              </div>
            </>
          )}
          {activeTab === 'scanner' && (member ? <DocumentScanner /> : preview)}
          {activeTab === 'helpboard' && (member ? <HelpBoard /> : preview)}
        </main>
      </div>

      {/* Deep Slate Footer */}
      <footer className="bg-slate-900 text-white mt-16 py-12 px-6 relative z-10">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 text-xs">
          <div>
            <h3 className="text-lg font-black mb-3">SparshSetu</h3>
            <p className="text-slate-400 leading-relaxed">
              Dedicated to connecting people in need directly with people who can help.
            </p>
          </div>
          <div>
            <h4 className="font-bold uppercase tracking-wider mb-3 text-slate-300">Quick Links</h4>
            <ul className="space-y-2 text-slate-400">
              <li><button onClick={() => setActiveTab('home')}>About Us</button></li>
              <li><button onClick={() => setActiveTab('helpboard')}>Community Posts</button></li>
              <li><button onClick={() => setActiveTab('scanner')}>AI Document Portal</button></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold uppercase tracking-wider mb-3 text-slate-300">Member access</h4>
            <p className="text-slate-300">Message Kalyani Patil privately on LinkedIn to request an invitation. Please leave personal documents out of your message.</p>
          </div>
        </div>
        <div className="max-w-7xl mx-auto border-t border-slate-800 mt-8 pt-6 text-center text-slate-500">
          © 2026 SparshSetu • Social Impact Project
        </div>
      </footer>
    </div>
  );
}