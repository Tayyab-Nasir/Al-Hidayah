import React, { useState } from 'react';
import { auth } from './firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

interface LandingViewProps {
  onAuthSuccess: (isAdmin?: boolean) => void;
  onDemoMode: () => void;
  brandLogo: string | null;
}

// Fixed: Added React import to satisfy React.FC namespace requirements
const LandingView: React.FC<LandingViewProps> = ({ onAuthSuccess, onDemoMode, brandLogo }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Fixed: Added React import to satisfy React.FormEvent namespace requirements
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    // System Admin Override for testing
    if (email.toLowerCase() === 'admin' && password === 'admin') {
      setTimeout(() => {
        onAuthSuccess(true);
        setLoading(false);
      }, 800);
      return;
    }

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
      onAuthSuccess(false);
    } catch (err: any) {
      console.error("Auth Error:", err);
      if (err.code === "auth/invalid-credential" || err.code === "auth/operation-not-allowed") {
        setError("Action Required: Please go to Firebase Console > Authentication > Sign-in method and enable 'Email/Password'.");
      } else if (err.message.includes("api-key-not-valid")) {
        setError("Firebase connection issue. Check your API Key settings in the console.");
      } else {
        setError(err.message.replace("Firebase: ", ""));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-white relative overflow-hidden">
      {/* Decorative Background */}
      <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] bg-emerald-50 rounded-full blur-[120px] opacity-60"></div>
      <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] bg-emerald-100 rounded-full blur-[120px] opacity-40"></div>
      
      <div className="max-w-6xl w-full px-6 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center relative z-10">
        
        {/* Branding Section */}
        <div className="space-y-8 animate-fadeIn">
          {brandLogo ? (
            <div className="w-24 h-24 rounded-2xl overflow-hidden shadow-2xl mb-12 animate-float">
               <img src={brandLogo} alt="Al Hidayah Logo" className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="w-16 h-16 bg-emerald-950 rounded-2xl flex items-center justify-center text-3xl font-bold text-white shadow-2xl mb-12">H</div>
          )}
          <h1 className="text-6xl md:text-8xl font-amiri text-emerald-950 tracking-tighter leading-tight">
            Al Hidayah
          </h1>
          <p className="text-2xl font-serif italic text-slate-400 leading-relaxed max-w-md">
            "Seek knowledge from the cradle to the grave."
          </p>
          <div className="pt-8 space-y-4">
            <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-[0.3em] text-emerald-800/40">
              <span className="w-12 h-[1px] bg-emerald-100"></span>
              The Digital Scholar's Companion
            </div>
          </div>
        </div>

        {/* Auth Card */}
        <div className="animate-slideUp">
          <div className="bg-white p-8 md:p-12 rounded-[3rem] shadow-2xl border border-slate-50 relative">
            <div className="flex gap-8 mb-10 border-b border-slate-50 pb-4">
              <button 
                onClick={() => setIsLogin(true)}
                className={`text-[10px] font-black uppercase tracking-widest transition-all ${isLogin ? 'text-emerald-950' : 'text-slate-300'}`}
              >
                Sign In
              </button>
              <button 
                onClick={() => setIsLogin(false)}
                className={`text-[10px] font-black uppercase tracking-widest transition-all ${!isLogin ? 'text-emerald-950' : 'text-slate-300'}`}
              >
                Join Archive
              </button>
            </div>

            <h2 className="text-3xl font-bold text-emerald-950 mb-8 tracking-tight">
              {isLogin ? "Welcome back, Seeker." : "Create your scholarship profile."}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Email Address</label>
                <input 
                  type="email" 
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-50 border-2 border-transparent focus:border-emerald-600 focus:bg-white px-6 py-4 rounded-2xl outline-none transition-all font-medium text-emerald-950"
                  placeholder="name@scholar.com"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Password</label>
                <input 
                  type="password" 
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-50 border-2 border-transparent focus:border-emerald-600 focus:bg-white px-6 py-4 rounded-2xl outline-none transition-all font-medium text-emerald-950"
                  placeholder="••••••••"
                />
              </div>

              {error && (
                <div className="bg-red-50 text-red-700 p-4 rounded-xl text-[10px] font-bold animate-fadeIn leading-relaxed border border-red-100">
                  {error}
                </div>
              )}

              <button 
                disabled={loading}
                className="w-full bg-emerald-950 text-white py-5 rounded-2xl font-black uppercase tracking-[0.2em] text-xs shadow-xl hover:bg-emerald-900 transition-all active:scale-[0.98] disabled:opacity-50"
              >
                {loading ? "Authenticating..." : isLogin ? "Access Archives" : "Begin Journey"}
              </button>
            </form>

            <div className="relative my-8">
               <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-slate-100"></span></div>
               <div className="relative flex justify-center text-[8px] uppercase font-black tracking-[0.4em] text-slate-300 bg-white px-4">Guest Access</div>
            </div>

            <button 
              onClick={onDemoMode}
              type="button"
              className="w-full bg-white border-2 border-emerald-950 text-emerald-950 py-5 rounded-2xl font-black uppercase tracking-[0.1em] text-[10px] hover:bg-emerald-50 transition-all active:scale-[0.98]"
            >
              Explore as Guest
            </button>
            
            <p className="mt-8 text-center text-[10px] font-black uppercase tracking-widest text-slate-300">
              {isLogin ? "Lost your scroll?" : "Already a member of the circle?"} 
              <span 
                onClick={() => setIsLogin(!isLogin)}
                className="text-emerald-700 ml-2 cursor-pointer hover:underline"
              >
                {isLogin ? "Reset Knowledge" : "Sign In"}
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LandingView;