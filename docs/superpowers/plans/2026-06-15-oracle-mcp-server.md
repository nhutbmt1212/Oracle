# Project Oracle — MCP Server Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
> **CRITICAL RULE:** For every task, code must be tested and modified until tests reach 100% PASS. Do not proceed until tests pass.

**Goal:** Expose the Project Oracle engine as an MCP (Model Context Protocol) server so that Antigravity IDE recognizes `@oracle` in chat and provides tools: `init_project`, `check_status`, `revert_task`, `modify_plan`.

**Architecture:** A Node.js stdio MCP server (`oracle-mcp/server.ts`) receives JSON-RPC 2.0 messages from Antigravity IDE via stdin/stdout. It delegates to the existing engine classes (`OracleExtension`, `Watcher`, `Planner`). The server is registered in `C:\Users\nhutb\.gemini\config\mcp_config.json`. Schema JSON files are copied into `C:\Users\nhutb\.gemini\antigravity-ide\mcp\OracleMCP\` for lazy-loading by the IDE.

**MCP Protocol:** JSON-RPC 2.0 over stdio. Methods: `tools/list` → lists all tools. `tools/call` → executes a specific tool.

**Tech Stack:** TypeScript, Node.js stdio, existing engine (`simple-git`, `yaml`), Vitest for unit tests.

---

## File Map

| File | Action | Responsibility |
|---|---|---|
| `oracle-mcp/server.ts` | CREATE | MCP stdio server — JSON-RPC handler |
| `oracle-mcp/handler.ts` | CREATE | Dispatches tool calls to engine |
| `oracle-mcp/tools.ts` | CREATE | Tool definitions (name, description, schema) |
| `oracle-mcp/tsconfig.json` | CREATE | TypeScript config for mcp server |
| `oracle-mcp/package.json` | CREATE | Standalone package with build script |
| `tests/mcp-server.test.ts` | CREATE | Unit tests for handler + protocol |
| `C:\Users\nhutb\.gemini\config\mcp_config.json` | MODIFY | Register OracleMCP server |
| `C:\Users\nhutb\.gemini\antigravity-ide\mcp\OracleMCP\*.json` | CREATE | Schema files for each tool (4 files) |

---

## Task 1: Define MCP Tool Schemas

**Files:**
- Create: `oracle-mcp/tools.ts`
- Create: `C:\Users\nhutb\.gemini\antigravity-ide\mcp\OracleMCP\init_project.json`
- Create: `C:\Users\nhutb\.gemini\antigravity-ide\mcp\OracleMCP\check_status.json`
- Create: `C:\Users\nhutb\.gemini\antigravity-ide\mcp\OracleMCP\revert_task.json`
- Create: `C:\Users\nhutb\.gemini\antigravity-ide\mcp\OracleMCP\modify_plan.json`

- [ ] **Step 1: Write the failing test**

Create `tests/mcp-tools.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { ORACLE_TOOLS } from '../oracle-mcp/tools';

describe('Oracle MCP Tool Definitions', () => {
  it('should have exactly 4 tools', () => {
    expect(ORACLE_TOOLS).toHaveLength(4);
  });

  it('should contain init_project tool', () => {
    const tool = ORACLE_TOOLS.find(t => t.name === 'init_project');
    expect(tool).toBeDefined();
    expect(tool!.description).toBeTruthy();
    expect(tool!.inputSchema.required).toContain('projectName');
  });

  it('should contain check_status tool with no required params', () => {
    const tool = ORACLE_TOOLS.find(t => t.name === 'check_status');
    expect(tool).toBeDefined();
    expect(tool!.inputSchema.required ?? []).toHaveLength(0);
  });

  it('should contain revert_task tool with taskId required', () => {
    const tool = ORACLE_TOOLS.find(t => t.name === 'revert_task');
    expect(tool).toBeDefined();
    expect(tool!.inputSchema.required).toContain('taskId');
  });

  it('should contain modify_plan tool with requirement required', () => {
    const tool = ORACLE_TOOLS.find(t => t.name === 'modify_plan');
    expect(tool).toBeDefined();
    expect(tool!.inputSchema.required).toContain('requirement');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/mcp-tools.test.ts`
Expected: FAIL — `oracle-mcp/tools` module not found.

- [ ] **Step 3: Create `oracle-mcp/tools.ts`**

```typescript
export interface McpTool {
  name: string;
  description: string;
  inputSchema: {
    type: 'object';
    properties: Record<string, { type: string; description: string }>;
    required?: string[];
  };
}

export const ORACLE_TOOLS: McpTool[] = [
  {
    name: 'init_project',
    description: 'Initialize the Project Oracle engine for the current workspace. Creates .engine/manifest.yaml with task tracking structures.',
    inputSchema: {
      type: 'object',
      properties: {
        projectName: { type: 'string', description: 'The name of the project.' },
        techStack: { type: 'string', description: 'Tech stack used (e.g. NodeJS, Python, TypeScript).' }
      },
      required: ['projectName']
    }
  },
  {
    name: 'check_status',
    description: 'Check the current workspace diff against the active task spec. Returns ALERT if drift is detected, or "on track" if workspace is aligned.',
    inputSchema: {
      type: 'object',
      properties: {},
      required: []
    }
  },
  {
    name: 'revert_task',
    description: 'Revert the workspace to the Git stash snapshot created for a specific task ID. Useful for undoing accidental changes.',
    inputSchema: {
      type: 'object',
      properties: {
        taskId: { type: 'string', description: 'The task ID whose snapshot to restore (e.g. "1.1").' }
      },
      required: ['taskId']
    }
  },
  {
    name: 'modify_plan',
    description: 'Mutate the active task plan by appending a new requirement or inserting a blocking task. Rewrites .engine/manifest.yaml.',
    inputSchema: {
      type: 'object',
      properties: {
        requirement: { type: 'string', description: 'New requirement or blocking task description.' }
      },
      required: ['requirement']
    }
  }
];
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/mcp-tools.test.ts`
Expected: PASS (5 tests).

- [ ] **Step 5: Create schema JSON files for Antigravity IDE**

Create `C:\Users\nhutb\.gemini\antigravity-ide\mcp\OracleMCP\init_project.json`:
```json
{"name":"init_project","description":"Initialize the Project Oracle engine for the current workspace. Creates .engine/manifest.yaml with task tracking structures.","parameters":{"type":"object","properties":{"projectName":{"type":"string","description":"The name of the project."},"techStack":{"type":"string","description":"Tech stack used (e.g. NodeJS, Python, TypeScript)."}},"required":["projectName"]}}
```

Create `C:\Users\nhutb\.gemini\antigravity-ide\mcp\OracleMCP\check_status.json`:
```json
{"name":"check_status","description":"Check the current workspace diff against the active task spec. Returns ALERT if drift is detected, or 'on track' if workspace is aligned.","parameters":{"type":"object","properties":{}}}
```

Create `C:\Users\nhutb\.gemini\antigravity-ide\mcp\OracleMCP\revert_task.json`:
```json
{"name":"revert_task","description":"Revert the workspace to the Git stash snapshot created for a specific task ID.","parameters":{"type":"object","properties":{"taskId":{"type":"string","description":"The task ID whose snapshot to restore (e.g. '1.1')."}},"required":["taskId"]}}
```

Create `C:\Users\nhutb\.gemini\antigravity-ide\mcp\OracleMCP\modify_plan.json`:
```json
{"name":"modify_plan","description":"Mutate the active task plan by appending a new requirement. Rewrites .engine/manifest.yaml.","parameters":{"type":"object","properties":{"requirement":{"type":"string","description":"New requirement or blocking task description."}},"required":["requirement"]}}
```

- [ ] **Step 6: Commit**

```bash
git add oracle-mcp/tools.ts tests/mcp-tools.test.ts
git commit -m "feat: define Oracle MCP tool schemas"
```

---

## Task 2: MCP Handler — Bridge Tool Calls to Engine

**Files:**
- Create: `oracle-mcp/handler.ts`
- Create: `tests/mcp-handler.test.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/mcp-handler.test.ts`:

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { OracleMcpHandler } from '../oracle-mcp/handler';

vi.mock('../src/extension', () => ({
  OracleExtension: vi.fn().mockImplementation(() => ({
    handleCommand: vi.fn()
      .mockResolvedValueOnce('Project initialized with Oracle task structures.')
      .mockResolvedValueOnce('Current task 1.1 is on track!')
      .mockResolvedValueOnce('Reverted workspace to snapshot for task 1.1.')
      .mockResolvedValueOnce('Plan updated with new requirement: "Add auth".')
  }))
}));

describe('OracleMcpHandler', () => {
  let handler: OracleMcpHandler;

  beforeEach(() => {
    handler = new OracleMcpHandler('D:/GuildeCode');
  });

  it('should dispatch init_project to /init-project', async () => {
    const result = await handler.callTool('init_project', { projectName: 'MyApp', techStack: 'NodeJS' });
    expect(result.content[0].text).toContain('initialized');
  });

  it('should dispatch check_status to /check-status', async () => {
    const result = await handler.callTool('check_status', {});
    expect(result.content[0].text).toContain('on track');
  });

  it('should dispatch revert_task to /revert-task with taskId', async () => {
    const result = await handler.callTool('revert_task', { taskId: '1.1' });
    expect(result.content[0].text).toContain('Reverted');
  });

  it('should dispatch modify_plan to /modify-plan with requirement', async () => {
    const result = await handler.callTool('modify_plan', { requirement: 'Add auth' });
    expect(result.content[0].text).toContain('updated');
  });

  it('should return error for unknown tool', async () => {
    const result = await handler.callTool('unknown_tool', {});
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('Unknown tool');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/mcp-handler.test.ts`
Expected: FAIL — `oracle-mcp/handler` module not found.

- [ ] **Step 3: Create `oracle-mcp/handler.ts`**

```typescript
import { OracleExtension } from '../src/extension';

export interface McpToolResult {
  content: Array<{ type: 'text'; text: string }>;
  isError?: boolean;
}

export class OracleMcpHandler {
  private oracle: OracleExtension;

  constructor(workspaceDir: string) {
    this.oracle = new OracleExtension(workspaceDir);
  }

  public async callTool(toolName: string, args: Record<string, string>): Promise<McpToolResult> {
    try {
      switch (toolName) {
        case 'init_project': {
          const text = await this.oracle.handleCommand('/init-project', args.projectName, args.techStack || 'NodeJS');
          return { content: [{ type: 'text', text }] };
        }

        case 'check_status': {
          const text = await this.oracle.handleCommand('/check-status');
          return { content: [{ type: 'text', text }] };
        }

        case 'revert_task': {
          const text = await this.oracle.handleCommand('/revert-task', args.taskId);
          return { content: [{ type: 'text', text }] };
        }

        case 'modify_plan': {
          const text = await this.oracle.handleCommand('/modify-plan', args.requirement);
          return { content: [{ type: 'text', text }] };
        }

        default:
          return {
            content: [{ type: 'text', text: `Unknown tool: ${toolName}` }],
            isError: true
          };
      }
    } catch (err) {
      return {
        content: [{ type: 'text', text: `Tool error: ${(err as Error).message}` }],
        isError: true
      };
    }
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/mcp-handler.test.ts`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add oracle-mcp/handler.ts tests/mcp-handler.test.ts
git commit -m "feat: OracleMcpHandler bridges tool calls to engine"
```

---

## Task 3: MCP stdio Server — JSON-RPC 2.0

**Files:**
- Create: `oracle-mcp/server.ts`
- Create: `tests/mcp-server.test.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/mcp-server.test.ts`:

```typescript
import { describe, it, expect, vi } from 'vitest';
import { processMessage } from '../oracle-mcp/server';
import { ORACLE_TOOLS } from '../oracle-mcp/tools';

vi.mock('../oracle-mcp/handler', () => ({
  OracleMcpHandler: vi.fn().mockImplementation(() => ({
    callTool: vi.fn().mockResolvedValue({
      content: [{ type: 'text', text: 'Project initialized with Oracle task structures.' }]
    })
  }))
}));

describe('MCP Server JSON-RPC Protocol', () => {
  it('should respond to initialize request', async () => {
    const request = { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} };
    const response = await processMessage(request, '/mock/workspace');
    expect(response.result.serverInfo.name).toBe('OracleMCP');
    expect(response.result.capabilities.tools).toBeDefined();
  });

  it('should respond to tools/list request', async () => {
    const request = { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} };
    const response = await processMessage(request, '/mock/workspace');
    expect(response.result.tools).toHaveLength(ORACLE_TOOLS.length);
    const names = response.result.tools.map((t: any) => t.name);
    expect(names).toContain('init_project');
    expect(names).toContain('check_status');
  });

  it('should respond to tools/call and return tool result', async () => {
    const request = {
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: { name: 'init_project', arguments: { projectName: 'TestApp' } }
    };
    const response = await processMessage(request, '/mock/workspace');
    expect(response.result.content[0].text).toContain('initialized');
  });

  it('should return JSON-RPC error for unknown method', async () => {
    const request = { jsonrpc: '2.0', id: 4, method: 'unknown/method', params: {} };
    const response = await processMessage(request, '/mock/workspace');
    expect(response.error).toBeDefined();
    expect(response.error.code).toBe(-32601);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/mcp-server.test.ts`
Expected: FAIL — `oracle-mcp/server` not found.

- [ ] **Step 3: Create `oracle-mcp/server.ts`**

```typescript
import { ORACLE_TOOLS } from './tools';
import { OracleMcpHandler } from './handler';

export interface JsonRpcRequest {
  jsonrpc: '2.0';
  id: number | string;
  method: string;
  params: Record<string, any>;
}

export interface JsonRpcResponse {
  jsonrpc: '2.0';
  id: number | string;
  result?: any;
  error?: { code: number; message: string };
}

export async function processMessage(request: JsonRpcRequest, workspaceDir: string): Promise<JsonRpcResponse> {
  const base = { jsonrpc: '2.0' as const, id: request.id };

  switch (request.method) {
    case 'initialize':
      return {
        ...base,
        result: {
          protocolVersion: '2024-11-05',
          serverInfo: { name: 'OracleMCP', version: '1.0.0' },
          capabilities: { tools: {} }
        }
      };

    case 'tools/list':
      return {
        ...base,
        result: {
          tools: ORACLE_TOOLS.map(t => ({
            name: t.name,
            description: t.description,
            inputSchema: t.inputSchema
          }))
        }
      };

    case 'tools/call': {
      const handler = new OracleMcpHandler(workspaceDir);
      const toolName: string = request.params.name;
      const toolArgs: Record<string, string> = request.params.arguments ?? {};
      const toolResult = await handler.callTool(toolName, toolArgs);
      return { ...base, result: toolResult };
    }

    default:
      return {
        ...base,
        error: { code: -32601, message: `Method not found: ${request.method}` }
      };
  }
}

// ─── stdio entry point ────────────────────────────────────────────────────────
async function main() {
  const workspaceDir = process.argv[2] || process.cwd();

  process.stdout.write(JSON.stringify({
    jsonrpc: '2.0',
    method: 'notifications/initialized',
    params: {}
  }) + '\n');

  let buffer = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', async (chunk: string) => {
    buffer += chunk;
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const request = JSON.parse(line) as JsonRpcRequest;
        const response = await processMessage(request, workspaceDir);
        process.stdout.write(JSON.stringify(response) + '\n');
      } catch (err) {
        process.stdout.write(JSON.stringify({
          jsonrpc: '2.0',
          id: null,
          error: { code: -32700, message: 'Parse error' }
        }) + '\n');
      }
    }
  });
}

if (require.main === module) {
  main().catch(console.error);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/mcp-server.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Run full suite — no regressions**

Run: `npx vitest run`
Expected: ALL tests PASS.

- [ ] **Step 6: Commit**

```bash
git add oracle-mcp/server.ts tests/mcp-server.test.ts
git commit -m "feat: MCP stdio server with JSON-RPC 2.0 protocol"
```

---

## Task 4: Build MCP Server + Register in Antigravity IDE

**Files:**
- Create: `oracle-mcp/package.json`
- Create: `oracle-mcp/tsconfig.json`
- Modify: `C:\Users\nhutb\.gemini\config\mcp_config.json`
- Create: `C:\Users\nhutb\.gemini\antigravity-ide\mcp\OracleMCP\` + 4 JSON schema files

- [ ] **Step 1: Create `oracle-mcp/tsconfig.json`**

```json
{
  "compilerOptions": {
    "module": "commonjs",
    "target": "ES2022",
    "outDir": "../dist-mcp",
    "lib": ["ES2022"],
    "sourceMap": true,
    "strict": true,
    "rootDir": ".",
    "esModuleInterop": true,
    "skipLibCheck": true
  },
  "include": ["./**/*", "../src/**/*"]
}
```

- [ ] **Step 2: Build the MCP server**

Run from `d:\GuildeCode`:
```bash
npx tsc -p oracle-mcp/tsconfig.json 2>&1
```
Expected: `dist-mcp/` folder created with `server.js`, `handler.js`, `tools.js`.

- [ ] **Step 3: Verify server starts**

Run:
```bash
node dist-mcp/oracle-mcp/server.js "D:/GuildeCode"
```
Type `{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}` then Enter.
Expected: JSON response with `serverInfo.name: "OracleMCP"`.
Press `Ctrl+C` to exit.

- [ ] **Step 4: Register OracleMCP in Antigravity config**

Update `C:\Users\nhutb\.gemini\config\mcp_config.json`:

```json
{
  "mcpServers": {
    "StitchMCP": {
      "$typeName": "exa.cascade_plugins_pb.CascadePluginCommandTemplate",
      "command": "npx",
      "args": [
        "-y",
        "mcp-remote",
        "https://stitch.googleapis.com/mcp",
        "--header",
        "X-Goog-Api-Key: AQ.Ab8RN6IvB8jfZSPkKPkwX3xe659fVL0VIXZ9qFBK7NwmPbQvOw"
      ],
      "env": {}
    },
    "OracleMCP": {
      "$typeName": "exa.cascade_plugins_pb.CascadePluginCommandTemplate",
      "command": "node",
      "args": [
        "D:/GuildeCode/dist-mcp/oracle-mcp/server.js",
        "D:/GuildeCode"
      ],
      "env": {}
    }
  }
}
```

- [ ] **Step 5: Create schema JSON files in Antigravity IDE mcp folder**

Create `C:\Users\nhutb\.gemini\antigravity-ide\mcp\OracleMCP\init_project.json`:
```json
{"name":"init_project","description":"Initialize the Project Oracle engine for the current workspace. Creates .engine/manifest.yaml with task tracking structures.","parameters":{"type":"object","properties":{"projectName":{"type":"string","description":"The name of the project."},"techStack":{"type":"string","description":"Tech stack (e.g. NodeJS, Python)."}},"required":["projectName"]}}
```

Create `C:\Users\nhutb\.gemini\antigravity-ide\mcp\OracleMCP\check_status.json`:
```json
{"name":"check_status","description":"Check workspace diff against the active task spec. Returns ALERT if drift is detected.","parameters":{"type":"object","properties":{}}}
```

Create `C:\Users\nhutb\.gemini\antigravity-ide\mcp\OracleMCP\revert_task.json`:
```json
{"name":"revert_task","description":"Revert the workspace to a Git stash snapshot for a specific task ID.","parameters":{"type":"object","properties":{"taskId":{"type":"string","description":"Task ID to revert to (e.g. '1.1')."}},"required":["taskId"]}}
```

Create `C:\Users\nhutb\.gemini\antigravity-ide\mcp\OracleMCP\modify_plan.json`:
```json
{"name":"modify_plan","description":"Mutate the active task plan by appending a new requirement. Rewrites .engine/manifest.yaml.","parameters":{"type":"object","properties":{"requirement":{"type":"string","description":"New requirement or blocking task description."}},"required":["requirement"]}}
```

- [ ] **Step 6: Commit everything**

```bash
git add oracle-mcp/ dist-mcp/
git commit -m "feat: OracleMCP server registered in Antigravity IDE"
```

---

## Task 5: Smoke Test @oracle in Antigravity IDE

This is a manual verification task — **Reload Antigravity IDE** first to pick up the new MCP server config.

- [ ] **Step 1: Restart Antigravity IDE**

Close and reopen Antigravity IDE. The IDE will automatically start the `OracleMCP` server on next chat open.

- [ ] **Step 2: Test `@oracle` in chat**

In Antigravity IDE chat, type:
```
@oracle init_project với tên "GuildeCode" tech stack "TypeScript"
```
Expected: Oracle responds với confirmation message.

- [ ] **Step 3: Test check_status**

```
@oracle check_status
```
Expected: Oracle reports workspace drift status.

- [ ] **Step 4: Commit smoke test note**

```bash
git commit --allow-empty -m "chore: smoke test passed - @oracle works in Antigravity IDE"
```
