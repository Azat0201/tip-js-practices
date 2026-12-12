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

function normalizeTaskFilters(filters) {
  if (filters === undefined) {
    return {};
  }
  if (filters === null || typeof filters !== "object" || Array.isArray(filters)) {
    throw new TypeError("Фильтры должны быть объектом.");
  }

  const query = {};
  for (const [key, value] of Object.entries(filters)) {
    if (!ALLOWED_FILTERS.has(key)) {
      throw new TypeError(`Неизвестный фильтр: ${key}`);
    }
    if (value === undefined || value === null) {
      continue;
    }

    if (key === "completed") {
      if (typeof value !== "boolean") {
        throw new TypeError("Фильтр completed должен быть boolean.");
      }
      query.completed = value;
    } else if (key === "priority") {
      if (!ALLOWED_PRIORITIES.has(value)) {
        throw new TypeError("Фильтр priority должен быть low, medium или high.");
      }
      query.priority = value;
    } else if (key === "categoryId") {
      if (!Number.isSafeInteger(value) || value <= 0) {
        throw new TypeError("Фильтр categoryId должен быть положительным целым числом.");
      }
      query.categoryId = value;
    } else if (key === "q") {
      if (typeof value !== "string") {
        throw new TypeError("Фильтр q должен быть строкой.");
      }
      const trimmed = value.trim();
      if (trimmed.length > 100) {
        throw new TypeError("Фильтр q не должен быть длиннее 100 символов.");
      }
      if (trimmed.length > 0) {
        query.q = trimmed;
      }
    }
  }
  return query;
}

export function createTaskApi(client) {
  if (!client || typeof client.requestJson !== "function") {
    throw new TypeError("Требуется клиент с методом requestJson.");
  }

  async function getTasks(filters = {}, options) {
    const query = normalizeTaskFilters(filters);
    const requestOptions = options ? { ...options, query } : { query };

    const payload = await client.requestJson("/tasks", requestOptions);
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

  async function getTaskById(id, options) {
    if (!Number.isSafeInteger(id) || id <= 0) {
      throw new TypeError("id должен быть положительным целым числом.");
    }
    const payload = await client.requestJson(`/tasks/${id}`, options);
    const task = payload?.data;
    assertValidTask(task);
    return task;
  }

  async function getCategories(options) {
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

  async function loadInitialData(filters = {}, options) {
    const [taskResult, categories] = await Promise.all([
      getTasks(filters, options),
      getCategories(options),
    ]);
    return {
      tasks: taskResult.tasks,
      meta: taskResult.meta,
      categories,
    };
  }

  async function createTask(draft, options) {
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

  async function updateTask(id, changes, options) {
    if (!Number.isSafeInteger(id) || id <= 0) {
      throw new TypeError("Некорректный id задачи.");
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

  async function setTaskCompleted(id, completed, options) {
    return updateTask(id, { completed: Boolean(completed) }, options);
  }

  async function deleteTask(id, options) {
    if (!Number.isSafeInteger(id) || id <= 0) {
      throw new TypeError("Некорректный id задачи.");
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

  async function resetDemoData(options) {
    const payload = await client.requestJson("/debug/reset", {
      ...options,
      method: "POST",
    });
    return payload?.data ?? null;
  }

  return {
    getTasks,
    getTaskById,
    getCategories,
    loadInitialData,
    createTask,
    updateTask,
    setTaskCompleted,
    deleteTask,
    resetDemoData,
  };
}
