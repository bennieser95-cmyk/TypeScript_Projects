import { resolve } from 'node:path';
import { createApp } from './app.ts';
import { TaskStore } from './store.ts';

const port = Number(process.env.PORT ?? 3000);
const file = resolve(process.env.TASKS_FILE ?? 'data/tasks.json');
createApp(new TaskStore(file)).listen(port, '127.0.0.1', () => {
  console.log(`API läuft auf http://127.0.0.1:${port}`);
});
