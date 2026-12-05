/**
 * Minimal Node globals for standalone tsx scripts that do not declare their own
 * (the project intentionally avoids @types/node).
 */
declare const process: {
  argv: string[];
  exitCode?: number;
  exit(code?: number): never;
};
