import React from 'react';

export function Card({ children, className = '', onClick, hover = false }) {
  return (
    <div
      className={`bg-white rounded-2xl shadow-sm border border-gray-100/80 overflow-hidden ${
        hover ? 'cursor-pointer hover:shadow-lg hover:shadow-gray-200/60 hover:border-gray-200 hover:-translate-y-0.5 transition-all duration-300' : ''
      } ${className}`}
      onClick={onClick}
    >
      {children}
    </div>
  );
}
