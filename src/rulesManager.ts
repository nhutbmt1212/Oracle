import * as fs from 'fs';
import * as path from 'path';

export class RulesManager {
  private rulesDir: string;

  constructor(workspaceDir: string) {
    this.rulesDir = path.join(workspaceDir, '.gemini');
  }

  public updateActiveTaskRules(taskId: string, instructions: string): void {
    if (!fs.existsSync(this.rulesDir)) {
      fs.mkdirSync(this.rulesDir, { recursive: true });
    }

    const rulesContent = `# Active Project Oracle Task Constraints

**Current Task ID:** ${taskId}

## Development Limits
You are ONLY permitted to modify/create files for this specific task.
${instructions}

## Enforced Rules
1. Do not touch files outside of the scope of this active task.
2. If you need to mutate plan, ask user to run /modify-plan.
`;

    fs.writeFileSync(path.join(this.rulesDir, 'rules.md'), rulesContent, 'utf8');
  }
}
