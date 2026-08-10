import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Users, ArrowRight, Loader2, AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import { toast } from 'react-hot-toast';
import Logo from '../components/Logo';

export default function OrgJoin() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  
  const [orgName, setOrgName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [accepting, setAccepting] = useState(false);

  useEffect(() => {
    // Resolve organization details from the token
    const inspectToken = async () => {
      try {
        const res = await api.get(`/api/orgs/join/${token}`);
        setOrgName(res.data.orgName || 'Workspace');
      } catch (err) {
        console.error(err);
        setError(err.response?.data?.error || 'This invite link has expired or is invalid.');
      } finally {
        setLoading(false);
      }
    };

    inspectToken();
  }, [token]);

  const handleAcceptInvite = async () => {
    setAccepting(true);
    try {
      const res = await api.get(`/api/orgs/join/${token}`);
      toast.success(`Successfully joined ${res.data.orgName || 'Workspace'} ✓`);
      await refreshUser(); // Sync joined org status in local context
      navigate('/org');
    } catch (err) {
      console.error(err);
      toast.error('Failed to accept invitation');
    } finally {
      setAccepting(false);
    }
  };

  return (
    <div className="min-h-screen bg-app text-text-primary flex items-center justify-center p-6 font-sans">
      <div className="w-full max-w-md bg-white dark:bg-card border border-border-default rounded-2xl p-8 shadow-modal text-center space-y-6">
        
        {/* Monogram branding */}
        <div className="flex items-center justify-center">
          <Logo size="default" />
        </div>

        {loading ? (
          <div className="py-8 flex flex-col items-center justify-center space-y-3">
            <Loader2 className="w-8 h-8 animate-spin text-brand" />
            <span className="text-xs text-text-secondary">Verifying invite token...</span>
          </div>
        ) : error ? (
          <div className="space-y-4 py-4">
            <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mx-auto text-red-500">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-text-primary">Invite Link Invalid</h2>
              <p className="text-xs text-text-secondary mt-1">{error}</p>
            </div>
            <button
              onClick={() => navigate('/dashboard')}
              className="w-full py-2 bg-white border border-border-default hover:bg-card-hover rounded-xl text-xs font-semibold text-text-primary transition"
            >
              Go to Dashboard
            </button>
          </div>
        ) : (
          <div className="space-y-5 py-4">
            <div className="w-12 h-12 rounded-full bg-brand-light flex items-center justify-center mx-auto text-brand">
              <Users className="w-6 h-6" />
            </div>
            
            <div className="space-y-1">
              <h2 className="text-lg font-extrabold text-text-primary">Join Workspace</h2>
              <p className="text-xs text-text-secondary leading-normal">
                You've been invited to join the workspace <strong className="text-text-primary font-bold">"{orgName}"</strong>.
              </p>
            </div>

            <button
              onClick={handleAcceptInvite}
              disabled={accepting}
              className="w-full py-2.5 bg-brand hover:bg-brand-hover text-white font-semibold rounded-xl text-xs transition shadow-sm flex items-center justify-center space-x-2"
            >
              {accepting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Joining Workspace...</span>
                </>
              ) : (
                <>
                  <span>Accept Invite & Open</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <button
              onClick={() => navigate('/dashboard')}
              className="w-full py-2 bg-white border border-border-default hover:bg-card-hover rounded-xl text-xs font-semibold text-text-secondary transition"
            >
              Decline invitation
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
