import React, { useState, useEffect } from 'react';
import { Calendar as BigCalendar, dateFnsLocalizer } from 'react-big-calendar';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import enUS from 'date-fns/locale/en-US';
import { Sparkles } from 'lucide-react';
import Layout from '../components/Layout';
import Skeleton from '../components/Skeleton';
import TaskDetailPanel from '../components/TaskDetailPanel';
import api from '../api';
import { toast } from 'react-hot-toast';

import 'react-big-calendar/lib/css/react-big-calendar.css';

const locales = {
  'en-US': enUS,
};

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

export default function Calendar() {
  const [tasks, setTasks] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [blocking, setBlocking] = useState(false);
  
  // Right Panel State for Event Click
  const [selectedTask, setSelectedTask] = useState(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    fetchTasksAndMapEvents();
  }, []);

  const fetchTasksAndMapEvents = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/tasks');
      const allTasks = res.data.tasks || [];
      setTasks(allTasks);
      mapTasksToCalendarEvents(allTasks);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load calendar events');
    } finally {
      setLoading(false);
    }
  };

  const mapTasksToCalendarEvents = (taskList) => {
    const calendarEvents = [];

    taskList.forEach((task) => {
      // 1. Map the Deadline Event
      const deadlineDate = new Date(task.deadline);
      calendarEvents.push({
        id: `deadline-${task._id}`,
        title: `🚩 Due: ${task.title}`,
        start: deadlineDate,
        end: deadlineDate,
        allDay: true,
        priority: task.priority,
        isDeadline: true,
        originalTask: task
      });

      // 2. Map the AI Scheduled Time Slot Event if it exists
      if (task.timeSlot && task.timeSlot.start && task.timeSlot.end) {
        calendarEvents.push({
          id: `slot-${task._id}`,
          title: `🤖 Focus Slot: ${task.title}`,
          start: new Date(task.timeSlot.start),
          end: new Date(task.timeSlot.end),
          allDay: false,
          priority: task.priority,
          isDeadline: false,
          originalTask: task
        });
      }
    });

    setEvents(calendarEvents);
  };

  const handleAiTimeBlocking = async () => {
    const pendingCount = tasks.filter(t => t.status !== 'done').length;
    if (pendingCount === 0) {
      toast.error('You have no pending tasks to schedule!');
      return;
    }

    setBlocking(true);
    try {
      const res = await api.post('/api/gemini/timeslots');
      if (res.data.success) {
        toast.success(`${res.data.slots?.length || pendingCount} focus slots blocked by FlowMate AI ✨`);
        fetchTasksAndMapEvents();
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.error || 'AI failed to schedule time blocks');
    } finally {
      setBlocking(false);
    }
  };

  const handleUpdateRightPanelField = async (field, value) => {
    if (!selectedTask) return;

    // Optimistic Update
    const updatedTask = { ...selectedTask, [field]: value };
    setSelectedTask(updatedTask);
    
    // Update local tasks list
    const updatedTasksList = tasks.map(t => t._id === selectedTask._id ? { ...t, [field]: value } : t);
    setTasks(updatedTasksList);
    mapTasksToCalendarEvents(updatedTasksList);

    try {
      const res = await api.put(`/api/tasks/${selectedTask._id}`, { [field]: value });
      const finalTasksList = tasks.map(t => t._id === selectedTask._id ? res.data.task : t);
      setTasks(finalTasksList);
      mapTasksToCalendarEvents(finalTasksList);
      setSelectedTask(res.data.task);
    } catch (err) {
      console.error(err);
      toast.error('Failed to save update');
    }
  };

  const handleTaskDeleteRightPanel = async (taskId) => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      try {
        await api.delete(`/api/tasks/${taskId}`);
        const updatedTasksList = tasks.filter(t => t._id !== taskId);
        setTasks(updatedTasksList);
        mapTasksToCalendarEvents(updatedTasksList);
        setSelectedTask(null);
        toast.success('Task deleted successfully');
      } catch (err) {
        console.error(err);
        toast.error('Failed to delete task');
      }
    }
  };

  const handleSelectEvent = (event) => {
    setSelectedTask(event.originalTask);
  };

  // Color code calendar event badges
  const eventStyleGetter = (event) => {
    let backgroundColor = '#F3F4F6'; 
    let border = '1px solid #111111';
    let color = '#111111';

    if (event.isDeadline) {
      backgroundColor = '#FEE2E2';
      border = '1px solid #DC2626';
      color = '#DC2626';
    } else {
      switch (event.priority) {
        case 'high':
          backgroundColor = '#DC2626';
          border = '1px solid #DC2626';
          color = '#FFFFFF';
          break;
        case 'medium':
          backgroundColor = '#D97706';
          border = '1px solid #D97706';
          color = '#FFFFFF';
          break;
        case 'low':
          backgroundColor = '#059669';
          border = '1px solid #059669';
          color = '#FFFFFF';
          break;
      }
    }

    return {
      style: {
        backgroundColor,
        border,
        color,
        borderRadius: '6px',
        opacity: 0.90,
        display: 'block',
        fontSize: '11px',
        fontWeight: '600',
        padding: '2px 6px',
      }
    };
  };

  return (
    <Layout 
      title="Calendar Schedule"
      mobileSidebarOpen={mobileSidebarOpen}
      setMobileSidebarOpen={setMobileSidebarOpen}
    >
      <div className="flex h-full w-full min-h-[calc(100vh-8rem)]">
        
        {/* Calendar Display */}
        <div className="flex-grow min-w-0 pr-4 space-y-6">
          
          {/* Top Actions Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-card border border-border-default p-4 rounded-xl shadow-card">
            <div>
              <h3 className="font-bold text-xs text-text-primary uppercase tracking-wider">FlowMate AI Workload Scheduler</h3>
              <p className="text-xs text-text-secondary mt-0.5 leading-normal max-w-lg">
                Automatically allocate focused slots on your weekly schedule based on task deadline urgency.
              </p>
            </div>
            
            <button
              onClick={handleAiTimeBlocking}
              disabled={blocking}
              className="flex items-center space-x-2 px-4 py-2 bg-brand hover:bg-brand-hover text-white text-xs font-semibold rounded-xl shadow-sm transition disabled:opacity-75 shrink-0"
            >
              {blocking ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Scheduling...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>⚡ AI Time Block</span>
                </>
              )}
            </button>
          </div>
 
          {/* Calendar Box */}
          <div className="bg-white border border-border-default rounded-xl p-5 relative shadow-card min-h-[580px] flex flex-col">
            {blocking && (
              <div className="absolute inset-0 bg-white/70 backdrop-blur-[2px] z-20 flex flex-col justify-center items-center rounded-xl">
                <div className="animate-spin rounded-full h-9 w-9 border-t-2 border-b-2 border-brand mb-3"></div>
                <p className="text-xs font-semibold text-text-primary">FlowMate AI is scheduling your week...</p>
                <p className="text-[10px] text-text-secondary mt-0.5">Please wait, analyzing task risk coefficients.</p>
              </div>
            )}
 
            {loading && !blocking ? (
              <div className="space-y-4">
                <Skeleton height="40px" />
                <Skeleton height="450px" />
              </div>
            ) : (
              <BigCalendar
                localizer={localizer}
                events={events}
                startAccessor="start"
                endAccessor="end"
                style={{ height: 500 }}
                eventPropGetter={eventStyleGetter}
                views={['month', 'week', 'day']}
                defaultView="week"
                min={new Date(0, 0, 0, 8, 0, 0)} // 8:00 AM
                max={new Date(0, 0, 0, 22, 0, 0)} // 10:00 PM
                step={30}
                timeslots={1}
                onSelectEvent={handleSelectEvent}
                popup
              />
            )}
          </div>
        </div>

        {/* Task details drawer */}
        <TaskDetailPanel 
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          onUpdate={handleUpdateRightPanelField}
          onDelete={handleTaskDeleteRightPanel}
        />
 
      </div>
    </Layout>
  );
}
