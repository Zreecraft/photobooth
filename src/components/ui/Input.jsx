import React from 'react';

export function Input({ label, error, className = '', ...props }) {
  return (
    <div className={className}>
      {label && <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">{label}</label>}
      <input
        className={`w-full px-3.5 py-2.5 border rounded-xl text-sm bg-white transition-all duration-200 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#0D7592]/30 focus:border-[#0D7592] ${
          error ? 'border-red-400 focus:ring-red-200 focus:border-red-500' : 'border-gray-200 hover:border-gray-300'
        } ${props.disabled ? 'bg-gray-50 text-gray-400 cursor-not-allowed hover:border-gray-200' : ''}`}
        {...props}
      />
      {error && <p className="mt-1.5 text-xs text-red-500 font-medium">{error}</p>}
    </div>
  );
}
