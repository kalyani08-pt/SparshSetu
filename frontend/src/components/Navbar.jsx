import React from 'react';
import { Show, SignInButton, UserButton } from "@clerk/react";

export default function Navbar({ activeTab, setActiveTab, member }) {
  return (
    <nav className="sticky top-4 z-50 max-w-7xl mx-auto px-4">
      <div className="bg-white/95 backdrop-blur-md border border-slate-200/80 rounded-2xl px-6 py-3.5 flex flex-wrap justify-between items-center gap-4 shadow-lg shadow-slate-200/50">
        
        {/* Logo */}
        <div 
          onClick={() => setActiveTab('home')}
          className="flex items-center gap-3 cursor-pointer shrink-0"
        >
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-md shadow-blue-500/20">
            <i className="fas fa-hands-holding-child"></i>
          </div>
          <span className="text-xl font-extrabold tracking-tight text-slate-900">
            Sparsh<span className="text-blue-600">Setu</span>
          </span>
        </div>

        {/* Center Nav Links */}
        <div className="hidden lg:flex items-center space-x-8 text-xs font-bold text-slate-700">
          <button 
            onClick={() => setActiveTab('home')} 
            className={`transition ${activeTab === 'home' ? 'text-blue-600' : 'hover:text-blue-600'}`}
          >
            About Us
          </button>
          <button 
            onClick={() => setActiveTab('helpboard')} 
            className={`transition ${activeTab === 'helpboard' ? 'text-blue-600' : 'hover:text-blue-600'}`}
          >
            Community Posts
          </button>
          <button 
            onClick={() => setActiveTab('scanner')} 
            className={`transition ${activeTab === 'scanner' ? 'text-blue-600' : 'hover:text-blue-600'}`}
          >
            AI Document Portal
          </button>
        </div>

        {/* Right Section: Actions & Auth */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => setActiveTab('helpboard')}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-5 py-2.5 rounded-xl text-xs transition shadow-md shadow-blue-600/20"
          >
            {member ? 'Contribute Now' : 'Explore demo'}
          </button>

          {/* When User is Logged Out */}
          <Show when="signed-out">
            <SignInButton mode="modal">
              <button className="border border-slate-300 hover:border-slate-400 text-slate-700 hover:text-slate-900 font-bold px-4 py-2.5 rounded-xl text-xs transition">
                Sign In
              </button>
            </SignInButton>
          </Show>

          {/* When User is Logged In */}
          <Show when="signed-in">
            <div className="flex items-center pl-2">
              <UserButton afterSignOutUrl="/" />
            </div>
          </Show>
        </div>

      </div>
    </nav>
  );
}