import { simpleGit, SimpleGit } from 'simple-git';

export class Watcher {
  private git: SimpleGit;

  constructor(workspaceDir: string) {
    this.git = simpleGit(workspaceDir);
  }

  public async getWorkspaceDiff(): Promise<string> {
    try {
      const isRepo = await this.git.checkIsRepo();
      if (!isRepo) {
        return 'Not a git repository. Cannot fetch diff.';
      }
      // Get unstaged and staged diffs combined for all file types
      const diff = await this.git.diff();
      const diffCached = await this.git.diff(['--cached']);
      const status = await this.git.status();

      let untrackedStr = '';
      if (status.not_added && status.not_added.length > 0) {
        untrackedStr = `\nUntracked files:\n${status.not_added.join('\n')}`;
      }

      return `${diff}\n${diffCached}${untrackedStr}`.trim();
    } catch (err) {
      return `Failed to fetch diff: ${(err as Error).message}`;
    }
  }

  public async createSnapshot(taskId: string): Promise<void> {
    try {
      const isRepo = await this.git.checkIsRepo();
      if (!isRepo) return;
      await this.git.stash(['save', `oracle-snapshot-${taskId}`]);
    } catch (err) {
      console.error('Failed to create snapshot:', err);
    }
  }

  public async rollback(taskId: string): Promise<void> {
    try {
      const isRepo = await this.git.checkIsRepo();
      if (!isRepo) return;
      const stashes = await this.git.stashList();
      const stashIndex = stashes.all.findIndex(s => s.message.includes(`oracle-snapshot-${taskId}`));
      if (stashIndex !== -1) {
        await this.git.stash(['apply', `stash@{${stashIndex}}`]);
      }
    } catch (err) {
      console.error('Failed to rollback:', err);
    }
  }
}
