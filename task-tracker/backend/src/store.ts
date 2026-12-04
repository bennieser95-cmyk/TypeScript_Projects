import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { parseTask, type Task, type TaskInput } from './task.ts';

export class TaskStore {
  private queue: Promise<void> = Promise.resolve();

  private readonly file: string;

  constructor(file: string) {
    this.file = file;
  }

  private async read(): Promise<Task[]> {
    let data: string;
    try {
      data = await readFile(this.file, 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
      throw error;
    }
    const tasks: unknown = JSON.parse(data);
    if (!Array.isArray(tasks) || !tasks.every(task =>
      parseTask(task) !== null &&
      typeof task.id === 'string' && task.id.length > 0 &&
      typeof task.createdAt === 'string' && !Number.isNaN(Date.parse(task.createdAt)) &&
      typeof task.updatedAt === 'string' && !Number.isNaN(Date.parse(task.updatedAt))
    )) throw new Error('Die Aufgabendatei enthält ungültige Aufgaben.');
    return tasks as Task[];
  }

  private async write(tasks: Task[]): Promise<void> {
    await mkdir(dirname(this.file), { recursive: true });
    const temporaryFile = `${this.file}.${randomUUID()}.tmp`;
    await writeFile(temporaryFile, JSON.stringify(tasks, null, 2), 'utf8');
    await rename(temporaryFile, this.file);
  }

  private run<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.queue.then(operation);
    this.queue = result.then(() => undefined, () => undefined);
    return result;
  }

  list(): Promise<Task[]> {
    return this.run(() => this.read());
  }

  create(input: TaskInput): Promise<Task> {
    return this.run(async () => {
      const tasks = await this.read();
      const now = new Date().toISOString();
      const task: Task = { ...input, id: randomUUID(), createdAt: now, updatedAt: now };
      tasks.unshift(task);
      await this.write(tasks);
      return task;
    });
  }

  update(id: string, input: TaskInput): Promise<Task | null> {
    return this.run(async () => {
      const tasks = await this.read();
      const index = tasks.findIndex(task => task.id === id);
      if (index === -1) return null;
      const task: Task = { ...tasks[index], ...input, updatedAt: new Date().toISOString() };
      tasks[index] = task;
      await this.write(tasks);
      return task;
    });
  }

  delete(id: string): Promise<boolean> {
    return this.run(async () => {
      const tasks = await this.read();
      const remaining = tasks.filter(task => task.id !== id);
      if (remaining.length === tasks.length) return false;
      await this.write(remaining);
      return true;
    });
  }
}
