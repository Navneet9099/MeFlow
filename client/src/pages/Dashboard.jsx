import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Sparkles, Calendar, Users, AlertCircle, Bot 
} from 'lucide-react';
import Layout from '../components/Layout';
import Skeleton from '../components/Skeleton';
import TaskSection from '../components/TaskSection';
import AgentActivityFeed from '../components/AgentActivityFeed';
import HeroStats from '../components/HeroStats';
import api from '../api';
import { toast } from 'react-hot-toast';
import Antigravity from '../components/effects/Antigravity';
import { ANTIGRAVITY_CONFIG } from '../components/effects/antigravityConfig';

export default function Dashboard() {
  const navigate = useNavigate();

  const [tasks, setTasks] = useState([]);
  const [orgDetails, setOrgDetails] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // AI Scanner states
  const [riskLoading, setRiskLoading] = useState(false);
  const [riskScanned, setRiskScanned] = useState(false);
  const [riskTasks, setRiskTasks] = useState([]);
  const [showRiskReport, setShowRiskReport] = useState(false);

  // AI Agent states
  const [agentRunning, setAgentRunning] = useState(false);
  const [agentResult, setAgentResult] = useState(null);
  const [agentTriggerCount, setAgentTriggerCount] = useState(0);
  const [showAgentFeed, setShowAgentFeed] = useState(true);

  // Dismissible agent banner
  const [showAgentBanner, setShowAgentBanner] = useState(() => {
    return sessionStorage.getItem('flowmate_banner_dismissed') !== 'true';
  });

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const tasksRes = await api.get('/api/tasks');
      const tasksList = tasksRes.data.tasks || [];
      setTasks(tasksList);

      const orgsRes = await api.get('/api/orgs');
      const allOrgs = orgsRes.data.orgs || [];
      
      const detailPromises = allOrgs.map(async (org) => {
        try {
          const detailRes = await api.get(`/api/orgs/${org._id}`);
          return {
            id: org._id,
            name: org.name,
            memberCount: detailRes.data.org.members.length,
            pendingTasksCount: detailRes.data.tasks.filter(t => t.status !== 'done').length
          };
        } catch (error) {
          return {
            id: org._id,
            name: org.name,
            memberCount: org.members ? org.members.length : 1,
            pendingTasksCount: 0
          };
        }
      });
      const resolvedDetails = await Promise.all(detailPromises);
      setOrgDetails(resolvedDetails);
    } catch (err) {
      console.error(err);
      toast.error('Failed to sync dashboard metrics');
    } finally {
      setLoading(false);
    }
  };

  const handleRunRiskAnalysis = async () => {
    setRiskLoading(true);
    setRiskScanned(false);
    try {
      const res = await api.post('/api/gemini/riskanalysis');
      setRiskTasks(res.data.riskTasks || []);
      setRiskScanned(true);
      setShowRiskReport(true);
      toast.success('FlowMate Agent deadline threat scan completed!');
    } catch (err) {
      console.error(err);
      toast.error('Risk scanner failed to run');
    } finally {
      setRiskLoading(false);
    }
  };

  const triggerAgent = async () => {
    setAgentRunning(true);
    setAgentResult(null);
    try {
      const res = await api.post('/api/gemini/run-agent');
      setAgentResult(res.data);
      toast.success(`FlowMate Agent executed ${res.data.actionsExecuted.length} action(s)`);
      setAgentTriggerCount(prev => prev + 1);
      fetchDashboardData();
    } catch (err) {
      console.error(err);
      toast.error('Agent run failed');
    } finally {
      setAgentRunning(false);
    }
  };

  const handleToggleTaskStatus = async (task) => {
    const nextStatus = task.status === 'done' ? 'todo' : 'done';
    setTasks(prev => prev.map(t => t._id === task._id ? { ...t, status: nextStatus } : t));
    try {
      await api.put(`/api/tasks/${task._id}`, { status: nextStatus });
      fetchDashboardData();
    } catch (err) {
      console.error(err);
      toast.error('Failed to update status');
    }
  };

  const handleAddTaskInline = async (title) => {
    try {
      await api.post('/api/tasks', {
        title,
        deadline: new Date().toISOString(),
        priority: 'medium'
      });
      toast.success('Task created successfully');
      fetchDashboardData();
    } catch (err) {
      console.error(err);
      toast.error('Failed to add task');
    }
  };

  const todayTasks = tasks.filter(t => {
    const today = new Date().toDateString();
    return new Date(t.deadline).toDateString() === today;
  });

  const currentDateStr = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  return (
    <Layout 
      title="Dashboard"
      subtitle={currentDateStr}
    >
      <div className="space-y-6 max-w-4xl mx-auto font-sans pb-12">
        
        {loading ? (
          <div className="space-y-6">
            <Skeleton height="120px" borderRadius="16px" />
            <Skeleton height="200px" borderRadius="16px" />
          </div>
        ) : (
          <>
            {/* Visual Header Accent with Antigravity */}
            <div className="relative h-20 bg-ink dark:bg-card border border-border-default rounded-2xl overflow-hidden mb-6">
              <div className="absolute inset-0 pointer-events-none opacity-50 [mask-image:linear-gradient(to_right,transparent,black_25%,black_80%,transparent)]">
                <Antigravity {...ANTIGRAVITY_CONFIG} fieldStrength={3} className="w-full h-full" />
              </div>
              <div className="absolute inset-0 flex items-center px-6 z-10">
                <div>
                  <p className="text-white/60 dark:text-text-secondary text-[10px] font-bold uppercase tracking-wider">Active Workspace</p>
                  <p className="text-white font-semibold mt-0.5">
                    {new Date().toLocaleDateString('en-US', { 
                      weekday: 'long', day: 'numeric', month: 'long' 
                    })}
                  </p>
                </div>
              </div>
            </div>

            {/* BizLink CRM Custom Hero Statistics Card */}
            <HeroStats tasks={tasks} />

            {/* Dismissible Autonomous Actions Banner */}
            {showAgentBanner && (
              <div className="flex items-center justify-between gap-3 bg-[#0A0A0F] text-white rounded-xl px-4 py-3 shadow-sm">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-base shrink-0">🤖</span>
                  <p className="text-xs font-medium leading-snug">
                    <span className="font-bold">FlowMate</span> has taken autonomous actions to protect your deadlines today.{' '}
                    <button
                      onClick={() => setShowAgentFeed(true)}
                      className="underline underline-offset-2 opacity-80 hover:opacity-100"
                    >
                      View Agent Log →
                    </button>
                  </p>
                </div>
                <button
                  onClick={() => {
                    setShowAgentBanner(false);
                    sessionStorage.setItem('flowmate_banner_dismissed', 'true');
                  }}
                  className="text-white/50 hover:text-white text-lg leading-none shrink-0 transition"
                  aria-label="Dismiss"
                >
                  ×
                </button>
              </div>
            )}

            {/* AI Risk Scanner Banner */}
            <div className="bg-white dark:bg-card border border-border-default rounded-xl p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center space-x-2.5">
                  <Sparkles className="w-4 h-4 text-text-primary shrink-0" />
                  <div className="text-xs font-semibold text-text-primary">
                    {riskScanned ? (
                      riskTasks.length === 0 ? (
                        <span>✨ FlowMate Agent: No immediate task deadline threats found.</span>
                      ) : (
                        <span>⚠️ FlowMate Agent: {riskTasks.length} task(s) require intervention.</span>
                      )
                    ) : (
                      <span>🤖 Let the FlowMate Agent analyze your agenda deadline risk.</span>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center space-x-3 shrink-0">
                  {riskScanned && riskTasks.length > 0 && (
                    <button 
                      onClick={() => setShowRiskReport(!showRiskReport)}
                      className="text-xs font-bold text-text-secondary hover:text-text-primary hover:underline"
                    >
                      {showRiskReport ? 'Collapse' : 'Review'}
                    </button>
                  )}
                  <button
                    onClick={handleRunRiskAnalysis}
                    disabled={riskLoading}
                    className="px-4 py-2 bg-ink dark:bg-white text-white dark:text-ink hover:opacity-90 text-xs font-semibold rounded-full transition disabled:opacity-50"
                  >
                    {riskLoading ? 'Scanning...' : 'Scan Schedule'}
                  </button>
                </div>
              </div>

              {/* Collapsible Risk Report details */}
              {showRiskReport && riskTasks.length > 0 && (
                <div className="pt-3 border-t border-border-light grid grid-cols-1 md:grid-cols-2 gap-3 animate-in fade-in duration-200">
                  {riskTasks.map((rt) => {
                    const isHigh = rt.riskLevel === 'high';
                    return (
                      <div 
                        key={rt.taskId}
                        className={`p-3 rounded-lg border border-border-default bg-gray-50/50 dark:bg-bg-hover/30 border-l-4 ${
                          isHigh ? 'border-l-red-500' : 'border-l-amber-500'
                        } text-xs`}
                      >
                        <div className="flex items-center space-x-2">
                          <AlertCircle className={`w-3.5 h-3.5 ${isHigh ? 'text-red-500' : 'text-amber-500'}`} />
                          <span className="font-bold text-[10px] uppercase text-text-primary">
                            {isHigh ? 'High Risk Threat' : 'Urgent Warning'}
                          </span>
                        </div>
                        <p className="font-semibold text-text-primary mt-1">"{rt.taskTitle}"</p>
                        <p className="text-text-secondary text-[11px] mt-0.5 leading-relaxed">{rt.reason}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Today's Agenda (Inline list sections) */}
            <div>
              <TaskSection 
                title="Today's Agenda"
                count={todayTasks.length}
                tasks={todayTasks}
                onToggle={handleToggleTaskStatus}
                onTaskClick={(t) => navigate('/tasks')}
                onAddTask={handleAddTaskInline}
              />
            </div>

            {/* AI Rescheduling Agent Control */}
            <div className="bg-white dark:bg-card border border-border-default rounded-xl p-4 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <Bot className="w-4 h-4 text-text-primary shrink-0" />
                  <span className="text-xs font-bold text-text-primary">🤖 FlowMate Autonomous Rescheduler</span>
                </div>
                <div className="flex items-center space-x-3">
                  <button 
                    onClick={() => setShowAgentFeed(!showAgentFeed)}
                    className="text-xs font-bold text-text-secondary hover:text-text-primary hover:underline"
                  >
                    {showAgentFeed ? 'Hide Log' : 'View Audit Logs'}
                  </button>
                  <button
                    onClick={triggerAgent}
                    disabled={agentRunning}
                    className="px-4 py-2 bg-ink dark:bg-white text-white dark:text-ink hover:opacity-90 text-xs font-semibold rounded-full transition disabled:opacity-50"
                  >
                    {agentRunning ? 'Reasoning...' : 'Activate Agent'}
                  </button>
                </div>
              </div>

              {agentResult && (
                <div className="p-3 bg-gray-50 dark:bg-bg-hover/30 border border-border-default rounded-lg text-xs leading-relaxed text-text-primary">
                  {agentResult.summary}
                </div>
              )}

              {showAgentFeed && (
                <div className="pt-2 border-t border-border-light">
                  <AgentActivityFeed refreshTrigger={agentTriggerCount} />
                </div>
              )}
            </div>

            {/* Organizations/Workspaces Summary */}
            <div className="bg-white dark:bg-card border border-border-default rounded-xl p-5 shadow-sm space-y-3">
              <h3 className="font-bold text-xs uppercase tracking-wider text-text-secondary">Teammate Workspaces</h3>
              {orgDetails.length === 0 ? (
                <p className="text-xs text-text-muted italic">No workspaces joined.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {orgDetails.map((org) => (
                    <div 
                      key={org.id}
                      className="p-3.5 bg-gray-50 dark:bg-bg-hover/60 rounded-xl border border-border-default flex items-center justify-between hover:bg-gray-100 dark:hover:bg-bg-hover transition"
                    >
                      <div>
                        <h4 className="text-xs font-bold text-text-primary uppercase tracking-wide">{org.name}</h4>
                        <span className="text-[10px] text-text-secondary font-semibold mt-1 block">
                          👥 {org.memberCount} members | 📋 {org.pendingTasksCount} pending
                        </span>
                      </div>
                      <button
                        onClick={() => navigate('/org')}
                        className="text-xs font-bold text-text-secondary hover:text-text-primary hover:underline"
                      >
                        Open
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

      </div>
    </Layout>
  );
}
