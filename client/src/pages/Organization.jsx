import React, { useState, useEffect } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { 
  Plus, Users, Shield, Trash2, Mail, Link as LinkIcon, 
  ArrowLeft, PlusCircle, Check, X, HelpCircle 
} from 'lucide-react';
import Layout from '../components/Layout';
import OrgCard from '../components/OrgCard';
import TaskCard from '../components/TaskCard';
import TaskModal from '../components/TaskModal';
import Skeleton from '../components/Skeleton';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-hot-toast';

export default function Organization() {
  const { user } = useAuth();
  
  const [orgs, setOrgs] = useState([]);
  const [selectedOrg, setSelectedOrg] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  
  // Input fields
  const [newOrgName, setNewOrgName] = useState('');
  const [newOrgDesc, setNewOrgDesc] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviting, setInviting] = useState(false);
  const [copied, setCopied] = useState(false);
  
  // Right Panel Task Details state
  const [selectedTask, setSelectedTask] = useState(null);
  const [orgMembers, setOrgMembers] = useState([]);
  const [loadingMembers, setLoadingMembers] = useState(false);

  useEffect(() => {
    fetchOrgs();
  }, []);

  // Fetch organization members if selected task is updated
  useEffect(() => {
    if (!selectedTask || !selectedOrg) {
      setOrgMembers([]);
      return;
    }
    setOrgMembers(selectedOrg.members.map(m => m.userId));
  }, [selectedTask, selectedOrg]);

  const fetchOrgs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/orgs');
      setOrgs(res.data.orgs || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load organizations');
    } finally {
      setLoading(false);
    }
  };

  const fetchOrgDetails = async (orgId) => {
    setLoading(true);
    try {
      const res = await api.get(`/api/orgs/${orgId}`);
      setSelectedOrg(res.data.org);
      setTasks(res.data.tasks || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load workspace details');
      setSelectedOrg(null);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateOrgSubmit = async (e) => {
    e.preventDefault();
    if (!newOrgName.trim()) {
      toast.error('Organization name is required');
      return;
    }

    try {
      const res = await api.post('/api/orgs', {
        name: newOrgName.trim(),
        description: newOrgDesc.trim()
      });
      toast.success('Organization created successfully ✓');
      setIsCreateOpen(false);
      setNewOrgName('');
      setNewOrgDesc('');
      fetchOrgs();
      fetchOrgDetails(res.data.org._id);
    } catch (err) {
      console.error(err);
      toast.error('Failed to create organization');
    }
  };

  const handleSendInviteSubmit = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim() || !selectedOrg) return;

    setInviting(true);
    try {
      await api.post(`/api/orgs/${selectedOrg._id}/invite`, { email: inviteEmail.trim() });
      toast.success(`Invite sent to ${inviteEmail} ✓`);
      setInviteEmail('');
      setIsInviteOpen(false);
    } catch (err) {
      console.error(err);
      toast.error('Failed to send invite');
    } finally {
      setInviting(false);
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (!selectedOrg) return;
    if (!window.confirm('Are you sure you want to remove this teammate?')) return;

    try {
      await api.delete(`/api/orgs/${selectedOrg._id}/member/${memberId}`);
      toast.success('Teammate removed ✓');
      fetchOrgDetails(selectedOrg._id);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.error || 'Failed to remove member');
    }
  };

  const copyInviteLink = () => {
    if (!selectedOrg) return;
    const link = `${window.location.origin}/join/${selectedOrg.inviteToken}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    toast.success('Invite link copied ✓');
    setTimeout(() => setCopied(false), 2000);
  };

  // Drag and Drop for Org Board
  const onDragEnd = async (result) => {
    const { source, destination, draggableId } = result;
    if (!destination) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    const updatedTasks = Array.from(tasks);
    const moved = updatedTasks.find(t => t._id === draggableId);
    if (!moved) return;

    const originalStatus = moved.status;
    moved.status = destination.droppableId;
    setTasks(updatedTasks);

    if (selectedTask && selectedTask._id === draggableId) {
      setSelectedTask(prev => ({ ...prev, status: destination.droppableId }));
    }

    try {
      const res = await api.put(`/api/tasks/${draggableId}`, { status: destination.droppableId });
      setTasks(prev => prev.map(t => t._id === draggableId ? res.data.task : t));
    } catch (err) {
      console.error('Drag update failed:', err);
      toast.error('Failed to save task status');
      setTasks(prev => prev.map(t => t._id === draggableId ? { ...t, status: originalStatus } : t));
      if (selectedTask && selectedTask._id === draggableId) {
        setSelectedTask(prev => ({ ...prev, status: originalStatus }));
      }
    }
  };

  const handleUpdateRightPanelField = async (field, value) => {
    if (!selectedTask) return;

    // Optimistic Update
    const updatedTask = { ...selectedTask, [field]: value };
    setSelectedTask(updatedTask);
    setTasks(prev => prev.map(t => t._id === selectedTask._id ? { ...t, [field]: value } : t));

    try {
      const res = await api.put(`/api/tasks/${selectedTask._id}`, { [field]: value });
      setTasks(prev => prev.map(t => t._id === selectedTask._id ? res.data.task : t));
      setSelectedTask(res.data.task);
    } catch (err) {
      console.error(err);
      toast.error('Failed to save update');
    }
  };

  const handleToggleSubtaskRightPanel = async (subtaskId, isChecked) => {
    if (!selectedTask) return;
    const updatedSubtasks = selectedTask.subtasks.map(sub => 
      sub._id === subtaskId ? { ...sub, done: isChecked } : sub
    );
    await handleUpdateRightPanelField('subtasks', updatedSubtasks);
  };

  const handleTaskDeleteRightPanel = async () => {
    if (!selectedTask) return;
    if (window.confirm('Are you sure you want to delete this task?')) {
      const taskId = selectedTask._id;
      try {
        await api.delete(`/api/tasks/${taskId}`);
        setTasks(prev => prev.filter(t => t._id !== taskId));
        setSelectedTask(null);
        toast.success('Task deleted successfully');
      } catch (err) {
        console.error(err);
        toast.error('Failed to delete task');
      }
    }
  };

  const handleSaveModalTask = (savedTask, type) => {
    if (type === 'create') {
      setTasks(prev => [savedTask, ...prev]);
    } else {
      setTasks(prev => prev.map(t => t._id === savedTask._id ? savedTask : t));
    }
  };

  // Group tasks
  const columns = {
    todo: { name: 'To Do', color: 'border-t-status-todo-text', tasks: tasks.filter(t => t.status === 'todo' || !t.status) },
    inprogress: { name: 'In Progress', color: 'border-t-status-inprogress-text', tasks: tasks.filter(t => t.status === 'inprogress') },
    done: { name: 'Completed', color: 'border-t-status-done-text', tasks: tasks.filter(t => t.status === 'done') }
  };

  return (
    <Layout 
      title={selectedOrg ? `${selectedOrg.name} Detail` : "Workspaces"}
      mobileSidebarOpen={mobileSidebarOpen}
      setMobileSidebarOpen={setMobileSidebarOpen}
    >
      <div className="flex h-full w-full min-h-[calc(100vh-8rem)]">
        
        {/* Main Workspaces Layout Container */}
        <div className="flex-grow min-w-0 pr-4 space-y-6">
          
          {loading && !selectedOrg ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Skeleton height="150px" borderRadius="12px" />
              <Skeleton height="150px" borderRadius="12px" />
            </div>
          ) : selectedOrg ? (
            // --- WORKSPACE DETAIL VIEW ---
            <div className="space-y-6">
              
              {/* Back controls navigation bar */}
              <div className="flex items-center justify-between border-b border-border-default pb-4">
                <button
                  onClick={() => { setSelectedOrg(null); setSelectedTask(null); fetchOrgs(); }}
                  className="flex items-center space-x-2 text-xs font-semibold text-text-secondary hover:text-text-primary transition"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Workspace Grid</span>
                </button>

                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => setIsInviteOpen(true)}
                    className="flex items-center space-x-2 px-3 py-1.5 bg-white border border-border-default hover:bg-card-hover text-xs font-semibold rounded-lg text-text-primary transition"
                  >
                    <Mail className="w-4 h-4 text-brand" />
                    <span>Invite Teammate</span>
                  </button>
                  <button
                    onClick={() => setIsTaskModalOpen(true)}
                    className="flex items-center space-x-2 px-4 py-1.5 bg-brand hover:bg-brand-hover text-white text-xs font-semibold rounded-lg shadow-sm transition"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Team Task</span>
                  </button>
                </div>
              </div>

              {/* Teammates List Row */}
              <div className="bg-white border border-border-default rounded-xl p-5 shadow-card space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-xs text-text-primary uppercase tracking-wider">Teammates list</h3>
                  <button
                    onClick={copyInviteLink}
                    className="text-xs font-semibold text-brand hover:text-brand-hover flex items-center space-x-1.5 transition"
                  >
                    {copied ? <Check className="w-4 h-4 text-green-600" /> : <LinkIcon className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy invite link'}</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-4">
                  {selectedOrg.members.map((member) => {
                    const isAdmin = member.userId._id === selectedOrg.adminId._id;
                    const isCurrentUser = member.userId._id === user?.firebaseUID || member.userId._id === user?._id;
                    const canRemove = selectedOrg.adminId._id === user?._id && !isAdmin;

                    return (
                      <div 
                        key={member._id} 
                        className="bg-card-hover border border-border-default rounded-xl px-4 py-2.5 flex items-center space-x-3 text-xs"
                      >
                        <img
                          src={member.userId.photoURL || 'https://lh3.googleusercontent.com/a/default-user'}
                          alt={member.userId.name}
                          className="w-7 h-7 rounded-full border border-border-default object-cover"
                        />
                        <div>
                          <p className="font-bold text-text-primary">{member.userId.name} {isCurrentUser && '(You)'}</p>
                          <p className="text-[10px] text-text-secondary">{member.userId.email}</p>
                        </div>
                        
                        <div className="flex items-center space-x-1.5 shrink-0 ml-2">
                          {isAdmin ? (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-priority-high text-priority-high-text">
                              Admin
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-status-todo text-status-todo-text">
                              Member
                            </span>
                          )}

                          {canRemove && (
                            <button
                              onClick={() => handleRemoveMember(member.userId._id)}
                              className="p-1 rounded text-text-secondary hover:text-red-600 transition shrink-0"
                              title="Kick teammate"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Workspace Task board columns */}
              <DragDropContext onDragEnd={onDragEnd}>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                  {Object.entries(columns).map(([colId, col]) => (
                    <div key={colId} className="bg-[#F8F9FA] rounded-2xl p-3 border border-border-default/40 flex flex-col max-h-[60vh]">
                      <div className={`pb-3 pt-1 px-1 flex items-center justify-between border-t-2 rounded-t-lg ${col.color}`}>
                        <span className="font-bold text-xs tracking-wider text-text-primary uppercase">{col.name}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-white text-text-secondary border border-border-default">
                          {col.tasks.length}
                        </span>
                      </div>

                      <Droppable droppableId={colId}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.droppableProps}
                            className={`mt-2 overflow-y-auto space-y-3 min-h-[150px] transition-all pr-1`}
                          >
                            {col.tasks.map((task, index) => (
                              <Draggable key={task._id} draggableId={task._id} index={index}>
                                {(provided, snapshot) => (
                                  <div
                                    ref={provided.innerRef}
                                    {...provided.draggableProps}
                                    {...provided.dragHandleProps}
                                    onClick={() => setSelectedTask(task)}
                                    style={{
                                      ...provided.draggableProps.style,
                                      opacity: snapshot.isDragging ? 0.8 : 1,
                                    }}
                                  >
                                    <TaskCard 
                                      task={task} 
                                      onUpdate={(updated) => handleSaveModalTask(updated, 'edit')}
                                      onDelete={(id) => setTasks(prev => prev.filter(t => t._id !== id))}
                                      onEdit={(t) => { setSelectedTask(t); setIsTaskModalOpen(true); }}
                                      activeSelection={selectedTask?._id === task._id}
                                    />
                                  </div>
                                )}
                              </Draggable>
                            ))}
                            {provided.placeholder}
                            {col.tasks.length === 0 && (
                              <div className="text-center text-[10px] text-text-secondary/40 py-6">No tasks</div>
                            )}
                          </div>
                        )}
                      </Droppable>
                    </div>
                  ))}
                </div>
              </DragDropContext>

            </div>
          ) : (
            // --- WORKSPACES GRID VIEW ---
            <div className="space-y-6">
              
              {/* Header Action Row */}
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-text-primary">Workspaces</h2>
                  <p className="text-sm text-text-secondary mt-0.5">Collaborate, assign tasks, and monitor deadlines.</p>
                </div>

                <button
                  onClick={() => setIsCreateOpen(true)}
                  className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-white font-semibold text-xs transition shadow-sm"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Create Workspace</span>
                </button>
              </div>

              {/* Grid cards listing */}
              {orgs.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center border border-dashed border-border-default rounded-2xl bg-white p-8 max-w-2xl mx-auto shadow-card">
                  <Users className="w-14 h-14 text-text-muted mb-4" />
                  <h3 className="font-bold text-text-primary text-lg">No Workspaces</h3>
                  <p className="text-text-secondary text-xs max-w-sm mt-2 leading-relaxed">
                    Workspaces are workspaces for hackathons, startups, and class projects. Make one and send invite links to your teammates!
                  </p>
                  <button
                    onClick={() => setIsCreateOpen(true)}
                    className="mt-5 flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-white font-semibold text-xs transition shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create Workspace Now</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {orgs.map((org) => {
                    const initials = org.name.substring(0, 2).toUpperCase();
                    return (
                      <div 
                        key={org._id}
                        onClick={() => fetchOrgDetails(org._id)}
                        className="bg-white border border-border-default rounded-2xl p-5 shadow-card hover:bg-card-hover transition cursor-pointer flex items-start space-x-4 select-none"
                      >
                        {/* Org initials avatar */}
                        <div className="w-10 h-10 rounded-xl bg-brand flex items-center justify-center shrink-0 shadow-sm text-white font-extrabold text-sm">
                          {initials}
                        </div>
                        <div className="min-w-0 flex-grow">
                          <div className="flex items-center justify-between">
                            <h3 className="font-bold text-text-primary text-sm truncate">{org.name}</h3>
                            <span className="text-[10px] px-2 py-0.5 bg-brand-light text-brand font-semibold rounded-full border border-brand/10 shrink-0">
                              👥 {org.members?.length || 1}
                            </span>
                          </div>
                          <p className="text-xs text-text-secondary mt-1.5 line-clamp-2 leading-normal">
                            {org.description || 'No description provided.'}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

            </div>
          )}

        </div>

        {/* Right Detail Panel (slides in if task is selected inside organization Detail View) */}
        {selectedTask && (
          <div className="w-80 shrink-0 border-l border-border-default bg-white p-6 sticky top-20 flex flex-col justify-between h-[calc(100vh-8rem)] overflow-y-auto z-30 animate-in slide-in-from-right duration-200">
            <div className="space-y-6">
              
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b border-border-light pb-3">
                <span className="text-[10px] font-bold text-text-secondary uppercase tracking-wider">Task Details</span>
                <button
                  onClick={() => setSelectedTask(null)}
                  className="p-1 rounded hover:bg-border-light text-text-secondary hover:text-text-primary transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Editable Title */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-text-secondary uppercase tracking-wider block">Task Title</label>
                <input
                  type="text"
                  value={selectedTask.title}
                  onChange={(e) => setSelectedTask({ ...selectedTask, title: e.target.value })}
                  onBlur={() => handleUpdateRightPanelField('title', selectedTask.title)}
                  className="w-full bg-white border border-transparent hover:border-border-default focus:border-brand text-sm font-semibold text-text-primary rounded-lg px-2 py-1 outline-none transition"
                />
              </div>

              {/* Status & Priority Dropdowns */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-text-secondary uppercase tracking-wider block">Status</label>
                  <select
                    value={selectedTask.status || 'todo'}
                    onChange={(e) => handleUpdateRightPanelField('status', e.target.value)}
                    className="w-full bg-white border border-border-default rounded-lg px-2.5 py-1.5 text-xs text-text-primary font-medium outline-none"
                  >
                    <option value="todo">To Do</option>
                    <option value="inprogress">In Progress</option>
                    <option value="done">Completed</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-text-secondary uppercase tracking-wider block">Priority</label>
                  <select
                    value={selectedTask.priority || 'medium'}
                    onChange={(e) => handleUpdateRightPanelField('priority', e.target.value)}
                    className="w-full bg-white border border-border-default rounded-lg px-2.5 py-1.5 text-xs text-text-primary font-medium outline-none"
                  >
                    <option value="low">🟢 Low</option>
                    <option value="medium">🟡 Medium</option>
                    <option value="high">🔴 High</option>
                  </select>
                </div>
              </div>

              {/* Deadline Datepicker */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-text-secondary uppercase tracking-wider block">Deadline</label>
                <div className="relative">
                  <input
                    type="date"
                    value={selectedTask.deadline ? new Date(selectedTask.deadline).toISOString().split('T')[0] : ''}
                    onChange={(e) => handleUpdateRightPanelField('deadline', new Date(e.target.value).toISOString())}
                    className="w-full bg-white border border-border-default rounded-lg pl-8 pr-3 py-1.5 text-xs text-text-primary font-medium outline-none"
                  />
                  <CalendarIcon className="w-3.5 h-3.5 text-text-secondary absolute left-2.5 top-2.5" />
                </div>
              </div>

              {/* Assigned to teammate */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-text-secondary uppercase tracking-wider block">Teammate Assignee</label>
                <select
                  value={selectedTask.assignedTo?._id || selectedTask.assignedTo || ''}
                  onChange={(e) => handleUpdateRightPanelField('assignedTo', e.target.value || null)}
                  className="w-full bg-white border border-border-default rounded-lg px-2.5 py-1.5 text-xs text-text-primary font-medium outline-none"
                  disabled={loadingMembers}
                >
                  <option value="">Unassigned</option>
                  {orgMembers.map(member => (
                    <option key={member._id} value={member._id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Editable Description */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-text-secondary uppercase tracking-wider block">Description</label>
                <textarea
                  value={selectedTask.description || ''}
                  onChange={(e) => setSelectedTask({ ...selectedTask, description: e.target.value })}
                  onBlur={() => handleUpdateRightPanelField('description', selectedTask.description)}
                  placeholder="Add details..."
                  rows={4}
                  className="w-full bg-white border border-transparent hover:border-border-default focus:border-brand text-xs text-text-secondary rounded-lg px-2 py-1 outline-none transition resize-none leading-relaxed"
                />
              </div>

              {/* AI Checklist */}
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-text-secondary uppercase tracking-wider block">AI Task Breakdown</label>
                {selectedTask.subtasks && selectedTask.subtasks.length > 0 ? (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {selectedTask.subtasks.map((sub) => (
                      <div 
                        key={sub._id}
                        className="flex items-center justify-between p-2 bg-card-hover rounded-lg border border-border-default/50 text-[11px]"
                      >
                        <div className="flex items-center space-x-2.5 min-w-0 pr-2">
                          <input
                            type="checkbox"
                            checked={sub.done}
                            onChange={(e) => handleToggleSubtaskRightPanel(sub._id, e.target.checked)}
                            className="w-3.5 h-3.5 rounded border border-border-default accent-brand cursor-pointer"
                          />
                          <span className={`truncate text-text-primary ${sub.done ? 'line-through text-text-secondary/60' : ''}`}>
                            {sub.title}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono text-[9px] text-text-secondary bg-white px-1.5 py-0.5 rounded border border-border-default">
                          {sub.timeEstimate}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-text-secondary/60 italic">No subtasks generated</p>
                )}
              </div>
            </div>

            {/* Delete button */}
            <div className="pt-4 border-t border-border-light">
              <button
                onClick={handleTaskDeleteRightPanel}
                className="w-full py-2 bg-red-50 text-red-600 hover:bg-red-100 text-xs font-semibold rounded-lg flex items-center justify-center space-x-2 transition"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete Task</span>
              </button>
            </div>
          </div>
        )}

      </div>

      {/* CREATE WORKSPACE MODAL */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]">
          <div className="w-full max-w-md bg-white dark:bg-card border border-border-default rounded-2xl shadow-modal p-6 relative">
            <h3 className="text-base font-bold text-text-primary uppercase tracking-wide">Create Workspace</h3>
            <p className="text-xs text-text-secondary mt-1">Establish a new team dashboard workspace.</p>
            
            <form onSubmit={handleCreateOrgSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">Workspace Name *</label>
                <input
                  type="text"
                  placeholder="e.g., Coding Ninjas Workspace Alpha"
                  value={newOrgName}
                  onChange={(e) => setNewOrgName(e.target.value)}
                  className="w-full bg-white dark:bg-bg-hover border border-border-default focus:border-brand focus:ring-2 focus:ring-brand/10 outline-none text-text-primary rounded-lg px-3.5 py-2 text-sm transition"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">Description</label>
                <textarea
                  placeholder="Summary of project workspace context..."
                  value={newOrgDesc}
                  onChange={(e) => setNewOrgDesc(e.target.value)}
                  rows={3}
                  className="w-full bg-white dark:bg-bg-hover border border-border-default focus:border-brand focus:ring-2 focus:ring-brand/10 outline-none text-text-primary rounded-lg px-3.5 py-2 text-sm transition resize-none"
                />
              </div>

              <div className="flex justify-end items-center space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-border-default text-text-primary hover:bg-card-hover transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-brand hover:bg-brand-hover text-white shadow-sm transition"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* INVITE MEMBER MODAL */}
      {isInviteOpen && selectedOrg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]">
          <div className="w-full max-w-md bg-white dark:bg-card border border-border-default rounded-2xl shadow-modal p-6 relative">
            <h3 className="text-base font-bold text-text-primary uppercase tracking-wide">Invite Workspace Member</h3>
            <p className="text-xs text-text-secondary mt-1">Send a nodemailer invitation token link to join this workspace.</p>
            
            <form onSubmit={handleSendInviteSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">Teammate Email Address *</label>
                <input
                  type="email"
                  placeholder="name@email.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="w-full bg-white dark:bg-bg-hover border border-border-default focus:border-brand focus:ring-2 focus:ring-brand/10 outline-none text-text-primary rounded-lg px-3.5 py-2 text-sm transition"
                  required
                  disabled={inviting}
                />
              </div>

              <div className="flex justify-end items-center space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsInviteOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-border-default text-text-primary hover:bg-card-hover transition"
                  disabled={inviting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={inviting || !inviteEmail}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-brand hover:bg-brand-hover text-white shadow-sm transition flex items-center space-x-2"
                >
                  {inviting ? 'Sending...' : 'Send Invite'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* WORKSPACE TASK MODAL */}
      {selectedOrg && (
        <TaskModal
          isOpen={isTaskModalOpen}
          onClose={() => setIsTaskModalOpen(false)}
          onSave={handleSaveModalTask}
          orgs={[selectedOrg]}
        />
      )}

    </Layout>
  );
}
