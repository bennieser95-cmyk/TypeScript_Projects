import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import type { Server } from 'node:http';
import { createApp } from './app.ts';
import { TaskStore } from './store.ts';

let server: Server;
let file: string;
let base: string;
const input = { title: '  Aufgabe  ', description: 'Details', status: 'open', priority: 'medium', dueDate: null } as const;

before(async () => {
  file = join(process.cwd(), `test-tasks-${randomUUID()}.json`);
  server = createApp(new TaskStore(file)).listen(0, '127.0.0.1');
  await new Promise<void>(resolve => server.once('listening', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Kein Test-Port verfügbar.');
  base = `http://127.0.0.1:${address.port}/api/tasks`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  await rm(file, { force: true });
});

test('Aufgaben erstellen, dauerhaft speichern, bearbeiten und löschen', async () => {
  const create = await fetch(base, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
  assert.equal(create.status, 201);
  const task = await create.json() as { id: string; title: string; createdAt: string };
  assert.equal(task.title, 'Aufgabe');
  const stored = await new TaskStore(file).list();
  assert.equal(stored[0].id, task.id);
  const update = await fetch(`${base}/${task.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...input, status: 'done' }) });
  assert.equal(update.status, 200);
  const updated = await update.json() as { status: string; createdAt: string };
  assert.equal(updated.status, 'done');
  assert.equal(updated.createdAt, task.createdAt);
  assert.equal((await fetch(`${base}/${task.id}`, { method: 'DELETE' })).status, 204);
  assert.equal((await fetch(`${base}/${task.id}`, { method: 'DELETE' })).status, 404);
});

test('Ungültige Eingaben werden abgelehnt', async () => {
  for (const invalid of [{ ...input, title: ' ' }, { ...input, status: 'unknown' }, { ...input, dueDate: '2025-02-30' }]) {
    const response = await fetch(base, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(invalid) });
    assert.equal(response.status, 400);
  }
});

test('Gleichzeitige Schreibzugriffe verlieren keine Aufgaben', async () => {
  const responses = await Promise.all(Array.from({ length: 10 }, (_, i) =>
    fetch(base, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...input, title: `Task ${i}` }) })
  ));
  assert.ok(responses.every(response => response.status === 201));
  const tasks = await (await fetch(base)).json() as unknown[];
  assert.equal(tasks.length, 10);
});

test('Ungültige Anfrageformate erhalten passende Clientfehler', async () => {
  const malformed = await fetch(base, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
  assert.equal(malformed.status, 400);
  const unsupported = await fetch(base, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=unknown' }, body: '{}' });
  assert.equal(unsupported.status, 415);
  const invalidPath = await fetch(`${base}/%zz`, { method: 'DELETE' });
  assert.equal(invalidPath.status, 400);
});

test('Beschädigte Aufgabendateien werden nicht überschrieben und die Warteschlange erholt sich', async () => {
  const original = await readFile(file, 'utf8');
  const corrupt = JSON.stringify([null]);
  await writeFile(file, corrupt, 'utf8');
  const store = new TaskStore(file);
  await assert.rejects(store.list());
  await assert.rejects(store.create(input));
  assert.equal(await readFile(file, 'utf8'), corrupt);
  await writeFile(file, original, 'utf8');
  assert.equal((await store.list()).length, 10);
});
