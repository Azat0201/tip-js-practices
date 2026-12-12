const ALLOWED_METHODS = new Set(["GET", "POST", "PATCH", "DELETE"]);

// Внутри requestJson(path, { method = "GET", query, body, signal, timeoutMs: reqTimeoutMs } = {}):
const normalizedMethod = String(method).toUpperCase();
if (!ALLOWED_METHODS.has(normalizedMethod)) {
  throw new Error(`Неподдерживаемый HTTP-метод: ${method}`);
}
if (normalizedMethod === "GET" && body !== undefined) {
  throw new Error("GET-запрос не может содержать тело.");
}

const headers = { Accept: "application/json" };
let serializedBody;
if (body !== undefined) {
  headers["Content-Type"] = "application/json";
  serializedBody = JSON.stringify(body);
}

// И передаём в fetchFn:
response = await fetchFn(url, {
  method: normalizedMethod,
  headers,
  body: serializedBody,
  signal: combinedSignal,
});
