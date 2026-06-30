import React from 'react';
import { Users, Shield, ArrowRight } from 'lucide-react';

export default function OrgCard({ org, onOpen }) {
  const memberCount = org.members ? org.members.length : 1;

  return (
    <div className="glow-card bg-surface-card border border-customBorder rounded-xl p-5 flex flex-col justify-between h-48">
      <div>
        {/* Name and badge */}
        <div className="flex items-start justify-between space-x-2">
          <h3 className="font-bold text-textPrimary text-base truncate" title={org.name}>
            {org.name}
          </h3>
          <span className="inline-flex items-center space-x-1 text-[10px] font-semibold px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 shrink-0">
            <Users className="w-3 h-3" />
            <span>{memberCount}</span>
          </span>
        </div>

        {/* Description */}
        <p className="text-xs text-textSecondary mt-2.5 line-clamp-3 leading-relaxed">
          {org.description || 'No description provided for this organization.'}
        </p>
      </div>

      {/* Footer info */}
      <div className="flex items-center justify-between border-t border-customBorder/40 pt-4 mt-auto">
        <div className="flex items-center space-x-1 text-[10px] text-textSecondary">
          <Shield className="w-3.5 h-3.5 text-primary" />
          <span className="truncate">
            Admin: {org.adminId?.name || 'You'}
          </span>
        </div>

        <button
          onClick={() => onOpen(org._id)}
          className="text-xs font-semibold text-primary hover:text-white flex items-center space-x-1 group transition"
        >
          <span>Open Workspace</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition" />
        </button>
      </div>
    </div>
  );
}
