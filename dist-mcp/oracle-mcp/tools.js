"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ORACLE_TOOLS = void 0;
exports.ORACLE_TOOLS = [
    {
        name: 'init_project',
        description: 'Initialize the Project Oracle engine for the current workspace. Creates .engine/manifest.yaml with task tracking structures. IMPORTANT: The response will contain a ⚡ RULES GENERATION REQUIRED block — you MUST execute it immediately by writing .gemini/rules.md as instructed.',
        inputSchema: {
            type: 'object',
            properties: {
                workspaceDir: { type: 'string', description: 'Absolute path to the project workspace folder being initialized. ALWAYS pass the current open workspace path here.' },
                projectName: { type: 'string', description: 'The name of the project.' },
                techStack: { type: 'string', description: 'Tech stack used (e.g. NodeJS, Python, TypeScript).' }
            },
            required: ['workspaceDir', 'projectName']
        }
    },
    {
        name: 'check_status',
        description: 'Verify if the current project workspace diff strictly adheres to the active task scope. Optionally runs a verification command (like linting or tests).',
        inputSchema: {
            type: 'object',
            properties: {
                workspaceDir: { type: 'string', description: 'Absolute path to the project workspace folder. ALWAYS pass the current open workspace path here.' },
                verifyCommand: { type: 'string', description: 'Optional terminal command to check syntax/tests (e.g. "npm run tsc -- --noEmit" or "npm run lint"). Keep it fast.' }
            },
            required: ['workspaceDir']
        }
    },
    {
        name: 'revert_task',
        description: 'Revert the workspace to the Git stash snapshot created for a specific task ID. Useful for undoing accidental changes.',
        inputSchema: {
            type: 'object',
            properties: {
                workspaceDir: { type: 'string', description: 'Absolute path to the project workspace folder. ALWAYS pass the current open workspace path here.' },
                taskId: { type: 'string', description: 'The task ID whose snapshot to restore (e.g. "1.1").' }
            },
            required: ['workspaceDir', 'taskId']
        }
    },
    {
        name: 'modify_plan',
        description: 'Mutate the active task plan by appending new tasks. Pass an array of fully detailed tasks (broken down atomically with TDD instructions).',
        inputSchema: {
            type: 'object',
            properties: {
                workspaceDir: { type: 'string', description: 'Absolute path to the project workspace folder. ALWAYS pass the current open workspace path here.' },
                tasks: {
                    type: 'array',
                    description: 'List of tasks to append',
                    items: {
                        type: 'object',
                        properties: {
                            id: { type: 'string', description: 'A unique semantic ID like 2.1' },
                            file: { type: 'string', description: 'The single primary file this task modifies.' },
                            desc: { type: 'string', description: 'Short description.' },
                            instruction: { type: 'string', description: 'Detailed Markdown instruction for the subagent. Must include TDD approach.' }
                        },
                        required: ['id', 'file', 'desc', 'instruction']
                    }
                }
            },
            required: ['workspaceDir', 'tasks']
        }
    },
    {
        name: 'update_blueprint',
        description: 'Update the core product specification (SPEC.md) and technical architecture (ARCHITECTURE.md). Use this after brainstorming with the user. IMPORTANT: The response will contain a ⚡ RULES GENERATION REQUIRED block — you MUST execute it by reading .engine/SPEC.md and .engine/ARCHITECTURE.md then writing .gemini/rules.md as instructed.',
        inputSchema: {
            type: 'object',
            properties: {
                workspaceDir: { type: 'string', description: 'Absolute path to the project workspace folder. ALWAYS pass the current open workspace path here.' },
                specContent: { type: 'string', description: 'Full markdown content for SPEC.md (Business Rules, User Flows, etc.)' },
                archContent: { type: 'string', description: 'Full markdown content for ARCHITECTURE.md (Tech Stack, DB Schema, API Contracts)' }
            },
            required: ['workspaceDir', 'specContent', 'archContent']
        }
    },
    {
        name: 'advance_task',
        description: 'Mark the current task as DONE, automatically create a git commit, save context summary, and advance to the next pending task.',
        inputSchema: {
            type: 'object',
            properties: {
                workspaceDir: { type: 'string', description: 'Absolute path to the project workspace folder. ALWAYS pass the current open workspace path here.' },
                summary: {
                    type: 'string',
                    description: 'A summary of what was accomplished in this task, which will be saved to context for future tasks to read.'
                }
            },
            required: ['workspaceDir', 'summary']
        }
    },
    {
        name: 'get_current_task',
        description: 'Get the currently active task details: task ID, full instruction content, description, file, retry count, and overall project progress. Use this to query Oracle state instead of reading manifest files directly. Returns JSON with taskId, desc, file, retryCount, content, progress {done, total, pct}, projectName, techStack.',
        inputSchema: {
            type: 'object',
            properties: {
                workspaceDir: { type: 'string', description: 'Absolute path to the project workspace folder. ALWAYS pass the current open workspace path here.' }
            },
            required: ['workspaceDir']
        }
    },
    {
        name: 'import_project',
        description: 'Scan an existing (brownfield) workspace for code files and return a structured map grouped by top-level directory. Use this to understand an existing codebase before creating tasks with modify_plan. READ-ONLY — does not modify any files.',
        inputSchema: {
            type: 'object',
            properties: {
                workspaceDir: { type: 'string', description: 'Absolute path to the project workspace folder. ALWAYS pass the current open workspace path here.' }
            },
            required: ['workspaceDir']
        }
    }
];
//# sourceMappingURL=tools.js.map