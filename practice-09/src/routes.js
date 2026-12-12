import { Router } from 'express';
import { ApiError } from './errors.js';
import { parsePositiveId, parseFilters, validateCreateTask } from './validation.js';

export function createRouter(store) {
  const router = Router({ caseSensitive: true });
  router.get('/health', (req, res) => res.json({ data: { status: 'ok' } }));

  router.get('/categories', (req, res) => {
    const data = store.listCategories();
    res.json({ data, meta: { total: data.length } });
  });

  router.get('/tasks', (req, res) => {
    const searchParams = new URL(req.originalUrl, 'http://localhost').searchParams;
    const filters = parseFilters(searchParams);
    const data = store.listTasks(filters);
    res.json({ data, meta: { total: data.length } });
  });

  router.post('/tasks', (req, res) => {
    const validData = validateCreateTask(req.body);
    const created = store.createTask(validData);
    res.status(201).json({ data: created });
  });

  router.get('/tasks/:id', (req, res) => {
    const id = parsePositiveId(req.params.id);
    if (!id) throw new ApiError(400, 'INVALID_ID', 'Некорректный идентификатор.');
    const task = store.getTask(id);
    if (!task) throw new ApiError(404, 'NOT_FOUND', 'Задача не найдена.');
    res.json({ data: task });
  });

  return router;
}
