/** RAG source badges: what a source is called, and what clicking it does. Shared by the chat shells. */
import type { RagSource } from '../types';
import { getSectionLabels, getPageTitles } from '../articles/registry';

/** The homepage's sections, as the RAG chunks anchor them (cv-chat-service/scripts/export-chunks.ts) */
const HOME_SECTIONS: Record<string, string> = {
  experience: 'Experience', projects: 'Projects', education: 'Education', tech: 'Skills', contact: 'Contact',
};

/** "Article · Section", from the registry's titles and section labels. */
export function sourceLabel(source: RagSource): string {
  const targetPath = source.page_path;
  const anchorId = source.section_anchor.replace(/^#/, '');
  if (targetPath === '/') return HOME_SECTIONS[anchorId] ? `Taher's CV · ${HOME_SECTIONS[anchorId]}` : "Taher's CV";
  const sectionName = (getSectionLabels()[targetPath] || {})[anchorId] || '';
  const articleName = getPageTitles()[targetPath]
    || source.article_id.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  return sectionName ? `${articleName} · ${sectionName}` : articleName;
}

/** On the source's own page, scroll to the section and flash it; otherwise navigate there.
 *  `onLeave` runs before navigating away (the panel closes itself on phones). */
export function goToSource(
  source: RagSource,
  { pathname, navigate, onLeave }: { pathname: string; navigate: (to: string) => void; onLeave?: () => void },
) {
  const targetPath = source.page_path;
  if (pathname === targetPath && source.section_anchor) {
    const el = document.querySelector(source.section_anchor);
    if (el instanceof HTMLElement) {
      el.scrollIntoView({ behavior: 'instant' });
      el.classList.remove('hash-highlight');
      void el.offsetWidth;
      el.classList.add('hash-highlight');
      el.addEventListener('animationend', () => el.classList.remove('hash-highlight'), { once: true });
    }
  } else if (targetPath) {
    onLeave?.();
    navigate(targetPath + (source.section_anchor || ''));
  }
}
