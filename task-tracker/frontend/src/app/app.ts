import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, ElementRef, inject, OnInit, signal, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';

type Status = 'open' | 'in-progress' | 'done';
type Priority = 'low' | 'medium' | 'high';
type Filter = 'all' | Status;

interface TaskInput {
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  dueDate: string | null;
}

interface Task extends TaskInput {
  id: string;
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: 'app-root',
  imports: [DatePipe, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  private readonly http = inject(HttpClient);
  protected readonly tasks = signal<Task[]>([]);
  protected readonly filter = signal<Filter>('all');
  protected readonly search = signal('');
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly loadError = signal('');
  protected readonly editorOpen = signal(false);
  protected readonly editingId = signal<string | null>(null);
  protected form: TaskInput = this.emptyForm();
  private editorTrigger: HTMLElement | null = null;

  @ViewChild('editor') set editor(element: ElementRef<HTMLDialogElement> | undefined) {
    if (element && !element.nativeElement.open) element.nativeElement.showModal();
  }

  protected readonly filters: { value: Filter; label: string }[] = [
    { value: 'all', label: 'Alle Aufgaben' },
    { value: 'open', label: 'Offen' },
    { value: 'in-progress', label: 'In Arbeit' },
    { value: 'done', label: 'Erledigt' }
  ];
  protected readonly visibleTasks = computed(() => {
    const query = this.search().trim().toLocaleLowerCase();
    return this.tasks().filter(task =>
      (this.filter() === 'all' || task.status === this.filter()) &&
      (!query || `${task.title} ${task.description}`.toLocaleLowerCase().includes(query))
    );
  });
  protected readonly completed = computed(() => this.tasks().filter(task => task.status === 'done').length);
  protected readonly inProgress = computed(() => this.tasks().filter(task => task.status === 'in-progress').length);
  protected readonly open = computed(() => this.tasks().filter(task => task.status === 'open').length);
  protected readonly progress = computed(() => this.tasks().length ? Math.round(this.completed() / this.tasks().length * 100) : 0);

  ngOnInit(): void {
    this.loadTasks();
  }

  protected loadTasks(): void {
    if (this.saving()) return;
    this.loading.set(true);
    this.loadError.set('');
    this.http.get<Task[]>('/api/tasks').subscribe({
      next: tasks => { this.tasks.set(tasks); this.loading.set(false); },
      error: () => { this.loadError.set('Aufgaben konnten nicht geladen werden. Ist das Backend gestartet?'); this.loading.set(false); }
    });
  }

  protected newTask(): void {
    if (this.loading() || this.loadError() || this.saving()) return;
    this.form = this.emptyForm();
    this.editingId.set(null);
    this.editorTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.editorOpen.set(true);
    this.error.set('');
  }

  protected editTask(task: Task): void {
    if (this.saving()) return;
    this.form = { title: task.title, description: task.description, status: task.status, priority: task.priority, dueDate: task.dueDate };
    this.editingId.set(task.id);
    this.editorTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.editorOpen.set(true);
    this.error.set('');
  }

  protected closeEditor(): void {
    if (this.saving()) return;
    this.editorOpen.set(false);
    this.error.set('');
    const trigger = this.editorTrigger;
    this.editorTrigger = null;
    requestAnimationFrame(() => {
      (trigger?.isConnected ? trigger : document.getElementById('new-task'))?.focus();
    });
  }

  protected cancelEditor(event: Event): void {
    event.preventDefault();
    this.closeEditor();
  }

  protected saveTask(): void {
    if (!this.form.title.trim() || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    const input = { ...this.form, dueDate: this.form.dueDate || null };
    const id = this.editingId();
    const request = id ? this.http.put<Task>(`/api/tasks/${id}`, input) : this.http.post<Task>('/api/tasks', input);
    request.subscribe({
      next: task => {
        this.tasks.update(tasks => id ? tasks.map(item => item.id === id ? task : item) : [task, ...tasks]);
        this.saving.set(false);
        this.closeEditor();
      },
      error: () => { this.error.set('Aufgabe konnte nicht gespeichert werden. Bitte überprüfe deine Eingaben und versuche es erneut.'); this.saving.set(false); }
    });
  }

  protected changeStatus(task: Task, status: Status): void {
    if (this.saving() || this.loading()) return;
    const input: TaskInput = { title: task.title, description: task.description, priority: task.priority, dueDate: task.dueDate, status };
    this.error.set('');
    this.saving.set(true);
    this.http.put<Task>(`/api/tasks/${task.id}`, input).subscribe({
      next: updated => { this.tasks.update(tasks => tasks.map(item => item.id === task.id ? updated : item)); this.saving.set(false); },
      error: () => { this.error.set('Status konnte nicht geändert werden.'); this.saving.set(false); }
    });
  }

  protected deleteTask(task: Task): void {
    if (this.saving() || this.loading()) return;
    if (!window.confirm(`„${task.title}“ wirklich löschen?`)) return;
    this.error.set('');
    this.saving.set(true);
    this.http.delete(`/api/tasks/${task.id}`).subscribe({
      next: () => { this.tasks.update(tasks => tasks.filter(item => item.id !== task.id)); this.saving.set(false); },
      error: () => { this.error.set('Aufgabe konnte nicht gelöscht werden.'); this.saving.set(false); }
    });
  }

  protected statusLabel(status: Status): string {
    return { open: 'Offen', 'in-progress': 'In Arbeit', done: 'Erledigt' }[status];
  }

  protected priorityLabel(priority: Priority): string {
    return { low: 'Niedrig', medium: 'Mittel', high: 'Hoch' }[priority];
  }

  private emptyForm(): TaskInput {
    return { title: '', description: '', status: 'open', priority: 'medium', dueDate: null };
  }
}
