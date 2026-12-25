import { ProjectItem } from '../types/portfolio';

export const defaultProjects: ProjectItem[] = [
  {
    id: 'proj-voice-bot',
    slug: 'voice-bot-application',
    title: 'Voice Bot Application',
    date: 'June 2025',
    category: 'Conversational AI & Speech',
    shortDescription:
      'Developed a voice-based chatbot application integrating speech recognition, text-to-speech, and AI-powered conversational features.',
    technologies: ['Speech Recognition', 'Text-to-Speech', 'Conversational AI', 'Python'],
    featured: true,
    published: true,
    sortOrder: 1,
    overview:
      'A voice-based chatbot application designed to enable natural spoken interactions by combining speech recognition, AI-powered conversational logic, and text-to-speech synthesis.',
    objectives: [
      'Capture and transcribe user speech reliably.',
      'Generate context-aware conversational responses using AI.',
      'Synthesize natural-sounding spoken responses via text-to-speech.',
    ],
    workflow: [
      'Audio input capture and speech-to-text transcription.',
      'Conversational AI processing and response generation.',
      'Text-to-speech synthesis for spoken output delivery.',
    ],
  },
  {
    id: 'proj-geovision',
    slug: 'geovision',
    title: 'GeoVision',
    date: 'January 2025',
    category: 'Computer Vision & Remote Sensing',
    shortDescription:
      'Analyzed and processed satellite imagery using deep learning for object detection, classification, and land-use change identification.',
    technologies: ['Deep Learning', 'Computer Vision', 'Object Detection', 'Satellite Imagery'],
    featured: true,
    published: true,
    sortOrder: 2,
    overview:
      'GeoVision is a computer vision project focused on analyzing and processing satellite images to detect objects, classify land cover, and identify land-use changes over time.',
    objectives: [
      'Preprocess and analyze satellite imagery for downstream vision tasks.',
      'Implement deep learning-based object detection and classification.',
      'Identify and track land-use changes using computer vision techniques.',
    ],
    workflow: [
      'Satellite image ingestion and preprocessing.',
      'Deep learning object detection and classification inference.',
      'Land-use change comparison and analysis.',
    ],
  },
  {
    id: 'proj-hospital-waste',
    slug: 'streamlining-hospital-waste-management',
    title: 'Streamlining Hospital Waste Management',
    date: 'November 2024',
    category: 'AI & Sustainability',
    shortDescription:
      'Developed an AI-based waste classification system to distinguish organic vs. inorganic and recyclable vs. non-recyclable hospital waste.',
    technologies: ['Machine Learning', 'AI Classification', 'Computer Vision', 'Python'],
    featured: true,
    published: true,
    sortOrder: 3,
    overview:
      'An AI-based hospital waste classification system developed as part of undergraduate research to automate sorting between organic, recyclable inorganic, and non-recyclable inorganic waste.',
    problemStatement:
      'Manual segregation of hospital waste is error-prone and hazardous, requiring reliable automated classification to separate organic, recyclable, and non-recyclable materials.',
    objectives: [
      'Detect and separate organic and inorganic hospital waste.',
      'Identify recyclable versus non-recyclable waste categories.',
      'Perform comparative analysis of AI and machine learning models for waste classification.',
    ],
  },
  {
    id: 'proj-voice-emotion',
    slug: 'voice-emotion-recognition',
    title: 'Voice Emotion Recognition',
    date: 'December 2023',
    category: 'Speech & Audio ML',
    shortDescription:
      'Web application for speech emotion recognition achieving 92% accuracy using MFCC, ZCR, and Mel spectrogram audio feature extraction.',
    technologies: ['Python', 'MFCC', 'ZCR', 'Mel Spectrograms', 'Web Application', 'Machine Learning'],
    featured: true,
    published: true,
    sortOrder: 4,
    overview:
      'A web application for recognizing human emotions from speech audio signals, built around acoustic feature extraction and machine learning classification.',
    dataPreprocessing:
      'Extracted acoustic features from speech signals using Mel-Frequency Cepstral Coefficients (MFCC), Zero-Crossing Rate (ZCR), and Mel spectrograms.',
    results: [
      'Achieved 92% emotion recognition accuracy across evaluated speech samples.',
      'Deployed as an interactive web application for speech emotion inference.',
    ],
  },
];
