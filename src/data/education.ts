import { EducationItem } from '../types/portfolio';

export const defaultEducation: EducationItem[] = [
  {
    id: 'edu-trier',
    institution: 'University of Trier',
    degree: 'M.Sc. Data Science',
    location: 'Trier, Germany',
    duration: 'Since October 2026',
    focus: 'Graduate studies in Data Science, statistical modeling, machine learning, and scalable data systems.',
    sortOrder: 1,
    published: true,
  },
  {
    id: 'edu-asiet',
    institution: 'Adi Shankara Institute of Engineering and Technology, India',
    degree: 'B.Tech Computer Science and Engineering (Artificial Intelligence)',
    location: 'Kerala, India',
    duration: 'November 2021 – June 2025',
    grade: '1.8',
    focus:
      'Comparative analysis of AI and machine learning models for classifying organic and inorganic hospital waste.',
    projectTitle: 'AI-Based Hospital Waste Management',
    projectDescription:
      'Development of an intelligent classification system using machine learning to identify organic, recyclable and non-recyclable inorganic waste.',
    sortOrder: 2,
    published: true,
  },
];
