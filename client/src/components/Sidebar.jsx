import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Search, Plus, LogOut, LayoutDashboard, Calendar, Users, Settings } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import SidebarItem from './SidebarItem';
import NotificationBell from './NotificationBell';
import Logo from './Logo';
import { toast } from 'react-hot-toast';

export default function Sidebar({ isOpen, onClose }) {
  const { logout, user, darkMode, toggleTheme } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [tasks, setTasks] = useState([]);
  const [orgs, setOrgs] = useState([]);
  const [searchVal, setSearchVal] = useState('');
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  
  const userDropdownRef = useRef(null);

  useEffect(() => {
    if (!user) return;
    fetchSidebarData();
    const interval = setInterval(fetchSidebarData, 20000); // refresh every 20s
    return () => clearInterval(interval);
  }, [user]);

  // Click outside to close user profile dropdown
  useEffect(() => {
    function handleClickOutside(event) {
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target)) {
        setShowUserDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Ctrl+K keyboard shortcut focus listener
  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const searchInput = document.getElementById('sidebar-search');
        if (searchInput) {
          searchInput.focus();
        }
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  const fetchSidebarData = async () => {
    try {
      const tasksRes = await api.get('/api/tasks');
      setTasks(tasksRes.data.tasks || []);

      const orgsRes = await api.get('/api/orgs');
      setOrgs(orgsRes.data.orgs || []);
    } catch (err) {
      console.error('Error fetching sidebar data:', err);
    }
  };

  const handleQuickAddTask = async () => {
    const title = prompt("Enter task title:");
    if (!title || !title.trim()) return;
    try {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      await api.post('/api/tasks', {
        title: title.trim(),
        deadline: tomorrow.toISOString(),
        priority: 'medium'
      });
      toast.success("Task added to Inbox!");
      fetchSidebarData();
      if (location.pathname === '/tasks') {
        window.location.reload();
      } else {
        navigate('/tasks');
      }
    } catch (err) {
      toast.error("Failed to add task");
    }
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter') {
      navigate('/tasks', { state: { searchQuery: searchVal } });
    }
  };

  // Filter Tasks for Count Badges
  const incompleteTasks = tasks.filter(t => t.status !== 'done');
  
  const inboxCount = incompleteTasks.length;
  
  const todayCount = incompleteTasks.filter(t => {
    const today = new Date().toDateString();
    return new Date(t.deadline).toDateString() === today;
  }).length;

  const tomorrowCount = incompleteTasks.filter(t => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return new Date(t.deadline).toDateString() === tomorrow.toDateString();
  }).length;

  const weekCount = incompleteTasks.filter(t => {
    const now = new Date();
    const in7Days = new Date();
    in7Days.setDate(now.getDate() + 7);
    const d = new Date(t.deadline);
    return d >= now && d <= in7Days;
  }).length;

  // Lists counts mapped to priority levels
  const highCount = incompleteTasks.filter(t => t.priority === 'high').length;
  const mediumCount = incompleteTasks.filter(t => t.priority === 'medium').length;
  const lowCount = incompleteTasks.filter(t => t.priority === 'low').length;

  // Members list from first organization
  const firstOrg = orgs[0];
  const membersList = firstOrg?.members || [];

  const sidebarContent = (
    <div className="h-full w-60 bg-sidebar border-r border-border-default flex flex-col py-4 px-3 shrink-0 relative">
      
      {/* Brand Logo & Name */}
      <div 
        onClick={() => navigate('/dashboard')}
        className="px-2 pb-4 pt-1 flex items-center cursor-pointer"
      >
        <Logo size="small" />
      </div>

      {/* Inline Search */}
      <div className="px-1 mb-2.5">
        <div className="flex items-center gap-2 bg-white dark:bg-card border border-border-default hover:border-brand/40 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15 rounded-lg px-2.5 py-1.5 transition">
          <Search size={14} className="text-text-muted shrink-0" />
          <input 
            id="sidebar-search"
            type="text"
            placeholder="Search tasks (Ctrl+K)..." 
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            className="bg-transparent text-xs font-semibold outline-none flex-1 text-text-primary placeholder:text-text-muted"
          />
        </div>
      </div>

      {/* Quick Add Button */}
      <div className="px-1 mb-4">
        <button 
          onClick={handleQuickAddTask}
          className="w-full flex items-center justify-center gap-2 bg-[#1f1f1f] dark:bg-white text-white dark:text-[#1f1f1f] hover:opacity-90 rounded-full px-3 py-1.5 text-xs font-semibold shadow-sm transition duration-150"
        >
          <Plus size={14} className="stroke-[3]" />
          <span>Quick Add Task</span>
        </button>
      </div>

      {/* Navigation & Smart Lists */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-0.5">
        
        {/* Core Pages */}
        <div className="space-y-0.5">
          <SidebarItem 
            icon={<LayoutDashboard size={15} />} 
            label="Dashboard" 
            active={location.pathname === '/dashboard'}
            onClick={() => navigate('/dashboard')}
          />
          <SidebarItem 
            icon={<Calendar size={15} />} 
            label="Calendar" 
            active={location.pathname === '/calendar'}
            onClick={() => navigate('/calendar')}
          />
        </div>

        <div className="h-px bg-border-light mx-1" />

        {/* Smart Filter Lists */}
        <div className="space-y-0.5">
          <SidebarItem 
            icon="📥" 
            label="Inbox" 
            count={inboxCount} 
            active={location.pathname === '/tasks' && location.state?.filter === 'all'}
            onClick={() => navigate('/tasks', { state: { filter: 'all' } })}
          />
          <SidebarItem 
            icon="☀️" 
            label="Today" 
            count={todayCount} 
            active={location.pathname === '/tasks' && location.state?.filter === 'today'}
            onClick={() => navigate('/tasks', { state: { filter: 'today' } })}
          />
          <SidebarItem 
            icon="📅" 
            label="Tomorrow" 
            count={tomorrowCount} 
            active={location.pathname === '/tasks' && location.state?.filter === 'tomorrow'}
            onClick={() => navigate('/tasks', { state: { filter: 'tomorrow' } })}
          />
          <SidebarItem 
            icon="📆" 
            label="Next 7 Days" 
            count={weekCount} 
            active={location.pathname === '/tasks' && location.state?.filter === 'week'}
            onClick={() => navigate('/tasks', { state: { filter: 'week' } })}
          />
        </div>

        <div className="h-px bg-border-light mx-1" />

        {/* Priority Lists */}
        <div className="space-y-1">
          <div className="px-2 flex items-center justify-between">
            <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider">
              Priority Lists
            </span>
          </div>
          <div className="space-y-0.5">
            <SidebarItem 
              dot="var(--priority-high)"
              label="High Priority" 
              count={highCount}
              active={location.pathname === '/tasks' && location.state?.filter === 'high'}
              onClick={() => navigate('/tasks', { state: { filter: 'high' } })}
            />
            <SidebarItem 
              dot="var(--priority-medium)"
              label="Medium Priority" 
              count={mediumCount}
              active={location.pathname === '/tasks' && location.state?.filter === 'medium'}
              onClick={() => navigate('/tasks', { state: { filter: 'medium' } })}
            />
            <SidebarItem 
              dot="var(--priority-low)"
              label="Low Priority" 
              count={lowCount}
              active={location.pathname === '/tasks' && location.state?.filter === 'low'}
              onClick={() => navigate('/tasks', { state: { filter: 'low' } })}
            />
          </div>
        </div>

        <div className="h-px bg-border-light mx-1" />

        {/* Workspaces (Organizations) */}
        <div className="space-y-1">
          <div className="px-2 flex items-center justify-between">
            <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider">
              Workspaces
            </span>
            <button 
              onClick={() => navigate('/org')}
              className="text-text-muted hover:text-brand transition"
              title="Manage workspaces"
            >
              <Plus size={14} className="stroke-[3]" />
            </button>
          </div>
          <div className="space-y-0.5">
            {orgs.map((org, index) => {
              const dots = ["#DC2626", "#D97706", "#059669", "#111111", "#6B6B6B", "#A3A3A3"];
              const dotColor = dots[index % dots.length];
              return (
                <SidebarItem 
                  key={org._id}
                  dot={dotColor}
                  label={org.name} 
                  count={org.members?.length || 1}
                  active={location.pathname === '/org'}
                  onClick={() => navigate('/org')}
                />
              );
            })}
          </div>
        </div>

        {/* Workspace Members Section */}
        {membersList.length > 0 && (
          <>
            <div className="h-px bg-border-light mx-1" />
            <div className="space-y-1.5">
              <div className="px-2">
                <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider">
                  Members
                </span>
              </div>
              <div className="space-y-2 max-h-36 overflow-y-auto px-1 mt-1">
                {membersList.map((m) => {
                  const memberUser = m.userId;
                  if (!memberUser) return null;
                  return (
                    <div key={memberUser._id} className="flex items-center gap-2.5 px-2 py-1 hover:bg-gray-50 dark:hover:bg-bg-hover/20 rounded-lg transition-colors">
                      <img
                        src={memberUser.photoURL || 'https://lh3.googleusercontent.com/a/default-user'}
                        alt={memberUser.name}
                        className="w-6 h-6 rounded-full border border-border-default object-cover shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-text-primary truncate leading-tight">{memberUser.name}</p>
                        <p className="text-[9px] text-text-muted truncate capitalize leading-none mt-0.5">{m.role || 'member'}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

      </div>

      {/* Account Profile Footer */}
      <div className="mt-auto pt-3 border-t border-border-light relative" ref={userDropdownRef}>

        {/* Powered by Gemini badge */}
        <div className="px-2 pb-2.5 flex items-center gap-1.5">
          <svg viewBox="0 0 24 24" className="w-3 h-3 shrink-0" fill="none">
            <path d="M12 2L9.5 9.5L2 12l7.5 2.5L12 22l2.5-7.5L22 12l-7.5-2.5L12 2z" fill="#4285F4"/>
          </svg>
          <span className="text-[9px] text-text-muted font-semibold tracking-wide">Powered by Gemini 1.5 Flash</span>
        </div>

        {user && (
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="relative flex-1 min-w-0">
              <button
                onClick={() => setShowUserDropdown(!showUserDropdown)}
                className="flex items-center gap-2 text-left w-full hover:bg-card-hover p-1.5 rounded-xl transition focus:outline-none min-w-0"
              >
                <img
                  src={user.photoURL || 'https://lh3.googleusercontent.com/a/default-user'}
                  alt={user.name}
                  className="w-8 h-8 rounded-full border border-border-default object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-text-primary truncate leading-tight">{user.name}</p>
                  <p className="text-[10px] text-text-muted truncate leading-none mt-0.5">{user.email}</p>
                </div>
              </button>

              {showUserDropdown && (
                <div className="absolute bottom-12 left-0 w-48 bg-white dark:bg-card border border-border-default rounded-xl shadow-dropdown p-3 z-50 flex flex-col space-y-1.5 animate-in fade-in slide-in-from-bottom-2 duration-150">
                  <div className="px-2 py-1.5">
                    <p className="text-xs font-bold text-text-primary truncate">{user.name}</p>
                    <p className="text-[10px] text-text-muted truncate">{user.email}</p>
                  </div>
                  <div className="border-t border-border-light"></div>
                  <button
                    onClick={() => { setShowUserDropdown(false); navigate('/profile'); }}
                    className="w-full text-left text-[11px] font-semibold text-text-secondary hover:bg-card-hover px-2 py-1.5 rounded-lg transition"
                  >
                    View Profile
                  </button>
                  <button
                    onClick={() => { setShowUserDropdown(false); navigate('/org'); }}
                    className="w-full text-left text-[11px] font-semibold text-text-secondary hover:bg-card-hover px-2 py-1.5 rounded-lg transition"
                  >
                    Settings
                  </button>
                  {/* Theme Toggle option */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleTheme();
                    }}
                    className="w-full text-left text-[11px] font-semibold text-text-secondary hover:bg-card-hover px-2 py-1.5 rounded-lg transition flex items-center justify-between"
                  >
                    <span>Dark Mode</span>
                    <span className="text-xs">{darkMode ? '🌙' : '☀️'}</span>
                  </button>
                  <div className="border-t border-border-light"></div>
                  <button
                    onClick={() => { setShowUserDropdown(false); logout(); }}
                    className="w-full text-left text-[11px] font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 px-2 py-1.5 rounded-lg transition"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>

            <div className="shrink-0">
              <NotificationBell placement="right" />
            </div>
          </div>
        )}
      </div>

    </div>
  );

  return (
    <>
      {/* Desktop Sidebar (width 240px) */}
      <aside className="hidden md:flex flex-col h-screen sticky top-0 border-r border-border-default z-40">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          {/* Backdrop overlay */}
          <div 
            onClick={onClose}
            className="absolute inset-0 bg-black/30 backdrop-blur-[2px] transition-opacity duration-300"
          ></div>
          
          {/* Slide-in container */}
          <div className="relative flex flex-col h-full bg-white dark:bg-card animate-in slide-in-from-left duration-200">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
