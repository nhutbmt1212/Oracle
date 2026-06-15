import { TaskController } from './controller';
import { Watcher } from './watcher';
import { RulesManager } from './rulesManager';
import { AnalystAI } from './analyst';
import { Planner } from './planner';

export class OracleExtension {
  private controller: TaskController;
  private watcher: Watcher;
  private rulesManager: RulesManager;
  private analyst: AnalystAI;
  private planner: Planner;

  constructor(workspaceDir: string) {
    this.controller = new TaskController(workspaceDir);
    this.watcher = new Watcher(workspaceDir);
    this.rulesManager = new RulesManager(workspaceDir);
    this.analyst = new AnalystAI(process.env.ORACLE_AI_KEY || 'dummy-key');
    this.planner = new Planner(workspaceDir);
  }

  public async handleCommand(command: string, ...args: string[]): Promise<string> {
    switch (command) {
      case '/init-project': {
        this.controller.init(args[0] || 'App', args[1] || 'NodeJS');
        const manifest = this.controller.getManifest();
        const activeContent = this.controller.getActiveTaskContent(manifest.meta.currentTaskId);
        
        const fs = require('fs');
        const path = require('path');
        const safeRead = (p: string) => fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
        const enginePath = path.join(args[2] || this.controller['workspaceDir'] || process.cwd(), '.engine');
        const specContent = safeRead(path.join(enginePath, 'SPEC.md'));
        const archContent = safeRead(path.join(enginePath, 'ARCHITECTURE.md'));

        this.rulesManager.updateActiveTaskRules(manifest.meta.currentTaskId, activeContent, '', specContent, archContent);
        return 'Project initialized with Oracle task structures.';
      }

      case '/check-status': {
        const verifyCommand = args[0];
        
        if (verifyCommand) {
          const { execSync } = require('child_process');
          try {
            execSync(verifyCommand, { cwd: this.controller['workspaceDir'], stdio: 'pipe' });
          } catch (error: any) {
            const retryCount = this.controller.incrementRetry();
            if (retryCount >= 3) {
              return `FATAL CIRCUIT BREAKER: Task failed verification ${retryCount} times. Auto-Pilot stopped to prevent infinite looping. Please review the task manually.`;
            }
            return `ALERT: Verification Command Failed!\n\nCommand: ${verifyCommand}\nError Output:\n${error.stdout?.toString()}\n${error.stderr?.toString()}`;
          }
        }

        const diff = await this.watcher.getWorkspaceDiff();
        const curManifest = this.controller.getManifest();
        const curActive = this.controller.getActiveTaskContent(curManifest.meta.currentTaskId);
        const result = await this.analyst.validateDiffReal(diff, curActive);
        if (!result.valid) {
          const retryCount = this.controller.incrementRetry();
          if (retryCount >= 3) {
            return `FATAL CIRCUIT BREAKER: Task failed validation ${retryCount} times. Auto-Pilot stopped to prevent infinite looping. Reason: ${result.reason}`;
          }
          return `ALERT: ${result.reason}`;
        }
        return `Current task ${curManifest.meta.currentTaskId} is on track!`;
      }

      case '/revert-task': {
        const taskId = args[0];
        if (!taskId) return 'ALERT: /revert-task requires a task ID argument.';
        await this.watcher.rollback(taskId);
        return `Reverted workspace to snapshot for task ${taskId}.`;
      }

      case '/modify-plan': {
        const tasksJson = args[0];
        if (!tasksJson) return 'ALERT: /modify-plan requires a JSON string of tasks.';
        try {
          const tasks = JSON.parse(tasksJson);
          await this.planner.mutatePlan(tasks);
          return `Plan updated successfully with ${tasks.length} new tasks.`;
        } catch (e) {
          return `ALERT: Failed to parse tasks JSON: ${(e as Error).message}`;
        }
      }

      case '/update-blueprint': {
        const spec = args[0] || '';
        const arch = args[1] || '';
        this.controller.updateBlueprint(spec, arch);
        return 'Blueprint (SPEC and ARCHITECTURE) updated successfully.';
      }

      case '/advance-task': {
        const summary = args[0] || 'No summary provided.';
        const manifestBefore = this.controller.getManifest();
        const oldTaskId = manifestBefore.meta.currentTaskId;
        const nextId = this.controller.advanceTask(summary);
        
        const fs = require('fs');
        const path = require('path');
        const safeRead = (p: string) => fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
        const enginePath = path.join(this.controller['workspaceDir'] || process.cwd(), '.engine');
        let contextContent = safeRead(path.join(enginePath, 'context.md'));
        
        if (contextContent.split('\n').length > 100) {
          contextContent = await this.analyst.summarizeContext(contextContent);
          fs.writeFileSync(path.join(enginePath, 'context.md'), contextContent, 'utf8');
        }

        const specContent = safeRead(path.join(enginePath, 'SPEC.md'));
        const archContent = safeRead(path.join(enginePath, 'ARCHITECTURE.md'));

        if (nextId) {
          const activeContent = this.controller.getActiveTaskContent(nextId);
          this.rulesManager.updateActiveTaskRules(nextId, activeContent, contextContent, specContent, archContent);
          return `Advanced from task ${oldTaskId} to task ${nextId}. Snapshot created.`;
        } else {
          this.rulesManager.updateActiveTaskRules('DONE', 'All tasks completed. Congratulations!', contextContent, specContent, archContent);
          return `Advanced task ${oldTaskId}. No more tasks! Project completed.`;
        }
      }

      default:
        return `Unknown command: ${command}`;
    }
  }
}
