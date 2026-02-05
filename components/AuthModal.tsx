
import React, { useState, useEffect } from 'react';

interface AuthModalProps {
  isOpen: boolean;
  type: 'login' | 'signup';
  onClose: () => void;
  onSwitch: (type: 'login' | 'signup') => void;
  onGoogleSignIn: () => void; // For social sign-in or quick demo entry
  onLogin: (email: string, password: string) => Promise<void>;
  onSignup: (name: string, email: string, password: string) => Promise<void>;
}

const AuthModal: React.FC<AuthModalProps> = ({ isOpen, type, onClose, onSwitch, onGoogleSignIn, onLogin, onSignup }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * IMPORTANT: You MUST replace the empty string below with your actual Google OAuth Client ID.
   * Obtain one from the Google Cloud Console (https://console.cloud.google.com/apis/credentials).
   * Without a valid Client ID, Google Sign-In will not work, and Google's library will report errors.
   */
  const GOOGLE_CLIENT_ID: string = ""; 

  useEffect(() => {
    if (isOpen && (window as any).google && GOOGLE_CLIENT_ID) { // Initialize only if GOOGLE_CLIENT_ID is provided and not empty
      (window as any).google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleCredentialResponse,
        // ux_mode: "popup" // Consider "popup" for a more traditional flow
      });
    } else if (isOpen && !GOOGLE_CLIENT_ID) {
      // Log a warning if the modal is open but GOOGLE_CLIENT_ID is empty, but don't prevent GSI initialization or button click.
      // The GSI library itself will handle the invalid client_id.
      console.warn("Google Client ID is empty. Google Sign-In will likely fail. Please update GOOGLE_CLIENT_ID.");
    }
  }, [isOpen, onGoogleSignIn, GOOGLE_CLIENT_ID]);

  const handleCredentialResponse = (response: any) => {
    // In a real application, you would send this ID token to your backend for verification
    // and session management. For this frontend-only demo, we simulate success.
    if (response.credential) {
      try {
        // Optionally decode the token for client-side inspection (not for security)
        const decodedToken = JSON.parse(atob(response.credential.split('.')[1]));
        console.log("Google Sign-In Success. User:", decodedToken.email);
        onGoogleSignIn(); // Trigger the parent component's success handler
      } catch (e) {
        console.error("Failed to process Google credential:", e);
        setError("Failed to process Google sign-in. Please try again.");
      }
    } else {
      setError("Google sign-in failed: No credential received.");
    }
  };

  const handleGoogleSignInClick = () => {
    setError(null); // Clear previous errors

    if (!GOOGLE_CLIENT_ID) {
      // If GOOGLE_CLIENT_ID is empty, allow the button to be clicked but set an error
      // and let the GSI library itself respond to the invalid client_id.
      setError("Google Sign-In is not configured. Please update the GOOGLE_CLIENT_ID.");
      // Do NOT return here, allow GSI prompt to still be called.
    }

    if ((window as any).google) { 
      // Trigger the Google One Tap prompt or popup if configured
      (window as any).google.accounts.id.prompt((notification: any) => {
        if (notification.isNotDisplayed() || notification.isDisplayedInNoria()) {
          // One Tap UI might not be displayed for various reasons (e.g., ad blockers, no active Google session)
          console.warn("Google One Tap not displayed. User might need to try other sign-in methods, or ensure Google cookies are allowed.");
        }
      });
    } else {
      setError("Google Sign-In library not loaded. Please try again or refresh the page.");
    }
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      if (type === 'login') {
        await onLogin(email, password);
      } else { // type === 'signup'
        await onSignup(name, email, password);
      }
      // Success handled by onLogin/onSignup setting isLoggedIn and closing modal
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
      <div 
        className="absolute inset-0 bg-slate-950/40 dark:bg-slate-950/80 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-label="Close authentication modal"
      />
      
      <div className="relative w-full max-w-md glass-card p-8 md:p-10 rounded-[2.5rem] animate-in zoom-in duration-300" role="dialog" aria-modal="true" aria-labelledby="auth-modal-title">
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 p-2 rounded-full hover:bg-slate-200 dark:hover:bg-white/10 text-slate-400 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all"
          aria-label="Close"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-sky-500 rounded-2xl flex items-center justify-center text-white mx-auto mb-6 shadow-xl shadow-sky-500/20">
            <svg viewBox="0 0 24 24" className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            </svg>
          </div>
          <h2 id="auth-modal-title" className="text-3xl font-display font-bold mb-2 tracking-tight text-slate-900 dark:text-white">
            {type === 'login' ? 'Welcome Back' : 'Get Started'}
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm">
            {type === 'login' ? 'Continue with your secure voice identity' : 'Begin securing your voice infrastructure today'}
          </p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          {type === 'signup' && (
            <div className="space-y-1.5">
              <label htmlFor="name" className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500 ml-1">Name</label>
              <input 
                id="name"
                type="text" 
                placeholder="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl px-5 py-3.5 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:border-sky-500/50 focus:ring-4 focus:ring-sky-500/10 transition-all text-sm"
                aria-label="Full Name"
                required
                disabled={isLoading}
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="email" className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500 ml-1">Email ID</label>
            <input 
              id="email"
              type="email" 
              placeholder="name@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl px-5 py-3.5 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:border-sky-500/50 focus:ring-4 focus:ring-sky-500/10 transition-all text-sm"
              aria-label="Email Address"
              required
              disabled={isLoading}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="password" className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500 ml-1">Password</label>
            <input 
              id="password"
              type="password" 
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl px-5 py-3.5 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:border-sky-500/50 focus:ring-4 focus:ring-sky-500/10 transition-all text-sm"
              aria-label="Password"
              required
              disabled={isLoading}
            />
          </div>

          {error && (
            <p className="text-red-500 text-sm text-center mt-4" role="alert">{error}</p>
          )}

          <button 
            type="submit" 
            className="w-full bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-bold py-4 rounded-2xl shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all mt-4 text-sm tracking-wide disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={isLoading}
          >
            {isLoading ? 
              (type === 'login' ? 'Signing In...' : 'Creating Account...') : 
              (type === 'login' ? 'Sign In' : 'Create Account')
            }
          </button>
        </form>

        <div className="relative my-8">
          <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200 dark:border-white/5"></div></div>
          <div className="relative flex justify-center text-xs uppercase"><span className="bg-white dark:bg-[#0f172a] px-4 text-slate-400 dark:text-slate-500 font-bold tracking-widest">Or</span></div>
        </div>

        <button 
          onClick={handleGoogleSignInClick} 
          className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl py-3.5 flex items-center justify-center gap-3 hover:bg-slate-50 dark:hover:bg-white/10 transition-all group shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={isLoading}
          aria-label="Sign in with Google"
        >
          <svg className="w-5 h-5 group-hover:scale-110 transition-transform" viewBox="0 0 48 48" role="img" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
          </svg>
          <span className="font-bold text-sm text-slate-700 dark:text-white">Google</span>
        </button>

        <p className="text-center mt-10 text-slate-500 text-sm">
          {type === 'login' ? "Don't have an account?" : "Already have an account?"}
          <button 
            onClick={() => onSwitch(type === 'login' ? 'signup' : 'login')}
            className="text-sky-500 font-bold ml-2 hover:text-sky-600 transition-colors"
            type="button"
          >
            {type === 'login' ? 'Get Started' : 'Sign In'}
          </button>
        </p>
      </div>
    </div>
  );
};

export default AuthModal;