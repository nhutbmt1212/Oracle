import { OracleExtension } from '../src/extension';

export interface McpToolResult {
  content: Array<{ type: 'text'; text: string }>;
  isError?: boolean;
}

export class OracleMcpHandler {
  private fallbackDir: string;

  constructor(fallbackDir: string) {
    this.fallbackDir = fallbackDir;
  }

  public async callTool(toolName: string, args: Record<string, any>): Promise<McpToolResult> {
    // workspaceDir passed by AI per-call takes priority; fallback to server CWD
    const workspaceDir: string = args.workspaceDir || this.fallbackDir;
    const oracle = new OracleExtension(workspaceDir);

    try {
      switch (toolName) {
        case 'init_project': {
          const text = await oracle.handleCommand('/init-project', args.projectName, args.techStack || 'NodeJS');
          return { content: [{ type: 'text', text }] };
        }

        case 'check_status': {
          const text = await oracle.handleCommand('/check-status', args.verifyCommand || '');
          return { content: [{ type: 'text', text }] };
        }

        case 'revert_task': {
          const text = await oracle.handleCommand('/revert-task', args.taskId);
          return { content: [{ type: 'text', text }] };
        }

        case 'modify_plan': {
          const text = await oracle.handleCommand('/modify-plan', JSON.stringify(args.tasks));
          return { content: [{ type: 'text', text }] };
        }

        case 'update_blueprint': {
          const text = await oracle.handleCommand('/update-blueprint', args.specContent, args.archContent);
          return { content: [{ type: 'text', text }] };
        }

        case 'advance_task': {
          const text = await oracle.handleCommand('/advance-task', args.summary);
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
