import React from 'react';

export default function SidebarItem({ icon, dot, label, count, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold
        transition-all duration-150 group outline-none select-none
        ${active 
          ? 'bg-brand/10 dark:bg-brand/20 text-brand dark:text-white font-bold shadow-sm border-l-2 border-brand' 
          : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary border-l-2 border-transparent'
        }`}
    >
      {icon && <span className="text-sm shrink-0 flex items-center justify-center">{icon}</span>}
      {dot && (
        <span 
          className="w-2 h-2 rounded-full shrink-0 shadow-sm" 
          style={{ backgroundColor: dot }} 
        />
      )}
      <span className="flex-1 text-left truncate">{label}</span>
      {count !== undefined && count !== null && (
        <span className={`text-[10px] shrink-0 font-bold ml-auto px-2 py-0.5 rounded-full ${
          active
            ? 'bg-brand text-white dark:bg-white dark:text-text-primary'
            : 'bg-surface-secondary dark:bg-surface-card text-text-secondary border border-border-subtle'
        }`}>
          {count}
        </span>
      )}
    </button>
  );
}
