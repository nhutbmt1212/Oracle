import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';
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
    const safeRead = (p: string) => fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';

    switch (command) {
      case '/init-project': {
        this.controller.init(args[0] || 'App', args[1] || 'NodeJS');
        const manifest = this.controller.getManifest();
        const genPrompt = this.rulesManager.buildGenerationPrompt({
          projectName: manifest.meta.name,
          techStack: manifest.meta.techStack,
          isDraft: true,
          taskId: manifest.meta.currentTaskId,
        });
        return `Project initialized with Oracle task structures.\n${genPrompt}`;
      }

      case '/check-status': {
        const verifyCommand = args[0];
        const rulesValidation = this.rulesManager.validateRules();
        const rulesWarning = rulesValidation.valid
          ? ''
          : `⚠️ WARNING: .gemini/rules.md is incomplete. Missing: ${rulesValidation.missingSections.join(', ')}. Run \`update_blueprint\` to regenerate.\n\n`;

        if (verifyCommand) {
          try {
            // GAP-14: added timeout: 30s to prevent extension freeze on hanging commands
            execSync(verifyCommand, { cwd: this.controller['workspaceDir'], stdio: 'pipe', timeout: 30000 });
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
        return `${rulesWarning}Current task ${curManifest.meta.currentTaskId} is on track!`;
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

          // Capture currentTaskId before mutation to detect auto-advance
          const manifestBefore = this.controller.getManifest();
          const prevTaskId = manifestBefore.meta.currentTaskId;

          await this.planner.mutatePlan(tasks);

          // Sync rules.md if setup auto-advanced to first real task
          const manifestAfter = this.controller.getManifest();
          const newTaskId = manifestAfter.meta.currentTaskId;
          const autoAdvanced = newTaskId !== prevTaskId;

          if (autoAdvanced) {
            const activeContent = this.controller.getActiveTaskContent(newTaskId);
            this.rulesManager.updateActiveTaskSection(newTaskId, activeContent);
          }

          const advanceNote = autoAdvanced
            ? ` Auto-advanced from '${prevTaskId}' → task '${newTaskId}'.`
            : '';
          return `Plan updated successfully with ${tasks.length} new tasks.${advanceNote}`;
        } catch (e) {
          return `ALERT: Failed to parse tasks JSON: ${(e as Error).message}`;
        }
      }

      case '/update-blueprint': {
        const spec = args[0] || '';
        const arch = args[1] || '';
        this.controller.updateBlueprint(spec, arch);
        const blueprintManifest = this.controller.getManifest();
        const blueprintPrompt = this.rulesManager.buildGenerationPrompt({
          projectName: blueprintManifest.meta.name,
          techStack: blueprintManifest.meta.techStack,
          isDraft: false,
        });
        return `Blueprint (SPEC and ARCHITECTURE) updated successfully.\n${blueprintPrompt}`;
      }

      case '/advance-task': {
        const summary = args[0] || 'No summary provided.';
        const manifestBefore = this.controller.getManifest();
        const oldTaskId = manifestBefore.meta.currentTaskId;
        // GAP-07: Create git stash snapshot BEFORE committing so revert_task can restore it
        await this.watcher.createSnapshot(oldTaskId);
        const nextId = this.controller.advanceTask(summary);

        const enginePath = path.join(this.controller['workspaceDir'] || process.cwd(), '.engine');
        let contextContent = safeRead(path.join(enginePath, 'context.md'));

        if (contextContent.split('\n').length > 100) {
          contextContent = await this.analyst.summarizeContext(contextContent);
          fs.writeFileSync(path.join(enginePath, 'context.md'), contextContent, 'utf8');
        }

        if (nextId) {
          const activeContent = this.controller.getActiveTaskContent(nextId);
          this.rulesManager.updateActiveTaskSection(nextId, activeContent, contextContent);
          return `Advanced from task ${oldTaskId} to task ${nextId}. Snapshot created.`;
        } else {
          this.rulesManager.updateActiveTaskSection('DONE', 'All tasks completed. Congratulations!', contextContent);
          return `Advanced task ${oldTaskId}. No more tasks! Project completed.`;
        }
      }

      default:
        return `Unknown command: ${command}`;
    }
  }
}
