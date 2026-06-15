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

Wait for the user to select an option, then execute it. 

CRITICAL EXECUTION RULES:
- You have **Native MCP Tools** loaded (`init_project`, `modify_plan`, `advance_task`, `check_status`, `update_blueprint`, etc.). Call them directly via function calling!
- You act as the Orchestrator/PM. **DELEGATE** the actual methodology to the `superpowers` skills via the `Skill` tool.
- **SUPERPOWER OVERRIDE (CRITICAL):**
  1. Superpowers (e.g., `writing-plans`, `executing-plans`) naturally want to read/write a local `task.md` file. YOU MUST FORBID THIS.
  2. Oracle's `manifest.yaml` (accessed via MCP tools) is the SINGLE SOURCE OF TRUTH. 
  3. **INTERCEPT EXECUTION HANDOFF:** When using `writing-plans`, DO NOT offer the standard "Execution Handoff" (asking about Subagent vs Inline). Instead, immediately after generating the plan, YOU MUST call the `modify_plan` MCP tool to inject the JSON tasks into the Manifest.
  4. When executing: Do NOT read `task.md`. Read the Manifest via MCP. Do NOT check off `[x]` in a markdown file. Call the `advance_task` MCP tool.

ROUTING LOGIC & TRIGGER TAGS (FOLLOW STRICTLY):

Trigger Tags (exact match strings from UI):
- `@oracle Init project` ➔ Run Init project logic
- `@oracle Check status` ➔ Run Check status logic
- `@oracle Brainstorm Plan` ➔ Run Brainstorm Plan logic
- `@oracle Add quick task: [details]` ➔ Run Add quick task logic
- `@oracle Revert task: [id]` ➔ Run Revert task logic
- `@oracle Advance task: [id]` ➔ Run Advance task logic
- `@oracle start Auto-Pilot` ➔ Run Auto-Pilot logic

If "Brainstorm Plan":
1. REQUIRED SKILL: Invoke `brainstorming` to interview the user.
2. Call `update_blueprint` MCP tool to save the architectural scope.
3. REQUIRED SKILL: Invoke `writing-plans` to convert the scope into a strict JSON task list.
4. ONCE THE PLAN IS APPROVED: Call `modify_plan` MCP tool to inject the JSON tasks into the Manifest. (Do NOT let the skill create `task.md`).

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
1. Read the manifest via MCP to identify the next PENDING task.
2. REQUIRED SKILL: Invoke `subagent-driven-development` or `executing-plans` to execute it.
   - *Override Note for AI:* Tell the subagent to use `manifest.yaml` as context, NOT `task.md`.
   - *Rule Override:* All subagents MUST adhere to the lazy senior dev principles defined in `ponytail`.
3. REQUIRED SKILL: Invoke `verification-before-completion` to run tests/linters.
4. REQUIRED SKILL: Invoke `ponytail-review` to strip any unnecessary abstractions.
5. If it passes, call `advance_task` MCP tool to mark it done in the Manifest. Loop back to step 1.
