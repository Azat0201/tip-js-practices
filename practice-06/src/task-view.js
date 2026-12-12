const PRIORITY_LABELS = Object.freeze({
  low: "Низкий",
  medium: "Средний",
  high: "Высокий",
});

function createActionButton(action, label) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.action = action;

  const span = document.createElement("span");
  span.className = "action-label";
  span.textContent = label;
  button.append(span);

  return button;
}

export function createTaskElement(task, category) {
  const li = document.createElement("li");
  li.className = "task-card";
  li.dataset.taskId = String(task.id);
  li.classList.toggle("is-completed", task.completed);

  const title = document.createElement("h3");
  title.className = "task-title";
  title.textContent = task.title;

  const meta = document.createElement("div");
  meta.className = "task-meta";

  const status = document.createElement("span");
  status.className = "task-status";
  status.textContent = task.completed ? "Выполнена" : "В работе";

  const priority = document.createElement("span");
  priority.className = "task-priority";
  priority.textContent = PRIORITY_LABELS[task.priority] ?? task.priority;

  const categoryBadge = document.createElement("span");
  categoryBadge.className = "task-category";
  categoryBadge.textContent = category?.name ?? "Без категории";

  meta.append(status, priority, categoryBadge);

  const actions = document.createElement("div");
  actions.className = "task-actions";

  const toggleButton = createActionButton("toggle", "Выполнена");
  toggleButton.setAttribute("aria-pressed", String(task.completed));
  const editButton = createActionButton("edit", "Изменить");
  const deleteButton = createActionButton("delete", "Удалить");

  actions.append(toggleButton, editButton, deleteButton);
  li.append(title, meta, actions);
  return li;
}

export function renderTaskList(list, tasks, categories = []) {
  const categoriesById = new Map(categories.map((cat) => [cat.id, cat]));
  const elements = tasks.map((task) => createTaskElement(task, categoriesById.get(task.categoryId)));
  list.replaceChildren(...elements);
}
