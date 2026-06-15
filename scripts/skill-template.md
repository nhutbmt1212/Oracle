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
- You MUST invoke the Oracle engine manually via this exact PowerShell script pattern:

```powershell
# For init_project
$body = '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"init_project","arguments":{"projectName":"App"}}}'
$body | node "{{SERVER_PATH}}" $(Get-Location).Path

# For check_status
$body = '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"check_status","arguments":{}}}'
$body | node "{{SERVER_PATH}}" $(Get-Location).Path

# For revert_task
$body = '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"revert_task","arguments":{"taskId":"1.1"}}}'
$body | node "{{SERVER_PATH}}" $(Get-Location).Path

# For advance_task
$body = '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"advance_task","arguments":{"summary":"what we did"}}}'
$body | node "{{SERVER_PATH}}" $(Get-Location).Path

# For update_blueprint (Use this FIRST during Brainstorm Plan, after getting user approval)
$body = '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"update_blueprint","arguments":{"specContent":"# PRD...","archContent":"# Arch..."}}}'
$body | node "{{SERVER_PATH}}" $(Get-Location).Path

# For modify_plan (Use this to add tasks, AFTER update_blueprint, or for Quick Tasks)
$body = '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"modify_plan","arguments":{"tasks":[{"id":"1.2","file":"src/app.ts","desc":"Task","instruction":"..."}]}}}'
$body | node "{{SERVER_PATH}}" $(Get-Location).Path
```

If the user selects "Brainstorm Plan":
1. Act as a Senior Solutions Architect. Interview the user to get Business Rules, Flows, UI guidelines, and Architecture.
2. Once approved, call `update_blueprint` via PowerShell.
3. THEN, break it down into strict JSON tasks and call `modify_plan` via PowerShell.

If the user selects "Add quick task":
1. Just ask "What task do you want to add?".
2. Instantly convert their request into 1 or 2 JSON task objects.
3. Call `modify_plan` via PowerShell.

If the user selects "Auto-Pilot":
You act as Project Manager. Loop:
1. Read manifest -> Identify task.
2. Delegate code generation to subagent.
3. Call `check_status`.
4. If pass, call `advance_task`.
5. Repeat until done.
