import { randomUUID } from 'node:crypto';

const LEVELS = Object.freeze({
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
});

const SECRET_KEYS = new Set(['password', 'authorization', 'cookie', 'connectionstring', 'token']);

function redactValue(key, value) {
  if (key && SECRET_KEYS.has(String(key).toLowerCase())) {
    return '[REDACTED]';
  }
  if (typeof value === 'string') {
    return value.replace(/(postgresql:\/\/[^:\s]+:)([^@\s]+)(@)/gi, '$1[REDACTED]$3');
  }
  if (Array.isArray(value)) {
    return value.map((item) => redactValue('', item));
  }
  if (value && typeof value === 'object') {
    const clean = {};
    for (const [k, v] of Object.entries(value)) {
      clean[k] = redactValue(k, v);
    }
    return clean;
  }
  return value;
}

export function createLogger({ level = 'info', stream = process.stdout, service = 'tip-api' } = {}) {
  const threshold = LEVELS[level] ?? LEVELS.info;

  function write(msgLevel, message, meta = {}) {
    const numeric = LEVELS[msgLevel] ?? LEVELS.info;
    if (numeric < threshold) {
      return;
    }
    const cleanMeta = redactValue('', meta);
    const entry = {
      time: new Date().toISOString(),
      level: msgLevel,
      service,
      message,
      ...(cleanMeta && typeof cleanMeta === 'object' ? cleanMeta : {}),
    };
    stream.write(`${JSON.stringify(entry)}\n`);
  }

  return {
    debug: (message, meta) => write('debug', message, meta),
    info: (message, meta) => write('info', message, meta),
    warn: (message, meta) => write('warn', message, meta),
    error: (message, meta) => write('error', message, meta),
  };
}

export function requestLogger({ logger } = {}) {
  const activeLogger = logger ?? createLogger();

  return (req, res, next) => {
    const incomingId = req.headers['x-request-id'];
    const requestId =
      typeof incomingId === 'string' && incomingId.trim() ? incomingId.trim() : randomUUID();
    req.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);

    const started = performance.now();
    res.on('finish', () => {
      const durationMs = Number((performance.now() - started).toFixed(2));
      activeLogger.info('http_request', {
        requestId,
        method: req.method,
        path: req.originalUrl || req.url,
        status: res.statusCode,
        durationMs,
      });
    });

    next();
  };
}
