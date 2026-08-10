import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import TaskRow from './TaskRow';

export default function TaskSection({ title, count, tasks, onToggle, onTaskClick, onAddTask }) {
  const [showAddInput, setShowAddInput] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');

  return (
    <div className="mb-6">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-card-hover/40 rounded-lg">
        <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary">{title}</h3>
        {count !== undefined && <span className="text-[10px] text-text-muted font-bold bg-border-light px-2 py-0.5 rounded-full">{count}</span>}
      </div>

      {/* List Container */}
      <div className="bg-white dark:bg-card rounded-xl border border-border-default overflow-hidden mt-1.5 shadow-card">
        {tasks.length > 0 ? (
          tasks.map(task => (
            <TaskRow 
              key={task._id} 
              task={task} 
              onToggle={onToggle} 
              onClick={onTaskClick} 
            />
          ))
        ) : (
          <div className="text-center text-text-secondary text-xs py-6 px-4 font-medium border-b border-border-light/60">
            No tasks in this section
          </div>
        )}
        
        {/* Inline Add Task Row */}
        {showAddInput ? (
          <div className="flex items-center gap-3 px-4 py-3 bg-card-hover/20">
            <div className="w-4 h-4 rounded-full border-2 border-border-default flex-shrink-0 bg-white dark:bg-bg-hover" />
            <input
              autoFocus
              value={newTaskTitle}
              onChange={e => setNewTaskTitle(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && newTaskTitle.trim()) {
                  onAddTask(newTaskTitle.trim());
                  setNewTaskTitle('');
                  setShowAddInput(false);
                }
                if (e.key === 'Escape') setShowAddInput(false);
              }}
              onBlur={() => {
                if (!newTaskTitle.trim()) {
                  setShowAddInput(false);
                } else {
                  onAddTask(newTaskTitle.trim());
                  setNewTaskTitle('');
                  setShowAddInput(false);
                }
              }}
              placeholder="What needs to be done? Press Enter"
              className="flex-1 text-xs outline-none text-text-primary bg-transparent placeholder:text-text-muted"
            />
          </div>
        ) : (
          <button
            onClick={() => setShowAddInput(true)}
            className="w-full flex items-center gap-3 px-4 py-3 text-xs font-semibold
              text-text-muted hover:text-text-primary hover:bg-card-hover/50
              transition-colors duration-150 text-left"
          >
            <Plus size={14} className="stroke-[3]" />
            <span>Add task</span>
          </button>
        )}
      </div>
    </div>
  );
}
