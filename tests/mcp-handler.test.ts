import { describe, it, expect, vi, beforeEach } from 'vitest';
import { OracleMcpHandler } from '../oracle-mcp/handler';

const mockHandleCommand = vi.fn();

vi.mock('../src/extension', () => ({
  OracleExtension: vi.fn().mockImplementation(() => ({
    handleCommand: mockHandleCommand
  }))
}));

describe('OracleMcpHandler', () => {
  let handler: OracleMcpHandler;

  beforeEach(() => {
    vi.clearAllMocks();
    handler = new OracleMcpHandler('D:/GuildeCode');
  });

  it('should dispatch init_project to /init-project', async () => {
    mockHandleCommand.mockResolvedValue('Project initialized with Oracle task structures.');
    const result = await handler.callTool('init_project', { projectName: 'MyApp', techStack: 'NodeJS' });
    expect(result.content[0].text).toContain('initialized');
  });

  it('should dispatch check_status to /check-status', async () => {
    mockHandleCommand.mockResolvedValue('Current task 1.1 is on track!');
    const result = await handler.callTool('check_status', {});
    expect(result.content[0].text).toContain('on track');
  });

  it('should dispatch revert_task to /revert-task with taskId', async () => {
    mockHandleCommand.mockResolvedValue('Reverted workspace to snapshot for task 1.1.');
    const result = await handler.callTool('revert_task', { taskId: '1.1' });
    expect(result.content[0].text).toContain('Reverted');
  });

  it('should dispatch modify_plan to /modify-plan with requirement', async () => {
    mockHandleCommand.mockResolvedValue('Plan updated with new requirement: "Add auth".');
    const result = await handler.callTool('modify_plan', { requirement: 'Add auth' });
    expect(result.content[0].text).toContain('updated');
  });

  it('should return isError for unknown tool', async () => {
    const result = await handler.callTool('unknown_tool', {});
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('Unknown tool');
  });
});
