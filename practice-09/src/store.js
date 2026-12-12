import { categories as seedCategories, tasks as seedTasks } from './data.js';
import { selectTasks, findTask } from './task-service.js';

export function createStore() {
  const tasks = seedTasks.map((task) => ({ ...task }));
  const categories = seedCategories.map((category) => ({ ...category }));

  return {
    listTasks: (filters) => selectTasks(tasks, filters),
    getTask: (id) => findTask(tasks, id),
    listCategories: () => categories.map((category) => ({ ...category })),
    createTask: (data) => {
      const nextId = tasks.reduce((max, t) => Math.max(max, t.id), 0) + 1;
      const newTask = { id: nextId, ...data };
      tasks.push(newTask);
      return { ...newTask };
    },
  };
}
