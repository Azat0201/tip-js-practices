import { Router } from 'express';

export function createHealthRouter({ store, version = '1.0.0' } = {}) {
  const router = Router({ caseSensitive: true });

  router.get('/live', (req, res) => {
    res.status(200).json({
      status: 'ok',
      uptimeSec: Math.round(process.uptime()),
      memoryBytes: process.memoryUsage().rss,
    });
  });

  router.get('/ready', async (req, res) => {
    try {
      const ok = store ? await store.ping() : false;
      if (!ok) {
        return res.status(503).json({ status: 'unavailable' });
      }
      return res.status(200).json({
        status: 'ready',
        database: 'connected',
        version,
        uptimeSec: Math.round(process.uptime()),
        memoryBytes: process.memoryUsage().rss,
      });
    } catch {
      return res.status(503).json({ status: 'unavailable' });
    }
  });

  return router;
}
