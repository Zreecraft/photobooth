import React from 'react';

export function Select({ label, options, error, className = '', ...props }) {
  return (
    <div className={className}>
      {label && <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">{label}</label>}
      <select
        className={`w-full px-3.5 py-2.5 border rounded-xl text-sm bg-white transition-all duration-200 appearance-none bg-no-repeat bg-[right_0.75rem_center] bg-[length:1.25rem] focus:outline-none focus:ring-2 focus:ring-[#0D7592]/30 focus:border-[#0D7592] ${
          error ? 'border-red-400' : 'border-gray-200 hover:border-gray-300'
        }`}
        style={{ backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")` }}
        {...props}
      >
        {options.map(o => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      {error && <p className="mt-1.5 text-xs text-red-500 font-medium">{error}</p>}
    </div>
  );
}
