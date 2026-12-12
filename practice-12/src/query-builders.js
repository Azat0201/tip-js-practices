export const taskColumns = `
  id,
  title,
  completed,
  priority,
  category_id AS "categoryId"`;

export function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

export function buildListTasksQuery(filters = {}) {
  const conditions = [];
  const values = [];

  if (filters.completed !== null && filters.completed !== undefined) {
    values.push(filters.completed);
    conditions.push(`completed = $${values.length}`);
  }

  if (filters.priority !== null && filters.priority !== undefined) {
    values.push(filters.priority);
    conditions.push(`priority = $${values.length}`);
  }

  if (filters.categoryId !== null && filters.categoryId !== undefined) {
    values.push(filters.categoryId);
    conditions.push(`category_id = $${values.length}`);
  }

  if (typeof filters.q === 'string' && filters.q.length > 0) {
    values.push(`%${escapeLikePattern(filters.q)}%`);
    conditions.push(`title ILIKE $${values.length} ESCAPE '\\'`);
  }

  const whereClause = conditions.length > 0 ? `\nWHERE ${conditions.join(' AND ')}` : '';
  const text = `SELECT${taskColumns}\nFROM public.tasks${whereClause}\nORDER BY id`;

  return { text, values };
}

const UPDATE_FIELD_ORDER = [
  ['title', 'title'],
  ['completed', 'completed'],
  ['priority', 'priority'],
  ['categoryId', 'category_id'],
];
const ALLOWED_UPDATE_KEYS = new Set(UPDATE_FIELD_ORDER.map(([key]) => key));

export function buildUpdateTaskQuery(id, changes) {
  if (!changes || typeof changes !== 'object' || Array.isArray(changes)) {
    throw new TypeError('Изменения должны быть объектом.');
  }

  const keys = Object.keys(changes);
  if (keys.length === 0) {
    throw new TypeError('Передайте хотя бы одно поле для изменения.');
  }

  for (const key of keys) {
    if (!ALLOWED_UPDATE_KEYS.has(key)) {
      throw new TypeError(`Неизвестное поле для обновления: ${key}`);
    }
  }

  const assignments = [];
  const values = [];

  for (const [jsKey, column] of UPDATE_FIELD_ORDER) {
    if (Object.hasOwn(changes, jsKey)) {
      values.push(changes[jsKey]);
      assignments.push(`${column} = $${values.length}`);
    }
  }

  values.push(id);
  const text = `UPDATE public.tasks\nSET ${assignments.join(', ')}\nWHERE id = $${values.length}\nRETURNING${taskColumns}`;

  return { text, values };
}
