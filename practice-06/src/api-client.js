const ALLOWED_METHODS = new Set(["GET", "POST", "PATCH", "DELETE"]);

export class ApiError extends Error {
  constructor(message, { kind, status = null, code = null, details = null, url = "", cause = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
    this.code = code;
    this.details = details;
    this.url = url;
    if (cause !== null) this.cause = cause;
  }
}

export function buildUrl(baseUrl, path, query = {}) {
  if (typeof baseUrl !== "string" || !/^https?:\/\//i.test(baseUrl)) {
    throw new TypeError("baseUrl должен быть абсолютным http/https адресом.");
  }
  const parsedBase = new URL(baseUrl);
  if (parsedBase.search || parsedBase.hash) {
    throw new TypeError("baseUrl не должен содержать query или hash.");
  }
  if (typeof path !== "string" || path.trim() === "") {
    throw new TypeError("path должен быть непустой строкой.");
  }

  const normalizedBase = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  const normalizedPath = path.startsWith("/") ? path.slice(1) : path;
  const url = new URL(normalizedPath, normalizedBase);

  if (query && typeof query === "object") {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === "") {
        continue;
      }
      url.searchParams.set(key, String(value));
    }
  }

  return url.toString();
}

export function createApiClient({ baseUrl, fetchFn = globalThis.fetch, timeoutMs = 5000 } = {}) {
  if (typeof fetchFn !== "function") {
    throw new TypeError("fetchFn должен быть функцией.");
  }
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs <= 0) {
    throw new TypeError("timeoutMs должен быть положительным целым числом.");
  }
  buildUrl(baseUrl, "/health");

  async function requestJson(path, { method = "GET", query, body, signal, timeoutMs: reqTimeoutMs } = {}) {
    const normalizedMethod = String(method).toUpperCase();
    if (!ALLOWED_METHODS.has(normalizedMethod)) {
      throw new TypeError(`Неподдерживаемый HTTP-метод: ${method}`);
    }
    if (normalizedMethod === "GET" && body !== undefined) {
      throw new TypeError("GET-запрос не может содержать тело.");
    }
    if (reqTimeoutMs !== undefined && (!Number.isSafeInteger(reqTimeoutMs) || reqTimeoutMs <= 0)) {
      throw new TypeError("timeoutMs должен быть положительным целым числом.");
    }

    const url = buildUrl(baseUrl, path, query);
    const effectiveTimeout = reqTimeoutMs ?? timeoutMs;

    const signals = [];
    if (effectiveTimeout && effectiveTimeout > 0) {
      signals.push(AbortSignal.timeout(effectiveTimeout));
    }
    if (signal) {
      signals.push(signal);
    }

    const combinedSignal =
      signals.length > 1
        ? AbortSignal.any(signals)
        : signals.length === 1
          ? signals[0]
          : undefined;

    const headers = { Accept: "application/json" };
    let serializedBody;
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      serializedBody = JSON.stringify(body);
    }

    let response;
    try {
      response = await fetchFn(url, {
        method: normalizedMethod,
        headers,
        body: serializedBody,
        signal: combinedSignal,
      });
    } catch (err) {
      if (signal?.aborted) {
        throw new ApiError("Запрос отменён пользователем.", { kind: "aborted", url, cause: err });
      }
      if (err?.name === "TimeoutError" || err?.name === "AbortError") {
        throw new ApiError("Превышено время ожидания ответа сервера.", { kind: "timeout", url, cause: err });
      }
      throw new ApiError("Сетевая ошибка при обращении к API.", { kind: "network", url, cause: err });
    }

    if (!response || typeof response.ok !== "boolean") {
      throw new ApiError("Некорректный объект ответа fetch.", { kind: "invalid-response", url });
    }

    if (!response.ok) {
      let errorPayload = null;
      const ct = response.headers?.get("content-type") ?? "";
      if (ct.includes("application/json")) {
        try {
          errorPayload = await response.json();
        } catch {
          errorPayload = null;
        }
      }
      const errObj = errorPayload?.error ?? {};
      throw new ApiError(errObj.message || `HTTP ошибка ${response.status}`, {
        kind: "http",
        status: response.status,
        code: errObj.code ?? null,
        details: errObj.details ?? null,
        url,
      });
    }

    if (response.status === 204) {
      return null;
    }

    const contentType = response.headers?.get("content-type") ?? "";
    if (!contentType.includes("application/json")) {
      throw new ApiError("Ожидался ответ формата application/json.", {
        kind: "invalid-response",
        status: response.status,
        url,
      });
    }

    try {
      return await response.json();
    } catch (err) {
      throw new ApiError("Ошибка разбора JSON в ответе сервера.", {
        kind: "invalid-response",
        status: response.status,
        url,
        cause: err,
      });
    }
  }

  return { requestJson };
}
