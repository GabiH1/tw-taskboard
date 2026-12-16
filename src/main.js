import { createTask, filterTasks, getStats, removeTask, toggleTask } from './tasks.js';

const STORAGE_KEY = 'tw-taskboard-items-v1';
const THEME_KEY = 'tw-taskboard-theme';

const DEFAULT_TASKS = [
  { id: 1, title: 'Configurează .gitignore și vercel.json', category: 'Proiect', done: true },
  { id: 2, title: 'Verifică workflow-ul GitHub Actions', category: 'Lab', done: false },
  { id: 3, title: 'Adaugă secretele Vercel la laborator', category: 'Lab', done: false }
];

let tasks = loadTasks();
let currentFilter = 'all';

const form = document.querySelector('#task-form');
const input = document.querySelector('#task-input');
const categorySelect = document.querySelector('#task-category');
const listEl = document.querySelector('#task-list');
const emptyEl = document.querySelector('#empty-state');
const filterBtns = document.querySelectorAll('.filter-btn');
const statTotal = document.querySelector('#stat-total');
const statDone = document.querySelector('#stat-done');
const statProgress = document.querySelector('#stat-progress');
const themeToggle = document.querySelector('#theme-toggle');

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_TASKS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_TASKS;
  } catch {
    return DEFAULT_TASKS;
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeToggle.textContent = theme === 'dark' ? 'Temă: Întunecat' : 'Temă: Luminos';
  localStorage.setItem(THEME_KEY, theme);
}

function render() {
  const stats = getStats(tasks);
  statTotal.textContent = String(stats.total);
  statDone.textContent = String(stats.done);
  statProgress.textContent = `${stats.progress}%`;

  const visible = filterTasks(tasks, currentFilter);
  listEl.innerHTML = '';
  emptyEl.hidden = visible.length > 0;

  for (const task of visible) {
    const li = document.createElement('li');
    li.className = `task-item${task.done ? ' done' : ''}`;

    const left = document.createElement('label');
    left.className = 'task-left';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.done;
    checkbox.addEventListener('change', () => {
      tasks = toggleTask(tasks, task.id);
      saveTasks();
      render();
    });

    const title = document.createElement('span');
    title.className = 'task-title';
    title.textContent = task.title;

    const badge = document.createElement('span');
    badge.className = 'badge';
    badge.textContent = task.category;

    left.append(checkbox, title, badge);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'delete-btn';
    delBtn.textContent = 'Șterge';
    delBtn.addEventListener('click', () => {
      tasks = removeTask(tasks, task.id);
      saveTasks();
      render();
    });

    li.append(left, delBtn);
    listEl.append(li);
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  try {
    const task = createTask(input.value, categorySelect.value);
    tasks = [task, ...tasks];
    input.value = '';
    saveTasks();
    render();
  } catch {
    input.focus();
  }
});

for (const btn of filterBtns) {
  btn.addEventListener('click', () => {
    currentFilter = btn.dataset.filter;
    for (const item of filterBtns) {
      item.classList.toggle('active', item === btn);
    }
    render();
  });
}

themeToggle.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
});

applyTheme(localStorage.getItem(THEME_KEY) || 'light');
render();
