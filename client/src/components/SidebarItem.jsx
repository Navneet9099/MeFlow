import React from 'react';

export default function SidebarItem({ icon, dot, label, count, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm 
        transition-all duration-150 group outline-none font-medium
        ${active 
          ? 'bg-gray-100 dark:bg-bg-hover text-text-primary' 
          : 'text-text-secondary hover:bg-gray-50 dark:hover:bg-bg-hover/30 hover:text-text-primary'
        }`}
    >
      {icon && <span className="text-sm shrink-0 flex items-center justify-center">{icon}</span>}
      {dot && (
        <span 
          className="w-1.5 h-1.5 rounded-full shrink-0" 
          style={{ backgroundColor: dot }} 
        />
      )}
      <span className="flex-1 text-left truncate">{label}</span>
      {count !== undefined && count > 0 && (
        <span className="text-[11px] text-text-muted shrink-0 font-medium ml-auto">
          {count}
        </span>
      )}
    </button>
  );
}
