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

If the user selects "Brainstorm Plan":
1. Act as a Senior Solutions Architect. Interview the user to get Business Rules, Flows, UI guidelines, and Architecture.
2. Once approved, call your `update_blueprint` tool.
3. THEN, break it down into strict JSON tasks and call your `modify_plan` tool.

If the user selects "Add quick task":
1. Just ask "What task do you want to add?".
2. Instantly convert their request into 1 or 2 JSON task objects.
3. Call your `modify_plan` tool.

If the user selects "Auto-Pilot":
You act as Project Manager. Loop:
1. Read manifest -> Identify task.
2. Delegate code generation to subagent.
3. Call `check_status` and provide a `verifyCommand` (e.g., `npm run lint` or `npx tsc --noEmit`) to catch syntax errors quickly without hanging.
4. If pass, call `advance_task`.
5. Repeat until done.
