import { useState } from 'react';
import {tasks as initialTasks, categories } from './data.js';
import TaskFilters from './components/TaskFilters.jsx';
import TaskList from './components/TaskList.jsx';

export default function App() {
  const [tasks] = useState(() => initialTasks.map((task) => ({ ...task })));
  const [filter, setFilter] = useState('all');

  const visibleTasks = tasks.filter((task) => {
    if (filter === 'active') return !task.completed;
    if (filter === 'completed') return task.completed;
    return true;
  });

  return (
    <main>
      <h1>Задачи на React</h1>
      <p>ПР7: клиентская фильтрация и условный рендеринг списка.</p>
      <p role="status">
        Всего в наборе {tasks.length} задач, категорий: {categories.length}.
      </p>
      <TaskFilters currentFilter={filter} onFilterChange={setFilter} />
      <TaskList tasks={visibleTasks} />
    </main>
  );
}
