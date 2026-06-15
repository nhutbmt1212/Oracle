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
- You now have **Native MCP Tools** loaded in your palette (`init_project`, `modify_plan`, `advance_task`, `check_status`, `update_blueprint`, etc.).
- DO NOT write JSON files or run PowerShell terminal commands to call the Oracle engine.
- Call the native tools directly via your standard function calling capability!

If "Brainstorm Plan":
1. Interview user as Solutions Architect.
2. Call `update_blueprint` tool.
3. Call `modify_plan` to add strict JSON tasks.

If "Add quick task": Ask what to add -> Call `modify_plan`.

If "Auto-Pilot":
Loop as PM:
1. Identify next task from manifest.
2. Subagent codes it.
3. Call `check_status` w/ `verifyCommand` (e.g. `npx tsc --noEmit` / `npm run lint`) to catch syntax bugs.
4. If pass, call `advance_task`. Loop.
