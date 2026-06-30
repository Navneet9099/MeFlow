import React, { useState } from 'react';
import { Calendar, AlertCircle, CheckCircle2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../api';

export default function TaskCard({ task, onUpdate, onDelete, onEdit, activeSelection = false, isDarkAccent = false }) {
  const [updating, setUpdating] = useState(false);

  const handleToggleStatus = async (e) => {
    e.stopPropagation(); // Avoid triggering details panel drawer
    if (updating) return;
    setUpdating(true);

    const newStatus = task.status === 'done' ? 'todo' : 'done';
    try {
      const res = await api.put(`/api/tasks/${task._id}`, { status: newStatus });
      onUpdate(res.data.task);
      toast.success(newStatus === 'done' ? 'Task marked complete' : 'Task restored to board');
    } catch (err) {
      console.error(err);
      toast.error('Failed to toggle status');
    } finally {
      setUpdating(false);
    }
  };

  const isOverdue = new Date(task.deadline) < new Date() && task.status !== 'done';
  const formattedDate = new Date(task.deadline).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric'
  });

  const subtasks = task.subtasks || [];
  const totalSubtasks = subtasks.length;
  const completedSubtasks = subtasks.filter(s => s.done).length;

  return (
    <div 
      className={`relative rounded-xl transition-all duration-150 flex flex-col justify-between overflow-hidden p-4 select-none cursor-pointer ${
        isDarkAccent
          ? 'bg-[#1f1f1f] text-white dark:bg-white dark:text-ink shadow-sm'
          : 'bg-white text-text-primary dark:bg-card border border-gray-100 dark:border-border-default shadow-sm hover:bg-gray-50/50'
      } ${
        activeSelection 
          ? 'ring-2 ring-brand' 
          : ''
      }`}
    >
      {/* Top Header Content Row */}
      <div className="flex items-start justify-between space-x-3">
        <div className="flex items-start space-x-2.5 min-w-0 flex-grow">
          {/* Circular checkbox */}
          <input
            type="checkbox"
            checked={task.status === 'done'}
            onChange={handleToggleStatus}
            onClick={(e) => e.stopPropagation()}
            disabled={updating}
            className={`w-[18px] h-[18px] rounded-full border focus:ring-0 focus:ring-offset-0 cursor-pointer shrink-0 mt-0.5 ${
              isDarkAccent
                ? 'border-gray-500 text-white focus:ring-offset-ink'
                : 'border-border-default text-[#1f1f1f]'
            }`}
          />
          
          <div className="min-w-0">
            <h4 className={`text-sm font-semibold truncate ${
              task.status === 'done' 
                ? (isDarkAccent ? 'line-through text-gray-500' : 'line-through text-text-secondary/60') 
                : ''
            }`}>
              {task.title}
            </h4>
            
            {/* Description (max 2 lines) */}
            {task.description && (
              <p className={`text-[11px] line-clamp-2 mt-1 leading-normal ${
                isDarkAccent ? 'text-gray-400 dark:text-gray-500' : 'text-text-secondary'
              }`}>
                {task.description}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Metadata Row with CRM Icon-Pills */}
      <div className={`flex items-center justify-between border-t pt-3 mt-3.5 ${
        isDarkAccent ? 'border-gray-800 dark:border-gray-200' : 'border-border-light'
      }`}>
        <div className="flex items-center space-x-2 overflow-hidden">
          {/* Deadline chip */}
          <span className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[9px] font-semibold ${
            isOverdue 
              ? 'bg-red-500/20 text-red-500' 
              : (isDarkAccent ? 'bg-gray-800 text-gray-300 dark:bg-gray-200 dark:text-gray-700' : 'bg-gray-100 dark:bg-bg-hover text-text-secondary')
          }`}>
            <Calendar className="w-2.5 h-2.5 shrink-0" />
            <span>{formattedDate}</span>
            {isOverdue && <AlertCircle className="w-2.5 h-2.5 shrink-0 animate-pulse text-red-500 ml-0.5" />}
          </span>

          {/* Subtasks progress chip */}
          {totalSubtasks > 0 && (
            <span className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[9px] font-semibold ${
              isDarkAccent ? 'bg-gray-800 text-gray-300 dark:bg-gray-200 dark:text-gray-700' : 'bg-gray-100 dark:bg-bg-hover text-text-secondary'
            }`}>
              <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
              <span>{completedSubtasks}/{totalSubtasks}</span>
            </span>
          )}
        </div>

        {/* Assignee Avatar */}
        {task.assignedTo && (
          <img
            src={task.assignedTo.photoURL || 'https://lh3.googleusercontent.com/a/default-user'}
            alt={task.assignedTo.name}
            className="w-5 h-5 rounded-full border border-border-default object-cover shrink-0"
            title={`Assigned to ${task.assignedTo.name}`}
          />
        )}
      </div>

    </div>
  );
}
