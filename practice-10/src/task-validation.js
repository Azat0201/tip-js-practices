import { ApiError } from './errors.js';

const PRIORITIES = new Set(['low', 'medium', 'high']);
const ALLOWED_CREATE = new Set(['title', 'priority', 'categoryId']);
const ALLOWED_UPDATE = new Set(['title', 'priority', 'categoryId', 'completed']);

export function validateTaskInput(value, { partial = false, categoryIds } = {}) {
  const details = Object.create(null);

  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    details.body = 'Тело запроса должно быть JSON-объектом.';
    throw new ApiError(400, 'VALIDATION_ERROR', 'Некорректные данные задачи.', details);
  }

  const allowed = partial ? ALLOWED_UPDATE : ALLOWED_CREATE;
  const keys = Object.keys(value);

  for (const key of keys) {
    if (!allowed.has(key)) {
      details[key] = `Поле ${key} не допускается в этом запросе.`;
    }
  }

  if (partial && keys.length === 0) {
    details.body = 'Укажите хотя бы одно поле для обновления.';
  }

  const normalized = {};

  if (!partial || Object.hasOwn(value, 'title')) {
    if (typeof value.title !== 'string') {
      details.title = 'Название должно быть строкой.';
    } else {
      const trimmed = value.title.trim();
      if (trimmed.length < 1 || trimmed.length > 100) {
        details.title = 'Название должно содержать от 1 до 100 символов.';
      } else {
        normalized.title = trimmed;
      }
    }
  }

  if (!partial || Object.hasOwn(value, 'priority')) {
    if (typeof value.priority !== 'string' || !PRIORITIES.has(value.priority)) {
      details.priority = 'Приоритет должен быть low, medium или high.';
    } else {
      normalized.priority = value.priority;
    }
  }

  if (!partial || Object.hasOwn(value, 'categoryId')) {
    if (!Number.isSafeInteger(value.categoryId) || value.categoryId <= 0) {
      details.categoryId = 'categoryId должен быть положительным целым числом.';
    } else if (categoryIds && !categoryIds.has(value.categoryId)) {
      details.categoryId = 'Указанная категория не существует.';
    } else {
      normalized.categoryId = value.categoryId;
    }
  }

  if (partial && Object.hasOwn(value, 'completed')) {
    if (typeof value.completed !== 'boolean') {
      details.completed = 'Поле completed должно быть логическим значением.';
    } else {
      normalized.completed = value.completed;
    }
  }

  if (Object.keys(details).length > 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Ошибка проверки входных данных.', details);
  }

  return normalized;
}
