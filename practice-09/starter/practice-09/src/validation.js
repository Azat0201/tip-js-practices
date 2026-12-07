import { ApiError } from './errors.js';

export function parsePositiveId(raw) {
  const num = Number(raw);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

export function parseFilters(searchParams) {
  const completedRaw = searchParams.get('completed');
  let completed = null;

  if (completedRaw !== null) {
    if (completedRaw === 'true') completed = true;
    else if (completedRaw === 'false') completed = false;
    else throw new ApiError(400, 'INVALID_QUERY', 'Параметр completed должен быть true или false.');
  }

  return { completed };
}

export function validateCreateTask(body) {
  if (!body || typeof body.title !== 'string' || body.title.trim().length === 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Поле title должно быть непустой строкой.');
  }

  return {
    title: body.title.trim(),
    completed: Boolean(body.completed),
    priority: body.priority || 'medium',
    categoryId: body.categoryId || 1,
  };
}
