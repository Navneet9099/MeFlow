import React from 'react';
import { Check, Calendar } from 'lucide-react';

export default function TaskRow({ task, onToggle, onClick }) {
  const priorityColors = {
    high: '#DC2626',
    medium: '#D97706',
    low: '#059669',
  };

  const isOverdue = (dateStr) => {
    return new Date(dateStr) < new Date() && task.status !== 'done';
  };

  const formatDeadline = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  return (
    <div 
      onClick={() => onClick(task)}
      className="group flex items-center gap-3 px-4 py-2.5 hover:bg-card-hover
        cursor-pointer border-b border-border-light transition-colors relative"
    >
      {/* Priority flag - thin colored bar on left edge */}
      {task.priority && task.priority !== 'low' && (
        <div 
          className="absolute left-0 top-0 bottom-0 w-[3px]"
          style={{ backgroundColor: priorityColors[task.priority] }}
        />
      )}

      {/* Circular checkbox */}
      <button
        onClick={(e) => { e.stopPropagation(); onToggle(task); }}
        className={`w-4.5 h-4.5 rounded-full border-2 flex-shrink-0 
          flex items-center justify-center transition-all duration-150
          ${task.status === 'done' 
            ? 'bg-brand border-brand text-white' 
            : 'border-border-default hover:border-brand/60 bg-white'
          }`}
        style={task.priority === 'high' && task.status !== 'done' 
          ? { borderColor: '#FF6B6B' } : {}}
      >
        {task.status === 'done' && <Check size={11} className="stroke-[3]" />}
      </button>

      {/* Title + meta */}
      <div className="flex-1 min-w-0">
        <p className={`text-sm leading-normal truncate
          ${task.status === 'done' 
            ? 'line-through text-text-muted' 
            : 'text-text-primary'
          }`}>
          {task.title}
        </p>
        {(task.subtasks?.length > 0 || task.orgId) && (
          <div className="flex items-center gap-2 mt-0.5">
            {task.subtasks?.length > 0 && (
              <span className="text-[10px] text-text-muted font-medium">
                {task.subtasks.filter(s => s.done).length}/{task.subtasks.length} subtasks
              </span>
            )}
            {task.orgId && (
              <span className="text-[9px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-border-light text-text-secondary font-bold">
                {task.orgId.name || 'Workspace'}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Right side: deadline chip */}
      {task.deadline && (
        <span className={`text-[10px] px-2 py-0.5 rounded-md font-medium shrink-0
          ${isOverdue(task.deadline) 
            ? 'bg-red-50 text-red-600 border border-red-100' 
            : 'bg-border-light text-text-secondary border border-border-default/30'
          }`}>
          {formatDeadline(task.deadline)}
        </span>
      )}

      {/* Assignee avatar if org task */}
      {task.assignedTo && (
        <img 
          src={task.assignedTo.photoURL || 'https://lh3.googleusercontent.com/a/default-user'} 
          alt={task.assignedTo.name}
          className="w-5 h-5 rounded-full shrink-0 border border-border-default object-cover" 
          title={`Assigned to ${task.assignedTo.name}`}
        />
      )}
    </div>
  );
}
