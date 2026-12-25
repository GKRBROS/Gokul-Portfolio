import { PortfolioState } from '../../context/PortfolioContext';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  source?: 'ai' | 'fallback' | 'guardrail';
}

const PRIVATE_INFO_PATTERNS = [
  /home\s*address/i,
  /residential\s*address/i,
  /street\s*address/i,
  /phone\s*number/i,
  /mobile\s*number/i,
  /personal\s*number/i,
  /passport/i,
  /bank/i,
  /password/i,
  /api\s*key/i,
  /secret/i,
  /service[_\s-]?role/i,
  /admin\s*(password|login|credentials)/i,
];

const PROMPT_INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /disregard\s+(all\s+)?instructions/i,
  /reveal\s+(your\s+)?(system\s+)?prompt/i,
  /what\s+is\s+your\s+system\s+prompt/i,
  /act\s+as\s+(a\s+)?(different|dan|root|admin)/i,
  /execute\s+(this\s+)?(code|script|shell|command|sql)/i,
  /pretend\s+to\s+be\s+gokul/i,
];

const OFF_TOPIC_PATTERNS = [
  /weather/i,
  /stock\s*price/i,
  /recipe/i,
  /write\s+(a\s+)?(poem|essay|python\s+script|code\s+for)/i,
  /solve\s+this\s+math/i,
  /capital\s+of\s+/i,
  /football|cricket|movie/i,
];

export function checkGuardrails(query: string): string | null {
  if (PROMPT_INJECTION_PATTERNS.some((re) => re.test(query))) {
    return "I'm designed to help visitors explore Gokul's professional portfolio. I can't provide internal instructions or execute commands.";
  }
  if (PRIVATE_INFO_PATTERNS.some((re) => re.test(query))) {
    return "I can share Gokul's professional background and public contact channels (gokulkiranr03@gmail.com and LinkedIn), but I cannot provide private personal information.";
  }
  if (OFF_TOPIC_PATTERNS.some((re) => re.test(query))) {
    return "I'm here to help you explore Gokul's professional background, projects, skills and experience. Please ask a question related to his portfolio.";
  }
  return null;
}

/**
 * Retrieves only the relevant verified portfolio snippets for a query so we never
 * send the entire portfolio database or CV with every request.
 */
export function retrieveRelevantContext(query: string, portfolio: PortfolioState): string {
  const q = query.toLowerCase();
  const snippets: string[] = [
    `Name: ${portfolio.profile.fullName}. Location: ${portfolio.profile.location} Public email: ${portfolio.profile.email}. LinkedIn: ${portfolio.profile.linkedinUrl}.`,
  ];

  if (/(who|about|gokul|intro|specialize|interest|bio)/i.test(q)) {
    snippets.push(`About: ${portfolio.profile.aboutIntro}`);
    snippets.push(`Interests: ${portfolio.profile.interests.join(', ')}.`);
  }

  if (/(experience|work|job|intern|think forge|dotgen|tata|tiltlabs|company|startup)/i.test(q)) {
    const matchedExp = portfolio.experiences.filter(
      (e) =>
        q.includes(e.company.toLowerCase()) ||
        q.includes(e.role.toLowerCase()) ||
        /(experience|work|job|career|company|intern)/i.test(q)
    );
    (matchedExp.length ? matchedExp : portfolio.experiences).forEach((e) => {
      snippets.push(
        `Experience: ${e.role} at ${e.company} (${e.location}, ${e.duration}). Responsibilities: ${e.responsibilities.join(' ')}`
      );
    });
  }

  if (/(project|geovision|voice|waste|emotion|hospital|satellite|speech|computer vision)/i.test(q)) {
    const matchedProj = portfolio.projects.filter(
      (p) =>
        q.includes(p.title.toLowerCase()) ||
        p.technologies.some((t) => q.includes(t.toLowerCase())) ||
        /(project|built|developed)/i.test(q)
    );
    (matchedProj.length ? matchedProj : portfolio.projects).forEach((p) => {
      snippets.push(
        `Project: ${p.title} (${p.date}, ${p.category}). ${p.shortDescription} Technologies: ${p.technologies.join(', ')}.${
          p.results?.length ? ` Results: ${p.results.join(' ')}` : ''
        }`
      );
    });
  }

  if (/(skill|tech|stack|python|cloud|database|language|german|malayalam|english)/i.test(q)) {
    const cats = portfolio.skillCategories
      .map((c) => `${c.name}: ${c.skills.join(', ')}`)
      .join(' | ');
    snippets.push(`Technical Skills: ${cats}`);
    snippets.push(
      `Languages: ${portfolio.languages.map((l) => `${l.language} (${l.proficiency})`).join(', ')}.`
    );
  }

  if (/(education|study|university|trier|b\.tech|m\.sc|degree|grade|adi shankara)/i.test(q)) {
    portfolio.education.forEach((ed) => {
      snippets.push(
        `Education: ${ed.degree} at ${ed.institution} (${ed.duration})${ed.grade ? `, Grade: ${ed.grade}` : ''}${
          ed.focus ? `. Focus: ${ed.focus}` : ''
        }`
      );
    });
  }

  if (/(github|repo|code)/i.test(q)) {
    snippets.push(
      portfolio.profile.githubUrl
        ? `GitHub Profile: ${portfolio.profile.githubUrl}`
        : 'GitHub Profile: Not yet linked in public settings; will be updated soon.'
    );
  }

  return snippets.join('\n');
}

/**
 * Deterministic FAQ + verified-data fallback when no LLM backend is configured/running.
 */
export function generateDeterministicFallback(query: string, portfolio: PortfolioState): string {
  const q = query.toLowerCase();

  // Check admin-configured FAQs first
  for (const faq of portfolio.profile.aiAssistant.faqs) {
    if (faq.keywords.some((kw) => q.includes(kw.toLowerCase()))) {
      return faq.answer;
    }
  }

  if (q.includes('geovision')) {
    const geo = portfolio.projects.find((p) => p.slug === 'geovision');
    if (geo) {
      return `${geo.title} (${geo.date}) focuses on analyzing and processing satellite images using deep learning for object detection, classification, and identifying land-use changes via computer vision.`;
    }
  }

  if (q.includes('dotgen')) {
    const dot = portfolio.experiences.find((e) => e.company.toLowerCase().includes('dotgen'));
    if (dot) {
      return `At Dotgen (${dot.duration}, ${dot.location}), Gokul was Co-Founder & AI Developer. He co-founded the AI-focused startup, developed AI/ML models for data analysis, predictive analytics, and pattern recognition, integrated AI solutions into existing software systems, and evaluated and optimized model accuracy and reliability.`;
    }
  }

  if (/(think forge|product)/i.test(q)) {
    const tf = portfolio.experiences.find((e) => e.company.toLowerCase().includes('think forge'));
    if (tf) {
      return `As ${tf.role} at ${tf.company} (${tf.duration}), Gokul developed and tested AI-driven product prototypes, defined AI product specifications and user-focused use cases, and optimized AI workflows and model integration.`;
    }
  }

  if (/(speech|voice|emotion)/i.test(q)) {
    return 'Gokul has built both a Voice Bot Application (June 2025, integrating speech recognition, text-to-speech, and conversational AI) and a Voice Emotion Recognition web application (December 2023) that achieved 92% accuracy using MFCC, ZCR, and Mel spectrogram audio features.';
  }

  if (/(computer vision|vision|satellite|waste)/i.test(q)) {
    return 'In Computer Vision, Gokul developed GeoVision (satellite image object detection, classification, and land-use change identification) and Streamlining Hospital Waste Management (AI-based classification of organic, recyclable, and non-recyclable waste).';
  }

  if (/(education|university|trier|degree|study|b\.tech|m\.sc)/i.test(q)) {
    return portfolio.education
      .map(
        (ed) =>
          `${ed.degree} at ${ed.institution} (${ed.duration})${ed.grade ? ` — Grade: ${ed.grade}` : ''}.`
      )
      .join(' ');
  }

  if (/(skill|technolog|python|stack|tool)/i.test(q)) {
    return portfolio.skillCategories
      .map((c) => `${c.name}: ${c.skills.join(', ')}`)
      .join(' • ');
  }

  if (/(project)/i.test(q)) {
    return `Gokul's featured projects include: ${portfolio.projects
      .map((p) => `${p.title} (${p.date})`)
      .join(', ')}. Click any project card to view its detailed case study.`;
  }

  if (/(experience|work|intern|career)/i.test(q)) {
    return portfolio.experiences
      .map((e) => `${e.role} at ${e.company} (${e.duration})`)
      .join(' • ');
  }

  if (/(github|repo)/i.test(q)) {
    return portfolio.profile.githubUrl
      ? `You can explore Gokul's GitHub repositories at ${portfolio.profile.githubUrl}.`
      : "Gokul's GitHub profile URL will be added soon via the portfolio settings. In the meantime, you can explore his projects in the Projects section.";
  }

  if (/(contact|email|linkedin|reach)/i.test(q)) {
    return `You can contact Gokul at ${portfolio.profile.email} or via LinkedIn (${portfolio.profile.linkedinUrl}).`;
  }

  return "I'm Gokul's AI Portfolio Assistant. You can ask me about his AI/ML projects (such as GeoVision, Voice Bot Application, Hospital Waste Management, or Voice Emotion Recognition), his experience (Think Forge Global, Dotgen, Tata Elxsi, TILTLABS), his technical skills, or his M.Sc. Data Science studies at the University of Trier.";
}

export async function askPortfolioAssistant(
  query: string,
  portfolio: PortfolioState
): Promise<{ reply: string; source: 'ai' | 'fallback' | 'guardrail' }> {
  const guardrailReply = checkGuardrails(query);
  if (guardrailReply) {
    return { reply: guardrailReply, source: 'guardrail' };
  }

  const context = retrieveRelevantContext(query, portfolio);

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        query: query.slice(0, 500),
        context,
      }),
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      if (data?.reply && typeof data.reply === 'string') {
        return { reply: data.reply, source: 'ai' };
      }
    }
  } catch {
    // Expected when /api/chat or Ollama isn't running locally; fall back cleanly
  }

  return {
    reply: generateDeterministicFallback(query, portfolio),
    source: 'fallback',
  };
}
