export function selectTasks(tasks, filters = {}) {
  return tasks
    .filter((task) => {
      if (filters.completed !== null && filters.completed !== undefined) {
        return task.completed === filters.completed;
      }
      return true;
    })
    .map((task) => ({ ...task }));
}

export function findTask(tasks, id) {
  const found = tasks.find((task) => task.id === id);
  return found ? { ...found } : null;
}
