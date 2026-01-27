import React, { useState, useEffect, useRef, memo } from 'react';
import { Surah, Ayah, Message, UserProfile, UserActivity, DailyContent, Hadith, ProphetStory, HifzProgress, HifzScheduleItem, RootTreeData, QuizQuestion } from './types';
import { 
  chatWithAssistant, 
  getTafsirAnalysis, 
  connectLiveAudio, 
  decode, 
  decodeAudioData, 
  encode, 
  generateHadithSpeech,
  generateVisualTadabbur,
  recognizeCalligraphy,
  generateHifzPlanner,
  getRootTree,
  getQuizForSurah,
  getSpiritualPrescription,
  generateBrandLogo
} from './services/geminiService';
import { STUDY_MODES, RECITATORS, TRANSLATION_OPTIONS, HEALING_CATEGORIES, LEARNING_LEVELS } from './constants';
import { FALLBACK_DAILY_CONTENT, FALLBACK_HADITHS, FALLBACK_STORIES } from './fallbacks';
import { GoogleGenAI, Type } from "@google/genai";
import { auth, db } from './firebase';
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.3.0/firebase-auth.js";
import { doc, getDoc, setDoc, updateDoc } from "https://www.gstatic.com/firebasejs/11.3.0/firebase-firestore.js";
import LandingView from './LandingView';
import LegalView from './LegalView';
import AdminDashboard from './AdminDashboard';

const CACHE_EXPIRY = 7 * 24 * 60 * 60 * 1000; // 7 days
const LOGO_URL = "logo.png";

// --- Helpers ---

const getEmoji = (icon: string) => {
  const map: Record<string, string> = {
    'ark': '🚢',
    'boat': '🚢',
    'ship': '🚢',
    'wind': '🌬️',
    'camel': '🐪',
    'fire': '🔥',
    'staff': '🦯',
    'cane': '🦯',
    'whale': '🐋',
    'fish': '🐋',
    'ant': '🐜',
    'bird': '🕊️',
    'cloud': '☁️',
    'mountain': '🏔️',
    'tree': '🌳',
    'fire-burn': '🔥',
    'world': '🌍',
    'earth': '🌍',
    'adam': '🌍',
    'nuh': '🚢',
    'hud': '🌬️',
    'salih': '🐪',
    'ibrahim': '🔥',
    'lut': '🏔️',
    'ismail': '💧',
    'ishaq': '🐏',
    'yaqub': '🕯️',
    'yusuf': '👑',
    'ayub': '🩹',
    'shuaib': '⚖️',
    'musa': '🦯',
    'harun': '🕌',
    'dawud': '🛡️',
    'sulayman': '🐜',
    'ilyas': '🕊️',
    'alyasa': '📖',
    'yunus': '🐋',
    'dhulkifl': '🚪',
    'zakariya': '👶',
    'yahya': '🌊',
    'isa': '🕊️',
    'muhammad': '🕋'
  };
  const key = icon.toLowerCase().trim();
  if (map[key]) return map[key];
  
  // If it's already a single emoji or short character string
  if (icon.length <= 3) return icon;
  
  // Fallback icon
  return '📖';
};

function calculateQibla(lat: number, lng: number): number {
  const phiK = 21.4225 * Math.PI / 180.0;
  const lambdaK = 39.8262 * Math.PI / 180.0;
  const phi = lat * Math.PI / 180.0;
  const lambda = lng * Math.PI / 180.0;
  const psi = Math.atan2(Math.sin(lambdaK - lambda), Math.cos(phi) * Math.tan(phiK) - Math.sin(phi) * Math.cos(lambdaK - lambda));
  return (psi * 180.0 / Math.PI + 360) % 360;
}

function parseTime(timeStr: string): Date {
  if (!timeStr) return new Date();
  const [hours, minutes] = timeStr.split(':').map(Number);
  const d = new Date();
  d.setHours(hours, minutes, 0, 0);
  return d;
}

// --- Rendering Helpers ---

const MarkdownRenderer: React.FC<{ content: string }> = ({ content }) => {
  const lines = content.split('\n');
  return (
    <div className="prose prose-emerald prose-sm md:prose-base max-w-none text-slate-800 leading-relaxed font-inter">
      {lines.map((line, i) => {
        const trimmedLine = line.trim();
        if (trimmedLine === '') return <div key={i} className="h-4"></div>;
        if (line.startsWith('### ')) return <h3 key={i} className="text-xl font-bold mt-8 mb-4 text-emerald-900 border-l-4 border-emerald-50 pl-4 tracking-tight">{line.replace('### ', '')}</h3>;
        if (line.startsWith('## ')) return <h2 key={i} className="text-2xl font-black mt-10 mb-6 text-emerald-950 border-b-2 border-emerald-100 pb-3 tracking-tighter">{line.replace('## ', '')}</h2>;
        if (trimmedLine.startsWith('- ') || trimmedLine.startsWith('* ')) {
          return <li key={i} className="ml-6 mb-2 list-disc text-slate-700 font-medium marker:text-emerald-500">{trimmedLine.substring(2)}</li>;
        }
        return <p key={i} className="mb-4 text-slate-700 leading-7">{line}</p>;
      })}
    </div>
  );
};

const Logo: React.FC<{ className?: string, brandLogo?: string | null }> = ({ className, brandLogo }) => {
  const [error, setError] = useState(false);
  if (brandLogo && !error) {
    return <img src={brandLogo} alt="Al Hidayah" className={`${className} object-contain`} onError={() => setError(true)} />;
  }
  if (!error) {
    return <img src={LOGO_URL} alt="Al Hidayah" className={`${className} object-contain`} onError={() => setError(true)} />;
  }
  return (
    <div className={`${className} bg-emerald-950 rounded-xl flex items-center justify-center shadow-lg transition-transform group-hover:scale-110`}>
      <span className="text-white font-bold text-lg">H</span>
    </div>
  );
};

const Footer: React.FC<{ setView: (v: any) => void; isAdmin?: boolean; brandLogo?: string | null }> = ({ setView, isAdmin, brandLogo }) => (
  <footer className="bg-slate-50 border-t border-emerald-50 pt-16 pb-10 px-6 md:px-12 mt-20 animate-fadeIn">
    <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-12">
      <div className="md:col-span-1 space-y-6">
        <div className="flex items-center space-x-3 group cursor-pointer" onClick={() => { window.scrollTo({ top: 0, behavior: 'smooth' }); setView('home'); }}>
          <Logo className="w-12 h-12" brandLogo={brandLogo} />
          <h2 className="text-2xl font-bold tracking-tighter text-emerald-950">Al Hidayah</h2>
        </div>
        <p className="text-slate-400 text-xs leading-relaxed italic font-serif">
          "The best amongst you is the one who learns the Quran and teaches it."
        </p>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 md:col-span-3 gap-8">
        <div className="space-y-4">
          <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-emerald-800">Learn</h4>
          <ul className="space-y-2 text-[10px] font-black uppercase tracking-widest text-slate-400">
            <li onClick={() => setView('surah')} className="hover:text-emerald-700 cursor-pointer transition-all hover:translate-x-1">The Quran</li>
            <li onClick={() => setView('hadiths')} className="hover:text-emerald-700 cursor-pointer transition-all hover:translate-x-1">Hadith Bank</li>
            <li onClick={() => setView('stories')} className="hover:text-emerald-700 cursor-pointer transition-all hover:translate-x-1">Sacred Stories</li>
          </ul>
        </div>
        <div className="space-y-4">
          <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-emerald-800">Practice</h4>
          <ul className="space-y-2 text-[10px] font-black uppercase tracking-widest text-slate-400">
            <li onClick={() => setView('hifz')} className="hover:text-emerald-700 cursor-pointer transition-all hover:translate-x-1">Hifz Studio</li>
            <li onClick={() => setView('live')} className="hover:text-emerald-700 cursor-pointer transition-all hover:translate-x-1">Tajwid Lab</li>
            <li onClick={() => setView('chat')} className="hover:text-emerald-700 cursor-pointer transition-all hover:translate-x-1">AI Ask</li>
          </ul>
        </div>
        <div className="space-y-4">
          <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-emerald-800">Account</h4>
          <ul className="space-y-2 text-[10px] font-black uppercase tracking-widest text-slate-400">
            <li onClick={() => setView('dashboard')} className="hover:text-emerald-700 cursor-pointer transition-all hover:translate-x-1">Profile</li>
            {isAdmin && (
              <li onClick={() => setView('admin')} className="text-emerald-600 font-bold hover:text-emerald-800 cursor-pointer transition-all hover:translate-x-1">ADMIN OVERSIGHT</li>
            )}
          </ul>
        </div>
      </div>
    </div>
    <div className="max-w-6xl mx-auto mt-12 pt-8 border-t border-emerald-50/50 flex flex-col md:flex-row justify-between items-center gap-6">
      <p className="text-[8px] font-black uppercase tracking-[0.6em] text-slate-300">© 2025 AL HIDAYAH ARCHIVES</p>
      <div className="flex gap-6 text-[8px] font-black uppercase tracking-widest text-emerald-600/50">
        <span onClick={() => setView('terms')} className="hover:text-emerald-800 cursor-pointer transition-colors">TERMS OF AMANAH</span>
        <span onClick={() => setView('privacy')} className="hover:text-emerald-800 cursor-pointer transition-colors">PRIVACY POLICY</span>
      </div>
    </div>
  </footer>
);

const ClockSection: React.FC<{ prayerTimes: any; userCoords: { lat: number; lng: number } | null }> = ({ prayerTimes, userCoords }) => {
  const [time, setTime] = useState(new Date());
  const [nextPrayer, setNextPrayer] = useState<{ name: string; time: string; remaining: string } | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setTime(now);
      if (prayerTimes) {
        const prayers = [
          { name: 'Fajr', time: prayerTimes.Fajr },
          { name: 'Sunrise', time: prayerTimes.Sunrise },
          { name: 'Dhuhr', time: prayerTimes.Dhuhr },
          { name: 'Asr', time: prayerTimes.Asr },
          { name: 'Maghrib', time: prayerTimes.Maghrib },
          { name: 'Isha', time: prayerTimes.Isha }
        ];
        let target = null;
        for (const p of prayers) {
          if (!p.time) continue;
          const pTime = parseTime(p.time);
          if (pTime > now) {
            target = { ...p, date: pTime };
            break;
          }
        }
        if (!target && prayers[0]?.time) {
          const tomorrowFajr = parseTime(prayers[0].time);
          tomorrowFajr.setDate(tomorrowFajr.getDate() + 1);
          target = { ...prayers[0], date: tomorrowFajr };
        }
        if (target) {
          const diff = target.date.getTime() - now.getTime();
          const hh = Math.floor(diff / (1000 * 60 * 60));
          const mm = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
          const ss = Math.floor((diff % (1000 * 60)) / 1000);
          setNextPrayer({
            name: target.name,
            time: target.time,
            remaining: `${hh.toString().padStart(2, '0')}:${mm.toString().padStart(2, '0')}:${ss.toString().padStart(2, '0')}`
          });
        }
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [prayerTimes]);

  const qiblaBearing = userCoords ? calculateQibla(userCoords.lat, userCoords.lng) : null;

  return (
    <div className="bg-white p-8 md:p-12 rounded-[3rem] shadow-xl border border-slate-50 flex-1 flex flex-col md:flex-row justify-between items-center gap-10 group hover:shadow-2xl transition-all relative overflow-hidden">
       <div className="absolute top-0 right-0 p-12 opacity-[0.03] text-9xl pointer-events-none group-hover:rotate-12 transition-transform duration-1000">🧭</div>
       <div className="flex-1 space-y-2">
          <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-emerald-800/30">Local Sacred Time</h4>
          <div className="text-6xl md:text-[5.5rem] font-black text-emerald-950 tracking-tighter tabular-nums drop-shadow-sm group-hover:scale-105 transition-transform origin-left leading-none">
             {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </div>
          <p className="text-slate-400 font-serif italic text-lg">{time.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}</p>
       </div>
       <div className="flex flex-col md:flex-row items-center gap-10 bg-slate-50/50 p-6 md:p-8 rounded-[2.5rem] border border-white relative z-10">
          <div className="text-center md:text-right space-y-1 min-w-[140px]">
             <p className="text-[9px] font-black uppercase tracking-[0.3em] text-emerald-600/60">Upcoming Prayer</p>
             <h5 className="text-2xl font-black text-emerald-950 tracking-tight">{nextPrayer?.name || "..." }</h5>
             <p className="text-lg font-bold text-slate-400">{nextPrayer?.time || "--:--"}</p>
             <div className="mt-2 bg-emerald-950 text-white px-4 py-1.5 rounded-full inline-block shadow-lg">
               <p className="text-[10px] font-mono font-bold tracking-widest">{nextPrayer?.remaining || "00:00:00"}</p>
             </div>
          </div>
          {userCoords && qiblaBearing !== null && (
            <div className="flex flex-col items-center gap-2 group/nav">
               <p className="text-[9px] font-black uppercase tracking-[0.3em] text-slate-400">Qiblah Navigator</p>
               <div className="relative w-20 h-20 rounded-full bg-white border-2 border-emerald-50 shadow-inner flex items-center justify-center group-hover/nav:scale-110 transition-transform">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-[8px] font-bold text-slate-200 mt-[-60px]">N</span>
                  </div>
                  <div className="w-1.5 h-12 bg-emerald-600 rounded-full shadow-lg shadow-emerald-600/30 transition-transform duration-500 ease-out" style={{ transform: `rotate(${qiblaBearing}deg)` }}>
                    <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-b-[8px] border-b-emerald-800"></div>
                  </div>
                  <div className="w-3 h-3 bg-white border-2 border-emerald-600 rounded-full z-10"></div>
               </div>
               <p className="text-[8px] font-black text-emerald-700/50 uppercase tracking-[0.2em]">{Math.round(qiblaBearing)}° Bearing</p>
            </div>
          )}
       </div>
    </div>
  );
};

const PrayerTimesGrid: React.FC<{ prayerTimes: any }> = ({ prayerTimes }) => {
  if (!prayerTimes) return null;
  const timings = [
    { name: 'Fajr', time: prayerTimes.Fajr, icon: '🌅' },
    { name: 'Sunrise', time: prayerTimes.Sunrise, icon: '⛅' },
    { name: 'Dhuhr', time: prayerTimes.Dhuhr, icon: '☀️' },
    { name: 'Asr', time: prayerTimes.Asr, icon: '🌤️' },
    { name: 'Maghrib', time: prayerTimes.Maghrib, icon: '🌇' },
    { name: 'Isha', time: prayerTimes.Isha, icon: '🌙' }
  ];
  return (
    <div className="space-y-6 pt-6 animate-fadeIn">
       <div className="flex items-center gap-4">
          <h4 className="text-[10px] font-black uppercase text-emerald-800/30 tracking-[0.6em]">Sacred Intervals</h4>
          <span className="h-[1px] flex-1 bg-emerald-50"></span>
       </div>
       <div className="grid grid-cols-2 md:grid-cols-6 gap-3 md:gap-4">
          {timings.map((p, idx) => (
            <div key={idx} className="bg-white p-6 rounded-[2.5rem] border border-slate-50 shadow-sm hover:shadow-xl transition-all flex flex-col items-center gap-3 text-center group hover:scale-[1.05] animate-slideUp" style={{ animationDelay: `${idx * 0.1}s` }}>
              <span className="text-3xl group-hover:scale-125 transition-transform group-hover:animate-float">{p.icon}</span>
              <div className="space-y-0.5">
                <p className="text-[9px] font-black uppercase tracking-widest text-emerald-900/40">{p.name}</p>
                <p className="text-sm font-black text-emerald-950">{p.time}</p>
              </div>
            </div>
          ))}
       </div>
    </div>
  );
};

const DuaSection: React.FC<{ content: DailyContent | null }> = ({ content }) => {
  return (
    <div className="bg-emerald-950 text-white p-8 md:p-12 rounded-[3rem] shadow-2xl flex-1 flex flex-col justify-between relative overflow-hidden group hover:scale-[1.02] transition-all">
       <div className="absolute top-0 right-0 p-8 opacity-10 font-amiri text-8xl pointer-events-none group-hover:scale-125 transition-transform" dir="rtl">🤲</div>
       <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-emerald-400 mb-4">Daily Supplication</h4>
       <div className="space-y-4">
          <p className="text-xl md:text-2xl font-serif italic leading-relaxed text-emerald-50">"{content?.dua.text || "Loading sacred words..."}"</p>
          <p className="text-[10px] font-black uppercase tracking-widest text-emerald-500/60">— {content?.dua.source || "Authentic Archives"}</p>
       </div>
    </div>
  );
};

const SurahListView: React.FC<{ surahs: Surah[], handleSurahClick: (s: Surah) => void, searchQuery: string, setSearchQuery: (s: string) => void }> = ({ surahs, handleSurahClick, searchQuery, setSearchQuery }) => {
  const filtered = surahs.filter(s => s.englishName.toLowerCase().includes(searchQuery.toLowerCase()) || s.number.toString() === searchQuery);
  return (
    <div className="p-4 md:p-12 lg:p-16 space-y-12 animate-fadeIn max-w-6xl mx-auto w-full pb-40">
      <div className="space-y-4">
        <h2 className="text-6xl font-amiri text-emerald-950">The Noble Qur'an</h2>
        <div className="relative max-w-xl">
          <input 
            type="text" 
            placeholder="Search by name or number..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 border border-slate-100 px-8 py-5 rounded-2xl outline-none focus:border-emerald-500 transition-all font-medium text-emerald-950 shadow-sm"
          />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map(surah => (
          <div key={surah.number} onClick={() => handleSurahClick(surah)} className="bg-white p-8 rounded-[2.5rem] border border-slate-50 shadow-sm hover:shadow-2xl transition-all cursor-pointer group flex items-center gap-6">
            <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center text-2xl font-black text-emerald-900 group-hover:bg-emerald-950 group-hover:text-white transition-all">{surah.number}</div>
            <div className="flex-1">
              <h3 className="text-xl font-bold text-emerald-950 tracking-tight">{surah.englishName}</h3>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{surah.englishNameTranslation}</p>
            </div>
            <div className="text-3xl font-amiri text-emerald-900 opacity-20 group-hover:opacity-100 transition-opacity" dir="rtl">{surah.name}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

const SurahDetail: React.FC<{ 
  selectedSurah: Surah, 
  ayahs: Ayah[], 
  loading: boolean, 
  analyzeWord: (w: string, c: string) => void, 
  toggleHifzAyah: (s: number, a: number) => void, 
  hifz: HifzProgress[], 
  studyMode: string, 
  setStudyMode: (m: string) => void, 
  handleAnalyzeAyah: (a: Ayah) => void, 
  playAyahAudio: (a: Ayah) => void, 
  handleVisualizeAyah: (a: Ayah) => void, 
  onBack: () => void, 
  profile: UserProfile,
  setProfile: (p: UserProfile) => void,
  setView: (v: any) => void,
  onQuizStart: () => void
}> = ({ selectedSurah, ayahs, loading, analyzeWord, toggleHifzAyah, hifz, studyMode, setStudyMode, handleAnalyzeAyah, playAyahAudio, handleVisualizeAyah, onBack, onQuizStart, profile, setProfile }) => {
  return (
    <div className="animate-fadeIn max-w-6xl mx-auto w-full pb-40">
      <div className="sticky top-[80px] z-30 bg-white/80 backdrop-blur-3xl border-b border-emerald-50 px-4 py-6 md:px-12 flex flex-col lg:flex-row justify-between items-center gap-6">
        <div className="flex items-center gap-6 w-full lg:w-auto">
          <button onClick={onBack} className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center text-xl hover:bg-emerald-50 transition-all">←</button>
          <div>
            <h2 className="text-3xl font-bold tracking-tighter text-emerald-950 leading-none">{selectedSurah.englishName}</h2>
            <p className="text-[9px] font-black uppercase tracking-widest text-emerald-600/40 mt-1">{selectedSurah.englishNameTranslation} • {selectedSurah.numberOfAyahs} Ayahs</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 bg-slate-50/50 p-2 rounded-[2rem] border border-white w-full lg:w-auto">
          <select value={profile.preferredRecitator} onChange={(e) => setProfile({ ...profile, preferredRecitator: e.target.value })} className="bg-white px-4 py-2.5 rounded-full text-[9px] font-black uppercase tracking-widest text-emerald-900 border border-emerald-50 outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm">
            {RECITATORS.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
          <select value={profile.preferredTranslation} onChange={(e) => setProfile({ ...profile, preferredTranslation: e.target.value })} className="bg-white px-4 py-2.5 rounded-full text-[9px] font-black uppercase tracking-widest text-emerald-900 border border-emerald-50 outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm">
            {TRANSLATION_OPTIONS.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
          <div className="w-px h-6 bg-slate-200 hidden md:block"></div>
          {STUDY_MODES.map(mode => (
            <button key={mode.id} onClick={() => setStudyMode(mode.id)} className={`px-5 py-2.5 rounded-full text-[9px] font-black uppercase tracking-widest transition-all ${studyMode === mode.id ? 'bg-emerald-950 text-white shadow-lg' : 'text-slate-400 hover:text-emerald-950'}`}>{mode.label}</button>
          ))}
        </div>
        <button onClick={onQuizStart} className="bg-emerald-500 text-emerald-950 px-8 py-3 rounded-full text-[10px] font-black uppercase tracking-widest hover:bg-emerald-400 transition-all shadow-xl whitespace-nowrap w-full lg:w-auto">Start Assessment</button>
      </div>
      <div className="px-6 md:px-12 space-y-16 py-16">
        <div className="text-center space-y-10">
          <div className="text-7xl md:text-9xl font-amiri text-emerald-950 drop-shadow-sm animate-float" dir="rtl">{selectedSurah.name}</div>
          {selectedSurah.number !== 1 && selectedSurah.number !== 9 && (
            <div className="text-4xl md:text-5xl font-amiri text-emerald-900/40 py-10 opacity-70" dir="rtl">بسم الله الرحمن الرحيم</div>
          )}
        </div>
        <div className="space-y-12">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-10 h-10 border-4 border-emerald-50 border-t-emerald-600 rounded-full animate-spin"></div>
            </div>
          ) : (
            ayahs.map(ayah => {
              const isMemorized = hifz.find(h => h.surahNumber === selectedSurah.number)?.memorizedAyahs.includes(ayah.numberInSurah);
              return (
                <div key={ayah.number} className="group bg-white p-8 md:p-12 rounded-[3rem] border border-slate-50 hover:border-emerald-100 hover:shadow-2xl transition-all relative">
                  <div className="flex flex-col md:flex-row justify-between items-start gap-12">
                     <div className="flex flex-col gap-6 w-full md:w-3/4">
                        <div className="flex items-center gap-4">
                          <span className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-900 flex items-center justify-center font-black text-xs">{ayah.numberInSurah}</span>
                          <div className="flex gap-2">
                             <button onClick={() => playAyahAudio(ayah)} className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-lg hover:bg-emerald-950 hover:text-white transition-all" title="Play Ayah">▶</button>
                             <button onClick={() => handleAnalyzeAyah(ayah)} className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-lg hover:bg-emerald-950 hover:text-white transition-all" title="Linguistic Analysis">🔬</button>
                             <button onClick={() => handleVisualizeAyah(ayah)} className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-lg hover:bg-emerald-950 hover:text-white transition-all" title="Visual Tadabbur">✨</button>
                          </div>
                        </div>
                        <div className="space-y-8">
                           <p className="text-4xl md:text-6xl font-amiri leading-[1.8] text-right text-emerald-950 drop-shadow-sm select-all" dir="rtl" lang="ar">
                             {ayah.text.split(' ').map((word, i) => (
                               <span key={i} onClick={() => analyzeWord(word, ayah.text)} className="hover:text-emerald-500 cursor-pointer transition-colors inline-block">{word} </span>
                             ))}
                           </p>
                           <div className="space-y-4">
                              <p className="text-xl font-serif text-slate-700 leading-relaxed italic border-l-4 border-emerald-50 pl-6">"{ayah.translation}"</p>
                              {studyMode === 'analysis' && (
                                <p className="text-sm font-medium text-slate-400 leading-relaxed pl-6 opacity-60">Comparative: {ayah.secondaryTranslation}</p>
                              )}
                           </div>
                        </div>
                     </div>
                     <div className="flex md:flex-col gap-4">
                        <button onClick={() => toggleHifzAyah(selectedSurah.number, ayah.numberInSurah)} className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl transition-all shadow-lg ${isMemorized ? 'bg-emerald-500 text-white border-emerald-600 scale-110' : 'bg-slate-50 text-slate-300 hover:text-emerald-950 border-transparent hover:border-emerald-100'}`} title={isMemorized ? "Ayah Memorized" : "Mark as Memorized"}>
                          {isMemorized ? '✓' : '🧠'}
                        </button>
                     </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

const ChatView: React.FC<{ messages: Message[], loading: boolean, inputValue: string, setInputValue: (v: string) => void, handleSendMessage: (e: React.FormEvent) => void, chatEndRef: any, setMessages: any }> = ({ messages, loading, inputValue, setInputValue, handleSendMessage, chatEndRef }) => {
  return (
    <div className="flex flex-col h-[calc(100vh-160px)] max-w-5xl mx-auto w-full bg-white relative">
      <div className="flex-1 overflow-y-auto p-6 md:p-12 space-y-8 custom-scrollbar pb-32">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-8 opacity-40">
             <div className="text-8xl">📜</div>
             <div className="space-y-2">
                <h3 className="text-2xl font-bold text-emerald-950">Ask the Digital Archive</h3>
                <p className="text-slate-500 font-serif italic max-w-xs">Linguistic analysis, comparative tafsir, and spiritual guidance.</p>
             </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-slideUp`}>
            <div className={`max-w-[85%] md:max-w-[75%] p-8 rounded-[2.5rem] shadow-sm ${m.role === 'user' ? 'bg-emerald-950 text-white rounded-tr-none' : 'bg-slate-50 text-slate-800 rounded-tl-none border border-slate-100'}`}>
              <div className="text-[10px] font-black uppercase tracking-widest mb-4 opacity-40 flex justify-between items-center">
                <span>{m.role === 'user' ? 'Seeker' : 'Al Hidayah Scholar'}</span>
                <span>{m.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
              <div className="leading-relaxed">
                {m.role === 'assistant' ? <MarkdownRenderer content={m.content} /> : <p className="font-medium text-lg">{m.content}</p>}
              </div>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start animate-pulse">
            <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100 flex items-center gap-4">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce"></div>
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce [animation-delay:0.2s]"></div>
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce [animation-delay:0.4s]"></div>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>
      <div className="absolute bottom-6 left-6 right-6">
        <form onSubmit={handleSendMessage} className="bg-white border border-slate-100 p-2 rounded-[2rem] shadow-2xl flex items-center gap-2 group">
           <input type="text" value={inputValue} onChange={(e) => setInputValue(e.target.value)} placeholder="Inquire with deep sincerity..." className="flex-1 bg-transparent px-8 py-5 outline-none font-medium text-emerald-950" />
           <button type="submit" disabled={loading || !inputValue.trim()} className="w-14 h-14 bg-emerald-950 text-white rounded-full flex items-center justify-center text-xl hover:scale-110 active:scale-90 transition-all shadow-xl disabled:opacity-20">↑</button>
        </form>
      </div>
    </div>
  );
};

const StoriesView: React.FC<{ prophetStories: ProphetStory[], selectedStory: ProphetStory | null, setSelectedStory: (s: ProphetStory | null) => void }> = ({ prophetStories, selectedStory, setSelectedStory }) => {
  return (
    <div className="p-4 md:p-12 lg:p-16 space-y-12 animate-fadeIn max-w-6xl mx-auto w-full pb-40">
      <div className="space-y-4">
        <h2 className="text-6xl font-amiri text-emerald-950">Prophetic Narratives</h2>
        <p className="text-xl font-serif italic text-slate-400">"Indeed, in their stories is a lesson for those of understanding." (12:111)</p>
      </div>
      {selectedStory ? (
        <div className="animate-slideUp space-y-12">
           <button onClick={() => setSelectedStory(null)} className="text-[10px] font-black uppercase tracking-widest text-emerald-600 mb-8">← Back to Gallery</button>
           <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
              <div className="lg:col-span-2 space-y-10">
                 <h3 className="text-6xl font-bold text-emerald-950 tracking-tighter">{selectedStory.name}: {selectedStory.title}</h3>
                 <div className="bg-slate-50 p-12 rounded-[3.5rem] border border-slate-100">
                    <MarkdownRenderer content={selectedStory.fullStory} />
                 </div>
              </div>
              <div className="space-y-8">
                 <div className="bg-emerald-950 text-white p-10 rounded-[3rem] shadow-2xl">
                    <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-emerald-400 mb-6">Divine Wisdom</h4>
                    <ul className="space-y-6">
                       {selectedStory.moralLessons.map((lesson, i) => (
                         <li key={i} className="flex items-start gap-4">
                            <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px] font-black flex-shrink-0 mt-1">{i+1}</span>
                            <p className="font-medium text-emerald-50 leading-relaxed">{lesson}</p>
                         </li>
                       ))}
                    </ul>
                 </div>
              </div>
           </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
           {prophetStories.length === 0 ? (
             <div className="col-span-full py-20 flex flex-col items-center justify-center text-center space-y-4 animate-pulse">
                <div className="text-6xl">📖</div>
                <p className="text-slate-400 font-serif italic">Accessing the backend scrolls... The Prophet Stories are arriving shortly.</p>
             </div>
           ) : (
             prophetStories.map(story => (
               <div key={story.id} onClick={() => setSelectedStory(story)} className="bg-white p-10 rounded-[3rem] border border-slate-50 shadow-sm hover:shadow-2xl transition-all cursor-pointer group space-y-6 relative overflow-hidden">
                  <div className="w-20 h-20 bg-emerald-50 rounded-[2rem] flex items-center justify-center text-4xl group-hover:bg-emerald-950 group-hover:text-white transition-all group-hover:animate-float group-hover:rotate-12">
                    {getEmoji(story.icon)}
                  </div>
                  <div className="space-y-2">
                     <h3 className="text-2xl font-bold text-emerald-950 tracking-tight">{story.name}</h3>
                     <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600">{story.title}</p>
                  </div>
                  <p className="text-slate-500 font-serif italic text-sm leading-relaxed line-clamp-3">"{story.summary}"</p>
                  <div className="pt-4 flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-slate-300">
                     <span>Read Narrative</span>
                     <span className="group-hover:translate-x-2 transition-transform">→</span>
                  </div>
               </div>
             ))
           )}
        </div>
      )}
    </div>
  );
};

const HadithsView: React.FC<{ hadiths: Hadith[], playHadithAudio: (h: Hadith) => void, setView: any }> = ({ hadiths, playHadithAudio }) => {
  return (
    <div className="p-4 md:p-12 lg:p-16 space-y-12 animate-fadeIn max-w-6xl mx-auto w-full pb-40">
      <div className="space-y-4">
        <h2 className="text-6xl font-amiri text-emerald-950">Hadith Archive</h2>
        <p className="text-xl font-serif italic text-slate-400">Authentic transmissions of the Prophetic legacy.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
         {hadiths.length === 0 ? (
            <div className="col-span-full py-20 flex flex-col items-center justify-center text-center space-y-4 animate-pulse">
               <div className="text-6xl text-emerald-900/20">📜</div>
               <p className="text-slate-400 font-serif italic">Fetching Hadith ledger from persistent storage...</p>
            </div>
         ) : (
           hadiths.map(hadith => (
             <div key={hadith.id} className="bg-white p-10 rounded-[3rem] border border-slate-50 shadow-sm hover:shadow-2xl transition-all group relative overflow-hidden flex flex-col justify-between">
                <div className="space-y-8">
                   <div className="flex justify-between items-start">
                      <span className="text-[9px] font-black uppercase tracking-widest text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full">{hadith.book}</span>
                      <button onClick={() => playHadithAudio(hadith)} className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center hover:bg-emerald-950 hover:text-white transition-all text-xl shadow-sm">🔊</button>
                   </div>
                   <p className="text-3xl font-amiri text-right text-emerald-950 leading-relaxed" dir="rtl" lang="ar">{hadith.arabic}</p>
                   <p className="text-lg font-serif italic text-slate-600 leading-relaxed border-l-4 border-emerald-50 pl-6">"{hadith.english}"</p>
                </div>
                <div className="mt-10 pt-6 border-t border-slate-50 flex justify-between items-center">
                   <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Narrated by</p>
                      <p className="text-sm font-bold text-emerald-950">{hadith.narrator}</p>
                   </div>
                   <div className="text-right">
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Reference</p>
                      <p className="text-sm font-bold text-emerald-950">No. {hadith.internationalNumber}</p>
                   </div>
                </div>
             </div>
           ))
         )}
      </div>
    </div>
  );
};

const ProfileView: React.FC<{ profile: UserProfile, setProfile: (p: UserProfile) => void, onSignOut: () => void }> = ({ profile, setProfile, onSignOut }) => {
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(profile.name);
  const saveName = () => { setProfile({ ...profile, name: tempName }); setIsEditingName(false); };
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setProfile({ ...profile, imageUrl: reader.result?.toString() });
      reader.readAsDataURL(file);
    }
  };
  return (
    <div className="p-4 md:p-12 lg:p-16 space-y-12 animate-fadeIn max-w-6xl mx-auto w-full pb-40">
      <div className="bg-emerald-950 p-12 md:p-20 rounded-[4rem] text-white flex flex-col md:flex-row items-center gap-12 shadow-2xl relative overflow-hidden">
         <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(16,185,129,0.1),transparent)]"></div>
         <div className="relative group">
           <div className="w-32 h-32 md:w-48 md:h-48 rounded-[3rem] bg-white/10 flex items-center justify-center text-6xl border-4 border-emerald-500/20 shadow-2xl overflow-hidden animate-float">
              {profile.imageUrl ? <img src={profile.imageUrl} className="w-full h-full object-cover" /> : profile.name[0]}
           </div>
           <label className="absolute -bottom-2 -right-2 w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-xl cursor-pointer shadow-xl border border-emerald-50 hover:scale-110 transition-all active:scale-90">
             📸<input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
           </label>
         </div>
         <div className="flex-1 text-center md:text-left space-y-4">
            <div className="flex flex-col md:flex-row items-center gap-6 group/name">
               {isEditingName ? (
                  <div className="flex items-center gap-4">
                     <input value={tempName} onChange={(e) => setTempName(e.target.value)} className="bg-white/10 border-2 border-emerald-400 px-6 py-4 rounded-2xl outline-none text-4xl font-bold w-full md:w-auto text-white" autoFocus />
                     <button onClick={saveName} className="bg-emerald-50 text-emerald-950 px-6 py-4 rounded-2xl font-black uppercase text-xs">Save</button>
                  </div>
               ) : (
                  <div className="flex items-center gap-4">
                     <h2 className="text-5xl md:text-7xl font-bold tracking-tighter">{profile.name}</h2>
                     <button onClick={() => { setTempName(profile.name); setIsEditingName(true); }} className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-lg hover:bg-white/20 transition-all opacity-0 group-hover/name:opacity-100">✎</button>
                  </div>
               )}
            </div>
            <div className="flex flex-wrap justify-center md:justify-start gap-4">
               <span className="bg-emerald-500 text-emerald-950 text-[10px] font-black uppercase tracking-widest px-6 py-2 rounded-full shadow-lg">{profile.learningLevel} Mode</span>
               <span className="bg-white/10 text-emerald-100 text-[10px] font-black uppercase tracking-widest px-6 py-2 rounded-full">Member Since 2025</span>
            </div>
         </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
         <div className="lg:col-span-2 space-y-8">
            <div className="bg-white p-12 rounded-[3rem] border border-slate-100 shadow-xl space-y-8">
               <h3 className="text-[12px] font-black uppercase tracking-[0.5em] text-emerald-800/30">Scholarly Preferences</h3>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2">
                     <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Learning Depth</label>
                     <select value={profile.learningLevel} onChange={(e) => setProfile({ ...profile, learningLevel: e.target.value as any })} className="w-full bg-slate-50 p-5 rounded-2xl outline-none border border-transparent focus:border-emerald-600 transition-all font-bold text-emerald-950 shadow-sm">
                        {LEARNING_LEVELS.map(l => <option key={l.id} value={l.id}>{l.label}</option>)}
                     </select>
                  </div>
                  <div className="space-y-2">
                     <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Dyslexic-Friendly Mode</label>
                     <div className="flex items-center gap-4 pt-2">
                        <button onClick={() => setProfile({ ...profile, isDyslexicMode: !profile.isDyslexicMode })} className={`w-16 h-8 rounded-full relative transition-all ${profile.isDyslexicMode ? 'bg-emerald-600' : 'bg-slate-200'}`}>
                           <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all shadow-md ${profile.isDyslexicMode ? 'right-1' : 'left-1'}`}></div>
                        </button>
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">{profile.isDyslexicMode ? 'Enabled' : 'Disabled'}</span>
                     </div>
                  </div>
                  <div className="space-y-2">
                     <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Recitator Preference</label>
                     <select value={profile.preferredRecitator} onChange={(e) => setProfile({ ...profile, preferredRecitator: e.target.value })} className="w-full bg-slate-50 p-5 rounded-2xl outline-none border border-transparent focus:border-emerald-600 transition-all font-bold text-emerald-950 shadow-sm">
                        {RECITATORS.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                     </select>
                  </div>
                  <div className="space-y-2">
                     <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Primary Translation</label>
                     <select value={profile.preferredTranslation} onChange={(e) => setProfile({ ...profile, preferredTranslation: e.target.value })} className="w-full bg-slate-50 p-5 rounded-2xl outline-none border border-transparent focus:border-emerald-600 transition-all font-bold text-emerald-950 shadow-sm">
                        {TRANSLATION_OPTIONS.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                     </select>
                  </div>
               </div>
            </div>
         </div>
         <div className="space-y-8">
            <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-xl space-y-6">
               <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-emerald-800/40">Scholar Journey</h4>
               <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-emerald-50 rounded-2xl text-center">
                     <p className="text-3xl font-black text-emerald-950">{profile.activities.length}</p>
                     <p className="text-[8px] font-black uppercase text-emerald-600/60">Study Sessions</p>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-2xl text-center">
                     <p className="text-3xl font-black text-emerald-950">{profile.hifz.reduce((acc, h) => acc + h.memorizedAyahs.length, 0)}</p>
                     <p className="text-[8px] font-black uppercase text-slate-400">Ayahs Saved</p>
                  </div>
               </div>
               <button onClick={onSignOut} className="w-full bg-red-50 text-red-600 py-6 rounded-3xl font-black uppercase tracking-widest text-[10px] hover:bg-red-600 hover:text-white transition-all shadow-xl active:scale-95">Sign Out</button>
            </div>
         </div>
      </div>
    </div>
  );
};

const HifzDashboard: React.FC<{ profile: UserProfile, surahs: Surah[], setView: any, handleGeneratePlan: () => void, schedule: HifzScheduleItem[] | null, startLiveMode: (m: any) => void }> = ({ profile, surahs, handleGeneratePlan, schedule, startLiveMode }) => {
  const totalMemorized = profile.hifz.reduce((acc, h) => acc + h.memorizedAyahs.length, 0);
  return (
    <div className="p-4 md:p-12 lg:p-16 space-y-12 animate-fadeIn max-w-6xl mx-auto w-full pb-40">
      <div className="bg-emerald-950 p-12 md:p-20 rounded-[4rem] text-white flex flex-col md:flex-row justify-between items-center gap-12 shadow-2xl relative overflow-hidden">
         <div className="relative z-10 space-y-4 text-center md:text-left">
            <h2 className="text-5xl md:text-8xl font-amiri tracking-tighter">Hifz Studio</h2>
            <p className="text-xl font-serif italic text-emerald-100/60">"And We have certainly made the Qur'an easy for remembrance..." (54:17)</p>
         </div>
         <div className="relative z-10 bg-white/10 backdrop-blur-3xl p-10 rounded-[3rem] border border-white/10 text-center space-y-2 min-w-[200px]">
            <span className="text-6xl font-black tracking-tighter text-emerald-400">{totalMemorized}</span>
            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-100/40">Total Ayahs Secured</p>
         </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
         <div className="lg:col-span-2 space-y-12">
            <div className="flex justify-between items-center">
               <h3 className="text-2xl font-black uppercase tracking-widest text-emerald-950">Intelligent Review Plan</h3>
               <button onClick={handleGeneratePlan} className="bg-emerald-950 text-white px-8 py-3 rounded-full text-[10px] font-black uppercase tracking-widest hover:bg-emerald-900 transition-all shadow-xl">Synthesize Schedule</button>
            </div>
            {schedule ? (
              <div className="grid grid-cols-1 gap-6">
                 {schedule.map((item, i) => (
                   <div key={i} className="bg-white p-8 rounded-[2.5rem] border border-slate-50 shadow-sm hover:shadow-2xl transition-all flex items-center justify-between group">
                      <div className="flex items-center gap-8">
                         <div className="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center text-xl group-hover:bg-emerald-950 group-hover:text-white transition-all font-black text-emerald-900">{item.surahNumber}</div>
                         <div>
                            <h4 className="text-xl font-bold text-emerald-950">{item.surahName}</h4>
                            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Verses: {item.ayahRange}</p>
                         </div>
                      </div>
                      <div className="text-right space-y-2">
                         <span className={`text-[8px] font-black uppercase tracking-widest px-3 py-1 rounded-full ${item.priority === 'high' ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'}`}>{item.priority} Priority</span>
                         <p className="text-[10px] italic text-slate-400">{item.reason}</p>
                      </div>
                   </div>
                 ))}
              </div>
            ) : (
              <div className="bg-slate-50 p-20 rounded-[3rem] border-2 border-dashed border-slate-100 flex flex-col items-center justify-center text-center space-y-6">
                 <div className="text-6xl">🤖</div>
                 <div className="space-y-2">
                    <p className="text-xl font-bold text-emerald-950">No Review Plan Synthesized</p>
                    <p className="text-sm font-serif italic text-slate-400">Generate a custom schedule based on your Spaced Repetition log.</p>
                 </div>
              </div>
            )}
         </div>
         <div className="space-y-8">
            <div className="bg-emerald-950 p-10 rounded-[3rem] shadow-2xl text-white space-y-8">
               <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-emerald-400">Hifz Partner</h4>
               <p className="text-sm font-serif italic text-emerald-100/60 leading-relaxed">Practice with the AI scholar in real-time. It will prompt you with a verse and wait for your completion.</p>
               <button onClick={() => startLiveMode('hifz-partner')} className="w-full bg-white text-emerald-950 py-5 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-emerald-50 transition-all shadow-xl">Connect with Partner</button>
            </div>
            <div className="bg-white p-10 rounded-[3rem] border border-slate-50 shadow-sm space-y-6">
               <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-emerald-800/40">Secured Surahs</h4>
               <div className="space-y-4">
                  {profile.hifz.length === 0 ? <p className="text-slate-300 italic text-[10px] text-center py-4">No progress secured yet.</p> : profile.hifz.map((h, i) => {
                      const surah = surahs.find(s => s.number === h.surahNumber);
                      return (
                        <div key={i} className="flex justify-between items-center p-4 bg-slate-50 rounded-2xl">
                           <span className="font-bold text-emerald-950 text-sm">{surah?.englishName || 'Surah'}</span>
                           <span className="text-[10px] font-black bg-emerald-950 text-white px-3 py-1 rounded-full">{h.memorizedAyahs.length} Ayahs</span>
                        </div>
                      );
                  })}
               </div>
            </div>
         </div>
      </div>
    </div>
  );
};

const QuizView: React.FC<{ questions: QuizQuestion[], currentIdx: number, setIdx: (i: number) => void, onComplete: () => void }> = ({ questions, currentIdx, setIdx, onComplete }) => {
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const current = questions[currentIdx];
  const handleSelect = (idx: number) => { if (selectedOption !== null) return; setSelectedOption(idx); setIsCorrect(idx === current.correctIndex); };
  const handleNext = () => { if (currentIdx < questions.length - 1) { setIdx(currentIdx + 1); setSelectedOption(null); setIsCorrect(null); } else { onComplete(); } };
  return (
    <div className="p-4 md:p-12 lg:p-16 flex items-center justify-center min-h-[70vh] animate-fadeIn">
       <div className="bg-white p-12 md:p-20 rounded-[4rem] shadow-2xl border border-slate-50 max-w-4xl w-full relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-2 bg-slate-50">
             <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }}></div>
          </div>
          <div className="space-y-12">
             <div className="space-y-4">
                <p className="text-[10px] font-black uppercase tracking-[0.4em] text-emerald-800/40">Knowledge Assessment: Question {currentIdx + 1}/{questions.length}</p>
                <h3 className="text-3xl md:text-4xl font-bold text-emerald-950 tracking-tight leading-snug">{current.question}</h3>
             </div>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {current.options.map((option, i) => (
                  <button key={i} onClick={() => handleSelect(i)} className={`p-8 rounded-[2.5rem] border-2 text-left transition-all text-lg font-medium ${selectedOption === i ? (i === current.correctIndex ? 'bg-emerald-50 border-emerald-500 text-emerald-900' : 'bg-red-50 border-red-500 text-red-900') : (selectedOption !== null && i === current.correctIndex ? 'bg-emerald-50 border-emerald-500 text-emerald-900' : 'bg-slate-50 border-slate-100 text-slate-600 hover:border-emerald-200')}`}>{option}</button>
                ))}
             </div>
             {selectedOption !== null && (
               <div className="animate-slideUp space-y-8">
                  <div className={`p-8 rounded-[2.5rem] border-l-8 ${isCorrect ? 'bg-emerald-50 border-emerald-500' : 'bg-red-50 border-red-500'}`}>
                     <p className="text-sm font-bold uppercase tracking-widest mb-2">{isCorrect ? 'Excellence!' : 'Deepen your Study'}</p>
                     <p className="text-lg italic text-slate-700 font-serif leading-relaxed">"{current.explanation}"</p>
                  </div>
                  <button onClick={handleNext} className="w-full bg-emerald-950 text-white py-6 rounded-3xl font-black uppercase tracking-widest text-[10px] hover:bg-emerald-900 transition-all shadow-xl">{currentIdx < questions.length - 1 ? 'Next Question' : 'Complete Assessment'}</button>
               </div>
             )}
          </div>
       </div>
    </div>
  );
};

const LiveConsultation: React.FC<{ isLiveActive: boolean, startLiveMode: (m: any) => void, stopLiveMode: () => void, setView: any, mode: 'tajwid' | 'hifz-partner', feedback: string }> = ({ isLiveActive, startLiveMode, stopLiveMode, setView, mode, feedback }) => {
  return (
    <div className="p-4 md:p-12 lg:p-16 flex flex-col items-center justify-center min-h-[70vh] animate-fadeIn max-w-4xl mx-auto w-full">
       <div className="bg-emerald-950 p-12 md:p-24 rounded-[4rem] shadow-2xl text-white w-full relative overflow-hidden text-center space-y-12">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(16,185,129,0.2),transparent_70%)] pointer-events-none group-hover:scale-125 transition-transform" dir="rtl">🤲</div>
          <div className="space-y-6 relative z-10">
             <div className={`w-32 h-32 md:w-48 md:h-48 bg-white/10 rounded-full mx-auto flex items-center justify-center text-6xl md:text-8xl border-4 border-emerald-500/20 shadow-2xl transition-all ${isLiveActive ? 'animate-pulse scale-110 shadow-emerald-500/40 border-emerald-500' : 'opacity-40'}`}>
                {mode === 'tajwid' ? '🎙️' : '🧠'}
             </div>
             <h2 className="text-4xl md:text-6xl font-bold tracking-tighter uppercase">{mode === 'tajwid' ? 'Tajwid Expert' : 'Hifz Partner'}</h2>
             <p className="text-emerald-100/60 font-serif italic text-xl max-md mx-auto">"Beautify the Qur'an with your voices."</p>
          </div>
          <div className="relative z-10 bg-white/5 backdrop-blur-3xl p-8 rounded-[3rem] border border-white/10 min-h-[100px] flex items-center justify-center">
             <p className="text-xl md:text-2xl font-medium text-emerald-400 italic tracking-tight">{feedback || "Awaiting your call..."}</p>
          </div>
          <div className="relative z-10 flex flex-col md:flex-row gap-4 justify-center">
             {!isLiveActive ? <button onClick={() => startLiveMode(mode)} className="bg-emerald-50 text-emerald-950 px-12 py-6 rounded-3xl font-black uppercase tracking-widest text-xs hover:bg-emerald-400 transition-all shadow-xl active:scale-95">Establish Connection</button> : <button onClick={stopLiveMode} className="bg-red-50 text-white px-12 py-6 rounded-3xl font-black uppercase tracking-widest text-xs hover:bg-red-400 transition-all shadow-xl active:scale-95">Disconnect Scholar</button>}
             <button onClick={() => setView('home')} className="bg-white/10 text-white px-12 py-6 rounded-3xl font-black uppercase tracking-widest text-xs hover:bg-white/20 transition-all">Back to Library</button>
          </div>
       </div>
    </div>
  );
};

const AdvancedAudioPlayer: React.FC<{ src: string; title: string; type: 'url' | 'pcm'; onClose: () => void }> = ({ src, title, type, onClose }) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  useEffect(() => {
    if (type === 'pcm') {
      const playPcm = async () => {
        try {
          const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
          const ctx = new AudioContextClass({ sampleRate: 24000 });
          contextRef.current = ctx;
          const decodedData = decode(src);
          const audioBuffer = await decodeAudioData(decodedData, ctx, 24000, 1);
          const source = ctx.createBufferSource();
          source.buffer = audioBuffer;
          source.connect(ctx.destination);
          sourceRef.current = source;
          source.onended = onClose;
          source.start(0);
        } catch (e) { console.error(e); onClose(); }
      };
      playPcm();
    } else if (audioRef.current) { audioRef.current.play().catch(e => console.warn(e)); }
    return () => { if (sourceRef.current) try { sourceRef.current.stop(); } catch (e) {} if (contextRef.current && contextRef.current.state !== 'closed') contextRef.current.close(); };
  }, [src, type, onClose]);
  if (type === 'pcm') {
    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] bg-emerald-950 text-white px-8 py-4 rounded-full shadow-2xl border border-emerald-500/30 flex items-center gap-6 animate-slideUp">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
          <span className="text-[10px] font-black uppercase tracking-widest line-clamp-1 max-w-[200px]">{title}</span>
        </div>
        <button onClick={onClose} className="text-emerald-400 hover:text-white transition-colors">✕</button>
      </div>
    );
  }
  return (
    <div className="fixed bottom-6 left-6 right-6 md:left-auto md:right-12 md:w-96 z-[100] bg-white p-6 rounded-[2rem] shadow-2xl border border-slate-50 flex flex-col gap-4 animate-slideUp">
       <div className="flex justify-between items-start">
          <div className="space-y-1">
             <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600">Now Playing</p>
             <h4 className="text-sm font-bold text-emerald-950 line-clamp-1">{title}</h4>
          </div>
          <button onClick={onClose} className="text-slate-300 hover:text-emerald-950 transition-colors">✕</button>
       </div>
       <audio ref={audioRef} src={src} controls autoPlay className="w-full h-10 accent-emerald-600 shadow-inner rounded-xl" onEnded={onClose} />
    </div>
  );
};

const App: React.FC = () => {
  const [authUser, setAuthUser] = useState<any>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [selectedSurah, setSelectedSurah] = useState<Surah | null>(null);
  const [ayahs, setAyahs] = useState<Ayah[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [view, setView] = useState<'home' | 'surah' | 'chat' | 'dashboard' | 'live' | 'hadiths' | 'stories' | 'hifz' | 'vision' | 'quiz' | 'terms' | 'privacy' | 'admin'>('home');
  const [activeAudio, setActiveAudio] = useState<{ src: string; title: string; type: 'url' | 'pcm' } | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [loadingTafsir, setLoadingTafsir] = useState<boolean>(false);
  const [isLiveActive, setIsLiveActive] = useState(false);
  const [liveMode, setLiveMode] = useState<'tajwid' | 'hifz-partner'>('tajwid');
  const [dailyContent, setDailyContent] = useState<DailyContent | null>(null);
  const [hadiths, setHadiths] = useState<Hadith[]>([]);
  const [prophetStories, setProphetStories] = useState<ProphetStory[]>([]);
  const [selectedStory, setSelectedStory] = useState<ProphetStory | null>(null);
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [wordAnalysis, setWordAnalysis] = useState<string | null>(null);
  const [rootTree, setRootTree] = useState<RootTreeData | null>(null);
  const [studyMode, setStudyMode] = useState<string>('reading');
  const [prayerTimes, setPrayerTimes] = useState<any>(null);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [tadabburImage, setTadabburImage] = useState<string | null>(null);
  const [hifzSchedule, setHifzSchedule] = useState<HifzScheduleItem[] | null>(null);
  const [liveFeedback, setLiveFeedback] = useState<string>("");
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [currentQuizIndex, setCurrentQuizIndex] = useState(0);
  const [brandLogo, setBrandLogo] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [profile, setProfile] = useState<UserProfile>({ name: "Seeker of Light", joinDate: Date.now(), activities: [], hifz: [], favorites: [], appLanguage: 'en', isDyslexicMode: false, learningLevel: 'beginner', preferredStudyMode: 'reading', preferredRecitator: 'ar.alafasy', preferredTranslation: 'en.sahih', isAdmin: false, role: 'seeker' });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user && !isDemo) { setAuthUser(user); await syncProfile(user.uid); }
      else if (!isDemo) setAuthUser(null);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [isDemo]);

  const syncProfile = async (uid: string) => {
    try {
      const userDoc = doc(db, "users", uid);
      const snap = await getDoc(userDoc);
      if (snap.exists()) setProfile(snap.data() as UserProfile);
      else { const initial = { ...profile, name: auth.currentUser?.email?.split('@')[0] || "Seeker" }; await setDoc(userDoc, initial); setProfile(initial); }
    } catch (e) { console.warn(e); }
  };

  const updateProfileCloud = async (newProfile: UserProfile) => {
    if (authUser && !isDemo) { try { await updateDoc(doc(db, "users", authUser.uid), { ...newProfile }); } catch (e) { console.warn(e); } }
  };

  const logActivity = (type: UserActivity['type'], surah?: number, ayah?: number, title?: string) => {
    setProfile(p => { const updated = { ...p, activities: [{ type, surahNumber: surah, ayahNumber: ayah, title, timestamp: Date.now() }, ...p.activities].slice(0, 50) }; updateProfileCloud(updated); return updated; });
  };

  const handleDemoMode = () => { setIsDemo(true); setAuthUser({ uid: 'demo', email: 'guest@scholar.com' }); setProfile({ ...profile, name: "Guest Seeker", joinDate: Date.now(), isAdmin: false }); };
  const handleAuthSuccess = (isAdmin: boolean) => {
    if (isAdmin) { setIsDemo(true); setAuthUser({ uid: 'admin', email: 'admin' }); setProfile({ ...profile, name: "Archive Overseer", joinDate: Date.now(), isAdmin: true, role: 'admin', learningLevel: 'scholar' }); setView('admin'); }
    else setView('home');
  };

  const chatEndRef = useRef<HTMLDivElement>(null);
  const sessionRef = useRef<any>(null);
  useEffect(() => { if (profile.isDyslexicMode) document.body.classList.add('dyslexic-mode'); else document.body.classList.remove('dyslexic-mode'); }, [profile.isDyslexicMode]);
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  useEffect(() => {
    if (!authUser) return;
    const fetchInit = async () => {
      setLoading(true);
      try {
        const res = await fetch('https://api.alquran.cloud/v1/surah');
        const data = await res.json();
        setSurahs(data.data);
        generateBrandLogo().then(logo => setBrandLogo(logo));
        
        // Parallel non-blocking batch fetching
        fetchDailyContent().catch(console.error);
        fetchHadiths().catch(console.error);
        fetchStories().catch(console.error);

      } catch (err) { console.error(err); } finally { setLoading(false); }
    };
    fetchInit();
    fetchPrayerTimes();
  }, [profile.appLanguage, authUser]);

  useEffect(() => { if (selectedSurah) handleSurahClick(selectedSurah); }, [profile.preferredTranslation]);

  const fetchPrayerTimes = async () => {
    navigator.geolocation.getCurrentPosition(async (pos) => {
      try {
        const { latitude, longitude } = pos.coords;
        setUserCoords({ lat: latitude, lng: longitude });
        const res = await fetch(`https://api.aladhan.com/v1/timings/${Math.floor(Date.now()/1000)}?latitude=${latitude}&longitude=${longitude}&method=2`);
        const data = await res.json();
        if (data.data) setPrayerTimes(data.data.timings);
      } catch (err) { console.error(err); }
    });
  };

  const fetchDailyContent = async (ignore = false) => {
    setLoadingTafsir(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const lang = TRANSLATION_OPTIONS.find(o => o.id === profile.preferredTranslation)?.name || 'English';
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: { parts: [{ text: `Generate daily Quranic content in ${lang}. JSON format.` }] },
        config: { responseMimeType: "application/json", responseSchema: { type: Type.OBJECT, properties: { ayah: { type: Type.OBJECT, properties: { text: { type: Type.STRING }, reference: { type: Type.STRING } }, required: ["text", "reference"] }, dua: { type: Type.OBJECT, properties: { text: { type: Type.STRING }, source: { type: Type.STRING } }, required: ["text", "source"] }, hadith: { type: Type.OBJECT, properties: { text: { type: Type.STRING }, source: { type: Type.STRING } }, required: ["text", "source"] }, prescription: { type: Type.OBJECT, properties: { title: { type: Type.STRING }, description: { type: Type.STRING }, routine: { type: Type.ARRAY, items: { type: Type.STRING } } }, required: ["title", "description", "routine"] } }, required: ["ayah", "dua", "hadith", "prescription"] } }
      });
      if (response.text) setDailyContent(JSON.parse(response.text));
    } catch (e) { setDailyContent(FALLBACK_DAILY_CONTENT); } finally { setLoadingTafsir(false); }
  };

  const fetchHadiths = async () => {
    try {
      const cacheRef = doc(db, "global_cache", "hadiths");
      const snap = await getDoc(cacheRef);
      if (snap.exists() && Date.now() - snap.data().timestamp < CACHE_EXPIRY) { 
        setHadiths(snap.data().content); 
        return; 
      }
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const lang = TRANSLATION_OPTIONS.find(o => o.id === profile.preferredTranslation)?.name || 'English';
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: { parts: [{ text: `Generate 12 authentic Hadiths in ${lang}. Return JSON with an array named 'hadiths'. Each hadith must have id, internationalNumber, arabic, english, book, chapter, and narrator.` }] },
        config: { responseMimeType: "application/json", responseSchema: { type: Type.OBJECT, properties: { hadiths: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { id: { type: Type.STRING }, internationalNumber: { type: Type.STRING }, arabic: { type: Type.STRING }, english: { type: Type.STRING }, book: { type: Type.STRING }, chapter: { type: Type.STRING }, narrator: { type: Type.STRING } }, required: ["id", "arabic", "english", "book"] } } } } }
      });
      if (response.text) { 
        const data = JSON.parse(response.text); 
        const list = data.hadiths || []; 
        if (list.length > 0) {
            setHadiths(list); 
            await setDoc(cacheRef, { content: list, timestamp: Date.now() }); 
            return;
        }
      }
      setHadiths(FALLBACK_HADITHS);
    } catch (e) { 
      console.error("Hadith Fetch Error:", e);
      setHadiths(FALLBACK_HADITHS); 
    }
  };

  const fetchStories = async () => {
    try {
      const cacheRef = doc(db, "global_cache", "stories");
      const snap = await getDoc(cacheRef);
      if (snap.exists() && Date.now() - snap.data().timestamp < CACHE_EXPIRY) { 
        setProphetStories(snap.data().content); 
        return; 
      }
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const lang = TRANSLATION_OPTIONS.find(o => o.id === profile.preferredTranslation)?.name || 'English';
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: { parts: [{ text: `Generate 25 Prophet stories in ${lang}. For the 'icon' field, provide ONLY a single emoji character (e.g. '🚢' for Ark, '🌬️' for Wind, '🐪' for Camel, '🔥' for Fire). Return as an array named 'stories' in JSON.` }] },
        config: { responseMimeType: "application/json", responseSchema: { type: Type.OBJECT, properties: { stories: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { id: { type: Type.STRING }, name: { type: Type.STRING }, title: { type: Type.STRING }, summary: { type: Type.STRING }, fullStory: { type: Type.STRING }, moralLessons: { type: Type.ARRAY, items: { type: Type.STRING } }, icon: { type: Type.STRING } }, required: ["id", "name", "summary", "fullStory", "icon"] } } } } }
      });
      if (response.text) { 
        const data = JSON.parse(response.text); 
        const list = data.stories || []; 
        if (list.length > 0) {
            setProphetStories(list); 
            await setDoc(cacheRef, { content: list, timestamp: Date.now() }); 
            return;
        }
      }
      setProphetStories(FALLBACK_STORIES);
    } catch (e) { 
      console.error("Story Fetch Error:", e);
      setProphetStories(FALLBACK_STORIES); 
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault(); if (!inputValue.trim()) return;
    const userMsg: Message = { role: 'user', content: inputValue, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]); setInputValue(""); setLoadingTafsir(true);
    try {
      const history = messages.map(m => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.content }] }));
      const response = await chatWithAssistant(history as any, inputValue);
      setMessages(prev => [...prev, { role: 'assistant', content: response, timestamp: new Date() }]);
    } catch (err: any) { setMessages(prev => [...prev, { role: 'assistant', content: err.message || "Archive error.", timestamp: new Date() }]); } finally { setLoadingTafsir(false); }
  };

  const analyzeWord = async (word: string, ayahText: string) => {
    setSelectedWord(word); setWordAnalysis("Consulting archives..."); setRootTree(null);
    try {
      const tree = await getRootTree(word, ayahText);
      if (tree?.error) setWordAnalysis(tree.error);
      else { setRootTree(tree); const res = await getTafsirAnalysis(`Explain "${word}" in "${ayahText}".`); setWordAnalysis(res); logActivity('root_explore', undefined, undefined, word); }
    } catch (e: any) { setWordAnalysis(e.message || "Linguistic depth retrieval failed."); }
  };

  const handleSurahClick = async (surah: Surah) => {
    setSelectedSurah(surah); setLoading(true); setView('surah');
    try {
      const res = await fetch(`https://api.alquran.cloud/v1/surah/${surah.number}/editions/quran-uthmani,${profile.preferredTranslation},en.sahih`);
      const data = await res.json();
      const combinedAyahs = data.data[0].ayahs.map((ayah: any, index: number) => ({ ...ayah, translation: data.data[1].ayahs[index].text, secondaryTranslation: data.data[2].ayahs[index].text }));
      setAyahs(combinedAyahs); logActivity('read', surah.number);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  const handleAnalyzeAyah = async (ayah: Ayah) => {
    setLoadingTafsir(true); setView('chat');
    setMessages(prev => [...prev, { role: 'user', content: `Tafsir for Surah ${selectedSurah?.englishName}, Ayah ${ayah.numberInSurah}`, timestamp: new Date() }]);
    try {
      const response = await getTafsirAnalysis(`Comparative Tafsir for Surah ${selectedSurah?.number}, Ayah ${ayah.numberInSurah}.`);
      setMessages(prev => [...prev, { role: 'assistant', content: response, timestamp: new Date() }]);
    } catch (e: any) { setMessages(prev => [...prev, { role: 'assistant', content: e.message || "Synthesis failed.", timestamp: new Date() }]); } finally { setLoadingTafsir(false); }
  };

  const handleVisualizeAyah = async (ayah: Ayah) => {
    setTadabburImage(null); setLoadingTafsir(true); 
    try {
      const url = await generateVisualTadabbur(ayah.text, ayah.translation || "");
      if (url) setTadabburImage(url); else setView('chat');
    } catch (e: any) { setMessages(prev => [...prev, { role: 'assistant', content: e.message || "Visual synthesis capacity reached.", timestamp: new Date() }]); setView('chat'); } finally { setLoadingTafsir(false); }
  };

  const handleCalligraphyScan = async (base64: string) => {
    setLoading(true); setView('vision');
    const result = await recognizeCalligraphy(base64, "image/jpeg");
    if (result && !result.error) { setMessages(prev => [...prev, { role: 'assistant', content: `### Calligraphy Identified\n**Surah:** ${result.surahName}\n**Ayah:** ${result.ayahNumber}`, timestamp: new Date() }]); setView('chat'); logActivity('vision', undefined, undefined, result.surahName); }
    else { setMessages(prev => [...prev, { role: 'assistant', content: result?.error || "Identification failed.", timestamp: new Date() }]); setView('chat'); }
    setLoading(false);
  };

  const handleStartQuiz = async (surah: Surah) => {
    setLoadingTafsir(true);
    try {
      const quiz = await getQuizForSurah(surah.number, surah.englishName);
      if (quiz && quiz.length > 0) { setQuizQuestions(quiz); setCurrentQuizIndex(0); setView('quiz'); logActivity('quiz', surah.number, undefined, surah.englishName); }
    } catch (e: any) { setMessages(prev => [...prev, { role: 'assistant', content: e.message || "Failed to generate assessment.", timestamp: new Date() }]); setView('chat'); } finally { setLoadingTafsir(false); }
  };

  const handleGeneratePlan = async () => {
    setLoadingTafsir(true);
    try { const plan = await generateHifzPlanner(profile.hifz); setHifzSchedule(plan); logActivity('hifz', undefined, undefined, "AI Schedule Generated"); }
    catch (e: any) { setMessages(prev => [...prev, { role: 'assistant', content: e.message || "Failed to generate plan.", timestamp: new Date() }]); setView('chat'); } finally { setLoadingTafsir(false); }
  };

  const toggleHifzAyah = (surahNum: number, ayahNum: number) => {
    setProfile(p => {
      const hifz = [...p.hifz]; let progress = hifz.find(h => h.surahNumber === surahNum);
      if (!progress) { progress = { surahNumber: surahNum, memorizedAyahs: [], lastReview: Date.now(), interval: 1 }; hifz.push(progress); }
      progress.memorizedAyahs = progress.memorizedAyahs.includes(ayahNum) ? progress.memorizedAyahs.filter(a => a !== ayahNum) : [...progress.memorizedAyahs, ayahNum];
      const updated = { ...p, hifz }; updateProfileCloud(updated); return updated;
    });
  };

  const startLiveMode = async (mode: 'tajwid' | 'hifz-partner' = 'tajwid') => {
    try {
      setLiveMode(mode); setIsLiveActive(true); setLiveFeedback("Connecting...");
      const outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      let nextStartTime = 0; const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const sessionPromise = connectLiveAudio({
        onopen: () => setLiveFeedback("Scholar is listening..."),
        onmessage: async (m: any) => {
          if (m.serverContent?.outputTranscription) setLiveFeedback(m.serverContent.outputTranscription.text);
          const b64 = m.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
          if (b64) { nextStartTime = Math.max(nextStartTime, outputAudioContext.currentTime); const buf = await decodeAudioData(decode(b64), outputAudioContext, 24000, 1); const s = outputAudioContext.createBufferSource(); s.buffer = buf; s.connect(outputAudioContext.destination); s.start(nextStartTime); nextStartTime += buf.duration; }
        },
        onerror: () => setLiveFeedback("Connection lost."),
        onclose: () => setIsLiveActive(false)
      }, mode);
      sessionRef.current = await sessionPromise;
    } catch (e) { setIsLiveActive(false); setLiveFeedback("Scholar access failed."); }
  };

  const stopLiveMode = () => { if (sessionRef.current) { sessionRef.current.close(); sessionRef.current = null; } setIsLiveActive(false); };
  const playAyahAudio = (ayah: Ayah) => {
    const audioUrl = `https://cdn.islamic.network/quran/audio/128/${profile.preferredRecitator}/${ayah.number}.mp3`;
    setActiveAudio({ src: audioUrl, title: `Ayah ${ayah.numberInSurah} — ${RECITATORS.find(r => r.id === profile.preferredRecitator)?.name || 'Recitator'}`, type: 'url' });
    logActivity('listen', selectedSurah?.number, ayah.numberInSurah);
  };
  const playHadithAudio = async (hadith: Hadith) => {
    setLoadingTafsir(true);
    try { const b64 = await generateHadithSpeech(hadith.arabic, hadith.english); if (b64) setActiveAudio({ src: b64, title: `Hadith — ${hadith.book}`, type: 'pcm' }); }
    catch (e: any) { setMessages(prev => [...prev, { role: 'assistant', content: e.message || "Speech failed.", timestamp: new Date() }]); } finally { setLoadingTafsir(false); }
  };

  if (!authUser) return <LandingView onAuthSuccess={handleAuthSuccess} onDemoMode={handleDemoMode} brandLogo={brandLogo} />;
  if (view === 'admin') return <AdminDashboard onBack={() => setView('home')} />;

  const HomeViewComponent = memo(({ profile, dailyContent, setView, prayerTimes, userCoords, handleCalligraphyScan, fetchDailyContent, loadingTafsir, brandLogo }: any) => (
    <div className="p-4 md:p-12 lg:p-16 space-y-10 animate-slideUp max-w-6xl mx-auto w-full pb-40">
      <div className="flex justify-between items-start">
        <div className="space-y-4 text-left">
          <div className="flex items-center gap-4">
            <h2 className="text-5xl md:text-[8rem] font-amiri text-emerald-950 leading-tight tracking-tighter drop-shadow-sm animate-fadeIn">{profile.name}</h2>
            {profile.isAdmin && <span className="bg-emerald-950 text-emerald-400 text-[8px] font-black uppercase tracking-[0.4em] px-4 py-1.5 rounded-full shadow-lg border border-emerald-50/20">Archive Overseer</span>}
          </div>
          <p className="text-slate-400 font-serif text-lg md:text-2xl italic opacity-70 leading-relaxed max-w-2xl animate-fadeIn [animation-delay:0.2s]">"Indeed, this Qur'an guides to that which is most suitable." (17:9)</p>
        </div>
        <div className="flex flex-col gap-2">
          {profile.isAdmin && <button onClick={() => setView('admin')} className="bg-emerald-100 text-emerald-900 px-6 py-2 rounded-full text-[10px] font-black uppercase tracking-widest hover:bg-emerald-200 transition-all border border-emerald-300 shadow-sm">Dashboard</button>}
          <button onClick={() => { signOut(auth); setIsDemo(false); setAuthUser(null); }} className="bg-slate-50 text-slate-300 px-6 py-2 rounded-full text-[10px] font-black uppercase tracking-widest hover:text-red-500 hover:bg-red-50 transition-all">Exit Archive</button>
        </div>
      </div>
      <div className="flex flex-col lg:flex-row items-stretch gap-6 w-full animate-fadeIn [animation-delay:0.4s]">
        <ClockSection prayerTimes={prayerTimes} userCoords={userCoords} />
        <DuaSection content={dailyContent} />
      </div>
      {dailyContent?.prescription && (
        <div className="bg-emerald-950 p-1 md:p-20 rounded-[4rem] shadow-2xl relative overflow-hidden group transition-all duration-700 animate-fadeIn [animation-delay:0.5s]">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_-20%,rgba(16,185,129,0.15),transparent_70%)] pointer-events-none"></div>
          <div className="bg-white/95 backdrop-blur-3xl p-10 md:p-20 rounded-[3rem] shadow-[0_40px_100px_-20px_rgba(0,0,0,0.4)] border border-white/50 relative z-10">
            <div className="flex flex-col md:flex-row justify-between items-start gap-8 mb-16">
              <div className="flex items-center gap-10">
                <div className="w-24 h-24 bg-white rounded-[2rem] border border-emerald-100 shadow-[0_10px_30px_rgba(5,150,105,0.05)] flex items-center justify-center text-5xl group-hover:scale-110 transition-transform duration-500 overflow-hidden">
                   <Logo className="w-full h-full" brandLogo={brandLogo} />
                </div>
                <div className="space-y-2">
                  <h4 className="text-[11px] font-black uppercase tracking-[0.6em] text-emerald-800/40">Spiritual Prescription</h4>
                  <h5 className="text-4xl md:text-5xl font-bold text-emerald-950 tracking-tight leading-tight">{dailyContent.prescription.title}</h5>
                </div>
              </div>
              <button onClick={() => fetchDailyContent(true)} disabled={loadingTafsir} className="bg-emerald-50 text-emerald-800 px-8 py-4 rounded-full text-[10px] font-black uppercase tracking-widest hover:bg-emerald-950 hover:text-white transition-all shadow-sm active:scale-95 disabled:opacity-50">{loadingTafsir ? "Summoning..." : "Refresh Insights"}</button>
            </div>
            <div className="relative mb-16">
              <div className="absolute left-0 top-0 w-1 h-full bg-emerald-50 rounded-full"></div>
              <p className="text-2xl md:text-3xl font-serif italic text-slate-500 leading-relaxed pl-12 max-w-4xl">"{dailyContent.prescription.description}"</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {dailyContent.prescription.routine.map((step: string, i: number) => (
                <div key={i} className="bg-white border border-emerald-50/60 p-10 rounded-[2.5rem] shadow-[0_10px_40px_-10px_rgba(5,150,105,0.05)] flex items-start gap-8 group/item hover:border-emerald-500/30 transition-all duration-500 hover:shadow-xl">
                  <div className="w-12 h-12 bg-emerald-950 text-white rounded-full flex items-center justify-center flex-shrink-0 text-lg font-bold shadow-lg shadow-emerald-950/20 group-hover/item:scale-110 transition-transform">{i + 1}</div>
                  <p className="text-[16px] md:text-lg font-medium text-emerald-900 leading-snug pt-1">{step}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      <div className="bg-emerald-950 p-8 md:p-10 rounded-[2rem] md:rounded-[4rem] text-white flex flex-col md:flex-row items-center gap-8 shadow-2xl relative overflow-hidden group transition-all hover:scale-[1.01] hover:shadow-emerald-900/40 animate-fadeIn [animation-delay:0.6s]">
         <div className="text-6xl md:text-8xl drop-shadow-2xl relative z-10 group-hover:scale-110 transition-transform">📸</div>
         <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
            <h3 className="text-2xl md:text-3xl font-bold tracking-tight">Calligraphy Scanner</h3>
            <p className="text-emerald-100/60 font-serif italic text-sm md:text-lg">Identify calligraphy instantly with AI scholarship.</p>
         </div>
         <label className="relative z-10 bg-slate-200/80 text-emerald-950 px-8 py-4 rounded-full font-black uppercase tracking-[0.1em] text-xs cursor-pointer hover:bg-white transition-all shadow-xl active:scale-95 text-center">Scan Now
            <input type="file" accept="image/*" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) { const reader = new FileReader(); reader.onloadend = () => handleCalligraphyScan(reader.result?.toString().split(',')[1]); reader.readAsDataURL(file); } }} />
         </label>
      </div>
      <PrayerTimesGrid prayerTimes={prayerTimes} />
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 pt-6 animate-fadeIn [animation-delay:1s]">
        {[ { icon: "📖", label: "Noble Quran", target: 'surah' }, { icon: "🧠", label: "Hifz Studio", target: 'hifz' }, { icon: "🎙️", label: "Tajwid Lab", target: 'live' }, { icon: "✨", label: "Narratives", target: 'stories' }, { icon: "📜", label: "Hadith Archive", target: 'hadiths' }, ].map(card => (
          <button key={card.target} onClick={() => setView(card.target as any)} className="bg-white p-6 md:p-10 rounded-[2rem] md:rounded-[4rem] border border-slate-50 shadow-sm hover:shadow-2xl transition-all flex flex-col items-center gap-4 md:gap-8 text-center group active:scale-95 hover:scale-[1.02]">
            <div className="w-16 h-16 md:w-20 md:h-20 bg-emerald-50 rounded-2xl md:rounded-[2.5rem] flex items-center justify-center group-hover:bg-emerald-950 transition-all ring-4 ring-white shadow-inner">
              <span className="text-4xl md:text-5xl group-hover:scale-110 transition-transform filter drop-shadow-sm group-hover:brightness-0 group-hover:invert group-hover:animate-float">{card.icon}</span>
            </div>
            <span className="text-[10px] md:text-[12px] font-black uppercase tracking-[0.2em] text-slate-400 group-hover:text-emerald-950">{card.label}</span>
          </button>
        ))}
      </div>
    </div>
  ));

  return (
    <div className="min-h-screen flex flex-col bg-white overflow-x-hidden">
      <header className="sticky top-0 z-50 glass px-4 py-4 md:px-12 md:py-6 flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center space-x-4 cursor-pointer group" onClick={() => { setView('home'); setSelectedSurah(null); }}>
          <Logo className="w-10 h-10 md:w-14 md:h-14" brandLogo={brandLogo} />
          <h1 className="text-xl md:text-2xl font-bold tracking-tighter text-emerald-950">Al Hidayah {isDemo && <span className="text-[10px] align-top bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">{profile.isAdmin ? 'Overseer' : 'Demo'}</span>}</h1>
        </div>
        <nav className="flex items-center space-x-2 bg-slate-50/50 p-1.5 rounded-full overflow-x-auto max-w-full scroll-hide border border-white shadow-sm">
          {[ { id: 'surah', label: 'Quran' }, { id: 'hadiths', label: 'Hadith' }, { id: 'chat', label: 'AI Ask' }, { id: 'hifz', label: 'Hifz' }, { id: 'live', label: 'Voice' }, { id: 'dashboard', label: 'Me' } ].map(v => (
            <button key={v.id} onClick={() => setView(v.id as any)} className={`px-4 md:px-8 py-2 md:py-3 rounded-full text-[9px] md:text-[11px] font-black uppercase tracking-widest transition-all whitespace-nowrap active:scale-95 ${view === v.id ? 'bg-emerald-950 text-white shadow-xl hover:bg-emerald-900' : 'text-slate-400 hover:text-emerald-950 hover:bg-white/50'}`}>{v.label}</button>
          ))}
        </nav>
      </header>
      <main className="flex-1 overflow-y-auto custom-scrollbar">
        {loading ? <div className="flex items-center justify-center h-64"><div className="w-12 h-12 border-4 border-emerald-100 border-t-emerald-600 rounded-full animate-spin"></div></div> : view === 'home' ? <HomeViewComponent profile={profile} dailyContent={dailyContent} setView={setView} prayerTimes={prayerTimes} userCoords={userCoords} handleCalligraphyScan={handleCalligraphyScan} fetchDailyContent={fetchDailyContent} loadingTafsir={loadingTafsir} brandLogo={brandLogo} /> : view === 'surah' ? (!selectedSurah ? <SurahListView surahs={surahs} handleSurahClick={handleSurahClick} searchQuery={searchQuery} setSearchQuery={setSearchQuery} /> : <SurahDetail selectedSurah={selectedSurah} ayahs={ayahs} loading={loading} analyzeWord={analyzeWord} toggleHifzAyah={toggleHifzAyah} hifz={profile.hifz} studyMode={studyMode} setStudyMode={setStudyMode} handleAnalyzeAyah={handleAnalyzeAyah} playAyahAudio={playAyahAudio} handleVisualizeAyah={handleVisualizeAyah} onBack={() => setSelectedSurah(null)} profile={profile} setProfile={setProfile} setView={setView} onQuizStart={() => handleStartQuiz(selectedSurah)} />) : view === 'chat' ? <ChatView messages={messages} loading={loadingTafsir} inputValue={inputValue} setInputValue={setInputValue} handleSendMessage={handleSendMessage} chatEndRef={chatEndRef} setMessages={setMessages} /> : view === 'stories' ? <StoriesView prophetStories={prophetStories} selectedStory={selectedStory} setSelectedStory={setSelectedStory} /> : view === 'hadiths' ? <HadithsView hadiths={hadiths} playHadithAudio={hadith => playHadithAudio(hadith)} setView={setView} /> : view === 'dashboard' ? <ProfileView profile={profile} setProfile={setProfile} onSignOut={() => { signOut(auth); setIsDemo(false); setAuthUser(null); }} /> : view === 'hifz' ? <HifzDashboard profile={profile} surahs={surahs} setView={setView} handleGeneratePlan={handleGeneratePlan} schedule={hifzSchedule} startLiveMode={startLiveMode} /> : view === 'quiz' ? <QuizView questions={quizQuestions} currentIdx={currentQuizIndex} setIdx={setCurrentQuizIndex} onComplete={() => setView('home')} /> : view === 'terms' ? <LegalView type="terms" onBack={() => setView('home')} /> : view === 'privacy' ? <LegalView type="privacy" onBack={() => setView('home')} /> : <LiveConsultation isLiveActive={isLiveActive} startLiveMode={startLiveMode} stopLiveMode={stopLiveMode} setView={setView} mode={liveMode} feedback={liveFeedback} />}
      </main>
      {tadabburImage && <div className="fixed inset-0 z-[110] bg-slate-950/90 backdrop-blur-3xl flex items-center justify-center p-4 animate-fadeIn"><div className="bg-white w-full max-w-4xl rounded-[3rem] p-4 shadow-2xl relative flex flex-col items-center max-h-[90vh] overflow-y-auto"><button onClick={() => setTadabburImage(null)} className="absolute top-6 right-6 z-20 text-slate-300 hover:text-emerald-950 text-4xl hover:rotate-90 transition-all">✕</button><div className="w-full rounded-[2rem] overflow-hidden shadow-2xl border-4 border-white mb-8"><img src={tadabburImage} alt="Visual Tadabbur" className="w-full object-cover" /></div><p className="text-xl font-serif italic text-slate-700 text-center px-6 pb-6">"Divine imagery reflecting the metaphor of light and truth."</p></div></div>}
      {selectedWord && <div className="fixed inset-0 z-[110] bg-slate-950/80 backdrop-blur-3xl flex items-center justify-center p-4 animate-fadeIn"><div className="bg-white w-full max-w-6xl rounded-[3rem] p-8 md:p-12 shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]"><button onClick={() => { setSelectedWord(null); setRootTree(null); }} className="absolute top-6 right-6 text-slate-300 hover:text-emerald-950 text-4xl hover:rotate-90 transition-all z-20">✕</button><div className="grid grid-cols-1 lg:grid-cols-3 gap-8 flex-1 overflow-y-auto custom-scrollbar pr-4 pt-10 lg:pt-0"><div className="lg:col-span-1 space-y-8"><div className="text-center md:text-left"><span className="text-8xl font-amiri text-emerald-950 block mb-4 group-hover:scale-110 transition-transform animate-float" dir="rtl">{selectedWord}</span><h3 className="text-[10px] font-black uppercase tracking-[0.5em] text-emerald-600/40">Knowledge Archive</h3></div><div className="space-y-6"><div className="bg-emerald-50/50 p-6 rounded-[2rem] border border-emerald-100 shadow-sm"><h4 className="text-[9px] font-black uppercase tracking-widest text-emerald-800 mb-3 flex items-center gap-2"><span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span> Meaning Evolution</h4><p className="text-slate-700 text-sm leading-relaxed italic font-serif">{rootTree?.meaningEvolution || "Generating evolution map..."}</p></div><div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100"><h4 className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-3">Comparative Synthesis</h4><div className="text-sm"><MarkdownRenderer content={wordAnalysis || ""} /></div></div></div></div><div className="lg:col-span-1 space-y-8 flex flex-col"><div className="bg-emerald-950 text-white p-8 rounded-[3rem] shadow-2xl border border-emerald-800 animate-slideUp relative overflow-hidden flex-1 flex flex-col"><div className="absolute top-0 right-0 p-8 opacity-5 font-amiri text-[12rem] pointer-events-none select-none" dir="rtl">{rootTree?.root}</div><div className="relative z-10 flex-1 flex flex-col"><h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-emerald-400 mb-6">AI Root Family Tree</h4><div className="flex flex-col items-center gap-8 py-6"><div className="relative"><div className="w-24 h-24 rounded-full bg-white flex items-center justify-center shadow-[0_0_40px_rgba(255,255,255,0.2)] border-4 border-emerald-50 group cursor-default"><span className="text-4xl font-amiri text-emerald-950" dir="rtl">{rootTree?.root || "..."}</span><div className="absolute -bottom-10 left-1/2 -translate-x-1/2 whitespace-nowrap"><p className="text-[10px] font-black uppercase tracking-widest text-emerald-300">Primordial Root</p><p className="text-xs font-serif italic text-white/60">"{rootTree?.meaning}"</p></div></div><div className="absolute top-full left-1/2 w-px h-12 bg-emerald-500/30 -translate-x-1/2"></div></div><div className="grid grid-cols-2 gap-4 mt-8 w-full">{rootTree?.derivatives.map((der, i) => (<div key={i} className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10 hover:bg-white/20 transition-all cursor-default group relative"><div className="absolute -top-4 left-1/2 w-px h-4 bg-emerald-500/20 -translate-x-1/2"></div><p className="font-amiri text-xl mb-1 text-center" dir="rtl">{der.word}</p><p className="text-[7px] font-black uppercase text-emerald-400 text-center">{der.type}</p><p className="text-[9px] italic font-serif text-white/60 text-center line-clamp-2">"{der.meaning}"</p></div>))}</div></div></div></div></div><div className="lg:col-span-1 space-y-8 flex flex-col"><div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl space-y-8 flex-1 overflow-y-auto custom-scrollbar"><div className="space-y-6"><h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-emerald-800/60">Contextual Shifts</h4><div className="space-y-4">{rootTree?.contextualShifts.map((shift, i) => (<div key={i} className="p-5 rounded-2xl bg-emerald-50/30 border border-emerald-50 hover:scale-[1.02] transition-transform"><div className="flex justify-between items-center mb-2"><span className="text-[9px] font-black uppercase text-emerald-600 tracking-widest">{shift.surahName}</span></div><p className="text-[10px] font-bold text-emerald-950 mb-1">"{shift.usage}"</p><p className="text-[10px] italic text-slate-500 leading-relaxed">{shift.meaningShift}</p></div>))}</div></div><div className="space-y-6 pt-6 border-t border-slate-100"><h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-emerald-800/60">Notable Cross-References</h4><div className="space-y-4">{rootTree?.occurrences.map((occ, i) => (<div key={i} className="bg-slate-50/50 p-4 rounded-xl border border-slate-100 hover:translate-x-2 transition-transform"><p className="text-[9px] font-black text-emerald-700 mb-1">{occ.reference}</p><p className="font-amiri text-right text-lg text-emerald-950 mb-1" dir="rtl">{occ.snippet}</p><p className="text-[9px] italic text-slate-400">"{occ.context}"</p></div>))}</div></div></div></div></div></div></div>}
      {activeAudio && <AdvancedAudioPlayer key={activeAudio.src} src={activeAudio.src} title={activeAudio.title} type={activeAudio.type} onClose={() => setActiveAudio(null)} />}
      <Footer setView={setView} isAdmin={profile.isAdmin} brandLogo={brandLogo} />
    </div>
  );
};

export default App;