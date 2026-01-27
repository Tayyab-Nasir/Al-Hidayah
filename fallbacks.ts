
import { DailyContent, Hadith, ProphetStory } from './types';

export const FALLBACK_DAILY_CONTENT: DailyContent = {
  ayah: {
    text: "فَإِنَّ مَعَ الْعُسْرِ يُسْرًا",
    reference: "Ash-Sharh 94:5"
  },
  dua: {
    text: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
    source: "Al-Baqarah 201"
  },
  hadith: {
    text: "The best among you are those who have the best manners and character.",
    source: "Sahih Bukhari"
  },
  prescription: {
    title: "Morning Tranquility",
    description: "A simple routine to ground your soul in the remembrance of Allah before the day begins.",
    routine: [
      "Recite Ayat al-Kursi upon waking.",
      "Engage in 100x 'SubhanAllah' to cleanse the heart.",
      "Offer two units of Duha prayer.",
      "Read 5 verses of the Quran with deep reflection."
    ]
  }
};

export const FALLBACK_HADITHS: Hadith[] = [
  {
    id: "fb-1",
    internationalNumber: "1",
    arabic: "إنما الأعمال بالنيات",
    english: "Actions are but by intentions.",
    book: "Sahih Bukhari",
    chapter: "Start of Revelation",
    narrator: "Umar ibn al-Khattab"
  },
  {
    id: "fb-2",
    internationalNumber: "2",
    arabic: "الدين النصيحة",
    english: "The religion is sincere advice.",
    book: "Sahih Muslim",
    chapter: "Faith",
    narrator: "Tamim ad-Dari"
  }
];

export const FALLBACK_STORIES: ProphetStory[] = [
  {
    id: "fb-story-1",
    name: "Adam (AS)",
    title: "The Father of Humanity",
    summary: "The story of the first human created by Allah and the beginning of the earthly journey.",
    fullStory: "Adam (AS) was created from clay and given life by the breath of Allah. He was taught the names of all things and dwelt in Jannah until the test with the forbidden tree...",
    moralLessons: [
      "The importance of sincere repentance (Tawbah).",
      "Knowledge is the distinction of humanity.",
      "Seeking refuge from the whispers of Shaytan."
    ],
    icon: "🌍"
  },
  {
    id: "fb-story-2",
    name: "Nuh (AS)",
    title: "The Prophet of the Ark",
    summary: "A story of immense patience and faith against a disbelieving nation.",
    fullStory: "Nuh (AS) called his people to Allah for 950 years. When they refused, he was commanded to build an Ark while being mocked...",
    moralLessons: [
      "Unwavering patience in the face of adversity.",
      "Faith is the ultimate savior.",
      "Patience with family and community."
    ],
    icon: "🚢"
  }
];
