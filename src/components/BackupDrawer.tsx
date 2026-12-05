import { useEffect, useId, useRef, useState, type ChangeEvent, type PointerEvent } from 'react';
import { CalendarDays, ChevronRight, Download, Trash2, Upload, X } from 'lucide-react';
import {
  clearAllProgress,
  exportProgressBackup,
  formatBackupImportError,
  importProgressBackup,
  isStorageVolatile,
  requestPersistentStorage,
  type Progress,
} from '../engine/storage';
import { EXAM_GUIDE_VERSION } from '../types/content';

interface BackupDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  progress: Progress;
  persistedStorage: boolean | null;
  onPersistedChange: (persisted: boolean) => void;
  onProgressChanged: () => Promise<void>;
  isOnline?: boolean;
  isOfflineCached?: boolean;
  isVolatileStorage?: boolean;
  /** Opens the "How long until your exam?" 7-Day Sprint setup. */
  onOpenSprintSetup?: () => void;
}

const buttonClass =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50';
const secondaryButtonClass =
  `${buttonClass} border border-border-subtle bg-surface-elevated text-foreground`;

function sprintSummary(progress: Progress): string {
  const sprint = progress.sprint;
  if (!sprint) return 'Not set up yet';
  if (sprint.mode === 'standard' || !sprint.examAt) return 'Off — using the regular study path';
  const when = new Date(sprint.examAt).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
  return `On — exam ${when}`;
}

function isOutsideDialog(event: PointerEvent<HTMLDialogElement>): boolean {
  const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
  return event.clientX < left || event.clientX > right
    || event.clientY < top || event.clientY > bottom;
}

export function BackupDrawer({
  isOpen,
  onClose,
  progress,
  persistedStorage,
  onPersistedChange,
  onProgressChanged,
  isOnline = globalThis.navigator?.onLine,
  isOfflineCached = Boolean(globalThis.navigator?.serviceWorker?.controller),
  isVolatileStorage = isStorageVolatile(),
  onOpenSprintSetup,
}: BackupDrawerProps) {
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const clearButtonRef = useRef<HTMLButtonElement>(null);
  const cancelClearRef = useRef<HTMLButtonElement>(null);
  const backdropPointer = useRef<number | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const statusIds = `${id}-error ${id}-success`;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  useEffect(() => {
    if (confirmReset) cancelClearRef.current?.focus();
  }, [confirmReset]);

  function handleClose() {
    if (dialogRef.current?.open) return;
    backdropPointer.current = null;
    setConfirmReset(false);
    if (isOpen) onClose();
  }

  function handlePointerDown(event: PointerEvent<HTMLDialogElement>) {
    if ('closedBy' in event.currentTarget || !event.isPrimary || event.button !== 0) return;
    backdropPointer.current = isOutsideDialog(event) ? event.pointerId : null;
  }

  function handlePointerUp(event: PointerEvent<HTMLDialogElement>) {
    if (backdropPointer.current !== event.pointerId) return;
    backdropPointer.current = null;
    if (isOutsideDialog(event)) event.currentTarget.close();
  }

  function handleExport() {
    try {
      const backup = exportProgressBackup(progress);
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ccarf-progress-${backup.exportedAt.slice(0, 10)}.json`;
      dialogRef.current?.appendChild(link);
      try {
        link.click();
      } finally {
        link.remove();
      }
      setStatusMessage({ tone: 'success', text: 'Your backup download has started.' });
    } catch {
      setStatusMessage({ tone: 'error', text: 'The backup could not be saved. Try again.' });
    }
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;

    setIsBusy(true);
    setStatusMessage(null);
    try {
      await importProgressBackup(await file.text());
      await onProgressChanged();
      setStatusMessage({ tone: 'success', text: 'Progress from your backup has been added.' });
    } catch (err) {
      setStatusMessage({ tone: 'error', text: formatBackupImportError(err) });
    } finally {
      setIsBusy(false);
    }
  }

  async function handleRequestPersist() {
    setIsBusy(true);
    try {
      const granted = await requestPersistentStorage();
      onPersistedChange(granted);
      setStatusMessage({
        tone: granted ? 'success' : 'error',
        text: granted
          ? 'Your browser will keep progress on this device.'
          : 'Your browser may clear local progress. Save a backup to keep a copy.',
      });
    } finally {
      setIsBusy(false);
    }
  }

  async function handleClear() {
    setIsBusy(true);
    setStatusMessage(null);
    try {
      await clearAllProgress();
      await onProgressChanged();
      setConfirmReset(false);
      setStatusMessage({ tone: 'success', text: 'All study progress on this device has been cleared.' });
    } catch {
      setStatusMessage({ tone: 'error', text: 'Progress could not be cleared. Try again.' });
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      {...{ closedby: 'any' }}
      aria-labelledby={`${id}-heading`}
      onCancel={() => { backdropPointer.current = null; }}
      onClose={handleClose}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={(event) => {
        if (backdropPointer.current === event.pointerId) backdropPointer.current = null;
      }}
      className="fixed inset-x-0 top-auto bottom-0 mx-auto my-0 max-h-[90dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-2xl border border-border-subtle bg-surface px-4 pt-4 pb-sheet-safe text-foreground shadow-2xl backdrop:overflow-hidden backdrop:overscroll-contain backdrop:bg-canvas/75"
    >
      <header className="flex items-center justify-between gap-3">
        <div>
          <h2 id={`${id}-heading`} className="text-lg font-semibold">Save &amp; Restore Progress</h2>
          <p className="text-sm text-muted-foreground">
            CCAR-F Guide v{EXAM_GUIDE_VERSION.split(' ')[0]}
          </p>
        </div>
        <form method="dialog">
          <button type="submit" className={secondaryButtonClass} aria-label="Close backup drawer">
            <X className="size-5" aria-hidden="true" />
          </button>
        </form>
      </header>

      {onOpenSprintSetup && (
        <button
          type="button"
          onClick={() => {
            dialogRef.current?.close();
            onOpenSprintSetup();
          }}
          className="mt-4 flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface-elevated p-3 text-left text-sm"
        >
          <span className="flex min-w-0 items-start gap-2.5">
            <CalendarDays aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-accent" />
            <span className="min-w-0">
              <span className="block font-semibold text-foreground">Exam date &amp; 7-Day Sprint</span>
              <span className="block text-muted-foreground">{sprintSummary(progress)}</span>
            </span>
          </span>
          <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
        </button>
      )}

      <section className="mt-4 rounded-xl border border-border-subtle bg-surface-elevated p-3 text-sm">
        <p>{isOfflineCached ? 'Study content is ready offline.' : 'Offline access has not been confirmed.'}</p>
        {isOnline === false && <p className="text-muted-foreground">You’re currently offline.</p>}
        {isVolatileStorage ? (
          <p className="mt-2 text-danger">Progress is temporary and will be lost when you close or reload this app. Save a backup to keep it.</p>
        ) : (
          <>
            <p className="mt-2 text-muted-foreground">
              {persistedStorage
                ? 'Your browser has granted persistent storage.'
                : 'Your browser may clear local progress. Backups keep a copy you can restore.'}
            </p>
            {!persistedStorage && (
              <button
                type="button"
                disabled={isBusy}
                onClick={handleRequestPersist}
                className={`mt-2 ${secondaryButtonClass}`}
              >
                Ask browser to keep progress
              </button>
            )}
          </>
        )}
      </section>

      <p id={`${id}-error`} role="alert" className="mt-3 text-sm text-danger empty:mt-0">
        {statusMessage?.tone === 'error' ? statusMessage.text : null}
      </p>
      <p id={`${id}-success`} role="status" className="mt-3 text-sm text-success empty:mt-0">
        {statusMessage?.tone === 'success' ? statusMessage.text : null}
      </p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          disabled={isBusy}
          onClick={handleExport}
          className={`${buttonClass} bg-accent/15 text-accent`}
        >
          <Download className="size-4" aria-hidden="true" />
          Save a backup
        </button>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => fileInputRef.current?.click()}
          aria-describedby={statusIds}
          className={secondaryButtonClass}
        >
          <Upload className="size-4 text-accent" aria-hidden="true" />
          Restore a backup
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          aria-label="Choose a backup file"
          aria-describedby={statusIds}
          hidden
          disabled={isBusy}
        />
      </div>

      <div className="mt-4 border-t border-border-subtle pt-4">
        <button
          ref={clearButtonRef}
          type="button"
          disabled={isBusy}
          aria-expanded={confirmReset}
          aria-controls={`${id}-confirm`}
          onClick={() => setConfirmReset((shown) => !shown)}
          className={`${buttonClass} w-full border border-border-subtle text-danger`}
        >
          <Trash2 className="size-4" aria-hidden="true" />
          Clear all progress
        </button>
        <div id={`${id}-confirm`} hidden={!confirmReset} className="mt-3 rounded-xl border border-border-subtle bg-surface-elevated p-3">
          <p className="text-sm">Delete all answers, review schedules, bookmarks, completion checkmarks, and your exam date on this device?</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              ref={cancelClearRef}
              type="button"
              onClick={() => {
                setConfirmReset(false);
                clearButtonRef.current?.focus();
              }}
              className={secondaryButtonClass}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={handleClear}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-danger/50 bg-surface px-4 py-2.5 text-sm font-semibold text-danger transition-colors hover:bg-surface-elevated disabled:opacity-50"
            >
              Delete progress
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
