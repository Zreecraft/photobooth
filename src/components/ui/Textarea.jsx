import React from 'react';

export function Textarea({ label, error, className = '', maxLength, value, ...props }) {
  const count = value ? value.length : 0;
  return (
    <div className={className}>
      {label && <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">{label}</label>}
      <div className="relative">
        <textarea
          className={`w-full px-3.5 py-2.5 border rounded-xl text-sm bg-white transition-all duration-200 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#0D7592]/30 focus:border-[#0D7592] resize-none ${
            error ? 'border-red-400 focus:ring-red-200 focus:border-red-500' : 'border-gray-200 hover:border-gray-300'
          }`}
          value={value}
          maxLength={maxLength}
          {...props}
        />
        {maxLength && (
          <span className="absolute bottom-2.5 right-3 text-[11px] text-gray-400 pointer-events-none font-medium tabular-nums">
            {count}/{maxLength}
          </span>
        )}
      </div>
      {error && <p className="mt-1.5 text-xs text-red-500 font-medium">{error}</p>}
    </div>
  );
}
