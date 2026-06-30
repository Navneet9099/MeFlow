import React, { useState } from 'react';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import DotField from './DotField';
import { useAuth } from '../context/AuthContext';

export default function Layout({ children, title, subtitle, searchQuery, onSearchChange, searchRef, rightActions }) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const { darkMode } = useAuth();

  return (
    <div className={`flex min-h-screen text-text-primary relative overflow-hidden transition-colors duration-300 ${
      darkMode 
        ? 'bg-transparent' 
        : 'bg-gradient-to-br from-slate-50 to-slate-100'
    }`}>
      
      {/* Dark Mode DotField Interactive Background */}
      {darkMode && (
        <div style={{ width: '100%', height: '100%', position: 'fixed', inset: 0, zIndex: -1 }}>
          <DotField
            dotRadius={1.5}
            dotSpacing={14}
            bulgeStrength={67}
            glowRadius={160}
            sparkle={false}
            waveAmplitude={0}
            gradientFrom="rgba(99, 102, 241, 0.35)"
            gradientTo="rgba(168, 85, 247, 0.25)"
            glowColor="#1e1b2e"
          />
        </div>
      )}

      {/* Icon Sidebar Navigation */}
      <Sidebar 
        isOpen={mobileSidebarOpen} 
        onClose={() => setMobileSidebarOpen(false)} 
      />
      
      {/* Main Content shell */}
      <div className="flex-grow flex flex-col min-w-0 relative z-10">
        
        {/* Top Section Header */}
        <div className="px-6 pt-5 md:px-8">
          <Navbar 
            title={title} 
            subtitle={subtitle}
            searchQuery={searchQuery}
            onSearchChange={onSearchChange}
            searchRef={searchRef}
            rightActions={rightActions}
            onMenuClick={() => setMobileSidebarOpen(true)} 
          />
        </div>
        
        {/* Main Child View Pane (with route fade transition) */}
        <main className="flex-grow px-6 pb-8 md:px-8 overflow-y-auto page-enter page-enter-active relative z-10">
          {children}
        </main>
      </div>

    </div>
  );
}
