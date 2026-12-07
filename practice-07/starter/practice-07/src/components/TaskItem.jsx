export default function TaskItem({ task }) {
  return (
    <li>
      <strong>{task.title}</strong> —{' '}
      <span>{task.completed ? '✅ Завершена' : '⏳ В работе'}</span>
    </li>
  );
}
