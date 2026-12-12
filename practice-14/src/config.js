const ALLOWED_ENVS = new Set(['development', 'test', 'production']);
const ALLOWED_LOG_LEVELS = new Set(['debug', 'info', 'warn', 'error']);

function parsePort(raw) {
  if (!/^\d+$/.test(raw)) {
    throw new Error('API_PORT должен быть целым числом от 1024 до 65535.');
  }
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new Error('API_PORT должен быть целым числом от 1024 до 65535.');
  }
  return port;
}

function parseBoolean(raw, name) {
  if (raw === undefined) {
    return false;
  }
  if (raw === 'true') {
    return true;
  }
  if (raw === 'false') {
    return false;
  }
  throw new Error(`${name} должен быть true или false.`);
}

export function readConfig(env = process.env) {
  const connectionString = env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error('Не задан DATABASE_URL. Создайте .env по образцу .env.example.');
  }

  const hostRaw = env.API_HOST ?? '127.0.0.1';
  const host = typeof hostRaw === 'string' ? hostRaw.trim() : '';
  if (!host) {
    throw new Error('API_HOST не должен быть пустым.');
  }

  const nodeEnv = env.NODE_ENV ?? 'development';
  if (!ALLOWED_ENVS.has(nodeEnv)) {
    throw new Error('NODE_ENV должен быть development, test или production.');
  }

  const logLevel = env.LOG_LEVEL ?? 'info';
  if (!ALLOWED_LOG_LEVELS.has(logLevel)) {
    throw new Error('LOG_LEVEL должен быть debug, info, warn или error.');
  }

  const releaseVersion = (env.RELEASE_VERSION ?? '1.0.0').trim();
  if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(releaseVersion)) {
    throw new Error('RELEASE_VERSION должен соответствовать формату SemVer (X.Y.Z).');
  }

  const enableDebugReset = parseBoolean(env.ENABLE_DEBUG_RESET, 'ENABLE_DEBUG_RESET');
  if (nodeEnv === 'production' && enableDebugReset) {
    throw new Error('ENABLE_DEBUG_RESET не может быть true в режиме production.');
  }

  return {
    host,
    port: parsePort(env.API_PORT ?? '5505'),
    connectionString,
    enableDebugReset,
    nodeEnv,
    logLevel,
    releaseVersion,
  };
}
