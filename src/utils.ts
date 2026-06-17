/**
 * Shared utilities for Oracle engine internals.
 * Import from here instead of duplicating across modules.
 */

/** Prevents path traversal when task IDs are used in file paths. */
export const VALID_ID_PATTERN = /^[a-zA-Z0-9._-]+$/;

/**
 * Validates a task ID for safe filesystem use.
 * Throws if the ID contains characters that could cause path traversal.
 */
export function validateTaskId(id: string): void {
  if (!VALID_ID_PATTERN.test(id)) {
    throw new Error(
      `Invalid taskId "${id}": only alphanumeric, dot, underscore, and dash are allowed.`
    );
  }
}

/** Sentinel manifest value when all tasks are complete. */
export const TASK_ID_ALL_DONE = 'ALL_DONE';

/** Reserved task ID for the initial placeholder setup task. */
export const TASK_ID_SETUP = 'setup';

/** Valid task status values in the manifest. */
export const STATUS_PENDING = 'PENDING' as const;
export const STATUS_DONE = 'DONE' as const;
