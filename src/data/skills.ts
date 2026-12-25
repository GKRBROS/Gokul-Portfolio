import { SkillCategory, LanguageSkill } from '../types/portfolio';

export const defaultSkillCategories: SkillCategory[] = [
  {
    id: 'cat-languages',
    name: 'Programming Languages',
    icon: 'Code2',
    skills: ['Python', 'C'],
    sortOrder: 1,
  },
  {
    id: 'cat-ai-ml',
    name: 'AI & Machine Learning',
    icon: 'BrainCircuit',
    skills: [
      'Machine Learning',
      'Deep Learning',
      'AI Model Development',
      'Neural Networks',
      'Computer Vision',
      'Pattern Recognition',
    ],
    sortOrder: 2,
  },
  {
    id: 'cat-data',
    name: 'Data Analysis',
    icon: 'BarChart3',
    skills: ['Power BI', 'Data Processing', 'Data Visualization', 'Data Cleansing'],
    sortOrder: 3,
  },
  {
    id: 'cat-web',
    name: 'Web Development & UI/UX',
    icon: 'Globe',
    skills: ['HTML5', 'CSS3', 'JavaScript', 'Bootstrap', 'Next.js', 'REST APIs', 'Figma'],
    sortOrder: 4,
  },
  {
    id: 'cat-cloud',
    name: 'Cloud & DevOps',
    icon: 'Cloud',
    skills: ['AWS', 'Google Cloud', 'Docker', 'GitHub', 'GitLab', 'CI/CD'],
    sortOrder: 5,
  },
  {
    id: 'cat-db',
    name: 'Databases',
    icon: 'Database',
    skills: ['SQL', 'Supabase', 'MongoDB'],
    sortOrder: 6,
  },
  {
    id: 'cat-additional',
    name: 'Additional Skills',
    icon: 'Cpu',
    skills: [
      'MATLAB/Simulink',
      'Speech Recognition',
      'Text-to-Speech',
      'Audio Feature Extraction',
      'Model Validation',
      'MS Office',
      'Google Workspace',
    ],
    sortOrder: 7,
  },
];

export const defaultLanguages: LanguageSkill[] = [
  { id: 'lang-ml', language: 'Malayalam', proficiency: 'Mother Tongue' },
  { id: 'lang-en', language: 'English', proficiency: 'Native Proficiency' },
  { id: 'lang-de', language: 'German', proficiency: 'B2' },
];
