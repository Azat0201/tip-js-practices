import { ApiError } from "./api-client.js";

const ALLOWED_FILTERS = new Set(["completed", "priority", "categoryId", "q"]);
const ALLOWED_PRIORITIES = new Set(["low", "medium", "high"]);

function assertValidTask(task) {
  if (
    !task ||
    typeof task !== "object" ||
    !Number.isSafeInteger(task.id) ||
    task.id <= 0 ||
    typeof task.title !== "string" ||
    task.title.trim().length < 1 ||
    task.title.trim().length > 100 ||
    typeof task.completed !== "boolean" ||
    !ALLOWED_PRIORITIES.has(task.priority) ||
    !Number.isSafeInteger(task.categoryId) ||
    task.categoryId <= 0
  ) {
    throw new ApiError("Некорректная схема объекта задачи.", { kind: "invalid-response" });
  }
}

function assertValidCategory(category) {
  if (
    !category ||
    typeof category !== "object" ||
    !Number.isSafeInteger(category.id) ||
    category.id <= 0 ||
    typeof category.name !== "string" ||
    category.name.trim().length === 0
  ) {
    throw new ApiError("Некорректная схема объекта категории.", { kind: "invalid-response" });
  }
}

export function createTaskApi(client) {
  if (!client || typeof client.requestJson !== "function") {
    throw new Error("Требуется клиент с методом requestJson.");
  }

  async function getTasks(filters = {}, options = {}) {
    const query = {};
    if (filters && typeof filters === "object") {
      for (const [key, value] of Object.entries(filters)) {
        if (!ALLOWED_FILTERS.has(key)) {
          throw new Error(`Неизвестный фильтр: ${key}`);
        }
        if (value !== undefined && value !== null && value !== "") {
          query[key] = value;
        }
      }
    }

    const payload = await client.requestJson("/tasks", { ...options, query });
    if (!payload || !Array.isArray(payload.data) || !payload.meta || typeof payload.meta.total !== "number") {
      throw new ApiError("Некорректный формат коллекции задач.", { kind: "invalid-response" });
    }

    const seen = new Set();
    for (const task of payload.data) {
      assertValidTask(task);
      if (seen.has(task.id)) {
        throw new ApiError(`Дублирующийся id задачи: ${task.id}`, { kind: "invalid-response" });
      }
      seen.add(task.id);
    }

    if (payload.meta.total !== payload.data.length) {
      throw new ApiError("meta.total не совпадает с количеством задач.", { kind: "invalid-response" });
    }

    return { tasks: payload.data, meta: payload.meta };
  }

  async function getTaskById(id, options = {}) {
    if (!Number.isSafeInteger(id) || id <= 0) {
      throw new Error("id должен быть положительным целым числом.");
    }
    const payload = await client.requestJson(`/tasks/${id}`, options);
    const task = payload?.data;
    assertValidTask(task);
    return task;
  }

  async function getCategories(options = {}) {
    const payload = await client.requestJson("/categories", options);
    if (!payload || !Array.isArray(payload.data)) {
      throw new ApiError("Некорректный формат списка категорий.", { kind: "invalid-response" });
    }
    const seen = new Set();
    for (const cat of payload.data) {
      assertValidCategory(cat);
      if (seen.has(cat.id)) {
        throw new ApiError(`Дублирующийся id категории: ${cat.id}`, { kind: "invalid-response" });
      }
      seen.add(cat.id);
    }
    return payload.data;
  }

  async function loadInitialData(filters = {}, options = {}) {
    const tasksPromise = getTasks(filters, options);
    const categoriesPromise = getCategories(options);
    const [taskResult, categories] = await Promise.all([tasksPromise, categoriesPromise]);
    return {
      tasks: taskResult.tasks,
      meta: taskResult.meta,
      categories,
    };
  }

  return {
    getTasks,
    getTaskById,
    getCategories,
    loadInitialData,
  };
}
