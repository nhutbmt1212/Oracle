import { describe, it, expect, vi } from 'vitest';
import { processMessage } from '../oracle-mcp/server';
import { ORACLE_TOOLS } from '../oracle-mcp/tools';

const mockCallTool = vi.fn().mockResolvedValue({
  content: [{ type: 'text', text: 'Project initialized with Oracle task structures.' }]
});

vi.mock('../oracle-mcp/handler', () => ({
  OracleMcpHandler: vi.fn().mockImplementation(() => ({
    callTool: mockCallTool
  }))
}));

describe('MCP Server JSON-RPC Protocol', () => {
  it('should respond to initialize request', async () => {
    const request = { jsonrpc: '2.0' as const, id: 1, method: 'initialize', params: {} };
    const response = await processMessage(request, '/mock/workspace');
    expect(response.result.serverInfo.name).toBe('OracleMCP');
    expect(response.result.capabilities.tools).toBeDefined();
  });

  it('should respond to tools/list with all 4 tools', async () => {
    const request = { jsonrpc: '2.0' as const, id: 2, method: 'tools/list', params: {} };
    const response = await processMessage(request, '/mock/workspace');
    expect(response.result.tools).toHaveLength(ORACLE_TOOLS.length);
    const names = response.result.tools.map((t: any) => t.name);
    expect(names).toContain('init_project');
    expect(names).toContain('check_status');
    expect(names).toContain('revert_task');
    expect(names).toContain('modify_plan');
  });

  it('should respond to tools/call and return tool result', async () => {
    const request = {
      jsonrpc: '2.0' as const,
      id: 3,
      method: 'tools/call',
      params: { name: 'init_project', arguments: { projectName: 'TestApp' } }
    };
    const response = await processMessage(request, '/mock/workspace');
    expect(response.result.content[0].text).toContain('initialized');
  });

  it('should return JSON-RPC error -32601 for unknown method', async () => {
    const request = { jsonrpc: '2.0' as const, id: 4, method: 'unknown/method', params: {} };
    const response = await processMessage(request, '/mock/workspace');
    expect(response.error).toBeDefined();
    expect(response.error!.code).toBe(-32601);
  });
});
