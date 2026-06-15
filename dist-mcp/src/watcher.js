"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Watcher = void 0;
const simple_git_1 = require("simple-git");
class Watcher {
    git;
    constructor(workspaceDir) {
        this.git = (0, simple_git_1.simpleGit)(workspaceDir);
    }
    async getWorkspaceDiff() {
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
        }
        catch (err) {
            return `Failed to fetch diff: ${err.message}`;
        }
    }
    async createSnapshot(taskId) {
        try {
            const isRepo = await this.git.checkIsRepo();
            if (!isRepo)
                return;
            await this.git.stash(['save', `oracle-snapshot-${taskId}`]);
        }
        catch (err) {
            console.error('Failed to create snapshot:', err);
        }
    }
    async rollback(taskId) {
        try {
            const isRepo = await this.git.checkIsRepo();
            if (!isRepo)
                return;
            const stashes = await this.git.stashList();
            const stashIndex = stashes.all.findIndex(s => s.message.includes(`oracle-snapshot-${taskId}`));
            if (stashIndex !== -1) {
                await this.git.stash(['apply', `stash@{${stashIndex}}`]);
            }
        }
        catch (err) {
            console.error('Failed to rollback:', err);
        }
    }
}
exports.Watcher = Watcher;
//# sourceMappingURL=watcher.js.map