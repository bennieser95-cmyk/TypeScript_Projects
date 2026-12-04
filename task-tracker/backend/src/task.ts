export const statuses = ['open', 'in-progress', 'done'] as const;
export const priorities = ['low', 'medium', 'high'] as const;

export type Status = typeof statuses[number];
export type Priority = typeof priorities[number];

export interface TaskInput {
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  dueDate: string | null;
}

export interface Task extends TaskInput {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export function parseTask(value: unknown): TaskInput | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  if (typeof input.title !== 'string' || !input.title.trim() || input.title.trim().length > 120 ||
      typeof input.description !== 'string' || input.description.length > 2000 ||
      typeof input.status !== 'string' || !statuses.some(status => status === input.status) ||
      typeof input.priority !== 'string' || !priorities.some(priority => priority === input.priority)) return null;

  if (input.dueDate !== null) {
    if (typeof input.dueDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(input.dueDate)) return null;
    const date = new Date(`${input.dueDate}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== input.dueDate) return null;
  }

  return {
    title: input.title.trim(),
    description: input.description.trim(),
    status: input.status as Status,
    priority: input.priority as Priority,
    dueDate: input.dueDate
  };
}
