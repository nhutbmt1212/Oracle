import { TaskController } from './controller';
import { Watcher } from './watcher';
import { RulesManager } from './rulesManager';
import { AnalystAI } from './analyst';

export class OracleExtension {
  private controller: TaskController;
  private watcher: Watcher;
  private rulesManager: RulesManager;
  private analyst: AnalystAI;

  constructor(workspaceDir: string) {
    this.controller = new TaskController(workspaceDir);
    this.watcher = new Watcher(workspaceDir);
    this.rulesManager = new RulesManager(workspaceDir);
    this.analyst = new AnalystAI(process.env.ORACLE_AI_KEY || 'dummy-key');
  }

  public async handleCommand(command: string, ...args: string[]): Promise<string> {
    switch (command) {
      case '/init-project':
        this.controller.init(args[0] || 'App', args[1] || 'NodeJS');
        const manifest = this.controller.getManifest();
        const activeContent = this.controller.getActiveTaskContent(manifest.meta.currentTaskId);
        this.rulesManager.updateActiveTaskRules(manifest.meta.currentTaskId, activeContent);
        return 'Project initialized with Oracle task structures.';

      case '/check-status':
        const diff = await this.watcher.getWorkspaceDiff();
        const curManifest = this.controller.getManifest();
        const curActive = this.controller.getActiveTaskContent(curManifest.meta.currentTaskId);
        const result = await this.analyst.validateDiffReal(diff, curActive);
        if (!result.valid) {
          return `ALERT: ${result.reason}`;
        }
        return `Current task ${curManifest.meta.currentTaskId} is on track!`;

      default:
        return `Unknown command: ${command}`;
    }
  }
}
