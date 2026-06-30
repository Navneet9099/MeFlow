import React from 'react';
import { Menu, Search } from 'lucide-react';

export default function Navbar({ 
  title = "FlowMate Dashboard", 
  subtitle = "", 
  onMenuClick, 
  searchQuery, 
  onSearchChange, 
  searchRef,
  rightActions
}) {
  return (
    <header className="flex items-center justify-between pb-5 mb-6 border-b border-border-default bg-transparent">
      {/* Left side: Search or Page Title */}
      <div className="flex items-center gap-4 flex-1">
        {/* Mobile menu trigger */}
        <button
          onClick={onMenuClick}
          className="p-2 rounded-lg border border-border-default bg-white dark:bg-card text-text-secondary hover:bg-card-hover md:hidden transition focus:outline-none"
        >
          <Menu className="w-5 h-5" />
        </button>

        {onSearchChange !== undefined ? (
          /* Search Bar - pill-shaped, light gray background, search icon inside */
          <div className="relative w-full max-w-sm">
            <input
              ref={searchRef}
              type="text"
              placeholder="Search tasks (Ctrl+K)..."
              value={searchQuery || ''}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full bg-gray-100 dark:bg-bg-hover border-none rounded-full pl-10 pr-4 py-2 text-sm text-text-primary placeholder-text-muted focus:ring-2 focus:ring-brand/10 outline-none transition"
            />
            <Search className="w-4 h-4 text-text-muted absolute left-3.5 top-3" />
          </div>
        ) : (
          <div>
            <h1 className="text-2xl font-bold text-text-primary tracking-tight">{title}</h1>
            {subtitle && (
              <p className="text-xs text-text-secondary mt-0.5">{subtitle}</p>
            )}
          </div>
        )}
      </div>

      {/* Right side Actions */}
      {rightActions && (
        <div className="flex items-center space-x-3 shrink-0">
          {rightActions}
        </div>
      )}
    </header>
  );
}
