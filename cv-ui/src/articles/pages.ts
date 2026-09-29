import type { ComponentType } from 'react'

/**
 * Registry article id → lazily loaded page component. Kept out of registry.ts
 * so that file stays pure data for cv-chat-service's RAG tooling.
 */
export const articlePages: Record<string, () => Promise<{ default: ComponentType }>> = {
  'digital-cv': () => import('../DigitalCvCaseStudy.tsx'),
  'career-ops': () => import('../CareerOpsCaseStudy.tsx'),
}
