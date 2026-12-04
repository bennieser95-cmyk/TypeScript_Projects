import express, { type ErrorRequestHandler } from 'express';
import { TaskStore } from './store.ts';
import { parseTask } from './task.ts';

export function createApp(store: TaskStore) {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/tasks', async (_req, res) => {
    res.json(await store.list());
  });

  app.post('/api/tasks', async (req, res) => {
    const input = parseTask(req.body);
    if (!input) {
      res.status(400).json({ error: 'Bitte überprüfe die Aufgabenangaben.' });
      return;
    }
    res.status(201).json(await store.create(input));
  });

  app.put('/api/tasks/:id', async (req, res) => {
    const input = parseTask(req.body);
    if (!input) {
      res.status(400).json({ error: 'Bitte überprüfe die Aufgabenangaben.' });
      return;
    }
    const task = await store.update(req.params.id, input);
    if (!task) {
      res.status(404).json({ error: 'Aufgabe nicht gefunden.' });
      return;
    }
    res.json(task);
  });

  app.delete('/api/tasks/:id', async (req, res) => {
    if (!await store.delete(req.params.id)) {
      res.status(404).json({ error: 'Aufgabe nicht gefunden.' });
      return;
    }
    res.status(204).end();
  });

  const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
    if (error instanceof Error && 'status' in error) {
      if (error.status === 400) {
        res.status(400).json({ error: error instanceof SyntaxError ? 'Ungültiges JSON.' : 'Ungültige Anfrage.' });
        return;
      }
      if (error.status === 413) {
        res.status(413).json({ error: 'Anfrage ist zu groß.' });
        return;
      }
      if (error.status === 415) {
        res.status(415).json({ error: 'Nicht unterstütztes Anfrageformat.' });
        return;
      }
    }
    console.error('API-Fehler:', error);
    res.status(500).json({ error: 'Die Anfrage konnte nicht verarbeitet werden.' });
  };
  app.use(errorHandler);
  return app;
}
