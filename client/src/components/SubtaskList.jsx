import React from 'react';

export default function SubtaskList({ subtasks = [], onToggleSubtask, disabled = false }) {
  if (subtasks.length === 0) {
    return <p className="text-xs text-textSecondary/60 italic">No subtasks generated</p>;
  }

  return (
    <div className="space-y-1.5">
      {subtasks.map((sub) => (
        <div 
          key={sub._id}
          onClick={() => !disabled && onToggleSubtask(sub._id)}
          className={`flex items-center justify-between p-2 rounded-lg bg-surface/50 border border-customBorder/40 transition text-xs select-none ${
            disabled ? 'opacity-80 cursor-default' : 'hover:bg-surface-elevated/40 cursor-pointer'
          }`}
        >
          <div className="flex items-center space-x-2.5 min-w-0 pr-2">
            <input
              type="checkbox"
              checked={sub.done}
              onChange={() => {}} // Controlled via onClick on parent
              disabled={disabled}
              className="w-3.5 h-3.5 rounded border border-customBorder accent-primary outline-none"
            />
            <span className={`truncate text-textPrimary ${sub.done ? 'line-through text-textSecondary/60' : ''}`}>
              {sub.title}
            </span>
          </div>
          
          <span className="shrink-0 font-mono text-[10px] text-textSecondary bg-surface px-1.5 py-0.5 rounded border border-customBorder">
            {sub.timeEstimate}
          </span>
        </div>
      ))}
    </div>
  );
}
