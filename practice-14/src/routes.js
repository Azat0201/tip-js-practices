  router.get('/health', async (req, res) => {
    if (!(await store.ping())) {
      throw new Error('Некорректный ответ проверки БД.');
    }
    res.json({
      data: {
        status: 'ok',
        database: 'connected',
        version,
        uptimeSec: Math.round(process.uptime()),
        memoryBytes: process.memoryUsage().rss,
      },
    });
  });
