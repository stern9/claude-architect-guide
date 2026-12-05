import { useId, useState } from 'react';
import { ExternalLink, FileText, Search, X } from 'lucide-react';
import { DOMAINS, type DomainId } from '../types/content';
import { UI_COPY } from '../copy';
import { FACT_SHEET, type FactSheetEntry, type FactSheetSection } from '../data/fact-sheet';
import { getDomainMeta, getDriftBadgeMeta } from './formatters';
import { InlineCodeText } from './InlineCodeText';

interface FactSheetViewProps {
  /** Selected domains; empty means all. */
  domainFilter: DomainId[];
  onDomainFilterChange: (next: DomainId[]) => void;
  onOpenDriftCards: () => void;
  onOpenTaskId: (taskId: string) => void;
  sections?: FactSheetSection[];
}

const CHIP_BASE =
  'min-h-11 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors';
const CHIP_ON = 'border-accent bg-surface-elevated text-accent';
const CHIP_OFF =
  'border-border-subtle bg-surface text-secondary hover:border-border-strong hover:text-foreground';

function sourceHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'source';
  }
}

function matches(entry: FactSheetEntry, query: string): boolean {
  if (!query) return true;
  const haystack = [entry.term, entry.meaning, entry.trap ?? '', ...entry.taskIds]
    .join(' ')
    .toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

export function FactSheetView({
  domainFilter,
  onDomainFilterChange,
  onOpenDriftCards,
  onOpenTaskId,
  sections = FACT_SHEET,
}: FactSheetViewProps) {
  const id = useId();
  const [query, setQuery] = useState('');
  const trimmed = query.trim();

  const totalEntries = sections.reduce((sum, section) => sum + section.entries.length, 0);
  const domainOrder = new Map(DOMAINS.map(({ id: domainId }, index) => [domainId, index]));
  const visibleSections = sections
    .filter((section) => domainFilter.length === 0 || domainFilter.includes(section.domainId))
    .map((section) => ({
      ...section,
      entries: section.entries.filter((entry) => matches(entry, trimmed)),
    }))
    .filter((section) => section.entries.length > 0)
    .sort((a, b) => (domainOrder.get(a.domainId) ?? 0) - (domainOrder.get(b.domainId) ?? 0));
  const visibleCount = visibleSections.reduce((sum, section) => sum + section.entries.length, 0);

  const toggleDomain = (domainId: DomainId) => {
    onDomainFilterChange(
      domainFilter.includes(domainId)
        ? domainFilter.filter((d) => d !== domainId)
        : [...domainFilter, domainId],
    );
  };

  if (totalEntries === 0) {
    return (
      <div className="space-y-3 rounded-2xl border border-border-subtle bg-surface p-4">
        <div className="flex items-center gap-2 text-foreground">
          <FileText aria-hidden="true" className="h-5 w-5 text-accent" />
          <h3 className="text-base font-semibold">The fact sheet is on its way</h3>
        </div>
        <p className="text-sm leading-relaxed text-secondary">
          Its entries are still being written. Meanwhile, the Exam vs. Live Docs
          cards cover the trickiest exact names and the places live docs differ
          from the Exam Guide.
        </p>
        <button
          type="button"
          onClick={onOpenDriftCards}
          className="inline-flex min-h-11 items-center rounded-xl border border-border-strong bg-surface-elevated px-4 py-2 text-sm font-semibold text-accent transition-colors hover:text-foreground"
        >
          Open Exam vs. Live Docs
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-secondary">{UI_COPY.activities.reviewFacts.guidance}</p>

      <div className="relative">
        <label htmlFor={`${id}-search`} className="sr-only">
          Search the fact sheet
        </label>
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        />
        <input
          id={`${id}-search`}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
          placeholder="Search flags, paths, terms…"
          autoComplete="off"
          spellCheck={false}
          className="block min-h-12 w-full rounded-xl border border-border-strong bg-surface pr-11 pl-9 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-accent"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => setQuery('')}
            className="absolute top-1/2 right-0.5 inline-flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-xl text-secondary hover:text-foreground"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        )}
      </div>

      <div role="group" aria-label="Filter facts by domain" className="flex flex-wrap gap-1.5">
        <button
          type="button"
          aria-pressed={domainFilter.length === 0}
          onClick={() => onDomainFilterChange([])}
          className={`${CHIP_BASE} ${domainFilter.length === 0 ? CHIP_ON : CHIP_OFF}`}
        >
          All
        </button>
        {DOMAINS.map((domain) => {
          const active = domainFilter.includes(domain.id);
          return (
            <button
              key={domain.id}
              type="button"
              aria-pressed={active}
              onClick={() => toggleDomain(domain.id)}
              className={`${CHIP_BASE} ${active ? CHIP_ON : CHIP_OFF}`}
            >
              D{domain.number} {domain.shortTitle}
            </button>
          );
        })}
      </div>

      <p role="status" className="text-xs text-muted-foreground">
        {visibleCount === totalEntries
          ? `${totalEntries} facts`
          : `${visibleCount} of ${totalEntries} facts`}
      </p>

      {visibleSections.length === 0 ? (
        <div className="space-y-2 rounded-2xl border border-border-subtle bg-surface p-4">
          <p className="text-sm text-secondary">
            No facts match{trimmed ? ` “${trimmed}”` : ''}
            {domainFilter.length > 0 ? ' in the selected domains' : ''}.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              onDomainFilterChange([]);
            }}
            className="inline-flex min-h-11 items-center text-sm font-semibold text-accent underline-offset-4 hover:underline"
          >
            Clear search and filters
          </button>
        </div>
      ) : (
        visibleSections.map((section) => {
          const domain = getDomainMeta(section.domainId);
          return (
            <section key={section.id} aria-labelledby={`${id}-${section.id}`} className="space-y-2">
              <h3
                id={`${id}-${section.id}`}
                className="flex flex-wrap items-baseline gap-x-2 text-base font-semibold text-foreground"
              >
                <span className="font-mono text-xs text-accent">D{domain.number}</span>
                <span>{section.title}</span>
              </h3>
              <ul className="divide-y divide-border-subtle rounded-2xl border border-border-subtle bg-surface">
                {section.entries.map((entry) => {
                  const drift =
                    entry.driftStatus === 'aligned'
                      ? null
                      : entry.driftStatus === 'live-only'
                        ? { label: 'Live docs only, not in the guide' }
                        : getDriftBadgeMeta(entry.driftStatus);
                  return (
                    <li key={entry.id} className="space-y-1.5 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <code className="rounded bg-surface-elevated px-1.5 py-0.5 font-mono text-sm font-semibold break-words text-foreground ring-1 ring-border-subtle">
                          {entry.term}
                        </code>
                        {drift && (
                          <span className="rounded-full border border-accent px-2 py-0.5 text-xs font-semibold text-accent">
                            {drift.label}
                          </span>
                        )}
                      </div>
                      <p className="text-sm leading-relaxed text-secondary">
                        <InlineCodeText text={entry.meaning} />
                      </p>
                      {entry.trap && (
                        <p className="text-sm leading-relaxed text-secondary">
                          <strong className="font-semibold text-danger">Trap:</strong>{' '}
                          <InlineCodeText text={entry.trap} />
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-x-3">
                        {entry.taskIds.map((taskId) => (
                          <button
                            key={taskId}
                            type="button"
                            onClick={() => onOpenTaskId(taskId)}
                            className="inline-flex min-h-11 items-center font-mono text-xs font-semibold text-secondary underline-offset-4 hover:text-foreground hover:underline"
                          >
                            Lesson {taskId}
                          </button>
                        ))}
                        <a
                          href={entry.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-accent underline-offset-4 hover:text-foreground hover:underline"
                        >
                          <span>Source: {sourceHost(entry.sourceUrl)}</span>
                          <ExternalLink aria-hidden="true" className="h-3 w-3" />
                          <span className="sr-only">(opens in a new tab)</span>
                        </a>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })
      )}
    </div>
  );
}
