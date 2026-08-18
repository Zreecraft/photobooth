import React from 'react';

export function IconButton({ children, onClick, disabled = false, title, variant = 'default', className = '' }) {
  const v = {
    default: 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:text-gray-900',
    danger: 'bg-red-50 text-red-600 hover:bg-red-100',
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`p-2 rounded-lg transition-colors ${v[variant]} ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'} ${className}`}
    >
      {children}
    </button>
  );
}
