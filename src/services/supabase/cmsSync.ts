import {
  CertificationItem,
  EducationItem,
  ExperienceItem,
  ProjectItem,
  SkillCategory,
} from '../../types/portfolio';

export function expFromDb(row: Record<string, unknown>): ExperienceItem {
  return {
    id: String(row.id),
    company: String(row.company || ''),
    companyLogoUrl: (row.company_logo_url as string) || undefined,
    role: String(row.role || ''),
    location: String(row.location || ''),
    duration: String(row.duration || ''),
    description: (row.description as string) || undefined,
    responsibilities: Array.isArray(row.responsibilities) ? row.responsibilities : [],
    achievements: Array.isArray(row.achievements) ? row.achievements : [],
    technologies: Array.isArray(row.technologies) ? row.technologies : [],
    sortOrder: Number(row.sort_order ?? 0),
    published: Boolean(row.published ?? true),
  };
}

export function expToDb(item: ExperienceItem): Record<string, unknown> {
  return {
    id: item.id,
    company: item.company,
    company_logo_url: item.companyLogoUrl || null,
    role: item.role,
    location: item.location,
    duration: item.duration,
    description: item.description || null,
    responsibilities: item.responsibilities || [],
    achievements: item.achievements || [],
    technologies: item.technologies || [],
    sort_order: item.sortOrder,
    published: item.published,
    updated_at: new Date().toISOString(),
  };
}

export function projectFromDb(row: Record<string, unknown>): ProjectItem {
  return {
    id: String(row.id),
    slug: String(row.slug || ''),
    title: String(row.title || ''),
    date: String(row.date || ''),
    category: String(row.category || ''),
    shortDescription: String(row.short_description || ''),
    thumbnailUrl: (row.thumbnail_url as string) || undefined,
    technologies: Array.isArray(row.technologies) ? row.technologies : [],
    featured: Boolean(row.featured ?? false),
    published: Boolean(row.published ?? false),
    sortOrder: Number(row.sort_order ?? 0),
    githubUrl: (row.github_url as string) || undefined,
    liveDemoUrl: (row.live_demo_url as string) || undefined,
    videoUrl: (row.video_url as string) || undefined,
    overview: (row.overview as string) || undefined,
    problemStatement: (row.problem_statement as string) || undefined,
    motivation: (row.motivation as string) || undefined,
    objectives: Array.isArray(row.objectives) ? row.objectives : [],
    systemArchitecture: (row.system_architecture as string) || undefined,
    workflow: Array.isArray(row.workflow) ? row.workflow : [],
    dataCollection: (row.data_collection as string) || undefined,
    dataPreprocessing: (row.data_preprocessing as string) || undefined,
    modelDevelopment: (row.model_development as string) || undefined,
    modelImplementation: (row.model_implementation as string) || undefined,
    trainingProcess: (row.training_process as string) || undefined,
    validation: (row.validation as string) || undefined,
    evaluation: (row.evaluation as string) || undefined,
    results: Array.isArray(row.results) ? row.results : [],
    challenges: Array.isArray(row.challenges) ? row.challenges : [],
    solutions: Array.isArray(row.solutions) ? row.solutions : [],
    futureImprovements: Array.isArray(row.future_improvements) ? row.future_improvements : [],
    screenshots: Array.isArray(row.screenshots) ? row.screenshots : [],
    architectureDiagrams: Array.isArray(row.architecture_diagrams) ? row.architecture_diagrams : [],
  };
}

export function projectToDb(item: ProjectItem): Record<string, unknown> {
  return {
    id: item.id,
    slug: item.slug,
    title: item.title,
    date: item.date,
    category: item.category,
    short_description: item.shortDescription,
    thumbnail_url: item.thumbnailUrl || null,
    technologies: item.technologies || [],
    featured: item.featured,
    published: item.published,
    sort_order: item.sortOrder,
    github_url: item.githubUrl || null,
    live_demo_url: item.liveDemoUrl || null,
    video_url: item.videoUrl || null,
    overview: item.overview || null,
    problem_statement: item.problemStatement || null,
    motivation: item.motivation || null,
    objectives: item.objectives || [],
    system_architecture: item.systemArchitecture || null,
    workflow: item.workflow || [],
    data_collection: item.dataCollection || null,
    data_preprocessing: item.dataPreprocessing || null,
    model_development: item.modelDevelopment || null,
    model_implementation: item.modelImplementation || null,
    training_process: item.trainingProcess || null,
    validation: item.validation || null,
    evaluation: item.evaluation || null,
    results: item.results || [],
    challenges: item.challenges || [],
    solutions: item.solutions || [],
    future_improvements: item.futureImprovements || [],
    screenshots: item.screenshots || [],
    architecture_diagrams: item.architectureDiagrams || [],
    updated_at: new Date().toISOString(),
  };
}

export function skillFromDb(row: Record<string, unknown>): SkillCategory {
  return {
    id: String(row.id),
    name: String(row.name || ''),
    icon: String(row.icon || 'Code2'),
    description: (row.description as string) || undefined,
    skills: Array.isArray(row.skills) ? row.skills : [],
    sortOrder: Number(row.sort_order ?? 0),
  };
}

export function skillToDb(item: SkillCategory): Record<string, unknown> {
  return {
    id: item.id,
    name: item.name,
    icon: item.icon,
    description: item.description || null,
    skills: item.skills || [],
    sort_order: item.sortOrder,
  };
}

export function eduFromDb(row: Record<string, unknown>): EducationItem {
  return {
    id: String(row.id),
    institution: String(row.institution || ''),
    degree: String(row.degree || ''),
    fieldOfStudy: (row.field_of_study as string) || undefined,
    location: String(row.location || ''),
    duration: String(row.duration || ''),
    grade: (row.grade as string) || undefined,
    focus: (row.focus as string) || undefined,
    projectTitle: (row.project_title as string) || undefined,
    projectDescription: (row.project_description as string) || undefined,
    achievements: Array.isArray(row.achievements) ? row.achievements : [],
    sortOrder: Number(row.sort_order ?? 0),
    published: Boolean(row.published ?? true),
  };
}

export function eduToDb(item: EducationItem): Record<string, unknown> {
  return {
    id: item.id,
    institution: item.institution,
    degree: item.degree,
    field_of_study: item.fieldOfStudy || null,
    location: item.location,
    duration: item.duration,
    grade: item.grade || null,
    focus: item.focus || null,
    project_title: item.projectTitle || null,
    project_description: item.projectDescription || null,
    achievements: item.achievements || [],
    sort_order: item.sortOrder,
    published: item.published,
  };
}

export function certFromDb(row: Record<string, unknown>): CertificationItem {
  return {
    id: String(row.id),
    title: String(row.title || ''),
    issuer: String(row.issuer || ''),
    date: String(row.date || ''),
    description: (row.description as string) || undefined,
    credentialUrl: (row.credential_url as string) || undefined,
    imageUrl: (row.image_url as string) || undefined,
    sortOrder: Number(row.sort_order ?? 0),
    published: Boolean(row.published ?? true),
  };
}

export function certToDb(item: CertificationItem): Record<string, unknown> {
  return {
    id: item.id,
    title: item.title,
    issuer: item.issuer,
    date: item.date,
    description: item.description || null,
    credential_url: item.credentialUrl || null,
    image_url: item.imageUrl || null,
    sort_order: item.sortOrder,
    published: item.published,
  };
}
