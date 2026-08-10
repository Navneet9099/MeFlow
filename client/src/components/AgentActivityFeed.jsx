import React, { useState, useEffect } from 'react';
import { Bot, ArrowRight, Calendar, AlertTriangle, ArrowUpDown, UserPlus } from 'lucide-react';
import api from '../api';

export default function AgentActivityFeed({ refreshTrigger }) {
  const [activities, setActivities] = useState([]);

  useEffect(() => {
    fetchAgentActivity();
  }, [refreshTrigger]);

  const fetchAgentActivity = async () => {
    try {
      const res = await api.get('/api/tasks');
      const tasks = res.data.tasks || [];
      const allLogs = tasks
        .flatMap(t => (t.agentLog || []).map(log => ({ ...log, taskTitle: t.title })))
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        .slice(0, 8);
      setActivities(allLogs);
    } catch (err) {
      console.error('Failed to fetch agent activity:', err);
    }
  };

  const getActionIcon = (action) => {
    switch (action) {
      case 'rescheduled':
        return <Calendar className="w-3.5 h-3.5 text-blue-600" />;
      case 'priority_changed':
        return <ArrowUpDown className="w-3.5 h-3.5 text-amber-600" />;
      case 'reassigned':
        return <UserPlus className="w-3.5 h-3.5 text-purple-600" />;
      case 'time_shifted':
        return <Calendar className="w-3.5 h-3.5 text-emerald-600" />;
      default:
        return <Bot className="w-3.5 h-3.5 text-brand" />;
    }
  };

  const getActionBg = (action) => {
    switch (action) {
      case 'rescheduled': return 'bg-blue-50 dark:bg-blue-950/40';
      case 'priority_changed': return 'bg-amber-50 dark:bg-amber-950/40';
      case 'reassigned': return 'bg-purple-50 dark:bg-purple-950/40';
      case 'time_shifted': return 'bg-emerald-50 dark:bg-emerald-950/40';
      default: return 'bg-brand-light dark:bg-brand-light/20';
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

  const actionLabels = {
    rescheduled: 'rescheduled',
    priority_changed: 'changed priority on',
    reassigned: 'reassigned',
    time_shifted: 'shifted time block on',
  };

  if (activities.length === 0) {
    return (
      <div className="bg-white dark:bg-card border border-border-default rounded-2xl p-6 shadow-card space-y-4">
        <div className="flex items-center space-x-2.5">
          <Bot className="w-5 h-5 text-brand" />
          <div>
            <h3 className="font-bold text-text-primary text-base">🤖 FlowMate Agent Log</h3>
            <p className="text-xs text-text-secondary">No autonomous actions taken yet.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-card border border-border-default rounded-2xl p-6 shadow-card space-y-4">
      <div className="flex items-center space-x-2.5">
        <div className="w-9 h-9 bg-brand-light dark:bg-brand-light/20 text-brand flex items-center justify-center rounded-lg">
          <Bot className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-bold text-text-primary text-base">🤖 FlowMate Agent Activity</h3>
          <p className="text-xs text-text-secondary">Autonomous schedule and priority resolutions</p>
        </div>
      </div>

      <div className="divide-y divide-border-light max-h-80 overflow-y-auto pr-1">
        {activities.map((log, i) => (
          <div key={i} className="py-3 flex items-start space-x-3 text-xs first:pt-0 last:pb-0">
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${getActionBg(log.action)}`}>
              {getActionIcon(log.action)}
            </div>
            <div className="min-w-0 flex-grow">
              <p className="text-text-primary leading-normal font-medium">
                <span className="font-bold uppercase tracking-wider text-[10px] text-text-secondary block">
                  Agent {actionLabels[log.action] || log.action}
                </span>
                "{log.taskTitle}"
              </p>
              <p className="text-text-secondary mt-1 leading-relaxed italic">
                "{log.reason}"
              </p>
              <span className="text-[10px] text-text-muted mt-1 block font-medium">
                {formatTimeAgo(log.timestamp)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
