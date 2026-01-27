
import React, { useState, useEffect } from 'react';
import { AnalyticStats, UserActivity } from './types';

interface AdminDashboardProps {
  onBack: () => void;
}

interface SeekerAccount {
  id: string;
  name: string;
  level: string;
  activity: string;
  status: 'Online' | 'Idle' | 'Offline';
  joinDate: string;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ onBack }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'archive' | 'settings'>('overview');
  const [isMaintenanceMode, setIsMaintenanceMode] = useState(false);
  const [selectedModel, setSelectedModel] = useState('Gemini 3 Pro');
  const [adminPassword, setAdminPassword] = useState('admin');
  const [broadcastMessage, setBroadcastMessage] = useState("");
  
  const [stats, setStats] = useState<AnalyticStats>({
    totalUsers: 1452,
    totalAyahsMemorized: 52104,
    totalInquiries: 12890,
    activeLast24h: 421,
    popularSurahs: [
      { name: 'Al-Kahf', views: 3200 },
      { name: 'Al-Mulk', views: 2800 },
      { name: 'Yaseen', views: 2450 },
      { name: 'Al-Baqarah', views: 1900 },
      { name: 'Ar-Rahman', views: 1750 },
    ],
    aiQuotaUsage: 48,
  });

  const [seekers, setSeekers] = useState<SeekerAccount[]>([
    { id: 'User_8902', name: 'Ahmad Al-Farsi', level: 'Scholar', activity: 'Root Analysis', status: 'Online', joinDate: '2025-01-12' },
    { id: 'User_4421', name: 'Zainab Sultan', level: 'Student', activity: 'Hifz Session', status: 'Idle', joinDate: '2025-02-05' },
    { id: 'User_1289', name: 'Omar Bakr', level: 'Beginner', activity: 'Reading', status: 'Offline', joinDate: '2025-02-18' },
    { id: 'User_0042', name: 'Sarah Amin', level: 'Student', activity: 'Tajwid Lab', status: 'Online', joinDate: '2025-03-01' },
  ]);

  useEffect(() => {
    const interval = setInterval(() => {
      setStats(prev => ({
        ...prev,
        aiQuotaUsage: Math.max(30, Math.min(95, prev.aiQuotaUsage + (Math.random() > 0.5 ? 1 : -1))),
        activeLast24h: prev.activeLast24h + (Math.random() > 0.7 ? 1 : Math.random() > 0.9 ? -1 : 0),
        totalInquiries: prev.totalInquiries + (Math.random() > 0.95 ? 1 : 0)
      }));
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const [recentLogs, setRecentLogs] = useState<UserActivity[]>([
    { type: 'root_explore', title: 'Deep analysis of the word "Qalb"', timestamp: Date.now() - 1000 * 60 * 2 },
    { type: 'hifz', title: 'Seeker completed Surah Al-Waqi\'ah', timestamp: Date.now() - 1000 * 60 * 15 },
    { type: 'search', title: 'Inquiry: Significance of Lailatul Qadr', timestamp: Date.now() - 1000 * 60 * 32 },
    { type: 'tajwid', title: 'Feedback provided for Verse 2:255', timestamp: Date.now() - 1000 * 60 * 58 },
    { type: 'vision', title: 'Calligraphy scan: Surah Ikhlas identified', timestamp: Date.now() - 1000 * 60 * 120 },
  ]);

  const handleExportReport = () => {
    alert("Synthesizing scholarly activity report... Exporting to 'Scholar_Ledger_2025.csv'");
  };

  const deleteSeeker = (id: string) => {
    if (window.confirm(`Are you sure you want to remove ${id} from the archives permanently? This cannot be undone.`)) {
      setSeekers(prev => prev.filter(s => s.id !== id));
      alert(`Seeker ${id} has been removed from the archives.`);
    }
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    alert("Administrative scroll updated. New master password is now active.");
  };

  const handleBroadcast = () => {
    if (!broadcastMessage.trim()) return;
    alert(`Global Broadcast Sent: "${broadcastMessage}"`);
    setBroadcastMessage("");
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white font-inter overflow-x-hidden">
      {/* Sidebar Navigation */}
      <div className="fixed left-0 top-0 h-full w-20 md:w-64 bg-slate-900 border-r border-white/5 flex flex-col z-50">
        <div className="p-8 flex items-center gap-4">
          <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center text-xl font-bold shadow-[0_0_30px_rgba(16,185,129,0.3)]">H</div>
          <span className="hidden md:block font-black tracking-tighter text-xl">AL HIDAYAH</span>
        </div>
        
        <nav className="flex-1 mt-10 px-4 space-y-2">
          {[
            { id: 'overview', label: 'Overview', icon: '📊' },
            { id: 'users', label: 'Seekers', icon: '👥' },
            { id: 'archive', label: 'Archive Logs', icon: '📜' },
            { id: 'settings', label: 'Security', icon: '🛡️' },
          ].map(item => (
            <button 
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              className={`w-full flex items-center gap-4 px-4 py-4 rounded-2xl transition-all ${activeTab === item.id ? 'bg-emerald-500 text-slate-950 font-bold shadow-[0_10px_20px_-10px_rgba(16,185,129,0.5)]' : 'hover:bg-white/5 text-slate-400'}`}
            >
              <span className="text-xl">{item.icon}</span>
              <span className="hidden md:block text-xs font-black uppercase tracking-widest">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-6 space-y-4">
          <div className="bg-white/5 p-4 rounded-2xl border border-white/5 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-[8px] font-black uppercase text-slate-500">Node Safety</span>
              <div 
                className={`w-8 h-4 rounded-full relative cursor-pointer transition-all ${isMaintenanceMode ? 'bg-red-500' : 'bg-slate-700'}`}
                onClick={() => setIsMaintenanceMode(!isMaintenanceMode)}
              >
                <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all ${isMaintenanceMode ? 'right-0.5' : 'left-0.5'}`}></div>
              </div>
            </div>
            <p className="text-[7px] font-bold text-slate-600 uppercase">Lock archives for maintenance</p>
          </div>
          <button 
            onClick={onBack}
            className="w-full py-4 bg-white/5 border border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all flex items-center justify-center gap-2"
          >
            <span>🚪</span> <span className="hidden md:block">Exit Oversight</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="ml-20 md:ml-64 p-6 md:p-12 lg:p-16 space-y-12">
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
          <div className="space-y-2">
            <h1 className="text-4xl font-black tracking-tighter uppercase leading-none">Scholarly Oversight</h1>
            <p className="text-slate-500 font-serif italic text-sm">Real-time telemetry from the global Qur'anic ecosystem.</p>
          </div>
          <div className="flex gap-4 items-center">
            <select 
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="bg-white/5 border border-white/10 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-400 outline-none hover:bg-white/10 transition-all cursor-pointer"
            >
              <option value="Gemini 3 Pro">Gemini 3 Pro</option>
              <option value="Gemini 3 Flash">Gemini 3 Flash</option>
              <option value="Gemini 2.5 Pro">Gemini 2.5 Pro</option>
            </select>
            <button 
              onClick={handleExportReport}
              className="bg-emerald-500 text-slate-950 px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-400 transition-all shadow-lg"
            >
              Export Report
            </button>
          </div>
        </div>

        {activeTab === 'overview' && (
          <div className="space-y-12 animate-fadeIn">
            {/* Top Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { label: 'Active Seekers', value: stats.totalUsers, change: '+12%', color: 'text-emerald-400', icon: '👥' },
                { label: 'Divine Memorization', value: stats.totalAyahsMemorized, change: '+450 today', color: 'text-blue-400', icon: '🧠' },
                { label: 'Archive Inquiries', value: stats.totalInquiries, change: '1.2s avg lat', color: 'text-purple-400', icon: '📜' },
                { label: 'Concurrency', value: stats.activeLast24h, change: 'Peak: 840', color: 'text-orange-400', icon: '⚡' },
              ].map((card, i) => (
                <div key={i} className="bg-slate-900 border border-white/5 p-8 rounded-[2.5rem] group hover:border-emerald-500/30 transition-all relative overflow-hidden">
                  <div className="absolute top-4 right-6 text-2xl opacity-10 group-hover:scale-125 transition-transform">{card.icon}</div>
                  <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 mb-2">{card.label}</p>
                  <div className={`text-4xl font-black tracking-tighter mb-4 ${card.color}`}>{card.value.toLocaleString()}</div>
                  <div className="flex items-center gap-2">
                    <span className="text-[8px] font-black bg-emerald-500/10 text-emerald-500 px-2 py-1 rounded-md">{card.change}</span>
                    <span className="text-[8px] text-slate-600 font-bold uppercase tracking-widest">Live Flow</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Popularity Chart */}
              <div className="lg:col-span-2 bg-slate-900 border border-white/5 p-10 rounded-[3rem] space-y-10">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-bold uppercase tracking-widest text-emerald-100">Knowledge Clusters</h3>
                  <div className="flex gap-2">
                    <span className="text-[8px] font-black text-slate-500 bg-white/5 px-3 py-1 rounded-full uppercase tracking-widest border border-white/5">INQUIRIES PER SURAH</span>
                  </div>
                </div>
                <div className="space-y-8">
                  {stats.popularSurahs.map((surah, i) => (
                    <div key={i} className="space-y-3 group">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-4">
                          <span className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-[10px] font-black text-slate-500 group-hover:bg-emerald-500 group-hover:text-slate-950 transition-all">{i + 1}</span>
                          <span className="text-sm font-bold uppercase tracking-widest text-slate-300">{surah.name}</span>
                        </div>
                        <span className="text-[10px] font-black text-slate-500 group-hover:text-emerald-400 transition-colors">{surah.views.toLocaleString()} HITS</span>
                      </div>
                      <div className="h-3 w-full bg-white/5 rounded-full overflow-hidden border border-white/5 p-[1px]">
                        <div 
                          className="h-full bg-gradient-to-r from-emerald-600 via-emerald-400 to-emerald-300 rounded-full transition-all duration-[1.5s] ease-out shadow-[0_0_15px_rgba(52,211,153,0.3)]" 
                          style={{ width: `${(surah.views / stats.popularSurahs[0].views) * 100}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Pulse Gauge Container */}
              <div className="bg-slate-900 border border-white/5 p-10 rounded-[3rem] flex flex-col justify-between relative overflow-hidden group">
                <div className="absolute top-[-20%] right-[-20%] w-[80%] h-[80%] bg-emerald-500/5 rounded-full blur-[100px] pointer-events-none group-hover:scale-125 transition-transform duration-[3s]"></div>
                
                <div className="space-y-8 relative z-10 w-full flex flex-col items-center">
                  <div className="space-y-1 w-full text-left">
                    <h3 className="text-lg font-bold uppercase tracking-widest text-emerald-400">GenAI Pulse</h3>
                    <p className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Model: {selectedModel} (Preview)</p>
                  </div>
                  
                  <div className="relative w-64 h-64 flex items-center justify-center py-4">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle cx="128" cy="128" r="100" stroke="currentColor" strokeWidth="16" fill="transparent" className="text-white/5" />
                      <circle 
                        cx="128" cy="128" r="100" stroke="currentColor" strokeWidth="16" fill="transparent" 
                        strokeDasharray={628} 
                        strokeDashoffset={628 * (1 - stats.aiQuotaUsage / 100)} 
                        className="text-emerald-500 transition-all duration-[2000ms] ease-in-out stroke-round drop-shadow-[0_0_10px_rgba(16,185,129,0.4)]" 
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-6xl font-black tracking-tighter drop-shadow-lg tabular-nums transition-all duration-500">{stats.aiQuotaUsage}%</span>
                      <span className="text-[8px] font-black uppercase text-emerald-400/70 tracking-[0.4em] mt-1">Capacity Used</span>
                    </div>
                  </div>

                  <div className="space-y-4 w-full px-2">
                    <div className="flex justify-between text-[8px] font-black uppercase tracking-widest text-slate-500">
                      <span>Daily Reset</span>
                      <span className="animate-pulse">14h 22m remaining</span>
                    </div>
                    <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                      <div className="h-full bg-slate-400/50 rounded-full w-[40%] transition-all duration-[5s]"></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Broadcast Terminal */}
            <div className="bg-emerald-950/20 border border-emerald-500/10 p-10 rounded-[3rem] space-y-8">
               <div className="flex justify-between items-center">
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold uppercase tracking-widest text-emerald-400">Global Broadcast Terminal</h3>
                    <p className="text-[10px] font-bold text-slate-500 uppercase">Send a notification to all active archive seekers</p>
                  </div>
               </div>
               <div className="flex gap-4">
                  <input 
                    type="text" 
                    value={broadcastMessage}
                    onChange={(e) => setBroadcastMessage(e.target.value)}
                    placeholder="Enter message for all seekers..."
                    className="flex-1 bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm outline-none focus:border-emerald-500 transition-all"
                  />
                  <button 
                    onClick={handleBroadcast}
                    className="bg-emerald-500 text-slate-950 px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-emerald-400 shadow-lg active:scale-95"
                  >
                    Broadcast Now
                  </button>
               </div>
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="space-y-8 animate-slideUp">
            <div className="bg-slate-900 border border-white/5 rounded-[3rem] overflow-hidden shadow-2xl">
               <table className="w-full text-left">
                  <thead className="bg-white/[0.03]">
                    <tr>
                      <th className="px-10 py-6 text-[10px] font-black uppercase tracking-widest text-slate-500">Scholar ID</th>
                      <th className="px-10 py-6 text-[10px] font-black uppercase tracking-widest text-slate-500">Level</th>
                      <th className="px-10 py-6 text-[10px] font-black uppercase tracking-widest text-slate-500">Join Date</th>
                      <th className="px-10 py-6 text-[10px] font-black uppercase tracking-widest text-slate-500">Status</th>
                      <th className="px-10 py-6 text-[10px] font-black uppercase tracking-widest text-slate-500">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {seekers.map((user, i) => (
                      <tr key={i} className="hover:bg-white/[0.02] transition-colors group">
                        <td className="px-10 py-8">
                           <div className="flex items-center gap-4">
                              <div className="w-10 h-10 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center justify-center font-black text-xs">{user.name[0]}</div>
                              <div>
                                <p className="text-sm font-bold tracking-tight text-emerald-50 group-hover:text-emerald-400 transition-colors">{user.name}</p>
                                <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest">{user.id}</p>
                              </div>
                           </div>
                        </td>
                        <td className="px-10 py-8">
                           <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 border border-white/5 px-3 py-1 rounded-full">{user.level}</span>
                        </td>
                        <td className="px-10 py-8">
                           <span className="text-[10px] font-bold text-slate-500">{user.joinDate}</span>
                        </td>
                        <td className="px-10 py-8">
                           <div className="flex items-center gap-2">
                              <div className={`w-2 h-2 rounded-full ${user.status === 'Online' ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]' : user.status === 'Idle' ? 'bg-orange-500' : 'bg-slate-600'}`}></div>
                              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{user.status}</span>
                           </div>
                        </td>
                        <td className="px-10 py-8">
                           <div className="flex items-center gap-3">
                              <button className="px-4 py-2 bg-white/5 border border-white/10 rounded-full text-[8px] font-black uppercase tracking-widest hover:bg-white/20 transition-all">Audit</button>
                              <button 
                                onClick={() => deleteSeeker(user.id)}
                                className="px-4 py-2 bg-red-500/10 border border-red-500/20 text-red-500 rounded-full text-[8px] font-black uppercase tracking-widest hover:bg-red-500 hover:text-white transition-all"
                              >
                                Delete
                              </button>
                           </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
               </table>
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 animate-slideUp">
            <div className="bg-slate-900 border border-white/5 p-10 rounded-[3rem] space-y-8">
               <h3 className="text-xl font-bold uppercase tracking-widest text-emerald-400">Security Archives</h3>
               <form onSubmit={handleUpdatePassword} className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-2">Master Admin Password</label>
                    <input 
                      type="password" 
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm outline-none focus:border-emerald-500 transition-all"
                      placeholder="••••••••"
                    />
                  </div>
                  <button 
                    type="submit"
                    className="w-full py-5 bg-emerald-500 text-slate-950 font-black uppercase tracking-widest text-[10px] rounded-2xl hover:bg-emerald-400 transition-all shadow-xl active:scale-95"
                  >
                    Seal New Scroll (Update Password)
                  </button>
               </form>
            </div>

            <div className="bg-slate-900 border border-white/5 p-10 rounded-[3rem] space-y-8">
               <h3 className="text-xl font-bold uppercase tracking-widest text-red-400">Advanced Oversights</h3>
               <div className="space-y-4">
                  <div className="p-6 bg-white/5 rounded-2xl border border-white/5 flex items-center justify-between group cursor-pointer hover:bg-red-500/5 hover:border-red-500/20 transition-all">
                     <div>
                        <p className="text-sm font-bold text-white">Flush Global Cache</p>
                        <p className="text-[9px] font-black uppercase text-slate-500 tracking-widest">Wipe all synthesized responses</p>
                     </div>
                     <span className="text-2xl group-hover:scale-125 transition-transform">🧹</span>
                  </div>
                  <div className="p-6 bg-white/5 rounded-2xl border border-white/5 flex items-center justify-between group cursor-pointer hover:bg-red-500/5 hover:border-red-500/20 transition-all">
                     <div>
                        <p className="text-sm font-bold text-white">Revoke All Sessions</p>
                        <p className="text-[9px] font-black uppercase text-slate-500 tracking-widest">Sign out every seeker globally</p>
                     </div>
                     <span className="text-2xl group-hover:scale-125 transition-transform">🔐</span>
                  </div>
                  <div className="p-6 bg-white/5 rounded-2xl border border-white/5 flex items-center justify-between group cursor-pointer hover:bg-red-500/5 hover:border-red-500/20 transition-all">
                     <div>
                        <p className="text-sm font-bold text-white">Wipe Seeker Ledger</p>
                        <p className="text-[9px] font-black uppercase text-slate-500 tracking-widest">DANGEROUS: Delete all user accounts</p>
                     </div>
                     <span className="text-2xl group-hover:scale-125 transition-transform">⚠️</span>
                  </div>
               </div>
            </div>
          </div>
        )}

        {activeTab === 'archive' && (
          <div className="space-y-8 animate-slideUp">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               {recentLogs.map((log, i) => (
                 <div key={i} className="flex items-center gap-6 p-8 bg-slate-900 border border-white/5 rounded-[2rem] hover:bg-slate-800 hover:border-emerald-500/20 transition-all cursor-default group">
                    <div className="w-14 h-14 bg-white/5 rounded-2xl flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
                       {log.type === 'hifz' ? '🧠' : log.type === 'root_explore' ? '🔬' : log.type === 'search' ? '🔍' : log.type === 'vision' ? '📸' : '🎙️'}
                    </div>
                    <div className="flex-1">
                       <p className="text-lg font-bold tracking-tight text-white mb-1 group-hover:text-emerald-400 transition-colors">{log.title}</p>
                       <div className="flex items-center gap-3">
                         <span className="text-[9px] uppercase font-black text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded tracking-widest">Event: {log.type}</span>
                         <span className="text-[9px] uppercase font-black text-slate-500 tabular-nums">{new Date(log.timestamp).toLocaleTimeString()}</span>
                       </div>
                    </div>
                 </div>
               ))}
            </div>
            <button className="w-full py-8 border-2 border-dashed border-white/10 rounded-[2rem] text-slate-500 font-black uppercase tracking-widest text-[10px] hover:bg-white/5 hover:border-emerald-500/30 transition-all group">
              <span className="group-hover:text-emerald-400 transition-colors">Load Full Scholarly Ledger</span>
            </button>
          </div>
        )}

      </div>
    </div>
  );
};

export default AdminDashboard;
