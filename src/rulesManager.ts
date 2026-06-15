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

    const rules = `# Active Project Oracle Task
    
**Current Task ID**: ${taskId}

## Development Constraints & Quality Control
1. **Scope Strictness**: You are ONLY allowed to work on the files and requirements specified in this specific task. Do not implement future features.
2. **Clean Code**: Write production-ready code. Use clear, descriptive variable names, follow SOLID principles, avoid magic numbers, and do not leave unused variables or messy console.logs.
3. **Plan Adherence**: Before concluding your work, double-check that your implementation perfectly satisfies EVERY requirement in the Task Instruction.
4. **Self-Verification**: You must actively prevent syntax errors. If working with TypeScript or compiled languages, ensure types are correct and no linting errors are introduced.

# Task ${taskId}:
${taskContent}

${specContent ? `\n---\n${specContent}` : ''}
${archContent ? `\n---\n${archContent}` : ''}
${contextContent ? `\n---\n# Project Context History\n${contextContent}` : ''}
`;

    fs.writeFileSync(path.join(this.rulesDir, 'rules.md'), rules, 'utf8');
  }
}
