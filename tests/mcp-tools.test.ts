import { describe, it, expect } from 'vitest';
import { ORACLE_TOOLS } from '../oracle-mcp/tools';

describe('Oracle MCP Tool Definitions', () => {
  it('should have exactly 4 tools', () => {
    expect(ORACLE_TOOLS).toHaveLength(4);
  });

  it('should contain init_project tool with projectName required', () => {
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
