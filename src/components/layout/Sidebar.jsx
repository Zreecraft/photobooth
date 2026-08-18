import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutGrid, FolderOpen, Camera } from 'lucide-react';

const NAV = [
  { to: '/categories', icon: FolderOpen, label: 'Category Frame' },
  { to: '/templates', icon: LayoutGrid, label: 'Template Frame' },
  { to: '/booth', icon: Camera, label: 'Booth Mode' },
];

export function Sidebar() {
  return (
    <aside className="fixed left-0 top-0 bottom-0 w-[260px] bg-[#0D7592] text-white flex flex-col z-40 select-none">
      {/* Logo */}
      <div className="px-6 pt-8 pb-6">
        <h1 className="text-[24px] font-black tracking-tight leading-none" style={{ fontFamily: "'Inter', sans-serif", fontWeight: 900 }}>
          PHOTOBRUT
        </h1>
        <p className="text-[10px] tracking-[0.25em] text-white/60 mt-1.5 font-medium" style={{ fontFamily: "'Inter', sans-serif", fontWeight: 500 }}>
          AI FRAME GENERATOR
        </p>
      </div>

      <div className="mx-5 h-px bg-white/15" />

      {/* Navigation */}
      <nav className="flex-1 px-3 py-5">
        {NAV.map(n => (
          <NavLink key={n.to} to={n.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-semibold transition-all duration-200 mb-1 ${
                isActive ? 'bg-white/20 text-white shadow-lg shadow-black/10' : 'text-white/70 hover:bg-white/10 hover:text-white'
              }`
            }>
            <n.icon size={20} strokeWidth={2} />
            {n.label}
          </NavLink>
        ))}
      </nav>

      {/* App Info */}
      <div className="px-4 pb-5 pt-4 border-t border-white/15">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-xs font-bold shrink-0 ring-2 ring-white/10">
            PB
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-semibold truncate">Photobrut</p>
            <p className="text-[11px] text-white/50 truncate">AI Frame Generator</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
