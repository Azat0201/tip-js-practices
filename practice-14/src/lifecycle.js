export function createShutdown({ server, pool, logger, timeoutMs = 5000 } = {}) {
  let pending = null;

  return function shutdown(signal = 'SIGTERM') {
    if (pending) {
      return pending;
    }

    pending = (async () => {
      logger?.info?.('shutdown_started', { signal });

      let timer;
      const timeoutPromise = new Promise((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`Превышено время корректного завершения (${timeoutMs} мс).`));
        }, timeoutMs);
        timer.unref?.();
      });

      const closePromise = (async () => {
        if (server && typeof server.close === 'function') {
          await new Promise((resolve, reject) => {
            server.close((err) => (err ? reject(err) : resolve()));
          });
        }
        if (pool && typeof pool.end === 'function') {
          await pool.end();
        }
      })();

      try {
        await Promise.race([closePromise, timeoutPromise]);
        logger?.info?.('shutdown_completed', { signal });
      } finally {
        clearTimeout(timer);
      }
    })();

    return pending;
  };
}
