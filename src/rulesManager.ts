import * as fs from 'fs';
import * as path from 'path';

export class RulesManager {
  private rulesDir: string;

  constructor(workspaceDir: string) {
    this.rulesDir = path.join(workspaceDir, '.gemini');
  }

  public updateActiveTaskRules(taskId: string, taskContent: string, contextContent: string = '', specContent: string = '', archContent: string = ''): void {
    if (!fs.existsSync(this.rulesDir)) {
      fs.mkdirSync(this.rulesDir, { recursive: true });
    }

    const rules = `# Oracle Task: ${taskId}

[RULES]
1. SCOPE: ONLY modify allowed files. Do NOT leak scope.
2. CLEAN: SOLID, clear names, no magic nums, no console.logs.
3. MATCH: 100% adherence to Instruction.
4. PRE-CHECK: Verify syntax & types before check_status.

# Instruction
${taskContent}
${specContent ? `\n# SPEC\n${specContent}` : ''}
${archContent ? `\n# ARCH\n${archContent}` : ''}
${contextContent ? `\n# HIST\n${contextContent}` : ''}
`;

    fs.writeFileSync(path.join(this.rulesDir, 'rules.md'), rules, 'utf8');
  }
}
