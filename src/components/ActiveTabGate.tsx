import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * Keeps the app active in one browser tab at a time, so two tabs can never run, save or submit
 * the same exam. The active tab holds a Web Lock for its whole lifetime. Another tab shows a
 * notice and can take over ("steal" the lock); the old tab is told (lock loss plus a
 * BroadcastChannel message) and switches to the same notice. Taking back over remounts the app,
 * so it reloads everything from storage.
 *
 * Without the Web Locks API every tab stays active, and storage's own revision and sitting
 * checks are the guard.
 */

const LOCK_NAME = 'cag-active-tab';
const CHANNEL_NAME = 'cag-active-tab';

type TabState = 'checking' | 'active' | 'inactive';

interface LockManagerLike {
  request(
    name: string,
    options: { ifAvailable?: boolean; steal?: boolean },
    callback: (lock: unknown) => Promise<void>,
  ): Promise<void>;
}

function getLockManager(): LockManagerLike | null {
  try {
    const locks = (globalThis.navigator as { locks?: LockManagerLike } | undefined)?.locks;
    return locks && typeof locks.request === 'function' ? locks : null;
  } catch {
    return null;
  }
}

function openChannel(): BroadcastChannel | null {
  try {
    return typeof BroadcastChannel === 'function' ? new BroadcastChannel(CHANNEL_NAME) : null;
  } catch {
    return null;
  }
}

export function ActiveTabGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<TabState>(() => (getLockManager() ? 'checking' : 'active'));
  // Bumped each time this tab (re)gains the lock, so the app remounts and reloads its state.
  const [generation, setGeneration] = useState(0);
  const releaseRef = useRef<(() => void) | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const requestedRef = useRef(false);
  const tabIdRef = useRef(`${Date.now()}-${Math.random().toString(36).slice(2)}`);

  const hold = useCallback((steal: boolean) => {
    const locks = getLockManager();
    if (!locks) {
      setState('active');
      return;
    }
    releaseRef.current?.();
    let released = false;
    const held = new Promise<void>((resolve) => {
      releaseRef.current = () => {
        released = true;
        resolve();
      };
    });
    locks
      .request(LOCK_NAME, steal ? { steal: true } : { ifAvailable: true }, async (lock) => {
        if (!lock) {
          setState('inactive');
          return;
        }
        setGeneration((value) => value + 1);
        setState('active');
        if (steal) channelRef.current?.postMessage({ type: 'takeover', from: tabIdRef.current });
        await held;
      })
      .catch((error: unknown) => {
        if (released) return;
        // AbortError: another tab stole the lock, so this tab steps aside.
        // Any other failure (e.g. SecurityError when the browser denies Web Locks) must not lock
        // the learner out: fall back to the storage-level revision checks, as when the API is absent.
        const stolen = error instanceof DOMException && error.name === 'AbortError';
        setState(stolen ? 'inactive' : 'active');
      });
  }, []);

  useEffect(() => {
    if (!getLockManager()) return undefined;
    const channel = openChannel();
    channelRef.current = channel;
    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; from?: string } | null;
      // A steal already rejects this tab's lock request (AbortError), which demotes it above.
      // The broadcast only covers tabs whose request was still pending, so it never releases a held lock.
      if (data?.type === 'takeover' && data.from !== tabIdRef.current && !releaseRef.current) {
        setState('inactive');
      }
    };
    channel?.addEventListener('message', onMessage);
    // The lock is held for the tab's lifetime (the browser frees it when the page goes away),
    // so it's requested once, not released and re-requested on a StrictMode remount.
    if (!requestedRef.current) {
      requestedRef.current = true;
      hold(false);
    }
    return () => {
      channel?.removeEventListener('message', onMessage);
      channel?.close();
      channelRef.current = null;
    };
  }, [hold]);

  if (state === 'checking') {
    return (
      <div role="status" aria-busy="true" className="flex min-h-dvh items-center justify-center bg-canvas px-4">
        <p className="text-sm text-muted-foreground">Loading…</p>
      </div>
    );
  }

  if (state === 'inactive') {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-10">
        <section
          aria-labelledby="another-tab-heading"
          className="w-full max-w-md rounded-2xl border border-border-subtle bg-surface p-6 text-center"
        >
          <h1 id="another-tab-heading" className="text-lg font-semibold text-foreground">
            This app is already open in another tab
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-secondary">
            Use that tab, or take over here. Only one tab can run exams and save progress at a
            time, so nothing you do in two tabs can overwrite the other.
          </p>
          <button
            type="button"
            onClick={() => hold(true)}
            className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:brightness-105"
          >
            Use this tab
          </button>
        </section>
      </main>
    );
  }

  return <ActiveApp key={generation}>{children}</ActiveApp>;
}

function ActiveApp({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
