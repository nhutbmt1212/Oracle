---
name: oracle
description: Project Oracle Engine - Agentic task management
---
# Project Oracle

This skill activates the Project Oracle engine workflow.

When the user mentions `@oracle`, immediately use the `ask_question` tool to show a multiple-choice menu with EXACTLY these options in this specific order:
1. "Init project (Khởi tạo engine)"
2. "Check status (Kiểm tra drift)"
3. "Brainstorm Plan (Phỏng vấn & Lên kế hoạch gốc)"
4. "Add quick task (Giao thêm task phụ)"
5. "Revert task (Undo về snapshot)"
6. "Advance task (Chốt task & qua task mới)"
7. "Auto-Pilot (Chạy tự động toàn bộ dự án)"
8. "Research Mode (Data Science / Notebooks)"
9. "Import Project (Brownfield — scan existing codebase)"

Wait for the user to select an option, then execute it. 

CRITICAL EXECUTION RULES:
- You have **Native MCP Tools** loaded (`init_project`, `modify_plan`, `advance_task`, `check_status`, `update_blueprint`, etc.). Call them directly via function calling!
- You act as the Orchestrator/PM. **DELEGATE** the actual methodology to the `superpowers` skills via the `Skill` tool.
- **Oracle is the single source of truth for task state:**
  1. Task state lives in `.engine/manifest.yaml` — always use MCP tools to read/write it, never access files directly.
  2. After `writing-plans` generates a plan, extract the `oracle_tasks` JSON block and call `modify_plan` — do NOT offer the standard "Subagent vs Inline" execution handoff.
  3. When executing tasks: use `get_current_task` MCP tool to read the active task, not `task.md`.
  4. Mark tasks done via `advance_task` MCP tool — do NOT edit markdown checkboxes in `task.md`.
  5. `writing-plans` will generate a `task.md` file — this is reference only; `manifest.yaml` drives execution.

ROUTING LOGIC & TRIGGER TAGS (FOLLOW STRICTLY):

Trigger Tags (exact match strings from UI):
- `@oracle Init project` ➔ Run Init project logic
- `@oracle Check status` ➔ Run Check status logic
- `@oracle Brainstorm Plan` ➔ Run Brainstorm Plan logic
- `@oracle Add quick task: [details]` ➔ Run Add quick task logic
- `@oracle Revert task: [id]` ➔ Run Revert task logic
- `@oracle Advance task: [id]` ➔ Run Advance task logic
- `@oracle start Auto-Pilot` ➔ Run Auto-Pilot logic
- `@oracle Research Mode` ➔ Run Research Mode logic
- `@oracle Import Project` ➔ Run Import Project logic

If "Brainstorm Plan":
1. REQUIRED SKILL: Invoke `brainstorming` to interview the user.
2. Call `update_blueprint` MCP tool — pass the full SPEC content (business rules, user flows, UI/UX) and full ARCHITECTURE content (tech stack, data models, API contracts) extracted from the brainstorming session. This triggers `rules.md` generation automatically.
3. REQUIRED SKILL: Invoke `writing-plans` to convert the scope into a strict JSON task list. The plan must include an `oracle_tasks` JSON block at the end (see writing-plans Oracle Integration section).
4. ONCE THE PLAN IS APPROVED: Extract the `oracle_tasks` JSON array from the plan and call `modify_plan` MCP tool to inject the tasks into the Manifest.

If "Add quick task": 
1. Ask the user what they want to add.
2. REQUIRED SKILL: Invoke `writing-plans` to ensure the task is well-defined.
3. ONCE APPROVED: Call `modify_plan` MCP tool to inject tasks into Manifest. (Do NOT rely only on `task.md`).

If "Advance task":
1. REQUIRED SKILL: Invoke `verification-before-completion`. DO NOT advance if verification fails.
2. REQUIRED SKILL: Invoke `ponytail-review` to ensure no over-engineering occurred. Strip any unnecessary abstractions before advancing.
3. ONCE VERIFICATION PASSES AND IS APPROVED: Call `advance_task` MCP tool.

If "Auto-Pilot":
Loop as PM:
1. Call `get_current_task` MCP tool to get the active task ID, instruction content, and project progress. If `status` is `ALL_DONE`, exit the loop and proceed to step 5.
2. REQUIRED SKILL: Invoke `subagent-driven-development` or `executing-plans` to execute it.
   - *Override Note for AI:* Tell the subagent to use `manifest.yaml` as context, NOT `task.md`.
   - *Rule Override:* All subagents MUST follow ponytail principles **during** implementation — simplest solution, stdlib first, YAGNI.
3. REQUIRED SKILL: Invoke `verification-before-completion` to run tests/linters.
4. Call `advance_task` MCP tool to mark it done. Loop back to step 1.
5. (Once ALL_DONE) REQUIRED SKILL: Invoke `ponytail-audit` once across the full codebase to find any bloat accumulated during the sprint. Fix before declaring victory.

If "Research Mode (Data Science / Notebooks)":
1. In `.engine/manifest.yaml`, set `mode: research` under `meta:` — disables strict verify requirements.
2. Tasks are experiments, not features. Use desc like "Explore correlation in dataset.ipynb".
3. `file` can be a `.ipynb`, `.r`, or `.py` path. `verify_command` in `check_status` is optional.
4. Call `advance_task` when the experiment yields a clear finding — commit notebook + outputs.
5. ponytail-review is skipped in research mode (exploratory work intentionally tries many approaches).

If "Import Project (Brownfield)":
1. Call `import_project` MCP tool to scan the existing codebase file structure.
2. Review the directory map returned — identify the top 3–5 feature areas to work on first.
3. REQUIRED SKILL: Invoke `writing-plans` to create a task plan for those areas with oracle_tasks JSON.
4. ONCE APPROVED: Call `modify_plan` MCP tool to inject the tasks into the Manifest.
