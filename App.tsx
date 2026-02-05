
import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import AuthModal from './components/AuthModal';
import FraudDetector from './components/FraudDetector';

const App: React.FC = () => {
  const [isDark, setIsDark] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authModal, setAuthModal] = useState<{ isOpen: boolean; type: 'login' | 'signup' }>({
    isOpen: false,
    type: 'login',
  });

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  const toggleTheme = () => setIsDark(!isDark);

  const openAuth = (type: 'login' | 'signup') => setAuthModal({ isOpen: true, type });
  const closeAuth = () => setAuthModal({ ...authModal, isOpen: false });
  const switchAuth = (type: 'login' | 'signup') => setAuthModal({ isOpen: true, type });

  const handleAuthSuccess = () => {
    setIsLoggedIn(true);
    closeAuth();
  };

  const handleLogin = async (email: string, password: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (email && password) {
          console.log(`Attempting login for ${email}`);
          setIsLoggedIn(true);
          closeAuth();
          resolve();
        } else {
          reject(new Error("Please enter both email and password."));
        }
      }, 1500);
    });
  };

  const handleSignup = async (name: string, email: string, password: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (name && email && password) {
          console.log(`Attempting signup for ${name} (${email})`);
          setIsLoggedIn(true);
          closeAuth();
          resolve();
        } else {
          reject(new Error("Please fill in all fields."));
        }
      }, 2000);
    });
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
  };

  if (isLoggedIn) {
    return (
      <div className="min-h-screen relative overflow-hidden transition-colors duration-700 bg-white dark:bg-slate-950">
        <div className="noise-bg fixed inset-0 z-0"></div>
        <Navbar isDark={isDark} toggleTheme={toggleTheme} onOpenAuth={openAuth} />
        <FraudDetector onLogout={handleLogout} />
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden transition-colors duration-700 bg-white dark:bg-slate-950">
      <div className="noise-bg fixed inset-0 z-0"></div>
      <div className={`orb fixed top-[-20%] right-[-20%] w-[80%] h-[80%] rounded-full z-0 transition-all duration-1000 ${isDark ? 'bg-sky-600/10' : 'bg-sky-400/5'}`}></div>
      <div className={`orb fixed bottom-[-20%] left-[-20%] w-[70%] h-[70%] rounded-full z-0 transition-all duration-1000 ${isDark ? 'bg-indigo-600/10' : 'bg-indigo-400/5'}`}></div>

      <Navbar isDark={isDark} toggleTheme={toggleTheme} onOpenAuth={openAuth} />
      
      <AuthModal 
        isOpen={authModal.isOpen} 
        type={authModal.type} 
        onClose={closeAuth} 
        onSwitch={switchAuth} 
        onGoogleSignIn={handleAuthSuccess}
        onLogin={handleLogin}
        onSignup={handleSignup}
      />

      <main className="relative z-10 pt-48 pb-32 px-6 text-center">
        <h1 className="text-6xl md:text-8xl font-display font-bold leading-tight tracking-tighter mb-8 animate-in slide-in-from-bottom-12 duration-1000">
          Welcome to <br />
          <span className="gradient-text">VaaniVerify.</span>
        </h1>
        <p className="max-w-3xl mx-auto text-slate-500 dark:text-slate-400 text-xl md:text-2xl leading-relaxed mb-16 animate-in slide-in-from-bottom-16 duration-1000">
          Your portal to secure communication and real-time fraud detection.
        </p>
        <button 
          onClick={() => openAuth('login')}
          className="w-full sm:w-auto px-12 py-5 bg-sky-500 text-white rounded-full font-bold text-xl hover:bg-sky-400 hover:scale-110 active:scale-95 transition-all shadow-2xl shadow-sky-500/30 animate-in slide-in-from-bottom-20 duration-1000"
        >
          Proceed to Detector
        </button>
      </main>

      <footer id="contact" className="py-32 border-t border-slate-200 dark:border-white/5 relative bg-slate-50/50 dark:bg-slate-900/40 scroll-mt-24">
          <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-4 items-start gap-20 mb-24">
            <div className="lg:col-span-2 space-y-10">
              <div className="flex items-center gap-5">
                <div className="w-16 h-16 bg-sky-500 rounded-3xl flex items-center justify-center text-white shadow-2xl shadow-sky-500/40 rotate-3">
                  <svg viewBox="0 0 24 24" className="w-10 h-10" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                  </svg>
                </div>
                <div>
                  <span className="block font-display font-bold text-4xl leading-none">VaaniVerify</span>
                  <span className="text-[12px] text-slate-500 font-bold tracking-[0.5em] uppercase">Built by <span className="text-sky-600 dark:text-sky-500 font-black">Auralytix</span></span>
                </div>
              </div>
              <p className="text-slate-500 dark:text-slate-400 text-xl max-w-lg leading-relaxed font-light">Securing the global voice infrastructure. Establishing a foundation for authentic human interaction in the AI age.</p>
              <div className="flex gap-6">
                <a href="#" className="w-14 h-14 rounded-full glass-card flex items-center justify-center hover:bg-sky-500 hover:text-white hover:scale-125 transition-all group" aria-label="Instagram">
                  <svg className="w-6 h-6 fill-slate-400 group-hover:fill-white transition-colors" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
                </a>
                <a href="#" className="w-14 h-14 rounded-full glass-card flex items-center justify-center hover:bg-sky-500 hover:text-white hover:scale-125 transition-all group" aria-label="LinkedIn">
                  <svg className="w-6 h-6 fill-slate-400 group-hover:fill-white transition-colors" viewBox="0 0 24 24"><path d="M4.98 3.5c0 1.381-1.11 2.5-2.48 2.5s-2.48-1.119-2.48-2.5c0-1.38 1.11-2.5 2.48-2.5s2.48 1.12 2.48 2.5zm.02 4.5h-5v16h5v-16zm7.982 0h-4.968v16h4.969v-8.399c0-4.67 6.029-5.052 6.029 0v8.399h4.988v-10.131c0-7.88-8.922-7.593-11.018-3.714v-2.155z"/></svg>
                </a>
                <a href="#" className="w-14 h-14 rounded-full glass-card flex items-center justify-center hover:bg-sky-500 hover:text-white hover:scale-125 transition-all group" aria-label="X (Twitter)">
                  <svg className="w-5 h-5 fill-slate-400 group-hover:fill-white transition-colors" viewBox="0 0 24 24"><path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"/></svg>
                </a>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-16 lg:col-span-2">
              <div className="space-y-10">
                <h4 className="text-xs font-black text-slate-900 dark:text-slate-100 uppercase tracking-[0.4em]">Company</h4>
                <ul className="text-lg text-slate-500 dark:text-slate-400 space-y-6 font-medium">
                  <li><a href="#other" className="hover:text-sky-500 transition-colors">About</a></li>
                  <li><a href="#" className="hover:text-sky-500 transition-colors">Careers</a></li>
                  <li><a href="#" className="hover:text-sky-500 transition-colors">Press</a></li>
                  <li><a href="#contact" className="hover:text-sky-500 transition-colors">Contact</a></li>
                </ul>
              </div>
              <div className="space-y-10">
                <h4 className="text-xs font-black text-slate-900 dark:text-slate-100 uppercase tracking-[0.4em]">Resources</h4>
                <ul className="text-lg text-slate-500 dark:text-slate-400 space-y-6 font-medium">
                  <li><a href="#" className="hover:text-sky-500 transition-colors">API Docs</a></li>
                  <li><a href="#" className="hover:text-sky-500 transition-colors">Help Center</a></li>
                  <li><a href="#" className="hover:text-sky-500 transition-colors font-bold text-sky-500 underline decoration-sky-500/20 underline-offset-[12px]">Admin Panel</a></li>
                  <li><a href="#" className="hover:text-sky-500 transition-colors">Security</a></li>
                </ul>
              </div>
            </div>
          </div>
          <div className="max-w-7xl mx-auto px-6 pt-20 border-t border-slate-200 dark:border-white/5 flex flex-col md:flex-row justify-between items-center gap-12 text-slate-500 dark:text-slate-400">
            <div className="flex flex-col gap-4 text-center md:text-left">
               <p className="text-base font-medium">© 2025 Auralytix Labs. Protecting human identity.</p>
              <div className="flex gap-8 text-sm justify-center md:justify-start font-bold uppercase tracking-widest">
                <a href="#" className="hover:text-sky-500 transition-colors">Privacy</a>
                <a href="#" className="hover:text-sky-500 transition-colors">Security</a>
              </div>
            </div>
            <div className="flex flex-col items-center md:items-end gap-5">
              <div className="group relative">
                <div className="absolute -inset-1 bg-gradient-to-r from-sky-500 to-indigo-500 rounded-full blur opacity-20 group-hover:opacity-100 transition duration-1000"></div>
                <div className="relative px-8 py-3 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-[11px] font-black tracking-[0.6em] uppercase shadow-2xl cursor-pointer">Admin Section</div>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-mono tracking-[0.2em] font-bold">NODES_ONLINE: <span className="text-emerald-500 animate-pulse">TRUE</span></div>
            </div>
          </div>
        </footer>
    </div>
  );
};

export default App;