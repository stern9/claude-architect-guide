import { ExternalLink } from 'lucide-react';
import type { Citation } from '../types/content';
import { getAuthorityMeta, getCitationHref } from './formatters';
import { InlineCodeText } from './InlineCodeText';

interface CitationListProps {
  citations: Citation[];
}

function cleanExcerpt(raw: string): string {
  return raw
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
}

export function CitationList({ citations }: CitationListProps) {
  return (
    <ul role="list" className="divide-y divide-border-subtle">
      {citations.map((citation, index) => {
        const auth = getAuthorityMeta(citation.authority);
        const href = getCitationHref(citation);
        const anchorDisplay = citation.anchor.startsWith('#')
          ? citation.anchor.slice(1).replace(/-/g, ' ')
          : citation.anchor;

        return (
          <li key={`${citation.url}-${citation.anchor}-${index}`}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="block min-h-12 py-3 transition-colors hover:bg-surface/60"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className={`font-semibold ${auth.textClass}`}>
                    {auth.label}
                  </span>
                  <span aria-hidden="true" className="text-muted-foreground">
                    ·
                  </span>
                  <span className="font-mono text-muted-foreground">
                    {anchorDisplay}
                  </span>
                </div>
                <ExternalLink
                  aria-hidden="true"
                  className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                />
              </div>

              <p className="mt-1 text-sm font-medium text-foreground">
                {citation.title}
              </p>

              <blockquote
                cite={citation.url}
                className="mt-1.5 border-l-2 border-border-strong pl-2.5 text-sm leading-relaxed text-secondary italic"
              >
                &ldquo;<InlineCodeText text={cleanExcerpt(citation.excerpt)} />&rdquo;
              </blockquote>

              <p className="mt-1.5 font-mono text-xs text-muted-foreground">
                Verified {citation.verifiedAt}
              </p>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
