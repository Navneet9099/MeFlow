import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { Plus, Users, Filter, List, Kanban } from 'lucide-react';
import Layout from '../components/Layout';
import TaskCard from '../components/TaskCard';
import TaskModal from '../components/TaskModal';
import TaskSection from '../components/TaskSection';
import TaskDetailPanel from '../components/TaskDetailPanel';
import HeroStats from '../components/HeroStats';
import Skeleton from '../components/Skeleton';
import api from '../api';
import { toast } from 'react-hot-toast';

export default function Tasks() {
  const location = useLocation();
  const navigate = useNavigate();
  
  const [activeTab, setActiveTab] = useState('my-tasks'); // 'my-tasks' | 'org-tasks'
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'high' | 'today' | 'overdue'
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'kanban'
  
  const [tasks, setTasks] = useState([]);
  const [orgs, setOrgs] = useState([]);
  const [selectedOrgId, setSelectedOrgId] = useState('');
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState(location.state?.searchQuery || '');
  const searchInputRef = useRef(null);
  
  // Detail Panel State
  const [selectedTask, setSelectedTask] = useState(null);
  
  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e) => {
      const isInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName) || document.activeElement.isContentEditable;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (searchInputRef.current) {
          searchInputRef.current.focus();
        }
      }
      if (e.key === 'Escape') {
        setSelectedTask(null);
        setIsModalOpen(false);
      }
      if (!isInput && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setEditingTask(null);
        setIsModalOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (location.state?.searchQuery !== undefined) {
      setSearchQuery(location.state.searchQuery);
    }
    if (location.state?.filter) {
      setActiveFilter(location.state.filter);
    }
  }, [location.state]);

  useEffect(() => {
    fetchOrgs();
    if (activeTab === 'my-tasks') {
      fetchMyTasks();
    }
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'org-tasks') {
      if (selectedOrgId) {
        fetchOrgTasks(selectedOrgId);
      } else {
        setTasks([]);
      }
    }
  }, [selectedOrgId, activeTab]);

  const fetchMyTasks = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/tasks');
      setTasks(res.data.tasks || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  const fetchOrgTasks = async (orgId) => {
    setLoading(true);
    try {
      const res = await api.get(`/api/orgs/${orgId}`);
      setTasks(res.data.tasks || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load org tasks');
    } finally {
      setLoading(false);
    }
  };

  const fetchOrgs = async () => {
    try {
      const res = await api.get('/api/orgs');
      setOrgs(res.data.orgs || []);
      if (res.data.orgs && res.data.orgs.length > 0 && !selectedOrgId) {
        setSelectedOrgId(res.data.orgs[0]._id);
      }
    } catch (err) {
      console.error(err);
    }
  };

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
      console.error(err);
      toast.error('Failed to move task');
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

  const handleToggleTaskRowStatus = async (task) => {
    const nextStatus = task.status === 'done' ? 'todo' : 'done';
    setTasks(prev => prev.map(t => t._id === task._id ? { ...t, status: nextStatus } : t));
    if (selectedTask && selectedTask._id === task._id) {
      setSelectedTask(prev => ({ ...prev, status: nextStatus }));
    }

    try {
      const res = await api.put(`/api/tasks/${task._id}`, { status: nextStatus });
      setTasks(prev => prev.map(t => t._id === task._id ? res.data.task : t));
      if (selectedTask && selectedTask._id === task._id) {
        setSelectedTask(res.data.task);
      }
      toast.success(nextStatus === 'done' ? 'Task marked complete' : 'Task restored');
    } catch (err) {
      console.error(err);
      toast.error('Failed to toggle status');
      setTasks(prev => prev.map(t => t._id === task._id ? { ...t, status: task.status } : t));
      if (selectedTask && selectedTask._id === task._id) {
        setSelectedTask(task);
      }
    }
  };

  const handleTaskDeleteRightPanel = async (taskId) => {
    if (window.confirm('Delete this task?')) {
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

  const handleAddTaskInline = async (title, sectionName) => {
    try {
      let deadline = new Date();
      if (sectionName === 'Tomorrow') {
        deadline.setDate(deadline.getDate() + 1);
      } else if (sectionName === 'Next 7 Days') {
        deadline.setDate(deadline.getDate() + 3);
      } else if (sectionName === 'Later / Inbox') {
        deadline.setDate(deadline.getDate() + 10);
      }

      const res = await api.post('/api/tasks', {
        title,
        deadline: deadline.toISOString(),
        priority: 'medium',
        orgId: activeTab === 'org-tasks' ? selectedOrgId : null
      });

      setTasks(prev => [res.data.task, ...prev]);
      toast.success('Task added successfully');
    } catch (err) {
      console.error(err);
      toast.error('Failed to add task');
    }
  };

  const handleSaveModalTask = (savedTask, type) => {
    if (type === 'create') {
      setTasks(prev => [savedTask, ...prev]);
    } else {
      setTasks(prev => prev.map(t => t._id === savedTask._id ? savedTask : t));
      if (selectedTask && selectedTask._id === savedTask._id) {
        setSelectedTask(savedTask);
      }
    }
  };

  // --- FILTERS & GROUPING ---
  const getFilteredTasks = () => {
    return tasks.filter(task => {
      if (searchQuery && !task.title.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }
      return true;
    });
  };

  const filteredTasks = getFilteredTasks();

  const getGroupedTasks = () => {
    let list = [...filteredTasks];

    // Priority filter check
    if (activeFilter === 'high') {
      return { 'High Priority Tasks': list.filter(t => t.priority === 'high') };
    }
    if (activeFilter === 'medium') {
      return { 'Medium Priority Tasks': list.filter(t => t.priority === 'medium') };
    }
    if (activeFilter === 'low') {
      return { 'Low Priority Tasks': list.filter(t => t.priority === 'low') };
    }
    if (activeFilter === 'today') {
      return { 'Due Today': list.filter(t => new Date(t.deadline).toDateString() === new Date().toDateString()) };
    }
    if (activeFilter === 'tomorrow') {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      return { 'Due Tomorrow': list.filter(t => new Date(t.deadline).toDateString() === tomorrow.toDateString()) };
    }
    if (activeFilter === 'week') {
      const now = new Date();
      const in7Days = new Date();
      in7Days.setDate(now.getDate() + 7);
      return { 'Next 7 Days': list.filter(t => {
        const d = new Date(t.deadline);
        return d >= now && d <= in7Days;
      })};
    }
    if (activeFilter === 'overdue') {
      return { 'Overdue Tasks': list.filter(t => new Date(t.deadline) < new Date() && t.status !== 'done') };
    }

    // Default Inbox Grouping
    const todayStr = new Date().toDateString();
    const tomorrowStr = (() => {
      const d = new Date();
      d.setDate(d.getDate() + 1);
      return d.toDateString();
    })();
    const in7Days = (() => {
      const d = new Date();
      d.setDate(d.getDate() + 7);
      return d;
    })();

    const groups = {
      'Overdue': [],
      'Today': [],
      'Tomorrow': [],
      'Next 7 Days': [],
      'Later / Inbox': []
    };

    list.forEach(task => {
      if (task.status === 'done') {
        groups['Later / Inbox'].push(task);
        return;
      }
      if (!task.deadline) {
        groups['Later / Inbox'].push(task);
        return;
      }
      const d = new Date(task.deadline);
      if (d < new Date() && d.toDateString() !== todayStr) {
        groups['Overdue'].push(task);
      } else if (d.toDateString() === todayStr) {
        groups['Today'].push(task);
      } else if (d.toDateString() === tomorrowStr) {
        groups['Tomorrow'].push(task);
      } else if (d <= in7Days) {
        groups['Next 7 Days'].push(task);
      } else {
        groups['Later / Inbox'].push(task);
      }
    });

    const filtered = {};
    Object.entries(groups).forEach(([k, v]) => {
      if (v.length > 0) filtered[k] = v;
    });

    return Object.keys(filtered).length > 0 ? filtered : { 'Inbox': [] };
  };

  const groupedTasks = getGroupedTasks();

  // Kanban Mode Columns - 4 Status Columns (To Do, In Progress, Review, Done)
  const kanbanColumns = {
    todo: {
      name: 'To Do',
      color: 'border-t-ink dark:border-t-cream',
      badgeColor: 'text-text-secondary bg-gray-100 dark:bg-bg-hover',
      tasks: filteredTasks.filter(t => t.status === 'todo' || !t.status)
    },
    inprogress: {
      name: 'In Progress',
      color: 'border-t-ink dark:border-t-cream',
      badgeColor: 'text-text-secondary bg-gray-100 dark:bg-bg-hover',
      tasks: filteredTasks.filter(t => t.status === 'inprogress')
    },
    review: {
      name: 'Review',
      color: 'border-t-ink dark:border-t-cream',
      badgeColor: 'text-text-secondary bg-gray-100 dark:bg-bg-hover',
      tasks: filteredTasks.filter(t => t.status === 'review')
    },
    done: {
      name: 'Done',
      color: 'border-t-ink dark:border-t-cream',
      badgeColor: 'text-text-secondary bg-gray-100 dark:bg-bg-hover',
      tasks: filteredTasks.filter(t => t.status === 'done')
    }
  };

  const filterChips = [
    { id: 'all', label: 'All Tasks' },
    { id: 'high', label: '🔴 High' },
    { id: 'today', label: '📅 Today' },
    { id: 'tomorrow', label: '📅 Tomorrow' },
    { id: 'week', label: '📆 Next 7 Days' },
    { id: 'overdue', label: '⚠️ Overdue' }
  ];

  // Right-aligned navbar controls in CRM style
  const navbarActions = (
    <div className="flex items-center gap-3">
      {/* View Mode Selector */}
      <div className="bg-gray-100 dark:bg-bg-hover p-1 rounded-full inline-flex items-center gap-0.5">
        <button
          onClick={() => setViewMode('list')}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full transition ${
            viewMode === 'list'
              ? 'bg-ink text-white dark:bg-white dark:text-ink shadow-sm'
              : 'text-text-secondary hover:text-text-primary'
          }`}
        >
          <List size={13} />
          <span>List</span>
        </button>
        <button
          onClick={() => setViewMode('kanban')}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full transition ${
            viewMode === 'kanban'
              ? 'bg-ink text-white dark:bg-white dark:text-ink shadow-sm'
              : 'text-text-secondary hover:text-text-primary'
          }`}
        >
          <Kanban size={13} />
          <span>Kanban</span>
        </button>
      </div>

      {/* Primary black Add Task button */}
      <button
        onClick={() => { setEditingTask(null); setIsModalOpen(true); }}
        className="flex items-center gap-1.5 bg-[#1f1f1f] dark:bg-white text-white dark:text-ink hover:opacity-90 px-4 py-2 text-xs font-bold rounded-full transition shrink-0"
      >
        <Plus className="w-3.5 h-3.5 stroke-[3]" />
        <span>Add Task</span>
      </button>
    </div>
  );

  return (
    <Layout 
      mobileSidebarOpen={mobileSidebarOpen}
      setMobileSidebarOpen={setMobileSidebarOpen}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchRef={searchInputRef}
      rightActions={navbarActions}
    >
      <div className="flex h-full w-full min-h-[calc(100vh-8rem)]">
        
        {/* Main List / Kanban Panel */}
        <div className="flex-grow min-w-0 pr-4 space-y-6">
          
          {/* BizLink Cream Hero Statistics Section */}
          <HeroStats tasks={tasks} />

          {/* Sub-Header Controls bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {/* Tab selection */}
            <div className="bg-gray-100 dark:bg-bg-hover p-1 rounded-xl inline-flex self-start shadow-sm">
              <button
                onClick={() => { setActiveTab('my-tasks'); setSelectedTask(null); }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                  activeTab === 'my-tasks'
                    ? 'bg-white dark:bg-card text-text-primary shadow-sm'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                My Tasks
              </button>
              <button
                onClick={() => { setActiveTab('org-tasks'); setSelectedTask(null); }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                  activeTab === 'org-tasks'
                    ? 'bg-white dark:bg-card text-text-primary shadow-sm'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                Org Workspace Tasks
              </button>
            </div>

            {/* Org Selector Filter */}
            {activeTab === 'org-tasks' && orgs.length > 0 && (
              <div className="flex items-center space-x-2 bg-white dark:bg-card border border-border-default rounded-full px-3 py-1.5 self-start">
                <Users className="w-3.5 h-3.5 text-text-secondary" />
                <select
                  value={selectedOrgId}
                  onChange={(e) => { setSelectedOrgId(e.target.value); setSelectedTask(null); }}
                  className="bg-transparent text-xs font-semibold text-text-primary outline-none cursor-pointer"
                >
                  {orgs.map((org) => (
                    <option key={org._id} value={org._id}>
                      {org.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Filter Chips Bar */}
          <div className="flex items-center space-x-2 overflow-x-auto py-1">
            <span className="text-xs text-text-secondary font-medium mr-2 flex items-center space-x-1 shrink-0">
              <Filter className="w-3.5 h-3.5 text-text-secondary" />
              <span>Filters:</span>
            </span>
            {filterChips.map(chip => (
              <button
                key={chip.id}
                onClick={() => setActiveFilter(chip.id)}
                className={`px-3 py-1 rounded-full text-xs font-medium border shrink-0 transition ${
                  activeFilter === chip.id
                    ? 'bg-[#1f1f1f] text-white border-[#1f1f1f] dark:bg-white dark:text-ink dark:border-white'
                    : 'bg-white dark:bg-card border-border-default text-text-secondary hover:bg-card-hover hover:text-text-primary'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Content Loading */}
          {loading ? (
            <div className="space-y-4">
              <Skeleton height="50px" borderRadius="10px" />
              <Skeleton height="50px" borderRadius="10px" />
              <Skeleton height="50px" borderRadius="10px" />
            </div>
          ) : activeTab === 'org-tasks' && orgs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center border border-dashed border-border-default rounded-2xl bg-white dark:bg-card p-6 shadow-sm">
              <Users className="w-12 h-12 text-text-muted mb-3" />
              <h3 className="font-bold text-text-primary text-base">No Organizations Joined</h3>
              <p className="text-text-secondary text-xs max-w-sm mt-1">
                You must join or create an organization first to collaborate on team boards.
              </p>
            </div>
          ) : viewMode === 'list' ? (
            /* LIST VIEW */
            <div className="space-y-4">
              {Object.entries(groupedTasks).map(([sectionTitle, sectionTasks]) => (
                <TaskSection
                  key={sectionTitle}
                  title={sectionTitle}
                  count={sectionTasks.length}
                  tasks={sectionTasks}
                  onToggle={handleToggleTaskRowStatus}
                  onTaskClick={setSelectedTask}
                  onAddTask={(title) => handleAddTaskInline(title, sectionTitle)}
                />
              ))}
            </div>
          ) : (
            /* KANBAN VIEW (4 column layout) */
            <DragDropContext onDragEnd={onDragEnd}>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-start w-full">
                {Object.entries(kanbanColumns).map(([colId, col]) => {
                  // Find the first high priority task in the column (if any exists) to apply the dynamic dark accenting
                  const highPriorityTasks = col.tasks.filter(t => t.priority === 'high');
                  const darkAccentTaskId = highPriorityTasks.length > 0 ? highPriorityTasks[0]._id : null;

                  return (
                    <div key={colId} className="bg-gray-100/50 dark:bg-bg-hover/30 rounded-2xl p-3 border border-border-default flex flex-col max-h-[75vh] shadow-sm">
                      <div className="pb-3 pt-1 px-1 flex items-center justify-between border-b border-border-default">
                        <span className="font-bold text-xs tracking-wider text-text-primary uppercase flex items-center gap-1.5">
                          <span>{col.name}</span>
                          <span className="text-[10px] text-text-muted font-bold">
                            {col.tasks.length}
                          </span>
                        </span>
                        <span className="text-xs text-text-muted cursor-pointer hover:text-text-primary">↕</span>
                      </div>

                      <Droppable droppableId={colId}>
                        {(provided) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.droppableProps}
                            className="mt-3 overflow-y-auto space-y-3 min-h-[180px] max-h-[55vh] pr-1"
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
                                      onDelete={() => handleTaskDeleteRightPanel(task._id)}
                                      onEdit={(t) => { setEditingTask(t); setIsModalOpen(true); }}
                                      activeSelection={selectedTask?._id === task._id}
                                      isDarkAccent={task._id === darkAccentTaskId}
                                    />
                                  </div>
                                )}
                              </Draggable>
                            ))}
                            {provided.placeholder}
                          </div>
                        )}
                      </Droppable>
                    </div>
                  );
                })}
              </div>
            </DragDropContext>
          )}

        </div>

        {/* Task Slide-in Details Drawer */}
        <TaskDetailPanel 
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          onUpdate={handleUpdateRightPanelField}
          onDelete={handleTaskDeleteRightPanel}
        />

      </div>

      <TaskModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveModalTask}
        task={editingTask}
        orgs={orgs}
      />
    </Layout>
  );
}
