import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'yaml';
import { GoogleGenAI, Type, Schema } from '@google/genai';

export class Planner {
  private enginePath: string;
  private ai: GoogleGenAI;

  constructor(workspaceDir: string) {
    this.enginePath = path.join(workspaceDir, '.engine');
    this.ai = new GoogleGenAI({ apiKey: process.env.ORACLE_AI_KEY || 'dummy' });
  }

  public async generateStrictPlan(requirement: string, manifestContent: string): Promise<any[]> {
    if (process.env.ORACLE_AI_KEY === 'dummy' || !process.env.ORACLE_AI_KEY) {
      // Mock response if no key is provided
      return [{
        id: `auto-${Date.now()}`,
        file: 'src/auto-feature.ts',
        desc: `[AUTO] ${requirement}`,
        instruction: `Implement ${requirement}\n\n- Write unit tests first.\n- Ensure strict isolation.`
      }];
    }

    const responseSchema: Schema = {
      type: Type.ARRAY,
      description: "A list of atomic tasks.",
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING, description: "A unique semantic ID like 2.1" },
          file: { type: Type.STRING, description: "The single primary file this task modifies." },
          desc: { type: Type.STRING, description: "Short description." },
          instruction: { type: Type.STRING, description: "Detailed Markdown instruction for the subagent. Must include TDD approach." }
        },
        required: ["id", "file", "desc", "instruction"]
      }
    };

    const prompt = `You are a strict Project Oracle AI Planner.
The user wants to add a feature to the project: "${requirement}".
Current manifest state:
${manifestContent}

Break down this requirement into atomic tasks.
Rules:
- Each task must focus on 1-2 files.
- Start with tests if applicable (TDD).
- Provide clear, detailed instructions for a subagent to follow.
- Return a JSON array matching the schema.`;

    const response = await this.ai.models.generateContent({
      model: 'gemini-2.5-pro',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: responseSchema,
      }
    });

    if (!response.text) return [];
    try {
      return JSON.parse(response.text);
    } catch (e) {
      return [];
    }
  }

  public async mutatePlan(newRequirements: string): Promise<void> {
    const manifestPath = path.join(this.enginePath, 'manifest.yaml');
    if (!fs.existsSync(manifestPath)) return;

    const content = fs.readFileSync(manifestPath, 'utf8');
    const manifest = yaml.parse(content);

    const generatedTasks = await this.generateStrictPlan(newRequirements, content);

    const tasksDir = path.join(this.enginePath, 'tasks');
    if (!fs.existsSync(tasksDir)) fs.mkdirSync(tasksDir);

    for (const task of generatedTasks) {
      manifest.tasks.push({
        id: task.id,
        file: task.file,
        desc: task.desc,
        status: 'PENDING'
      });

      fs.writeFileSync(
        path.join(tasksDir, `task-${task.id}.md`),
        `# Task ${task.id}: ${task.desc}\n\n${task.instruction}`,
        'utf8'
      );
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

    // Insert the blocking task BEFORE the target task
    manifest.tasks.splice(targetIndex, 0, {
      id: newTaskId,
      file: 'auto-determined',
      desc: desc,
      status: 'pending'
    });

    // Shift current execution pointer to the new blocking task
    manifest.meta.currentTaskId = newTaskId;

    fs.writeFileSync(manifestPath, yaml.stringify(manifest), 'utf8');
  }
}
