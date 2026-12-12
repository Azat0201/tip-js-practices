-- Вариант 5: задачи первой категории (Учёба), упорядоченные по id.
SELECT t.id, t.title, t.completed, t.priority, t.category_id AS "categoryId", c.name AS category_name
FROM public.tasks AS t
JOIN public.categories AS c ON c.id = t.category_id
WHERE t.category_id = 1
ORDER BY t.id ASC;
