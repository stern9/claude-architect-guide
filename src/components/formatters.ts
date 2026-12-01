import {
  DOMAINS,
  SCENARIOS,
  type Citation,
  type DomainId,
  type DomainMeta,
  type DriftStatus,
  type ScenarioId,
  type ScenarioMeta,
} from '../types/content';
import type { ReadinessStatus } from '../engine/readiness';

export function getDomainMeta(domainId: DomainId): DomainMeta {
  return DOMAINS.find((d) => d.id === domainId) ?? DOMAINS[0];
}

export function getScenarioMeta(scenarioId: ScenarioId): ScenarioMeta {
  return SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];
}

export function formatTimer(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatPace(ms: number): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function formatNextInterval(now: Date, dueIso: string): string {
  const diffMs = Math.max(0, Date.parse(dueIso) - now.getTime());
  const minutes = Math.round(diffMs / 60_000);
  if (minutes <= 1) return '1m';
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d`;
  const months = Math.round(days / 30);
  return `${months}mo`;
}

export function getCitationHref(citation: Citation): string {
  if (citation.anchor.startsWith('#') && !citation.url.includes('#')) {
    return `${citation.url}${citation.anchor}`;
  }
  return citation.url;
}

export function getAuthorityMeta(authority: Citation['authority']): {
  label: string;
  textClass: string;
} {
  switch (authority) {
    case 'exam-guide-v1.1':
      return {
        label: 'Exam Guide v1.1',
        textClass: 'text-accent',
      };
    case 'live-docs':
      return {
        label: 'Live Docs',
        textClass: 'text-secondary',
      };
    case 'anthropic-research':
      return {
        label: 'Anthropic Research',
        textClass: 'text-success',
      };
  }
}

export function getDriftBadgeMeta(status: DriftStatus): {
  label: string;
  noteHeading: string;
} {
  switch (status) {
    case 'drift':
      return {
        label: 'Exam vs. live docs note',
        noteHeading: 'On the exam vs. live docs',
      };
    case 'guide-only':
      return {
        label: 'Exam Guide v1.1 framing',
        noteHeading: 'On the exam vs. live docs',
      };
    case 'aligned':
      return {
        label: 'Aligned with live docs',
        noteHeading: 'On the exam vs. live docs',
      };
  }
}

export function getReadinessStatusMeta(status: ReadinessStatus): {
  label: string;
  textClass: string;
  summary: string;
} {
  switch (status) {
    case 'exam-ready':
      return {
        label: 'Exam-ready',
        textClass: 'text-success',
        summary:
          'All 30 topics practiced, at least 85% first-try accuracy (75% per domain), and under 2:00 per question.',
      };
    case 'progressing':
      return {
        label: 'Making steady progress',
        textClass: 'text-accent',
        summary:
          'Good momentum. Keep practicing unvisited topics, rounding out all 6 scenarios, and holding a 2:00 pace.',
      };
    case 'building':
      return {
        label: 'Getting started',
        textClass: 'text-secondary',
        summary:
          'Early baseline (under 10 questions answered or under half of topics practiced). Read lessons and run daily practice.',
      };
  }
}
