export const STORAGE_VERSION = 1;

// Все функции принимают объект storage явно, чтобы их можно было проверить
// без обращения к глобальному window.localStorage.

export function isValidTaskList(value) {
  if (!Array.isArray(value)) return false;

  const ids = new Set();
  const allowedPriorities = ["low", "medium", "high"];

  for (const task of value) {
    if (!task || typeof task !== "object") return false;
    if (typeof task.id !== "number" || !Number.isSafeInteger(task.id) || task.id <= 0) return false;
    if (ids.has(task.id)) return false;
    ids.add(task.id);
    if (typeof task.title !== "string" || task.title.trim().length < 1 || task.title.length > 100) return false;
    if (typeof task.completed !== "boolean") return false;
    if (!allowedPriorities.includes(task.priority)) return false;
  }

  return true;
}

export function loadTasks(storage, key, fallbackTasks) {
  const fallbackCopy = fallbackTasks.map(task => ({ ...task }));

  try {
    const raw = storage.getItem(key);
    if (raw === null) {
      return { ok: true, source: "initial", tasks: fallbackCopy };
    }
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object" || data.version !== 1 || !isValidTaskList(data.tasks)) {
      return { ok: false, source: "fallback", tasks: fallbackCopy, error: "Неверная схема данных в хранилище." };
    }
    const savedCopy = data.tasks.map(task => ({ ...task }));
    return { ok: true, source: "storage", tasks: savedCopy };

  } catch (error) {
    return { ok: false, source: "fallback", tasks: fallbackCopy, error: error.message };
  }
}

export function saveTasks(storage, key, tasks) {
  if (!isValidTaskList(tasks)) {
    return { ok: false, error: "Некорректный список задач для сохранения." };
  }

  try {
    const data = {
      version: 1,
      tasks: tasks
    };
    storage.setItem(key, JSON.stringify(data));
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}

export function removeSavedTasks(storage, key) {
  try {
    storage.removeItem(key);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}