import { ApiError } from "./api-client.js";
import { validateTaskDraft } from "./form-validation.js";

function messageForError(error) {
  if (error instanceof ApiError) {
    if (error.kind === "network") return "Нет связи с сервером API. Проверьте, что сервер запущен.";
    if (error.kind === "timeout") return "Превышено время ожидания ответа от сервера.";
    if (error.kind === "http") return error.message || `Ошибка сервера (HTTP ${error.status}).`;
    if (error.kind === "invalid-response") return "Сервер вернул некорректные данные.";
  }
  return error?.message || "Неизвестная ошибка приложения.";
}

export function createAppController({ api, view }) {
  let tasks = [];
  let categories = [];
  let currentFilters = {};
  let editingId = null;
  let activeController = null;
  let loadSequence = 0;

  async function loadCurrentTasks({ showLoading = true } = {}) {
    if (activeController) {
      activeController.abort();
    }
    const controller = new AbortController();
    activeController = controller;
    const seq = ++loadSequence;

    if (showLoading) {
      view.setListState("loading");
    }

    try {
      const { tasks: loadedTasks, meta } = await api.getTasks(currentFilters, {
        signal: controller.signal,
      });
      if (seq !== loadSequence) return;
      tasks = loadedTasks;
      view.setTasks(tasks, categories);
      view.setTotal(meta.total);
      view.setListState(tasks.length > 0 ? "ready" : "empty");
    } catch (error) {
      if (error?.kind === "aborted" || seq !== loadSequence) return;
      view.setTotal(0);
      view.setListState("error", messageForError(error));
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

  async function start(initialFilters = {}) {
    currentFilters = { ...initialFilters };
    editingId = null;
    view.setFormTask(null);
    view.showFormErrors({});
    view.setListState("loading");

    if (activeController) {
      activeController.abort();
    }
    const controller = new AbortController();
    activeController = controller;
    const seq = ++loadSequence;

    try {
      const result = await api.loadInitialData(currentFilters, { signal: controller.signal });
      if (seq !== loadSequence) return;
      categories = result.categories;
      tasks = result.tasks;
      view.setCategories(categories);
      view.setTasks(tasks, categories);
      view.setTotal(result.meta.total);
      view.setListState(tasks.length > 0 ? "ready" : "empty");
    } catch (error) {
      if (error?.kind === "aborted" || seq !== loadSequence) return;
      view.setTotal(0);
      view.setListState("error", messageForError(error));
    }
  }

  async function applyFilters(filters = {}) {
    currentFilters = { ...filters };
    await loadCurrentTasks({ showLoading: true });
  }

  async function refresh() {
    if (categories.length === 0) {
      await start(currentFilters);
      return;
    }
    await loadCurrentTasks({ showLoading: true });
  }

  async function submit(draft) {
    const validation = validateTaskDraft(draft, categories);
    if (!validation.valid) {
      view.showFormErrors(validation.errors);
      return;
    }
    view.showFormErrors({});

    if (editingId === null) {
      await runMutation(async () => {
        await api.createTask(validation.value);
        view.setFormTask(null);
      }, "Задача добавлена.");
    } else {
      const targetId = editingId;
      await runMutation(async () => {
        await api.updateTask(targetId, validation.value);
        editingId = null;
        view.setFormTask(null);
      }, "Изменения сохранены.");
    }
  }

  function beginEdit(id) {
    const target = tasks.find((t) => t.id === id);
    if (!target) return;
    editingId = id;
    view.showFormErrors({});
    view.setFormTask(target);
  }

  function cancelEdit() {
    editingId = null;
    view.showFormErrors({});
    view.setFormTask(null);
  }

  async function toggleTask(id) {
    const target = tasks.find((t) => t.id === id);
    if (!target) return;
    await runMutation(
      () => api.setTaskCompleted(id, !target.completed),
      "Статус задачи обновлён.",
    );
  }

  async function deleteTask(id) {
    await runMutation(async () => {
      await api.deleteTask(id);
      if (editingId === id) {
        editingId = null;
        view.setFormTask(null);
      }
    }, "Задача удалена.");
  }

  async function resetData() {
    await runMutation(async () => {
      await api.resetDemoData();
      editingId = null;
      view.setFormTask(null);
      view.showFormErrors({});
    }, "Исходные данные восстановлены.");
  }

  return {
    start,
    applyFilters,
    refresh,
    submit,
    beginEdit,
    cancelEdit,
    toggleTask,
    deleteTask,
    resetData,
  };
}
