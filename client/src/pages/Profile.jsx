import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { User, Mail, Award, Flame, Calendar, Shield, Edit2, Check } from 'lucide-react';
import Layout from '../components/Layout';
import Skeleton from '../components/Skeleton';
import api from '../api';
import { toast } from 'react-hot-toast';

export default function Profile() {
  const { user, refreshUser } = useAuth();
  
  const [name, setName] = useState('');
  const [photoURL, setPhotoURL] = useState('');
  const [orgs, setOrgs] = useState([]);
  const [tasks, setTasks] = useState([]);
  
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setPhotoURL(user.photoURL || '');
      fetchProfileStats();
    }
  }, [user]);

  const fetchProfileStats = async () => {
    setLoading(true);
    try {
      // Fetch user orgs
      const orgsRes = await api.get('/api/orgs');
      setOrgs(orgsRes.data.orgs || []);

      // Fetch user tasks
      const tasksRes = await api.get('/api/tasks');
      setTasks(tasksRes.data.tasks || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to sync profile statistics');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Name cannot be empty');
      return;
    }

    setSaving(true);
    try {
      await api.put('/api/auth/update', {
        name: name.trim(),
        photoURL: photoURL.trim()
      });
      await refreshUser();
      setEditMode(false);
      toast.success('Profile updated successfully');
    } catch (err) {
      console.error(err);
      toast.error('Failed to update profile settings');
    } finally {
      setSaving(false);
    }
  };

  // --- STATS CALCULATIONS ---
  const completedTasks = tasks.filter(t => t.status === 'done');
  const totalCompleted = completedTasks.length;

  const calculateStreak = () => {
    if (completedTasks.length === 0) return 0;
    
    // Extract dates of task completion (using deadline as a proxy for the schedule day)
    const dates = completedTasks
      .filter(t => t.deadline)
      .map(t => new Date(t.deadline).toDateString());
    
    // Get unique dates
    const uniqueDates = [...new Set(dates)].map(d => new Date(d));
    
    // Sort descending
    uniqueDates.sort((a, b) => b - a);

    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (uniqueDates.length > 0) {
      const mostRecent = uniqueDates[0];
      mostRecent.setHours(0, 0, 0, 0);
      
      // If the most recent completion is today or yesterday, start the streak
      const timeDiff = Math.abs(today - mostRecent);
      const dayDiff = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
      
      if (dayDiff <= 1) {
        streak = 1;
        for (let i = 1; i < uniqueDates.length; i++) {
          const prevDate = uniqueDates[i - 1];
          const currDate = uniqueDates[i];
          const diffDays = (prevDate - currDate) / (1000 * 60 * 60 * 24);
          
          if (diffDays === 1) {
            streak++;
          } else if (diffDays > 1) {
            break;
          }
        }
      }
    }
    return streak;
  };

  const currentStreak = calculateStreak();
  
  const formattedCreationDate = user?.createdAt 
    ? new Date(user.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      })
    : 'Unknown';

  return (
    <Layout title="Account Profile">
      <div className="max-w-3xl mx-auto space-y-6 font-sans pb-12">
        {loading ? (
          <div className="space-y-4">
            <Skeleton height="120px" borderRadius="16px" />
            <Skeleton height="200px" borderRadius="16px" />
          </div>
        ) : (
          <>
            {/* Header User Profile Banner */}
            <div className="bg-white dark:bg-card border border-border-default rounded-xl p-6 shadow-card flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex flex-col md:flex-row items-center gap-4 text-center md:text-left">
                <img
                  src={photoURL || 'https://lh3.googleusercontent.com/a/default-user'}
                  alt={user?.name}
                  className="w-16 h-16 rounded-full border border-border-default object-cover"
                />
                <div>
                  <h2 className="text-lg font-bold text-text-primary">{user?.name}</h2>
                  <p className="text-xs text-text-secondary flex items-center justify-center md:justify-start gap-1 mt-0.5">
                    <Mail className="w-3.5 h-3.5" />
                    <span>{user?.email}</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setEditMode(!editMode)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 border border-border-default hover:bg-card-hover text-text-secondary hover:text-text-primary text-xs font-semibold rounded-full transition"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>{editMode ? 'Cancel Edit' : 'Edit Profile'}</span>
              </button>
            </div>

            {/* Edit Profile Form */}
            {editMode && (
              <form onSubmit={handleUpdateProfile} className="bg-white dark:bg-card border border-border-default rounded-xl p-6 shadow-card space-y-4 animate-in fade-in slide-in-from-top-2 duration-150">
                <h3 className="font-bold text-xs uppercase tracking-wider text-text-secondary">Update Profile Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-text-muted uppercase tracking-wide">Full Name</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full mt-1.5 border border-border-default bg-white dark:bg-card text-text-primary rounded-lg px-3.5 py-2 text-xs outline-none focus:border-brand transition"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-text-muted uppercase tracking-wide">Profile Photo URL</label>
                    <input
                      type="text"
                      value={photoURL}
                      onChange={(e) => setPhotoURL(e.target.value)}
                      className="w-full mt-1.5 border border-border-default bg-white dark:bg-card text-text-primary rounded-lg px-3.5 py-2 text-xs outline-none focus:border-brand transition"
                    />
                  </div>
                </div>
                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center gap-1.5 px-4 py-2 bg-brand hover:bg-brand-hover text-white text-xs font-semibold rounded-full transition disabled:opacity-50"
                  >
                    {saving ? (
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Save Changes</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}

            {/* Account Stats Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-card border border-border-default rounded-xl p-5 shadow-card flex items-center space-x-3.5">
                <div className="w-10 h-10 rounded-full bg-gray-50 dark:bg-bg-hover flex items-center justify-center">
                  <Award className="w-5 h-5 text-gray-800 dark:text-gray-200" />
                </div>
                <div>
                  <span className="text-[10px] text-text-secondary font-bold uppercase tracking-wider block">Tasks Completed</span>
                  <span className="text-lg font-bold text-text-primary leading-tight mt-0.5 block">{totalCompleted}</span>
                </div>
              </div>

              <div className="bg-white dark:bg-card border border-border-default rounded-xl p-5 shadow-card flex items-center space-x-3.5">
                <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-950/20 flex items-center justify-center">
                  <Flame className="w-5 h-5 text-red-500" />
                </div>
                <div>
                  <span className="text-[10px] text-text-secondary font-bold uppercase tracking-wider block">Current Streak</span>
                  <span className="text-lg font-bold text-text-primary leading-tight mt-0.5 block">{currentStreak} day{currentStreak !== 1 ? 's' : ''}</span>
                </div>
              </div>

              <div className="bg-white dark:bg-card border border-border-default rounded-xl p-5 shadow-card flex items-center space-x-3.5">
                <div className="w-10 h-10 rounded-full bg-gray-50 dark:bg-bg-hover flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-gray-800 dark:text-gray-200" />
                </div>
                <div>
                  <span className="text-[10px] text-text-secondary font-bold uppercase tracking-wider block">Member Since</span>
                  <span className="text-xs font-bold text-text-primary leading-tight mt-0.5 block truncate max-w-[150px]">{formattedCreationDate}</span>
                </div>
              </div>
            </div>

            {/* Organizations section */}
            <div className="bg-white dark:bg-card border border-border-default rounded-xl p-6 shadow-card space-y-4">
              <h3 className="font-bold text-xs uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-text-secondary" />
                <span>My Workspaces</span>
              </h3>
              {orgs.length === 0 ? (
                <p className="text-xs text-text-muted italic">You are not a member of any workspaces.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {orgs.map((org) => (
                    <div 
                      key={org._id}
                      className="p-3.5 bg-gray-50 dark:bg-bg-hover rounded-xl border border-border-default flex items-center justify-between"
                    >
                      <div>
                        <h4 className="text-xs font-bold text-text-primary uppercase tracking-wide">{org.name}</h4>
                        <span className="text-[10px] text-text-secondary mt-0.5 block font-semibold">
                          Role: {org.creatorId === user?._id ? '👑 Owner' : '👥 Member'}
                        </span>
                      </div>
                      <span className="text-[9px] px-2 py-0.5 rounded-full bg-border-light text-text-secondary font-bold">
                        {org.members?.length || 1} members
                      </span>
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
