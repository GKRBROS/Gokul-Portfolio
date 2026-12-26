import { HomepageSectionId, NavItemConfig } from '../types/portfolio';

export const CORE_SECTION_IDS = [
  'home',
  'about',
  'experience',
  'projects',
  'skills',
  'education',
  'arcade',
  'contact',
] as const;

export type CoreSectionId = (typeof CORE_SECTION_IDS)[number];

export const CORE_NAV_ID_SET = new Set<string>(CORE_SECTION_IDS);

export const DEFAULT_CORE_NAV_ITEMS: NavItemConfig[] = [
  { id: 'home', label: 'Home', href: '#home', visible: true },
  { id: 'about', label: 'About', href: '#about', visible: true },
  { id: 'experience', label: 'Experience', href: '#experience', visible: true },
  { id: 'projects', label: 'Projects', href: '#projects', visible: true },
  { id: 'skills', label: 'Skills', href: '#skills', visible: true },
  { id: 'education', label: 'Education', href: '#education', visible: true },
  { id: 'arcade', label: 'Arcade', href: '#arcade', visible: true },
  { id: 'contact', label: 'Contact', href: '#contact', visible: true },
];

/**
 * Maps a DOM section ID (used in URL hashes and navbar hrefs) to its
 * HomepageSectionId key in ProfileData.sectionOrder / hiddenSections.
 */
export function toHomepageSectionId(domId: string): HomepageSectionId {
  return (domId === 'home' ? 'hero' : domId) as HomepageSectionId;
}

/**
 * Maps a HomepageSectionId to the DOM element id rendered on the page.
 */
export function toDomSectionId(sectionId: HomepageSectionId): string {
  return sectionId === 'hero' ? 'home' : sectionId;
}
