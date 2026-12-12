async function createTask(draft, options = {}) {
  const payload = await client.requestJson("/tasks", {
    ...options,
    method: "POST",
    body: {
      title: draft.title,
      priority: draft.priority,
      categoryId: draft.categoryId,
    },
  });
  const task = payload?.data;
  assertValidTask(task);
  return task;
}

async function updateTask(id, changes, options = {}) {
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new Error("Некорректный id задачи.");
  }
  const payload = await client.requestJson(`/tasks/${id}`, {
    ...options,
    method: "PATCH",
    body: changes,
  });
  const task = payload?.data;
  assertValidTask(task);
  return task;
}

async function setTaskCompleted(id, completed, options = {}) {
  return updateTask(id, { completed: Boolean(completed) }, options);
}

async function deleteTask(id, options = {}) {
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new Error("Некорректный id задачи.");
  }
  const result = await client.requestJson(`/tasks/${id}`, {
    ...options,
    method: "DELETE",
  });
  if (result !== null) {
    throw new ApiError("Ожидался пустой ответ 204 при удалении.", { kind: "invalid-response" });
  }
  return null;
}

async function resetDemoData(options = {}) {
  const payload = await client.requestJson("/debug/reset", {
    ...options,
    method: "POST",
  });
  return payload?.data ?? null;
}
