"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ORACLE_TOOLS = void 0;
exports.ORACLE_TOOLS = [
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
    },
    {
        name: 'advance_task',
        description: 'Mark the current task as DONE, automatically create a git commit, save context summary, and advance to the next pending task.',
        inputSchema: {
            type: 'object',
            properties: {
                summary: {
                    type: 'string',
                    description: 'A summary of what was accomplished in this task, which will be saved to context for future tasks to read.'
                }
            },
            required: ['summary']
        }
    }
];
//# sourceMappingURL=tools.js.map