import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'yaml';

export interface PlannedTask {
  id: string;
  file: string;         // primary file
  files?: string[];     // all files touched (monorepo / multi-file tasks)
  desc: string;
  instruction: string;
}

// Mirrors the same check in controller.ts:getActiveTaskContent (GAP-13)
// Prevents path traversal when task IDs are used in file paths
const VALID_TASK_ID = /^[a-zA-Z0-9._-]+$/;
function validateTaskId(id: string): void {
  if (!VALID_TASK_ID.test(id)) {
    throw new Error(`Invalid taskId "${id}": only alphanumeric, dot, underscore, and dash are allowed.`);
  }
}

export class Planner {
  private enginePath: string;

  constructor(workspaceDir: string) {
    this.enginePath = path.join(workspaceDir, '.engine');
  }

  public async mutatePlan(tasks: PlannedTask[]): Promise<void> {
    const manifestPath = path.join(this.enginePath, 'manifest.yaml');
    if (!fs.existsSync(manifestPath)) return;

    const content = fs.readFileSync(manifestPath, 'utf8');
    const manifest = yaml.parse(content);

    const tasksDir = path.join(this.enginePath, 'tasks');
    if (!fs.existsSync(tasksDir)) fs.mkdirSync(tasksDir);

    for (const task of tasks) {
      validateTaskId(task.id);

      manifest.tasks.push({
        id: task.id,
        file: task.file,
        ...(task.files?.length ? { files: task.files } : {}),
        desc: task.desc,
        status: 'PENDING'
      });

      const filesList = task.files?.length
        ? task.files.map(f => `- \`${f}\``).join('\n')
        : `- \`${task.file}\``;

      fs.writeFileSync(
        path.join(tasksDir, `task-${task.id}.md`),
        `# Task ${task.id}: ${task.desc}\n\n**Files:**\n${filesList}\n\n${task.instruction}`,
        'utf8'
      );
    }

    // Auto-advance placeholder 'setup' task when real tasks are first injected.
    // Keeps manifest in sync after the brainstorm → modify_plan flow.
    const currentTask = manifest.tasks.find((t: any) => t.id === manifest.meta.currentTaskId);
    if (
      manifest.meta.currentTaskId === 'setup' &&
      currentTask?.status === 'PENDING' &&
      tasks.length > 0
    ) {
      currentTask.status = 'DONE';
      manifest.meta.currentTaskId = tasks[0].id;
    }

    fs.writeFileSync(manifestPath, yaml.stringify(manifest), 'utf8');
  }
  /**
   * Inserts a blocking task immediately before the target task in the DAG.
   * Shifts currentTaskId to the new blocking task so it runs first.
   *
   * @param targetTaskId - ID of the task to insert before
   * @param newTaskId - ID of the new blocking task
   * @param desc - Description of the new blocking task
   */
  public async insertBlockingTask(targetTaskId: string, newTaskId: string, desc: string): Promise<void> {
    const manifestPath = path.join(this.enginePath, 'manifest.yaml');
    if (!fs.existsSync(manifestPath)) return;

    const content = fs.readFileSync(manifestPath, 'utf8');
    const manifest = yaml.parse(content);

    const targetIndex = manifest.tasks.findIndex((t: any) => t.id === targetTaskId);
    if (targetIndex === -1) {
      // Target task not found — no-op
      return;
    }

    validateTaskId(newTaskId);

    // Insert the blocking task BEFORE the target task
    manifest.tasks.splice(targetIndex, 0, {
      id: newTaskId,
      file: 'auto-determined',
      desc: desc,
      status: 'PENDING'  // GAP-11 fix: must match Manifest interface 'PENDING' | 'DONE'
    });

    // Shift current execution pointer to the new blocking task
    manifest.meta.currentTaskId = newTaskId;

    fs.writeFileSync(manifestPath, yaml.stringify(manifest), 'utf8');
  }
}
