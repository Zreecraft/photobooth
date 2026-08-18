import React from 'react';

export function Chip({ children, selected = false, onClick, icon, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-semibold transition-all duration-200 border ${
        selected
          ? 'bg-[#0D7592] text-white border-[#0D7592] shadow-sm shadow-[#0D7592]/20'
          : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300 hover:bg-gray-50'
      } ${className}`}
    >
      {icon && <span className="text-sm leading-none">{icon}</span>}
      {children}
    </button>
  );
}

export function ColorChip({ color, selected = false, onClick, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 border-2 ${
        selected
          ? 'border-[#0D7592] ring-2 ring-[#0D7592] ring-offset-2 scale-110'
          : 'border-gray-200 hover:border-gray-400 hover:scale-105'
      } ${className}`}
      style={{ backgroundColor: color }}
    >
      {selected && (
        <svg className="w-4 h-4 text-white drop-shadow-sm" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      )}
    </button>
  );
}
