# Project Oracle Engine Design Specification

## Overview
Project Oracle is an AI-powered IDE extension designed to manage project development, track progress, and provide a "safety net" for non-technical users. It enforces a strict development workflow through atomic tasks and real-time monitoring.

## System Components
1. **Watcher Daemon**: Monitors filesystem and Git Diff for task-specific code changes.
2. **Analyst AI**: Analyzes Diff/Code against the current Task requirements.
3. **Task Controller**: Manages `.engine/` directory which holds the `manifest.yaml` and task-specific `.md` files.

## Tag/Command Reference
- `/init-project`: **[Discovery Phase]** Kicks off an interactive 3-question dialog to determine project scope, then generates a complete `.engine/` folder hierarchy containing `manifest.yaml` and granular task files (e.g., `task-1.1.md`).
- `/check-status`: **[Safety Watchdog]** Invokes the Watcher Daemon to extract the current Git Diff, sends it to the Analyst AI along with the active Task Spec, and validates compliance. If drift (changes outside Task scope) is detected, it returns an alert or blocks the IDE commit/save.
- `/modify-plan`: **[Mutation Handler]** Pauses development, accepts new requirements, runs Impact Analysis on downstream tasks, and regenerates the `.engine/` directory structure to reflect the pivot without breaking existing work.
- `/fix-me`: **[Error Translator]** Captures build/runtime errors from the IDE logs. It sends the stack trace to the Analyst AI to translate it into a simple, human-readable summary (e.g., "The login button isn't working because..."), then asks the AI Agent to generate the fix code.
- `/next-step`: **[State Transition]** Validates task completion criteria (via test results or file verification). Once confirmed, updates the `manifest.yaml` to the next `taskId`, injects the new task instructions into the Rules Manager, and triggers a clean-state checkpoint.
- `/revert-task`: **[Atomic Rollback]** Restores the codebase to the exact Git HEAD that existed immediately before the current task was started. It uses a "Task Snapshot" (created at the start of every task) to wipe temporary files and undo changes, reverting the task status to `Pending`.
- `// #oracle-task`: **[Manual Override]** A comment-based tag for users to manually associate specific snippets of logic or files with a task, ensuring the Watcher Daemon registers these files as "in-scope" for the current task.

## Workflow
1. **Init**: User interacts with Oracle to generate `.engine/` manifest and atomic tasks.
2. **Execution**: System enforces scope. Any changes outside of the current atomic task result in an alert or block.
3. **Verification**: Tasks are validated via automated tests/logic before moving to the next.
4. **Safety**: Error translation and revert functionality ensure a non-tech friendly environment.
