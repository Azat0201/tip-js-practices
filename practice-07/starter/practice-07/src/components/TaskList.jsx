import TaskItem from './TaskItem.jsx';

export default function TaskList({ tasks }) {
  if (!tasks || tasks.length === 0) {
    return (
      <section aria-label="Список задач">
        <h2>Задачи</h2>
        <p>Список задач пуст</p>
      </section>
    );
  }

  return (
    <section aria-label="Список задач">
      <h2>Задачи ({tasks.length})</h2>
      <ul>
        {tasks.map((task) => (
          <TaskItem key={task.id} task={task} />
        ))}
      </ul>
    </section>
  );
}
