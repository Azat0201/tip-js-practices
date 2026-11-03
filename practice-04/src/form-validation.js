const ALLOWED_PRIORITIES = new Set(["low", "medium", "high"]);

// Чистая проверка данных формы. DOM и показ сообщений выполняются в main.js.
// draft: { id, title, priority }; editingid: null либо id редактируемой задачи.
export function validateTaskDraft(draft, tasks, editingId = null) {
  const errors = {};
  const isEditMode = editingId !== null;
  let finalId = draft.id;

  if (!isEditMode) {
    if (finalId === undefined || finalId === null || String(finalId).trim() === "") {
      errors.id = "Идентификатор задачи обязателен для заполнения.";
    } else {
      finalId = Number(finalId);
      if (!Number.isSafeInteger(finalId) || finalId <= 0) {
        errors.id = "Идентификатор должен быть положительным целым числом.";
      } else if (tasks.some(task => task.id === finalId)) {
        errors.id = "Задача с таким идентификатором уже существует.";
      }
    }
  } else {
    finalId = editingId;
    if (!Number.isSafeInteger(finalId) || finalId <= 0) {
      errors.id = "Внутренний идентификатор редактирования некорректен.";
    } else if (!tasks.some(task => task.id === finalId)) {
      errors.id = "Редактируемая задача отсутствует в списке.";
    }
  }

  if (typeof draft.title !== "string") {
    errors.title = "Название задачи должно быть строкой.";
  } else {
    const normalizedTitle = draft.title.trim();
    if (normalizedTitle.length < 1 || normalizedTitle.length > 100) {
      errors.title = "Длина названия должна быть от 1 до 100 символов.";
    }
  }

  if (!ALLOWED_PRIORITIES.has(draft.priority)) {
    errors.priority = "Неизвестный приоритет задачи.";
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      id: finalId,
      title: draft.title.trim(),
      priority: draft.priority
    }
  };
}