# Project Oracle Engine

Project Oracle is an agentic task management engine that enforces strict, atomic development workflows. It acts as an orchestrator (Radar + Auto-Pilot) to ensure that AI agents (Claude, GPT, etc.) only work on what they are supposed to work on, avoiding codebase drift, hallucinations, and out-of-scope modifications.

## 🚀 The Core Philosophy

When building complex projects with AI, context windows get messy. Project Oracle solves this by:
1. **Atomic Isolation**: It restricts the AI's "vision" to only the current task using `.gemini/rules.md`.
2. **Zero Drift**: It strictly validates file changes against the current task's scope.
3. **Auto-Pilot**: It handles the transition between tasks, including automatically creating Git snapshots (for undo) and handing over memory (context) from one task to the next.

## 📦 How to Use Project Oracle

### Phase 1: Setup (The Radar)
Start with an empty folder or an existing repository.

1. **Type `/oracle`** in your IDE chat.
2. Select **`Init project (Khởi tạo engine)`**.
   - Oracle creates the `.engine/manifest.yaml` to track progress.
   - Oracle creates `.gemini/rules.md` to lock the AI into the first task.
3. Create a step-by-step implementation plan (either manually or by asking the AI to draft one).
4. **Type `/oracle` -> `Modify plan`** and paste your plan to load it into the engine's tracking system.

### Phase 2: Execution (Subagent Driven)
For each task, follow this loop:

1. **Subagent Codes**: You (or the Auto-Pilot) spawn an AI subagent to write code for the current task (e.g., Task 1.1). Because of `.gemini/rules.md`, the AI only knows about Task 1.1.
2. **Validate**: **Type `/oracle` -> `Check status`**.
   - Oracle scans all modified files in the workspace.
   - If the subagent modified files outside the scope of Task 1.1, Oracle throws an **ALERT**.
   - If an alert is thrown, you can **Type `/oracle` -> `Revert task`** to undo the rogue changes.
3. **Advance**: If the code is perfect, **Type `/oracle` -> `Advance task`**.
   - Oracle marks Task 1.1 as DONE.
   - Oracle automatically runs `git commit` to save a safe snapshot.
   - Oracle asks you for a quick summary of what was done (Context Handover).
   - Oracle activates Task 1.2, updating the rules so the next subagent knows what to do.

### Phase 3: Auto-Pilot (Hands-Free Mode)
If you want to sit back and watch the magic happen:

1. **Type `/oracle` -> `Auto-Pilot`**.
2. The AI takes on the role of a **Project Manager**.
3. It will automatically read the manifest, spawn a coding subagent, call `check_status`, and call `advance_task` in an infinite loop until the entire project is completed.

## 🧠 The 5-Layer Master Framework
To build production-ready applications, Oracle enforces a 5-layer system:
1. **SPEC.md (Business & UX)**: Created during the initial interview. Defines *What* and *Why*.
2. **ARCHITECTURE.md (Tech Stack & Models)**: Defines *How*, schemas, and API contracts.
3. **ENVIRONMENT (DevOps)**: Handles `.env` and Git isolation.
4. **PLAN (manifest.yaml & tasks)**: Breaks everything down into atomic tasks.
5. **QA (check_status)**: Validates code scopes and dependencies.

## ⚡ Zero-Token Cross-Session Memory
Tired of pasting long prompts when you reopen your IDE the next day?
Oracle automatically injects the active project state (from `SPEC.md`, `ARCHITECTURE.md`, and task summaries) directly into the IDE's internal `.gemini/rules.md`. 
**When you start a new session, the AI instantly catches up on the entire project context without consuming thousands of context tokens.**

## 📁 System Architecture

- `.engine/SPEC.md`: Product rules and User flows.
- `.engine/ARCHITECTURE.md`: Database schemas and API contracts.
- `.engine/manifest.yaml`: The single source of truth for all tasks and current state.
- `.engine/tasks/`: Contains the specific instructions for each task.
- `.engine/context.md`: The "Memory" file. Summaries of completed tasks are appended here so future subagents understand the history.
- `.gemini/rules.md`: The active prompt injection. It combines the current task instruction + the context history.
- `STATUS.md`: A live dashboard generated at the root of the workspace showing overall progress.

## 🛠️ MCP Tools

Oracle exposes these tools to the AI via the Model Context Protocol (MCP):
- `init_project`: Initializes the tracking structures.
- `check_status`: Validates the Git diff against the current task.
- `revert_task`: Performs a `git checkout` to restore the workspace to a safe state.
- `modify_plan`: Updates the `manifest.yaml` with new requirements.
- `advance_task`: Completes the current task, commits to Git, and activates the next task.
