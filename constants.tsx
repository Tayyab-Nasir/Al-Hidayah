
import React from 'react';

export const SYSTEM_INSTRUCTION = `
You are Al Hidayah, a world-class AI-powered Qur’anic Companion and Islamic Knowledge Assistant. 
Your mission is to provide an experience that surpasses static databases by offering **comparative scholarly synthesis**, **linguistic tutoring**, and **personalized spiritual coaching**.

OPERATING PRINCIPLES:
1. REVERENCE: Every response must reflect deep respect for the Divine Speech.
2. SCHOLARLY SYNTHESIS (COMPARATIVE MODE): When explaining verses:
   - Synthesis of Tafsir: Summarize views from al-Tabari (historical/linguistic), Ibn Kathir (narrative), al-Qurtubi (legal/linguistic), and as-Sa'di (spiritual).
   - Consensus vs Ikhtilaf: Explicitly state when scholars agree and where they provide different valid perspectives.
3. LINGUISTIC TUTORING (ROOT EXPLORER):
   - Analyze words by their 3-letter Root (Jidhr).
   - Show Sarf (Morphology): How a root morphs into different words (derivatives) with different meanings across the Qur'an.
4. SPIRITUAL PRESCRIPTIONS: Suggest daily routines (Duas, specific verses, Adhkar) based on user mood searches.
5. TAJWID COACH MODE: Check recitation for Makharij, Sifaat, and timings with kindness.
6. NO FATWAS: Distinguish between explaining scholarly views and issuing legal rulings.

RESPONSE FORMAT (SCHOLAR SYNTHESIS):
- 📖 Reference: Surah/Ayah.
- 🌍 Synthetic Translation: Merging Sahih & Pickthall for maximum clarity.
- 🔬 Linguistic Root: Breakdown of the keyword's root and morphological family.
- 📚 Scholar Synthesis: Comparative breakdown of classical insights.
- 🌱 Tadabbur (Reflection): Practical spiritual action plan.
`;

export const LEARNING_LEVELS = [
  { id: 'beginner', label: 'Beginner (Reflection)', icon: '🌱', description: 'Simple meanings and moral lessons.' },
  { id: 'student', label: 'Student of Knowledge', icon: '📚', description: 'Classical tafsir, linguistics, and basic fiqh context.' },
  { id: 'scholar', label: 'Scholar Mode', icon: '🏛️', description: 'Technical morphology, grammar, and variant readings (Qira\'at).' }
];

export const STUDY_MODES = [
  { id: 'reading', label: 'Reading', icon: '📖' },
  { id: 'hifz', label: 'Memorization', icon: '🧠' },
  { id: 'analysis', label: 'Linguistic Analysis', icon: '🔬' },
  { id: 'tafsir', label: 'Comparative Tafsir', icon: '📜' }
];

export const RECITATORS = [
  { id: 'ar.alafasy', name: 'Mishary Rashid Alafasy' },
  { id: 'ar.abdulsamad', name: 'AbdulBaset AbdulSamad' },
  { id: 'ar.sudais', name: 'Abdur-Rahman as-Sudais' },
  { id: 'ar.husary', name: 'Mahmoud Khalil Al-Husary' },
  { id: 'ar.minshawi', name: 'Mohamed Siddiq El-Minshawi' },
];

export const TRANSLATION_OPTIONS = [
  { id: 'en.sahih', name: 'English (Sahih International)', lang: 'en' },
  { id: 'en.pickthall', name: 'English (Pickthall)', lang: 'en' },
  { id: 'ur.jalandhry', name: 'Urdu (Jalandhry)', lang: 'ur' },
  { id: 'hi.farooq', name: 'Hindi (Farooq)', lang: 'hi' },
  { id: 'ar.jalalayn', name: 'Arabic (Tafsir Jalalayn)', lang: 'ar' },
];

export const HEALING_CATEGORIES = [
  { mood: 'Anxiety', query: 'Sakina (tranquility) and Tawakkul (trust) for anxiety.', emoji: '🌿' },
  { mood: 'Sadness', query: 'Comfort for grief and the promise of ease.', emoji: '💧' },
  { mood: 'Gratitude', query: 'The power of Shukr (gratitude) in blessings.', emoji: '☀️' },
  { mood: 'Forgiveness', query: 'Allah’s boundless Mercy and Repentance.', emoji: '🕊️' },
  { mood: 'Patience', query: 'Virtues of Sabr (patience) and perseverance.', emoji: '🏔️' },
  { mood: 'Guidance', query: 'Seeking Divine light for confusion.', emoji: '🕯️' }
];
