
import React from 'react';

interface Mic3DProps {
  isActive: boolean;
}

const Mic3D: React.FC<Mic3DProps> = ({ isActive }) => {
  return (
    <div className="relative w-48 h-64 flex items-center justify-center perspective-1000">
      {/* Dynamic Glow Background */}
      <div 
        className={`absolute inset-0 rounded-full blur-[80px] transition-all duration-1000 ${
          isActive ? 'bg-sky-500/30 scale-110 opacity-100' : 'bg-slate-500/10 scale-90 opacity-0'
        }`}
      />

      {/* 3D Mic Container */}
      <div className={`relative preserve-3d transition-transform duration-700 ${isActive ? 'scale-110' : 'scale-90 opacity-50'}`}>
        
        {/* Pulsing Rings */}
        {isActive && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 border border-sky-500/20 rounded-full animate-ping pointer-events-none" />
        )}
        {isActive && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56 border border-sky-400/10 rounded-full animate-pulse pointer-events-none delay-150" />
        )}

        {/* Mic Body - Top Mesh */}
        <div className="relative w-20 h-28 bg-slate-800 dark:bg-slate-200 rounded-t-full border-b-4 border-slate-700 dark:border-slate-300 shadow-2xl overflow-hidden preserve-3d">
          {/* Mesh Pattern */}
          <div className="absolute inset-0 opacity-20" style={{
            backgroundImage: `radial-gradient(circle, #000 1px, transparent 1px)`,
            backgroundSize: '4px 4px'
          }} />
          {/* Shine/Reflection */}
          <div className="absolute top-0 left-1/4 w-1/2 h-full bg-gradient-to-r from-white/0 via-white/20 to-white/0 skew-x-12" />
        </div>

        {/* Mic Body - Handle */}
        <div className="relative w-12 h-24 mx-auto bg-gradient-to-b from-slate-700 to-slate-900 rounded-b-xl shadow-xl preserve-3d -mt-1">
          {/* LED Indicator */}
          <div className={`absolute top-4 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full transition-all duration-300 ${isActive ? 'bg-sky-500 shadow-[0_0_8px_#0ea5e9]' : 'bg-slate-600'}`} />
          
          {/* Branding Line */}
          <div className="absolute bottom-6 left-0 w-full h-px bg-white/10" />
        </div>

        {/* Stand Support */}
        <div className="w-1 h-8 mx-auto bg-slate-800 shadow-lg" />
        
        {/* Base */}
        <div className="w-24 h-4 mx-auto bg-gradient-to-r from-slate-800 via-slate-700 to-slate-800 rounded-full shadow-2xl" />
      </div>

      {/* Scanning Line Effect */}
      {isActive && (
        <div className="absolute inset-0 overflow-hidden rounded-3xl pointer-events-none">
          <div className="w-full h-1 bg-gradient-to-r from-transparent via-sky-500/40 to-transparent animate-scan" />
        </div>
      )}
    </div>
  );
};

export default Mic3D;
