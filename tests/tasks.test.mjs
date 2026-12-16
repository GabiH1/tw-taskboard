import test from 'node:test';
import assert from 'node:assert/strict';
import { createTask, filterTasks, getStats, removeTask, toggleTask } from '../src/tasks.js';

test('createTask trims title and sets defaults', () => {
  const task = createTask('  Pregătește deploy  ', 'Proiect', 42);
  assert.deepEqual(task, {
    id: 42,
    title: 'Pregătește deploy',
    category: 'Proiect',
    done: false
  });
});

test('createTask rejects blank titles', () => {
  assert.throws(() => createTask('   '), /empty/);
});

test('toggleTask, removeTask, filterTasks and getStats work together', () => {
  const initial = [
    createTask('Task 1', 'Lab', 1),
    createTask('Task 2', 'Examen', 2)
  ];

  const toggled = toggleTask(initial, 1);
  assert.equal(toggled[0].done, true);
  assert.equal(filterTasks(toggled, 'completed').length, 1);
  assert.equal(filterTasks(toggled, 'active').length, 1);
  assert.deepEqual(getStats(toggled), { total: 2, done: 1, progress: 50 });

  const remaining = removeTask(toggled, 1);
  assert.equal(remaining.length, 1);
  assert.deepEqual(getStats(remaining), { total: 1, done: 0, progress: 0 });
});
