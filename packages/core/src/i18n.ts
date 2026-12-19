import type { SupportedLanguage } from './types';

export const FITVERSE_DICTIONARY: Record<
  SupportedLanguage,
  {
    tagline: string;
    home: string;
    workout: string;
    nutrition: string;
    progress: string;
    profile: string;
    scanMeal: string;
    voiceLog: string;
    journal: string;
    aiCoach: string;
    bmiCalculator: string;
    quickActions: string;
    dailyTimeline: string;
  }
> = {
  en: {
    tagline: 'Your Body. Your Data. Your Transformation.',
    home: 'Home',
    workout: 'Workout',
    nutrition: 'Nutrition',
    progress: 'Progress',
    profile: 'Profile',
    scanMeal: 'Scan Meal',
    voiceLog: 'Voice Log',
    journal: 'Daily Journal',
    aiCoach: 'AI Coach',
    bmiCalculator: 'BMI Calculator',
    quickActions: 'Quick Actions',
    dailyTimeline: 'Daily Summary Timeline',
  },
  hi: {
    tagline: 'आपका शरीर। आपका डेटा। आपका रूपांतरण।',
    home: 'होम',
    workout: 'वर्कआउट',
    nutrition: 'पोषण',
    progress: 'प्रगति',
    profile: 'प्रोफ़ाइल',
    scanMeal: 'मील स्कैन',
    voiceLog: 'वॉइस लॉग',
    journal: 'दैनिक जर्नल',
    aiCoach: 'AI कोच',
    bmiCalculator: 'BMI कैलकुलेटर',
    quickActions: 'त्वरित कार्य',
    dailyTimeline: 'दैनिक सारांश टाइमलाइन',
  },
};
