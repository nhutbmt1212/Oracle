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
      return `${diff}\n${diffCached}`.trim();
    } catch (err) {
      return `Failed to fetch diff: ${(err as Error).message}`;
    }
  }
}
