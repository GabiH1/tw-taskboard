/**
 * Create a new task object with normalized title and category.
 * @param {string} title
 * @param {string} [category='Lab']
 * @param {number} [id=Date.now()]
 */
export function createTask(title, category = 'Lab', id = Date.now()) {
  const trimmed = title.trim();
  if (!trimmed) {
    throw new Error('Task title cannot be empty');
  }
  return {
    id,
    title: trimmed,
    category,
    done: false
  };
}

/**
 * Toggle completion state for a task matching id.
 * @param {Array} tasks
 * @param {number} id
 */
export function toggleTask(tasks, id) {
  return tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task));
}

/**
 * Remove a task matching id.
 * @param {Array} tasks
 * @param {number} id
 */
export function removeTask(tasks, id) {
  return tasks.filter((task) => task.id !== id);
}

/**
 * Filter tasks by 'all', 'active', or 'completed'.
 * @param {Array} tasks
 * @param {'all'|'active'|'completed'} filter
 */
export function filterTasks(tasks, filter) {
  if (filter === 'active') return tasks.filter((task) => !task.done);
  if (filter === 'completed') return tasks.filter((task) => task.done);
  return tasks;
}

/**
 * Compute total, completed count, and completion percentage.
 * @param {Array} tasks
 */
export function getStats(tasks) {
  const total = tasks.length;
  const done = tasks.filter((task) => task.done).length;
  const progress = total === 0 ? 0 : Math.round((done / total) * 100);
  return { total, done, progress };
}
