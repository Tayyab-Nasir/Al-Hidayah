
export interface Surah {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
}

export interface Ayah {
  number: number;
  text: string;
  numberInSurah: number;
  juz: number;
  manzil: number;
  page: number;
  ruku: number;
  hizbQuarter: number;
  sajda: boolean;
  audio?: string;
  translation?: string;
  secondaryTranslation?: string;
  pickthall?: string;
  yusufAli?: string;
  analysis?: string; // AI generated morphology/grammar
}

export interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  metadata?: any;
}

export interface UserActivity {
  type: 'read' | 'listen' | 'tafsir' | 'hadith' | 'story' | 'hifz' | 'tajwid' | 'search' | 'vision' | 'visualize' | 'quiz' | 'root_explore';
  surahNumber?: number;
  ayahNumber?: number;
  title?: string;
  timestamp: number;
}

export interface HifzProgress {
  surahNumber: number;
  memorizedAyahs: number[];
  lastReview: number;
  interval: number; // SRS interval
  targetDate?: number;
}

export interface UserProfile {
  name: string;
  imageUrl?: string;
  dob?: string;
  joinDate: number;
  activities: UserActivity[];
  hifz: HifzProgress[];
  favorites: { surah: number; ayah: number }[];
  appLanguage: string;
  isDyslexicMode: boolean;
  learningLevel: 'beginner' | 'student' | 'scholar';
  preferredStudyMode: string;
  preferredRecitator: string;
  preferredTranslation: string;
  isAdmin?: boolean;
  role?: 'seeker' | 'admin';
}

export interface DailyContent {
  ayah: { text: string; reference: string };
  dua: { text: string; source: string };
  hadith: { text: string; source: string };
  prescription?: {
    title: string;
    description: string;
    routine: string[];
  };
}

export interface Hadith {
  id: string;
  internationalNumber: string;
  arabic: string;
  english: string;
  book: string;
  chapter: string;
  narrator: string;
}

export interface ProphetStory {
  id: string;
  name: string;
  title: string;
  summary: string;
  fullStory: string;
  moralLessons: string[];
  icon: string;
}

export interface HifzScheduleItem {
  surahName: string;
  surahNumber: number;
  ayahRange: string;
  priority: 'high' | 'medium' | 'low';
  reason: string;
}

export interface RootTreeData {
  root: string;
  meaning: string;
  meaningEvolution: string;
  derivatives: {
    word: string;
    type: string; // e.g., Noun, Verb Form II
    meaning: string;
    ayahReference: string;
  }[];
  occurrences: { reference: string; snippet: string; context: string }[];
  contextualShifts: {
    surahName: string;
    usage: string;
    meaningShift: string;
  }[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface AnalyticStats {
  totalUsers: number;
  totalAyahsMemorized: number;
  totalInquiries: number;
  activeLast24h: number;
  popularSurahs: { name: string; views: number }[];
  aiQuotaUsage: number;
}
