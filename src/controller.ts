import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'yaml';
import { validateTaskId, TASK_ID_ALL_DONE } from './utils';

export interface Manifest {
  meta: {
    name: string;
    techStack: string;
    currentTaskId: string;
    mode?: 'standard' | 'research'; // research mode: DS/notebook projects, verify optional
  };
  tasks: Array<{
    id: string;
    file: string;            // primary file (shown in STATUS.md)
    files?: string[];        // all files touched — monorepo / multi-file tasks
    desc: string;
    instruction?: string;
    status?: 'PENDING' | 'DONE';
    dependsOn?: string[];
    retryCount?: number;
  }>;
}

export class TaskController {
  private enginePath: string;

  constructor(private workspaceDir: string) {
    this.enginePath = path.join(workspaceDir, '.engine');
  }

  /** Returns the workspace root directory this controller is bound to. */
  public getWorkspaceDir(): string {
    return this.workspaceDir;
  }

  public init(appName: string, techStack: string): void {
    const manifestPath = path.join(this.enginePath, 'manifest.yaml');
    if (fs.existsSync(manifestPath)) {
      throw new Error('Oracle is already initialized in this workspace. Please use Modify Plan instead of initializing again to avoid data loss.');
    }

    // Auto-init git for non-tech users
    const gitPath = path.join(this.workspaceDir, '.git');
    if (!fs.existsSync(gitPath)) {
      const { execSync } = require('child_process');
      try {
        execSync('git init', { cwd: this.workspaceDir });
      } catch (e) {
        console.error('Failed to auto-init git:', e);
      }
    }
    
    // Ensure .engine is not ignored so manifest states are committed automatically
    const gitignorePath = path.join(this.workspaceDir, '.gitignore');
    if (!fs.existsSync(gitignorePath)) {
      fs.writeFileSync(gitignorePath, 'node_modules\n.env\ndist\nbuild\n.DS_Store\n', 'utf8');
    } else {
      let ignoreContent = fs.readFileSync(gitignorePath, 'utf8');
      if (ignoreContent.includes('.engine')) {
        ignoreContent = ignoreContent.replace(/^.*\.engine.*$/gm, '');
        fs.writeFileSync(gitignorePath, ignoreContent, 'utf8');
      }
    }

    if (!fs.existsSync(this.enginePath)) {
      fs.mkdirSync(this.enginePath, { recursive: true });
    }

    fs.writeFileSync(
      path.join(this.enginePath, 'SPEC.md'),
      '# Product Specification (PRD)\n\n## 1. Business Rules\n- Define core logic here.\n\n## 2. User Flows\n- Define user actions here.\n\n## 3. UI/UX Guidelines\n- Define design system here.\n',
      'utf8'
    );

    fs.writeFileSync(
      path.join(this.enginePath, 'ARCHITECTURE.md'),
      `# Technical Architecture\n\n## 1. Tech Stack\n- ${techStack}\n\n## 2. Project Structure\n- Define folder structure here.\n\n## 3. Data Models\n- Define schemas here.\n\n## 4. API Contracts\n- Define API interfaces here.\n`,
      'utf8'
    );

    const manifest: Manifest = {
      meta: {
        name: appName,
        techStack: techStack,
        currentTaskId: 'setup'
      },
      tasks: [
        { id: 'setup', file: 'project-root', desc: 'Initial project setup and configuration', status: 'PENDING' }
      ]
    };

    fs.writeFileSync(
      path.join(this.enginePath, 'manifest.yaml'),
      yaml.stringify(manifest),
      'utf8'
    );

    const taskDir = path.join(this.enginePath, 'tasks');
    if (!fs.existsSync(taskDir)) {
      fs.mkdirSync(taskDir);
    }

    fs.writeFileSync(
      path.join(taskDir, 'task-setup.md'),
      '# Task: Initial Setup\n\nPlease set up the initial project structure or define the first requirements using the /modify-plan tool.',
      'utf8'
    );
  }

  public updateBlueprint(specContent: string, archContent: string): void {
    if (!fs.existsSync(this.enginePath)) {
      fs.mkdirSync(this.enginePath, { recursive: true });
    }
    if (specContent) {
      fs.writeFileSync(path.join(this.enginePath, 'SPEC.md'), specContent, 'utf8');
    }
    if (archContent) {
      fs.writeFileSync(path.join(this.enginePath, 'ARCHITECTURE.md'), archContent, 'utf8');
    }
  }

  public getReadyTasks(manifest: Manifest): typeof manifest.tasks {
    const doneIds = new Set(manifest.tasks.filter(t => t.status === 'DONE').map(t => t.id));
    return manifest.tasks.filter(t => {
      if (t.status === 'DONE') return false;
      if (!t.dependsOn || t.dependsOn.length === 0) return true;
      return t.dependsOn.every(dep => doneIds.has(dep));
    });
  }

  public getManifest(): Manifest {
    const content = fs.readFileSync(path.join(this.enginePath, 'manifest.yaml'), 'utf8');
    // Detect git merge conflict markers — prevents silent corruption in team environments
    if (content.includes('<<<<<<<')) {
      throw new Error('MANIFEST CONFLICT: manifest.yaml has unresolved git merge conflicts. Resolve them manually before continuing.');
    }
    return yaml.parse(content);
  }

  public getActiveTaskContent(taskId: string): string {
    validateTaskId(taskId);
    return fs.readFileSync(path.join(this.enginePath, 'tasks', `task-${taskId}.md`), 'utf8');
  }

  public advanceTask(summary: string): string | null {
    const manifest = this.getManifest();
    const currentId = manifest.meta.currentTaskId;

    // Mark current as DONE
    const currentTask = manifest.tasks.find(t => t.id === currentId);
    if (currentTask) currentTask.status = 'DONE';

    // Append context
    const contextPath = path.join(this.enginePath, 'context.md');
    const timestamp = new Date().toISOString();
    const contextEntry = `\n## Task ${currentId} Completed (${timestamp})\n${summary}\n`;
    if (fs.existsSync(contextPath)) {
      fs.appendFileSync(contextPath, contextEntry, 'utf8');
    } else {
      fs.writeFileSync(contextPath, `# Project Context\n${contextEntry}`, 'utf8');
    }

    // Commit completed work so it's captured in the snapshot history
    try {
      execSync('git add .', { cwd: this.workspaceDir });
      execSync(`git commit -m "oracle: complete task ${currentId}"`, { cwd: this.workspaceDir });
    } catch {
      // Ignored: git may not be initialized or workspace may be clean
    }

    // Find next ready tasks
    const readyTasks = this.getReadyTasks(manifest);
    
    // Render STATUS.md
    let statusMd = `# Project Status: ${manifest.meta.name}\n\n`;
    statusMd += `**Tech Stack**: ${manifest.meta.techStack}\n`;
    statusMd += `**Current Task**: ${readyTasks.length > 0 ? readyTasks[0].id : 'DONE'}\n\n`;
    statusMd += `## Tasks\n`;
    for (const t of manifest.tasks) {
      const mark = t.status === 'DONE' ? '[x]' : (readyTasks.find(rt => rt.id === t.id) ? '[/]' : '[ ]');
      const fileDisplay = t.files?.length
        ? t.files.slice(0, 2).join(', ') + (t.files.length > 2 ? ` +${t.files.length - 2} more` : '')
        : t.file;
      statusMd += `- ${mark} **Task ${t.id}**: ${t.desc} (\`${fileDisplay}\`)\n`;
    }
    
    const readyTasksForMeta = this.getReadyTasks(manifest);
    if (readyTasksForMeta.length > 0) {
      manifest.meta.currentTaskId = readyTasksForMeta[0].id;
    } else {
      manifest.meta.currentTaskId = TASK_ID_ALL_DONE;
    }

    fs.writeFileSync(path.join(this.enginePath, 'manifest.yaml'), yaml.stringify(manifest), 'utf8');

    fs.writeFileSync(path.join(this.workspaceDir, 'STATUS.md'), statusMd, 'utf8');

    if (readyTasks.length > 0) {
      return readyTasks[0].id;
    }

    return null;
  }

  public incrementRetry(): number {
    const manifest = this.getManifest();
    const currentId = manifest.meta.currentTaskId;
    
    if (currentId === TASK_ID_ALL_DONE) return 0;

    const currentTask = manifest.tasks.find(t => t.id === currentId);
    if (!currentTask) return 0;

    currentTask.retryCount = (currentTask.retryCount || 0) + 1;
    fs.writeFileSync(path.join(this.enginePath, 'manifest.yaml'), yaml.stringify(manifest), 'utf8');
    
    return currentTask.retryCount;
  }
}
