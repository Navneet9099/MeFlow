import React from 'react';
import { ArrowUpRight } from 'lucide-react';

export default function HeroStats({ tasks }) {
  // 1. Calculate active & today statistics dynamically
  const inProgressCount = tasks.filter(t => t.status === 'inprogress').length;
  
  const completedTodayCount = tasks.filter(t => {
    if (t.status !== 'done') return false;
    const today = new Date().toDateString();
    return new Date(t.deadline).toDateString() === today;
  }).length;

  const totalTasks = tasks.length;
  const doneTasks = tasks.filter(t => t.status === 'done').length;
  const completionRate = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 100;

  // 2. Calculate weekly CRM bar activity representation based on task deadlines / status
  const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const getBarHeights = () => {
    if (!tasks || tasks.length === 0) {
      return [45, 65, 35, 80, 55];
    }
    const counts = [0, 0, 0, 0, 0];
    const now = new Date();
    const dayOfWeek = now.getDay();
    const monday = new Date(now);
    monday.setDate(now.getDate() - ((dayOfWeek + 6) % 7));
    monday.setHours(0,0,0,0);

    tasks.forEach(t => {
      if (!t.deadline) return;
      const d = new Date(t.deadline);
      const diffDays = Math.floor((d - monday) / (1000 * 60 * 60 * 24));
      if (diffDays >= 0 && diffDays < 5) {
        counts[diffDays] += 1;
      }
    });

    const maxCount = Math.max(...counts, 0);
    if (maxCount === 0) return [40, 60, 35, 75, 50];
    return counts.map(c => Math.max(Math.round((c / maxCount) * 100), 20));
  };

  const barHeights = getBarHeights();

  return (
    <div className="bg-cream dark:bg-[#2a2b22] rounded-2xl p-5 border border-gray-150/40 dark:border-none grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 items-center divide-y md:divide-y-0 md:divide-x divide-gray-300/40 dark:divide-gray-700/30 w-full mb-6">
      
      {/* Segment 1: Small Bar Chart */}
      <div className="flex flex-col space-y-2 pb-4 sm:pb-0 sm:pr-4">
        <span className="text-[10px] font-bold text-text-secondary uppercase tracking-wider">Weekly Activity</span>
        <div className="flex items-end justify-between h-14 px-1 gap-2.5">
          {daysOfWeek.map((day, idx) => (
            <div key={day} className="flex flex-col items-center gap-1 flex-1 h-full justify-end">
              <div className="w-full flex-1 flex items-end justify-center h-10">
                <div 
                  className="w-2 bg-brand dark:bg-brand rounded-full transition-all duration-300 min-h-[4px]" 
                  style={{ height: `${barHeights[idx]}%` }}
                ></div>
              </div>
              <span className="text-[9px] font-semibold text-text-muted">{day}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Segment 2: Circular Progress Gauge */}
      <div className="flex items-center gap-4 pt-4 sm:pt-0 sm:px-4">
        <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
          <svg className="w-full h-full transform -rotate-90">
            <circle
              cx="24"
              cy="24"
              r="20"
              className="stroke-gray-200 dark:stroke-gray-700"
              strokeWidth="3.5"
              fill="transparent"
            />
            <circle
              cx="24"
              cy="24"
              r="20"
              className="stroke-brand dark:stroke-brand"
              strokeWidth="3.5"
              fill="transparent"
              strokeDasharray={125.6}
              strokeDashoffset={125.6 - (125.6 * completionRate) / 100}
              strokeLinecap="round"
            />
          </svg>
          <span className="absolute text-[10px] font-bold text-text-primary">{completionRate}%</span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-text-secondary uppercase tracking-wider block">Completion</span>
          <span className="text-xs font-bold text-text-primary leading-tight mt-0.5 block">On-Time Rate</span>
        </div>
      </div>

      {/* Segment 3: Stats 1 */}
      <div className="pt-4 sm:pt-0 sm:px-4 flex items-start justify-between">
        <div>
          <span className="text-[10px] font-bold text-text-secondary uppercase tracking-wider block">In Progress</span>
          <span className="text-2xl font-bold text-text-primary leading-none mt-0.5 block">{inProgressCount}</span>
          <span className="text-[9px] text-text-muted mt-1 block">Active assignments</span>
        </div>
        <div className="text-text-muted">
          <ArrowUpRight className="w-3.5 h-3.5" />
        </div>
      </div>

      {/* Segment 4: Stats 2 */}
      <div className="pt-4 sm:pt-0 sm:pl-4 flex items-start justify-between">
        <div>
          <span className="text-[10px] font-bold text-text-secondary uppercase tracking-wider block">Completed Today</span>
          <span className="text-2xl font-bold text-text-primary leading-none mt-0.5 block">{completedTodayCount}</span>
          <span className="text-[9px] text-text-muted mt-1 block">Successfully closed</span>
        </div>
        <div className="text-text-muted">
          <ArrowUpRight className="w-3.5 h-3.5" />
        </div>
      </div>

    </div>
  );
}
