import React from 'react';

export function Header({ title, subtitle, actions }) {
  return (
    <header className="h-[68px] bg-white/80 backdrop-blur-sm border-b border-gray-200/80 flex items-center justify-between px-7 shrink-0 shadow-sm sticky top-0 z-30">
      <div>
        <h1 className="text-[17px] font-bold text-gray-900 tracking-tight leading-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-[11px] text-gray-400 font-medium mt-0.5">{subtitle}</p>
        )}
      </div>
      {actions && (
        <div className="flex items-center gap-2">{actions}</div>
      )}
    </header>
  );
}