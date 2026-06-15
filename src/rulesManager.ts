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

## Development Constraints
You are ONLY allowed to work on the files and requirements specified in this specific task. Do not implement future features.

# Task ${taskId}:
${taskContent}

${specContent ? `\n---\n${specContent}` : ''}
${archContent ? `\n---\n${archContent}` : ''}
${contextContent ? `\n---\n# Project Context History\n${contextContent}` : ''}
`;

    fs.writeFileSync(path.join(this.rulesDir, 'rules.md'), rules, 'utf8');
  }
}
