import React from 'react';

export function Button({ children, variant = 'primary', size = 'md', className = '', disabled = false, onClick, ...props }) {
  const base = 'inline-flex items-center justify-center font-semibold rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 active:scale-[0.97]';
  const v = {
    primary: 'bg-[#0D7592] text-white hover:bg-[#095a6f] focus:ring-[#0D7592] shadow-sm shadow-[#0D7592]/20 hover:shadow-md hover:shadow-[#0D7592]/25',
    secondary: 'bg-gray-100 text-gray-700 hover:bg-gray-200 focus:ring-gray-400',
    outline: 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 hover:border-gray-300 focus:ring-[#0D7592]',
    danger: 'bg-red-500 text-white hover:bg-red-600 focus:ring-red-500 shadow-sm',
  };
  const s = { sm: 'px-3.5 py-1.5 text-sm', md: 'px-4 py-2 text-sm', lg: 'px-6 py-3 text-[15px]' };
  return (
    <button
      className={`${base} ${v[variant]} ${s[size]} ${disabled ? 'opacity-50 cursor-not-allowed active:scale-100' : 'cursor-pointer'} ${className}`}
      disabled={disabled}
      onClick={onClick}
      {...props}
    >
      {children}
    </button>
  );
}
