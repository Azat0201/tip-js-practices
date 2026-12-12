const ALLOWED_PRIORITIES = new Set(["low", "medium", "high"]);

export function validateTaskDraft(draft, categories = []) {
  const errors = {};
  const source = draft && typeof draft === "object" ? draft : {};

  let normalizedTitle = "";
  if (typeof source.title !== "string") {
    errors.title = "Название задачи должно быть строкой.";
  } else {
    normalizedTitle = source.title.trim();
    if (normalizedTitle.length < 1 || normalizedTitle.length > 100) {
      errors.title = "Длина названия должна быть от 1 до 100 символов.";
    }
  }

  if (!ALLOWED_PRIORITIES.has(source.priority)) {
    errors.priority = "Выберите допустимый приоритет: low, medium или high.";
  }

  const rawCategoryId = source.categoryId;
  const parsedCategoryId =
    rawCategoryId === "" || rawCategoryId === null || rawCategoryId === undefined
      ? NaN
      : Number(rawCategoryId);

  if (!Number.isSafeInteger(parsedCategoryId) || parsedCategoryId <= 0) {
    errors.categoryId = "Выберите категорию задачи.";
  } else if (Array.isArray(categories) && !categories.some((cat) => cat.id === parsedCategoryId)) {
    errors.categoryId = "Выбранная категория не существует.";
  }

  const valid = Object.keys(errors).length === 0;
  return {
    valid,
    errors,
    value: valid
      ? {
          title: normalizedTitle,
          priority: source.priority,
          categoryId: parsedCategoryId,
        }
      : null,
  };
}
