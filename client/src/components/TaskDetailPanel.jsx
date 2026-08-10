import React, { useEffect, useState } from 'react';
import { X, Trash2, Calendar as CalendarIcon, Flag, FolderOpen, User, Check, Bot } from 'lucide-react';
import api from '../api';

export default function TaskDetailPanel({ task, onClose, onUpdate, onDelete }) {
  const [orgMembers, setOrgMembers] = useState([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [editedTitle, setEditedTitle] = useState('');
  const [editedDesc, setEditedDesc] = useState('');
  const [editingSubtaskId, setEditingSubtaskId] = useState(null);
  const [editedSubtaskTitle, setEditedSubtaskTitle] = useState('');

  const priorityColors = {
    high: '#DC2626',
    medium: '#D97706',
    low: '#059669',
  };

  useEffect(() => {
    if (task) {
      setEditedTitle(task.title || '');
      setEditedDesc(task.description || '');
    }
  }, [task]);

  // Fetch org members if org task
  useEffect(() => {
    if (!task || !task.orgId) {
      setOrgMembers([]);
      return;
    }

    const fetchMembers = async () => {
      setLoadingMembers(true);
      try {
        const orgId = task.orgId._id || task.orgId;
        const res = await api.get(`/api/orgs/${orgId}`);
        if (res.data.org && res.data.org.members) {
          setOrgMembers(res.data.org.members.map(m => m.userId));
        }
      } catch (err) {
        console.error('Error fetching org members in panel:', err);
      } finally {
        setLoadingMembers(false);
      }
    };

    fetchMembers();
  }, [task]);

  if (!task) return null;

  const handleToggleStatus = () => {
    const nextStatus = task.status === 'done' ? 'todo' : 'done';
    onUpdate('status', nextStatus);
  };

  const handleToggleSubtask = (subId, currentDone) => {
    const updatedSubtasks = task.subtasks.map(s => 
      s._id === subId ? { ...s, done: !currentDone } : s
    );
    onUpdate('subtasks', updatedSubtasks);
  };

  const handleSaveSubtaskTitle = (subId) => {
    const cleanTitle = editedSubtaskTitle.trim();
    if (!cleanTitle) {
      setEditingSubtaskId(null);
      return;
    }

    const updatedSubtasks = task.subtasks.map(s =>
      s._id === subId ? { ...s, title: cleanTitle } : s
    );
    setEditingSubtaskId(null);
    onUpdate('subtasks', updatedSubtasks);
  };

  const orgName = task.orgId?.name || (typeof task.orgId === 'string' ? 'Workspace' : '');

  const formatDeadline = (dateStr) => {
    if (!dateStr) return '';
    return new Date(dateStr).toISOString().split('T')[0];
  };

  return (
    <div className="fixed right-0 top-0 bottom-0 w-[380px] bg-white dark:bg-card border-l border-border-default shadow-panel z-40 flex flex-col animate-slide-in">
      
      {/* Drawer Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-border-light bg-card-hover/20">
        <button 
          onClick={onClose} 
          className="p-1 rounded hover:bg-border-light text-text-secondary hover:text-text-primary transition"
          title="Close details"
        >
          <X size={18} />
        </button>
        <button 
          onClick={() => onDelete(task._id)} 
          className="p-1.5 rounded hover:bg-red-50 text-text-secondary hover:text-priority-high-text transition"
          title="Delete task"
        >
          <Trash2 size={16} />
        </button>
      </div>

      {/* Drawer Body - scrollable */}
      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
        
        {/* Title Checkbox Input */}
        <div className="flex items-start gap-3">
          <button
            onClick={handleToggleStatus}
            className={`mt-1.5 w-4.5 h-4.5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all duration-150
              ${task.status === 'done' 
                ? 'bg-brand border-brand text-white' 
                : 'border-border-default hover:border-brand/60 bg-white'
              }`}
          >
            {task.status === 'done' && <Check size={11} className="stroke-[3]" />}
          </button>
          <input
            value={editedTitle}
            onChange={e => setEditedTitle(e.target.value)}
            onBlur={() => {
              if (editedTitle.trim() && editedTitle.trim() !== task.title) {
                onUpdate('title', editedTitle.trim());
              }
            }}
            placeholder="Task title"
            className="flex-1 text-sm font-semibold text-text-primary outline-none border-b border-transparent focus:border-brand/40 pb-0.5 pt-0.5"
          />
        </div>

        {/* Description textarea */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-text-secondary uppercase tracking-wider block">Description</label>
          <textarea
            value={editedDesc}
            onChange={e => setEditedDesc(e.target.value)}
            onBlur={() => {
              if (editedDesc !== task.description) {
                onUpdate('description', editedDesc);
              }
            }}
            placeholder="Add description..."
            rows={4}
            className="w-full text-xs text-text-secondary bg-transparent hover:bg-card-hover/30 focus:bg-white border border-transparent hover:border-border-light focus:border-brand/40 rounded-lg p-2.5 outline-none transition resize-none leading-relaxed"
          />
        </div>

        {/* Metadata Details Grid */}
        <div className="space-y-3.5 border-y border-border-light py-4">
          
          {/* Deadline */}
          <div className="flex items-center gap-3 text-xs">
            <span className="text-text-muted w-5 flex justify-center"><CalendarIcon size={15} /></span>
            <span className="text-text-secondary w-20 font-semibold uppercase tracking-wider text-[9px]">Deadline</span>
            <div className="relative flex-1">
              <input
                type="date"
                value={formatDeadline(task.deadline)}
                onChange={(e) => onUpdate('deadline', new Date(e.target.value).toISOString())}
                className="w-full bg-card-hover hover:bg-border-light border border-transparent rounded-lg px-2.5 py-1.5 text-xs text-text-primary font-semibold outline-none cursor-pointer transition"
              />
            </div>
          </div>

          {/* Priority */}
          <div className="flex items-center gap-3 text-xs">
            <span className="text-text-muted w-5 flex justify-center"><Flag size={15} /></span>
            <span className="text-text-secondary w-20 font-semibold uppercase tracking-wider text-[9px]">Priority</span>
            <div className="flex-1">
              <select
                value={task.priority || 'medium'}
                onChange={(e) => onUpdate('priority', e.target.value)}
                className="w-full bg-card-hover hover:bg-border-light border border-transparent rounded-lg px-2.5 py-1.5 text-xs text-text-primary font-semibold outline-none cursor-pointer transition"
              >
                <option value="low">🟢 Low</option>
                <option value="medium">🟡 Medium</option>
                <option value="high">🔴 High</option>
              </select>
            </div>
          </div>

          {/* List Workspace */}
          <div className="flex items-center gap-3 text-xs">
            <span className="text-text-muted w-5 flex justify-center"><FolderOpen size={15} /></span>
            <span className="text-text-secondary w-20 font-semibold uppercase tracking-wider text-[9px]">Workspace</span>
            <span className="font-semibold text-text-primary px-2.5 py-1 rounded-lg bg-border-light border border-border-default/20 text-xs">
              {orgName || 'Personal'}
            </span>
          </div>

          {/* Assignee */}
          {task.orgId && (
            <div className="flex items-center gap-3 text-xs">
              <span className="text-text-muted w-5 flex justify-center"><User size={15} /></span>
              <span className="text-text-secondary w-20 font-semibold uppercase tracking-wider text-[9px]">Assignee</span>
              <div className="flex-1">
                <select
                  value={task.assignedTo?._id || task.assignedTo || ''}
                  onChange={(e) => onUpdate('assignedTo', e.target.value || null)}
                  className="w-full bg-card-hover hover:bg-border-light border border-transparent rounded-lg px-2.5 py-1.5 text-xs text-text-primary font-semibold outline-none cursor-pointer transition"
                  disabled={loadingMembers}
                >
                  <option value="">Unassigned Teammate</option>
                  {orgMembers.map(member => (
                    <option key={member._id} value={member._id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Subtask Breakdown Editor */}
        <div className="space-y-2">
          <label className="text-[10px] font-bold text-text-secondary uppercase tracking-wider block flex items-center space-x-1">
            <Bot size={13} className="text-brand shrink-0" />
            <span>AI Task Breakdown Checklist</span>
          </label>
          
          {task.subtasks && task.subtasks.length > 0 ? (
            <div className="space-y-1.5 max-h-56 overflow-y-auto">
              {task.subtasks.map((sub) => (
                <div 
                  key={sub._id}
                  className="flex items-center justify-between p-2.5 bg-card-hover rounded-xl border border-border-light text-[11px] hover:bg-border-light/35 transition"
                >
                  <div className="flex items-center space-x-2.5 min-w-0 pr-2">
                    <input
                      type="checkbox"
                      checked={sub.done}
                      onChange={() => handleToggleSubtask(sub._id, sub.done)}
                      className="w-3.5 h-3.5 rounded border border-border-default accent-brand cursor-pointer shrink-0"
                    />
                    {editingSubtaskId === sub._id ? (
                      <input
                        value={editedSubtaskTitle}
                        autoFocus
                        onChange={(e) => setEditedSubtaskTitle(e.target.value)}
                        onBlur={() => handleSaveSubtaskTitle(sub._id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveSubtaskTitle(sub._id);
                          if (e.key === 'Escape') setEditingSubtaskId(null);
                        }}
                        className="min-w-0 flex-1 bg-white border border-brand/40 rounded px-2 py-1 text-[11px] font-medium text-text-primary outline-none"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSubtaskId(sub._id);
                          setEditedSubtaskTitle(sub.title || '');
                        }}
                        className={`truncate font-medium text-left text-text-primary hover:underline ${sub.done ? 'line-through text-text-secondary/60' : ''}`}
                        title="Click to edit subtask title"
                      >
                        {sub.title}
                      </button>
                    )}
                  </div>
                  <span className="shrink-0 font-mono text-[9px] text-text-secondary bg-white px-2 py-0.5 rounded border border-border-default/60">
                    {sub.timeEstimate}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-text-muted italic bg-card-hover/40 border border-dashed border-border-light rounded-xl p-4 text-center">
              No breakdown subtasks generated for this task yet.
            </p>
          )}
        </div>

      </div>
    </div>
  );
}
