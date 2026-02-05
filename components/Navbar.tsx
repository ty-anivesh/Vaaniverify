
import React from 'react';

interface NavbarProps {
  isDark: boolean;
  toggleTheme: () => void;
  onOpenAuth: (type: 'login' | 'signup') => void;
}

const Navbar: React.FC<NavbarProps> = ({ isDark, toggleTheme, onOpenAuth }) => {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 px-6 py-4">
      <div className="max-w-7xl mx-auto flex items-center justify-between glass-card px-6 py-3 rounded-full shadow-2xl">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-sky-500 rounded-lg flex items-center justify-center shadow-lg shadow-sky-500/20">
            <svg viewBox="0 0 24 24" className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="3">
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              <line x1="12" x2="12" y1="19" y2="22" />
            </svg>
          </div>
          <span className="font-display font-bold text-xl tracking-tight hidden sm:block">VaaniVerify</span>
        </div>
        
        <div className="flex items-center gap-3">
          <button 
            onClick={toggleTheme}
            className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors text-slate-600 dark:text-slate-400 mr-2"
            aria-label="Toggle Theme"
          >
            {isDark ? (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h1M4 12H3m15.364-6.364l.707-.707M6.343 17.657l-.707.707M16.071 16.071l.707.707M7.929 7.929l-.707.707M12 8a4 4 0 100 8 4 4 0 000-8z" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
              </svg>
            )}
          </button>
          
          <button 
            onClick={() => onOpenAuth('login')}
            className="hidden md:block px-4 py-2 text-sm font-bold text-slate-600 dark:text-slate-300 hover:text-sky-500 dark:hover:text-white transition-colors"
          >
            Login
          </button>
          
          <button 
            onClick={() => onOpenAuth('signup')}
            className="bg-sky-500 text-white px-6 py-2.5 rounded-full text-sm font-bold hover:bg-sky-400 hover:scale-105 active:scale-95 transition-all shadow-xl shadow-sky-500/20"
          >
            Get Started
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;