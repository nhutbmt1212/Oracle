import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'yaml';

export interface Manifest {
  meta: {
    name: string;
    techStack: string;
    currentTaskId: string;
  };
  tasks: Array<{
    id: string;
    file: string;
    desc: string;
  }>;
}

export class TaskController {
  private enginePath: string;

  constructor(private workspaceDir: string) {
    this.enginePath = path.join(workspaceDir, '.engine');
  }

  public init(appName: string, techStack: string): void {
    if (!fs.existsSync(this.enginePath)) {
      fs.mkdirSync(this.enginePath, { recursive: true });
    }

    const manifest: Manifest = {
      meta: {
        name: appName,
        techStack: techStack,
        currentTaskId: '1.1'
      },
      tasks: [
        { id: '1.1', file: 'src/db.ts', desc: 'Initialize Database client' }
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
      path.join(taskDir, 'task-1.1.md'),
      '# Task 1.1: Initialize Database\n\nWrite db client initialization.',
      'utf8'
    );
  }

  public getManifest(): Manifest {
    const content = fs.readFileSync(path.join(this.enginePath, 'manifest.yaml'), 'utf8');
    return yaml.parse(content);
  }

  public getActiveTaskContent(taskId: string): string {
    return fs.readFileSync(path.join(this.enginePath, 'tasks', `task-${taskId}.md`), 'utf8');
  }
}
