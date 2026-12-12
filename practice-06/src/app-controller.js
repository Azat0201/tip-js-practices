async function loadCurrentTasks({ showLoading = true } = {}) {
  if (activeController) {
    activeController.abort();
  }
  const controller = new AbortController();
  activeController = controller;
  const seq = ++loadSequence;

  if (showLoading) {
    view.setState("loading");
  }

  try {
    const { tasks: loadedTasks, meta } = await api.getTasks(currentFilters, {
      signal: controller.signal,
    });
    if (seq !== loadSequence) return;
    tasks = loadedTasks;
    view.renderTasks(tasks, categories, meta);
    view.setState(tasks.length > 0 ? "ready" : "empty");
  } catch (error) {
    if (error?.kind === "aborted" || seq !== loadSequence) return;
    view.setState("error", messageForError(error));
  }
}

async function runMutation(actionFn, successMessage) {
  view.setMutationPending(true);
  try {
    await actionFn();
    view.notify(successMessage, "success");
    await loadCurrentTasks({ showLoading: false });
  } catch (error) {
    view.notify(messageForError(error), "error");
  } finally {
    view.setMutationPending(false);
  }
}

async function toggleTask(id) {
  const target = tasks.find((t) => t.id === id);
  if (!target) return;
  await runMutation(
    () => api.setTaskCompleted(id, !target.completed),
    "Статус задачи обновлён."
  );
}
