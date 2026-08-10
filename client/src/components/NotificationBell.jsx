import React, { useState, useEffect, useRef } from 'react';
import { Bell, Mail, Users, CheckCircle2, AlertCircle, Check } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';

export default function NotificationBell({ placement = 'bottom' }) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!user) return;
    fetchNotifications();

    const interval = setInterval(() => {
      fetchNotifications();
    }, 30000); // 30s
    return () => clearInterval(interval);
  }, [user]);

  // Click outside to close
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/api/notifications');
      setNotifications(res.data.notifications || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async (e) => {
    e.stopPropagation();
    try {
      await api.put('/api/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkSingleRead = async (id, e) => {
    e.stopPropagation();
    try {
      await api.put(`/api/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
    } catch (err) {
      console.error(err);
    }
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'deadline_alert':
        return (
          <div className="w-7 h-7 rounded-full bg-red-50 dark:bg-red-950/40 flex items-center justify-center shrink-0">
            <AlertCircle className="w-4 h-4 text-red-500" />
          </div>
        );
      case 'task_assigned':
        return (
          <div className="w-7 h-7 rounded-full bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center shrink-0">
            <Users className="w-4 h-4 text-blue-500" />
          </div>
        );
      case 'daily_summary':
        return (
          <div className="w-7 h-7 rounded-full bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-center shrink-0">
            <Mail className="w-4 h-4 text-emerald-500" />
          </div>
        );
      case 'general':
      default:
        return (
          <div className="w-7 h-7 rounded-full bg-gray-50 dark:bg-bg-hover flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4 text-gray-400" />
          </div>
        );
    }
  };

  const formatTimeAgo = (dateStr) => {
    const seconds = Math.floor((new Date() - new Date(dateStr)) / 1000);
    if (seconds < 60) return 'Just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  const dropdownPositionStyle = 
    placement === 'right' 
      ? 'absolute left-14 bottom-[-100px] md:bottom-[-200px] w-80 bg-white dark:bg-card border border-border-default rounded-xl shadow-xl z-50'
      : 'absolute right-0 mt-2 w-80 bg-white dark:bg-card border border-border-default rounded-xl shadow-xl z-50';

  return (
    <div className="relative flex items-center justify-center" ref={dropdownRef}>
      {/* Trigger button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-text-secondary hover:text-text-primary hover:bg-card-hover rounded-xl transition outline-none"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-0.5 right-0.5 bg-red-500 text-white text-[9px] font-bold w-4.5 h-4.5 rounded-full flex items-center justify-center border border-white shadow-sm scale-90">
            {unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown panel */}
      {isOpen && (
        <div className={`${dropdownPositionStyle} animate-in fade-in duration-150`}>
          {/* Header */}
          <div className="px-4 py-3 border-b border-border-default flex items-center justify-between bg-card-hover">
            <span className="font-bold text-[10px] text-text-secondary uppercase tracking-wider">Alerts</span>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="text-[10px] text-brand hover:text-brand-hover font-semibold transition"
              >
                Mark all read
              </button>
            )}
          </div>

          {/* List content */}
          <div className="max-h-64 overflow-y-auto divide-y divide-border-light">
            {notifications.length === 0 ? (
              <div className="p-6 text-center flex flex-col items-center justify-center space-y-2">
                <div className="w-8 h-8 rounded-full bg-green-50 flex items-center justify-center">
                  <Check className="w-4 h-4 text-green-600" />
                </div>
                <span className="text-xs font-semibold text-text-secondary">You're all caught up ✓</span>
              </div>
            ) : (
              notifications.slice(0, 10).map((notif) => (
                <div
                  key={notif._id}
                  onClick={(e) => !notif.isRead && handleMarkSingleRead(notif._id, e)}
                  className={`p-3.5 flex items-start space-x-3 transition cursor-pointer hover:bg-card-hover ${
                    notif.isRead ? 'opacity-65' : 'bg-brand/5'
                  }`}
                >
                  {getNotificationIcon(notif.type)}
                  
                  <div className="min-w-0 flex-grow">
                    <p className="text-xs text-text-primary leading-normal font-medium">
                      {notif.message}
                    </p>
                    <span className="text-[10px] text-text-muted mt-1 block font-medium">
                      {formatTimeAgo(notif.createdAt)}
                    </span>
                  </div>

                  {!notif.isRead && (
                    <span className="w-1.5 h-1.5 bg-brand rounded-full shrink-0 mt-2"></span>
                  )}
                </div>
              ))
            )}
          </div>
          
          <div className="px-4 py-2 border-t border-border-light text-center text-[10px] text-text-muted font-medium bg-card-hover">
            Active alert synchronization
          </div>
        </div>
      )}
    </div>
  );
}
