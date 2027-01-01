import { ProfileData } from '../types/portfolio';

export const defaultProfile: ProfileData = {
  brandName: 'Gokul Kiran',
  logoText: 'GK',
  faviconUrl: '',
  announcementBanner: '',
  copyrightText: '© 2026 Gokul Kiran Radhakrishnan. All rights reserved.',
  footerText: '',
  navItems: [
    { id: 'home', label: 'Home', href: '#home', visible: true },
    { id: 'about', label: 'About', href: '#about', visible: true },
    { id: 'experience', label: 'Experience', href: '#experience', visible: true },
    { id: 'projects', label: 'Projects', href: '#projects', visible: true },
    { id: 'skills', label: 'Skills', href: '#skills', visible: true },
    { id: 'education', label: 'Education', href: '#education', visible: true },
    { id: 'certifications', label: 'Certifications', href: '#certifications', visible: true },
    { id: 'github', label: 'GitHub', href: '#github', visible: true },
    { id: 'arcade', label: 'Arcade', href: '#arcade', visible: true },
    { id: 'contact', label: 'Contact', href: '#contact', visible: true },
  ],
  sectionOrder: [
    'hero',
    'about',
    'experience',
    'projects',
    'skills',
    'education',
    'certifications',
    'github',
    'arcade',
    'contact',
  ],
  hiddenSections: [],

  fullName: 'GOKUL KIRAN RADHAKRISHNAN',
  shortName: 'Gokul Kiran',
  headline: 'Building Intelligent Solutions Through AI, Machine Learning & Software Engineering.',
  headlineLines: [
    'Building Intelligent',
    'Solutions Through AI,',
    'ML & Engineering.',
  ],
  subheadline:
    "AI/ML Developer and Data Science Master's student at the University of Trier, interested in building intelligent applications, machine learning systems and AI-powered products.",
  roles: [
    'AI/ML Developer',
    'AI Product Developer',
    'Data Science Student',
    'Software Developer',
  ],
  location: 'Currently based in Germany, originally from India.',
  avatarUrl: '/images/gokul-profile-cutout.png',
  avatarScale: 1,
  avatarOffsetX: 0,
  avatarOffsetY: 0,
  primaryCtaLabel: 'Explore My Work',
  primaryCtaUrl: '#projects',
  resumeButtonText: 'Download Resume',

  email: 'gokulkiranr03@gmail.com',
  linkedinUrl: 'https://www.linkedin.com/in/gokulkiranr',
  githubUrl: '',
  githubUsername: '',
  socialLinks: [],
  availabilityMessage:
    'Open to AI/ML engineering roles, Data Science collaborations, and intelligent product development.',
  contactFormEnabled: true,

  aboutHeading: 'Combining AI Research with Product Engineering',
  aboutIntro:
    'I am a Computer Science and Engineering graduate specializing in Artificial Intelligence, with hands-on experience in AI product development, startup development, machine learning, computer vision, speech applications, and software engineering. Currently pursuing an M.Sc. in Data Science at the University of Trier, Germany, I focus on bridging machine learning research with reliable, user-centered software products.',
  aboutSummary:
    'I build intelligent applications and AI-powered products by combining machine learning, artificial intelligence, data science and software engineering.',
  aboutStats: [
    { id: 'stat-1', label: 'B.Tech Grade (AI)', value: '1.8' },
    { id: 'stat-2', label: 'Speech Emotion Accuracy', value: '92%' },
    { id: 'stat-3', label: 'Dev Automation Gain', value: '15%' },
  ],
  aboutSections: [
    {
      id: 'product-engineering',
      title: 'AI Product & Startup Engineering',
      content:
        'From co-founding an AI-focused startup (Dotgen) to developing AI product prototypes at Think Forge Global, I translate ambiguous real-world problems into structured AI specifications, ML workflows, and production-ready prototypes.',
    },
    {
      id: 'research-to-app',
      title: 'Applied ML, Vision & Speech',
      content:
        'My technical work spans satellite image analysis and land-use classification (GeoVision), hospital waste classification, and speech emotion recognition (92% accuracy using MFCC, ZCR, and Mel spectrograms), alongside conversational voice-bot systems.',
    },
  ],
  interests: [
    'Artificial Intelligence',
    'Machine Learning',
    'Deep Learning',
    'Computer Vision',
    'Data Science',
    'AI-powered Applications',
    'Intelligent Product Development',
    'Software Engineering',
  ],
  resumeUrl: '/resume/Gokul_Kiran_Radhakrishnan_Resume.pdf',
  resumeFileName: 'Gokul_Kiran_Radhakrishnan_Resume.pdf',
  resumeUrlDe: '/resume/Gokul_Kiran_Radhakrishnan_Lebenslauf.pdf',
  resumeFileNameDe: 'Gokul_Kiran_Radhakrishnan_Lebenslauf.pdf',

  appearanceDefaults: {
    theme: 'dark',
    background: 'minimal',
    effectsEnabled: true,
    animationsEnabled: true,
    threeDEnabled: true,
  },

  heroModel: {
    modelUrl: '/models/eva-robot.glb',
    scale: 1,
    positionX: 0,
    positionY: 0,
    positionZ: 0,
    rotationY: 0,
    cameraDistance: 4.0,
    idleAnimation: true,
    pointerInteraction: true,
  },

  seo: {
    title: 'Gokul Kiran Radhakrishnan — AI/ML & Data Science Portfolio',
    description:
      "Explore the portfolio of Gokul Kiran Radhakrishnan, an AI/ML Developer and Data Science master's student based in Germany, showcasing machine learning, computer vision, AI applications and software development projects.",
    keywords:
      'Gokul Kiran Radhakrishnan, AI Developer, ML Engineer, Data Science, University of Trier, Computer Vision, Deep Learning, Portfolio',
    ogTitle: 'Gokul Kiran Radhakrishnan — AI/ML & Data Science Portfolio',
    ogDescription:
      'Building intelligent applications and AI-powered products by combining machine learning, artificial intelligence, data science and software engineering.',
    ogImage: 'https://www.gokulkiran.site/images/gokul-profile-cutout.png',
    canonicalUrl: 'https://www.gokulkiran.site/',
    gtmContainerId: 'GTM-5P2LL5J9',
    ga4MeasurementId: import.meta.env.VITE_GA4_MEASUREMENT_ID || '',
  },
  aiAssistant: {
    enabled: true,
    welcomeMessage:
      "Hi! I'm Gokul's AI Portfolio Assistant. Ask me about his AI/ML projects, technical skills, professional experience or educational background.",
    faqs: [
      {
        id: 'faq-who',
        question: 'Who is Gokul Kiran Radhakrishnan?',
        answer:
          "Gokul Kiran Radhakrishnan is an AI/ML Developer, AI Product Developer, and M.Sc. Data Science student at the University of Trier, Germany (originally from India). He holds a B.Tech in Computer Science and Engineering (Artificial Intelligence) and builds intelligent applications combining ML, data science, and software engineering.",
        keywords: ['who', 'gokul', 'about', 'background', 'profile', 'based', 'germany', 'india'],
      },
      {
        id: 'faq-specialize',
        question: 'What does he specialize in?',
        answer:
          'He specializes in Artificial Intelligence, Machine Learning, Deep Learning, Computer Vision, Speech Recognition / Audio Feature Extraction, Data Analysis, and AI Product Development.',
        keywords: ['specialize', 'focus', 'expertise', 'interests', 'domain'],
      },
      {
        id: 'faq-contact',
        question: 'How can I contact him professionally?',
        answer:
          'You can reach Gokul professionally via email at gokulkiranr03@gmail.com or connect on LinkedIn at https://www.linkedin.com/in/gokulkiranr.',
        keywords: ['contact', 'email', 'linkedin', 'reach', 'hire', 'message'],
      },
    ],
  },
  arcade: {
    enabled: true,
    multiplayerEnabled: true,
    games: {
      tictactoe: true,
      connect4: true,
    },
    defaultDifficulty: 'medium',
    gokulDisplayName: 'Gokul Kiran',
    gokulAvailability: 'offline',
  },
  footerConfig: {
    headline: "Have an interesting idea? Let's build something intelligent.",
    description:
      "I'm always interested in meaningful conversations, challenging projects and opportunities to build useful technology.",
    ctaLabel: "LET'S TALK",
    ctaUrl: '#contact',
    availabilityText: 'Available for interesting collaborations',
    showAvailability: true,
    showNavigation: true,
    showCopyright: true,
    surfaceStyle: 'default',
    creditText: '',
  },
};
