export interface McpTool {
  name: string;
  description: string;
  inputSchema: any;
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
    description: 'Mutate the active task plan by appending new tasks. Pass an array of fully detailed tasks (broken down atomically with TDD instructions).',
    inputSchema: {
      type: 'object',
      properties: {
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
      required: ['tasks']
    }
  },
  {
    name: 'update_blueprint',
    description: 'Update the core product specification (SPEC.md) and technical architecture (ARCHITECTURE.md). Use this after brainstorming with the user.',
    inputSchema: {
      type: 'object',
      properties: {
        specContent: { type: 'string', description: 'Full markdown content for SPEC.md (Business Rules, User Flows, etc.)' },
        archContent: { type: 'string', description: 'Full markdown content for ARCHITECTURE.md (Tech Stack, DB Schema, API Contracts)' }
      },
      required: ['specContent', 'archContent']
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
