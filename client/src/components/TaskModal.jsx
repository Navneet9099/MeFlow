import React, { useState, useEffect } from 'react';
import { X, Loader2, Calendar as CalendarIcon, Tag, User as UserIcon } from 'lucide-react';
import api from '../api';
import { toast } from 'react-hot-toast';

export default function TaskModal({ isOpen, onClose, onSave, task = null, orgs = [] }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [deadline, setDeadline] = useState('');
  const [orgId, setOrgId] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [members, setMembers] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [loadingMembers, setLoadingMembers] = useState(false);

  const [createdTask, setCreatedTask] = useState(null);
  const [subtasks, setSubtasks] = useState([]);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [newSubtaskTime, setNewSubtaskTime] = useState('30 mins');
  const [editingIndex, setEditingIndex] = useState(null);
  const [editingField, setEditingField] = useState('');

  useEffect(() => {
    if (task) {
      setTitle(task.title || '');
      setDescription(task.description || '');
      setPriority(task.priority || 'medium');
      if (task.deadline) {
        setDeadline(new Date(task.deadline).toISOString().split('T')[0]);
      } else {
        setDeadline('');
      }
      setOrgId(task.orgId?._id || task.orgId || '');
      setAssignedTo(task.assignedTo?._id || task.assignedTo || '');
      setSubtasks(task.subtasks || []);
    } else {
      setTitle('');
      setDescription('');
      setPriority('medium');
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      setDeadline(tomorrow.toISOString().split('T')[0]);
      setOrgId('');
      setAssignedTo('');
      setSubtasks([]);
    }
    setCreatedTask(null);
  }, [task, isOpen]);

  useEffect(() => {
    if (!orgId) {
      setMembers([]);
      setAssignedTo('');
      return;
    }

    const fetchOrgMembers = async () => {
      setLoadingMembers(true);
      try {
        const res = await api.get(`/api/orgs/${orgId}`);
        if (res.data.org && res.data.org.members) {
          setMembers(res.data.org.members.map(m => m.userId));
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingMembers(false);
      }
    };

    fetchOrgMembers();
  }, [orgId]);

  if (!isOpen) return null;

  const handleClose = () => {
    if (createdTask) {
      onSave(createdTask, 'create');
      setCreatedTask(null);
    }
    onClose();
  };

  const handleFinalizeSubtasks = async () => {
    setSubmitting(true);
    try {
      const res = await api.put(`/api/tasks/${createdTask._id}`, { subtasks });
      onSave(res.data.task, 'create');
      toast.success('Task finalized with subtasks! ✨');
      setCreatedTask(null);
      onClose();
    } catch (err) {
      console.error(err);
      toast.error('Failed to finalize subtasks');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error('Title is required');
      return;
    }
    if (!deadline) {
      toast.error('Deadline is required');
      return;
    }

    setSubmitting(true);
    const taskPayload = {
      title: title.trim(),
      description: description.trim(),
      priority,
      deadline: new Date(deadline).toISOString(),
      orgId: orgId || null,
      assignedTo: assignedTo || null
    };

    try {
      if (task) {
        const res = await api.put(`/api/tasks/${task._id}`, { ...taskPayload, subtasks });
        onSave(res.data.task, 'edit');
        toast.success('Task updated ✓');
        onClose();
      } else {
        const res = await api.post('/api/tasks', taskPayload);
        const savedTask = res.data.task;
        setCreatedTask(savedTask);
        setSubtasks(savedTask.subtasks || []);
        toast.success(`Task created! AI generated ${savedTask.subtasks?.length || 0} subtasks ✨`);
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.error || 'Failed to save task');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdTask) {
    const completedCount = subtasks.filter(s => s.done).length;
    const totalCount = subtasks.length;
    const progressPercentage = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-[4px]">
        <div 
          className="w-full max-w-[520px] bg-white dark:bg-card border border-border-default rounded-2xl shadow-modal relative overflow-hidden flex flex-col max-h-[90vh] p-7"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between pb-4 border-b border-border-light">
            <div>
              <h2 className="text-lg font-bold text-text-primary uppercase tracking-wide">
                Review AI Subtasks
              </h2>
              <p className="text-[11px] text-text-secondary mt-0.5">Customize the task breakdown generated by Gemini.</p>
            </div>
            <button 
              onClick={handleClose}
              className="p-1 rounded-lg text-text-secondary hover:bg-border-light hover:text-text-primary transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="py-5 overflow-y-auto flex-grow space-y-4 pr-1">
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-text-primary">Breakdown Progress</span>
                <span className="text-text-secondary font-medium">{completedCount}/{totalCount} Complete</span>
              </div>
              <div className="w-full bg-border-light rounded-full h-2">
                <div className="bg-brand h-2 rounded-full transition-all duration-300" style={{ width: `${progressPercentage}%` }}></div>
              </div>
            </div>

            <div className="space-y-2">
              {subtasks.map((sub, idx) => (
                <div 
                  key={sub._id || idx}
                  className="flex items-center justify-between p-2.5 bg-card-hover rounded-xl border border-border-default/60 text-xs"
                >
                  <div className="flex items-center space-x-3 min-w-0 flex-grow pr-2">
                    <input
                      type="checkbox"
                      checked={sub.done}
                      onChange={(e) => {
                        const updated = [...subtasks];
                        updated[idx].done = e.target.checked;
                        setSubtasks(updated);
                      }}
                      className="w-4 h-4 rounded border border-border-default accent-brand cursor-pointer shrink-0"
                    />
                    
                    {editingIndex === idx && editingField === 'title' ? (
                      <input
                        type="text"
                        value={sub.title}
                        autoFocus
                        onChange={(e) => {
                          const updated = [...subtasks];
                          updated[idx].title = e.target.value;
                          setSubtasks(updated);
                        }}
                        onBlur={() => setEditingIndex(null)}
                        className="text-xs font-semibold border border-brand/50 bg-white dark:bg-bg-hover text-text-primary rounded px-2 py-1 outline-none w-full"
                      />
                    ) : (
                      <span 
                        onClick={() => { setEditingIndex(idx); setEditingField('title'); }}
                        className="font-semibold text-text-primary truncate hover:underline cursor-pointer"
                        title="Click to edit subtask name"
                      >
                        {sub.title}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    {editingIndex === idx && editingField === 'time' ? (
                      <input
                        type="text"
                        value={sub.timeEstimate}
                        autoFocus
                        onChange={(e) => {
                          const updated = [...subtasks];
                          updated[idx].timeEstimate = e.target.value;
                          setSubtasks(updated);
                        }}
                        onBlur={() => setEditingIndex(null)}
                        className="text-[10px] font-mono border border-brand/50 bg-white dark:bg-bg-hover text-text-primary rounded px-1.5 py-0.5 outline-none w-16 text-center"
                      />
                    ) : (
                      <span 
                        onClick={() => { setEditingIndex(idx); setEditingField('time'); }}
                        className="font-mono text-[9px] text-text-secondary bg-white dark:bg-bg-hover px-2 py-0.5 rounded border border-border-default hover:border-brand/40 cursor-pointer"
                        title="Click to edit time estimate"
                      >
                        {sub.timeEstimate}
                      </span>
                    )}

                    <button
                      onClick={() => setSubtasks(subtasks.filter((_, i) => i !== idx))}
                      className="p-1 text-text-secondary hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                      title="Remove subtask"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center space-x-2 border-t border-border-light pt-4 mt-2">
              <input 
                type="text"
                placeholder="Add subtask title..."
                value={newSubtaskTitle}
                onChange={(e) => setNewSubtaskTitle(e.target.value)}
                className="flex-grow text-xs bg-white dark:bg-bg-hover border border-border-default text-text-primary rounded-lg px-3 py-2 focus:border-brand focus:ring-2 focus:ring-brand/10 outline-none transition"
              />
              <input 
                type="text"
                placeholder="e.g. 1 hour"
                value={newSubtaskTime}
                onChange={(e) => setNewSubtaskTime(e.target.value)}
                className="w-24 text-xs bg-white dark:bg-bg-hover border border-border-default text-text-primary rounded-lg px-3 py-2 focus:border-brand focus:ring-2 focus:ring-brand/10 outline-none transition text-center"
              />
              <button 
                type="button"
                onClick={() => {
                  if (!newSubtaskTitle.trim()) return;
                  setSubtasks([...subtasks, { title: newSubtaskTitle.trim(), timeEstimate: newSubtaskTime.trim(), done: false }]);
                  setNewSubtaskTitle('');
                  setNewSubtaskTime('30 mins');
                }}
                className="px-4 py-2 bg-brand text-white text-xs font-semibold rounded-lg hover:bg-brand-hover transition shrink-0 shadow-sm"
              >
                Add
              </button>
            </div>
          </div>

          <div className="flex justify-end items-center space-x-3 pt-4 border-t border-border-light">
            <button
              onClick={handleFinalizeSubtasks}
              disabled={submitting}
              className="px-5 py-2.5 bg-brand hover:bg-brand-hover text-white font-medium rounded-lg text-sm transition shadow-sm flex items-center space-x-2 disabled:opacity-75"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <span>Done — Add to Board</span>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-[4px]">
      <div 
        className="w-full max-w-[520px] bg-white dark:bg-card border border-border-default rounded-2xl shadow-modal relative overflow-hidden flex flex-col max-h-[90vh] p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-border-light">
          <h2 className="text-lg font-bold text-text-primary uppercase tracking-wide">
            {task ? 'Edit Task' : 'Create Task'}
          </h2>
          <button 
            onClick={handleClose}
            className="p-1 rounded-lg text-text-secondary hover:bg-border-light hover:text-text-primary transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="py-5 overflow-y-auto space-y-4 flex-grow pr-1">
          <div>
            <label className="block text-[13px] font-semibold text-text-secondary mb-1.5">Task Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Code API endpoints"
              className="w-full bg-white dark:bg-bg-hover border border-border-default focus:border-brand focus:ring-4 focus:ring-brand/10 outline-none text-text-primary rounded-lg px-3.5 py-2.5 transition text-sm"
              disabled={submitting}
              required
            />
          </div>

          <div>
            <label className="block text-[13px] font-semibold text-text-secondary mb-1.5">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add details..."
              rows={3}
              className="w-full bg-white dark:bg-bg-hover border border-border-default focus:border-brand focus:ring-4 focus:ring-brand/10 outline-none text-text-primary rounded-lg px-3.5 py-2.5 transition text-sm resize-none"
              disabled={submitting}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[13px] font-semibold text-[#374151] mb-1.5">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full bg-white border border-border-default focus:border-brand focus:ring-4 focus:ring-brand/10 outline-none text-text-primary rounded-lg px-3.5 py-2.5 transition text-sm cursor-pointer"
                disabled={submitting}
              >
                <option value="low"> Low</option>
                <option value="medium"> Medium</option>
                <option value="high"> High</option>
              </select>
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#374151] mb-1.5">Deadline *</label>
              <div className="relative">
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full bg-white border border-border-default focus:border-brand focus:ring-4 focus:ring-brand/10 outline-none text-text-primary rounded-lg pl-10 pr-3.5 py-2.5 transition text-sm cursor-pointer"
                  disabled={submitting}
                  required
                />
                <CalendarIcon className="w-4 h-4 text-text-secondary absolute left-3 top-3.5" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[13px] font-semibold text-[#374151] mb-1.5">Workspace Scope</label>
              <div className="relative">
                <select
                  value={orgId}
                  onChange={(e) => setOrgId(e.target.value)}
                  className="w-full bg-white border border-border-default focus:border-brand focus:ring-4 focus:ring-brand/10 outline-none text-text-primary rounded-lg pl-10 pr-3.5 py-2.5 transition text-sm cursor-pointer"
                  disabled={submitting}
                >
                  <option value="">None (Personal Task)</option>
                  {orgs.map((org) => (
                    <option key={org._id} value={org._id}>
                      {org.name}
                    </option>
                  ))}
                </select>
                <Tag className="w-4 h-4 text-text-secondary absolute left-3 top-3.5" />
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#374151] mb-1.5">Teammate Assignee</label>
              <div className="relative">
                <select
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                  className="w-full bg-white border border-border-default focus:border-brand focus:ring-4 focus:ring-brand/10 outline-none text-text-primary rounded-lg pl-10 pr-3.5 py-2.5 transition text-sm cursor-pointer disabled:opacity-60"
                  disabled={submitting || !orgId || loadingMembers}
                >
                  {loadingMembers ? (
                    <option>Loading members...</option>
                  ) : !orgId ? (
                    <option value="">Select workspace first</option>
                  ) : (
                    <>
                      <option value="">Unassigned</option>
                      {members.map((member) => (
                        <option key={member._id} value={member._id}>
                          {member.name}
                        </option>
                      ))}
                    </>
                  )}
                </select>
                <UserIcon className="w-4 h-4 text-text-secondary absolute left-3 top-3.5" />
              </div>
            </div>
          </div>

          {task && (
            <div className="space-y-3 pt-2 border-t border-border-light mt-4">
              <label className="block text-[13px] font-semibold text-[#374151]">Subtask Checklist</label>
              
              {subtasks.length > 0 && (
                <div className="space-y-1">
                  <div className="w-full bg-border-light rounded-full h-1.5">
                    <div 
                      className="bg-brand h-1.5 rounded-full transition-all duration-300" 
                      style={{ width: `${subtasks.filter(s => s.done).length / subtasks.length * 100}%` }}
                    ></div>
                  </div>
                </div>
              )}

              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {subtasks.map((sub, idx) => (
                  <div 
                    key={sub._id || idx}
                    className="flex items-center justify-between p-2 bg-card-hover rounded-xl border border-border-default/60 text-xs"
                  >
                    <div className="flex items-center space-x-2.5 min-w-0 flex-grow pr-2">
                      <input
                        type="checkbox"
                        checked={sub.done}
                        onChange={(e) => {
                          const updated = [...subtasks];
                          updated[idx].done = e.target.checked;
                          setSubtasks(updated);
                        }}
                        className="w-3.5 h-3.5 rounded border border-border-default accent-brand cursor-pointer shrink-0"
                      />
                      
                      {editingIndex === idx && editingField === 'title' ? (
                        <input
                          type="text"
                          value={sub.title}
                          autoFocus
                          onChange={(e) => {
                            const updated = [...subtasks];
                            updated[idx].title = e.target.value;
                            setSubtasks(updated);
                          }}
                          onBlur={() => setEditingIndex(null)}
                          className="text-xs font-semibold border border-brand/50 bg-white rounded px-2 py-0.5 outline-none w-full"
                        />
                      ) : (
                        <span 
                          onClick={() => { setEditingIndex(idx); setEditingField('title'); }}
                          className={`font-semibold text-text-primary truncate hover:underline cursor-pointer ${sub.done ? 'line-through text-text-secondary/60' : ''}`}
                        >
                          {sub.title}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center space-x-2 shrink-0">
                      {editingIndex === idx && editingField === 'time' ? (
                        <input
                          type="text"
                          value={sub.timeEstimate}
                          autoFocus
                          onChange={(e) => {
                            const updated = [...subtasks];
                            updated[idx].timeEstimate = e.target.value;
                            setSubtasks(updated);
                          }}
                          onBlur={() => setEditingIndex(null)}
                          className="text-[10px] font-mono border border-brand/50 bg-white rounded px-1.5 py-0.5 outline-none w-14 text-center"
                        />
                      ) : (
                        <span 
                          onClick={() => { setEditingIndex(idx); setEditingField('time'); }}
                          className="font-mono text-[9px] text-text-secondary bg-white px-1.5 py-0.5 rounded border border-border-default hover:border-brand/40 cursor-pointer"
                        >
                          {sub.timeEstimate}
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => setSubtasks(subtasks.filter((_, i) => i !== idx))}
                        className="p-1 text-text-secondary hover:text-red-600 hover:bg-red-50 rounded transition"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center space-x-2 pt-2 border-t border-border-light/60">
                <input 
                  type="text"
                  placeholder="New subtask..."
                  value={newSubtaskTitle}
                  onChange={(e) => setNewSubtaskTitle(e.target.value)}
                  className="flex-grow text-xs bg-white border border-border-default rounded-lg px-2.5 py-1.5 focus:border-brand focus:ring-2 focus:ring-brand/10 outline-none transition"
                />
                <input 
                  type="text"
                  placeholder="30 mins"
                  value={newSubtaskTime}
                  onChange={(e) => setNewSubtaskTime(e.target.value)}
                  className="w-20 text-xs bg-white border border-border-default rounded-lg px-2.5 py-1.5 focus:border-brand focus:ring-2 focus:ring-brand/10 outline-none transition text-center"
                />
                <button 
                  type="button"
                  onClick={() => {
                    if (!newSubtaskTitle.trim()) return;
                    setSubtasks([...subtasks, { title: newSubtaskTitle.trim(), timeEstimate: newSubtaskTime.trim(), done: false }]);
                    setNewSubtaskTitle('');
                    setNewSubtaskTime('30 mins');
                  }}
                  className="px-3 py-1.5 bg-brand text-white text-xs font-semibold rounded-lg hover:bg-brand-hover transition shrink-0"
                >
                  Add
                </button>
              </div>
            </div>
          )}
        </form>

        <div className="flex justify-end items-center space-x-3 pt-4 border-t border-border-light">
          <button
            type="button"
            onClick={handleClose}
            className="px-5 py-2.5 bg-white border border-border-default text-[#374151] hover:bg-card-hover rounded-lg text-sm transition"
            disabled={submitting}
          >
            Cancel
          </button>
          
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="px-5 py-2.5 bg-brand hover:bg-brand-hover text-white font-medium rounded-lg text-sm transition shadow-sm flex items-center space-x-2 disabled:opacity-75"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generating subtasks...</span>
              </>
            ) : (
              <span>{task ? 'Save Changes' : 'Create Task'}</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
