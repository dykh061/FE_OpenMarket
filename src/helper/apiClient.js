// src/helper/apiClient.js

const DEFAULT_BASE_URL = process.env.BE_BASE_URL || "http://localhost:8080/v1";

class ApiError extends Error {
  constructor(message, options = {}) {
    super(message || "API error");
    this.name = "ApiError";
    this.statusCode = options.statusCode;
    this.errorKey = options.errorKey;
    this.raw = options.raw;
    this.url = options.url;
    this.method = options.method;
  }
}

class ApiUnauthorizedError extends ApiError {
  constructor(message, options = {}) {
    super(message || "unauthorized", { ...options, statusCode: 401 });
    this.name = "ApiUnauthorizedError";
  }
}

function safeJsonParse(text) {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function normalizeErrorPayload(payload, fallbackStatus) {
  if (!payload || typeof payload !== "object") {
    return {
      statusCode: fallbackStatus,
      message: "Request failed",
      errorKey: undefined,
    };
  }

  // SPFE AppError: { status_code, message, error_key }
  if (payload.error_key || payload.status_code) {
    return {
      statusCode: Number(payload.status_code) || fallbackStatus,
      message: payload.message || "Request failed",
      errorKey: payload.error_key,
    };
  }

  // fallback: { error: string }
  if (typeof payload.error === "string" && payload.error.trim()) {
    return {
      statusCode: fallbackStatus,
      message: payload.error,
      errorKey: undefined,
    };
  }

  // other common shapes
  if (typeof payload.message === "string" && payload.message.trim()) {
    return {
      statusCode: fallbackStatus,
      message: payload.message,
      errorKey: payload.error_key,
    };
  }

  return {
    statusCode: fallbackStatus,
    message: "Request failed",
    errorKey: payload.error_key,
  };
}

function buildUrl(baseUrl, path, query) {
  const normalizedBase = baseUrl.replace(/\/+$/, "");
  const normalizedPath = String(path || "").startsWith("/")
    ? String(path)
    : `/${path}`;

  const url = new URL(`${normalizedBase}${normalizedPath}`);

  if (query && typeof query === "object") {
    Object.entries(query).forEach(([key, value]) => {
      if (value === undefined || value === null || value === "") return;
      url.searchParams.set(key, String(value));
    });
  }

  return url.toString();
}

function clearAuthCookie(res) {
  if (!res || res.headersSent) return;
  res.clearCookie("access_token");
}

function redirectToSignin(req, res) {
  if (!res || res.headersSent) return false;
  // Keep UX simple: always go to signin.
  res.redirect("/signin");
  return true;
}

function createApiClient(req, res, options = {}) {
  const baseUrl = options.baseUrl || DEFAULT_BASE_URL;

  async function request(method, path, requestOptions = {}) {
    const url = buildUrl(baseUrl, path, requestOptions.query);

    const token = req?.cookies?.access_token;

    const headers = {
      ...(requestOptions.headers || {}),
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    let body = requestOptions.body;

    // Default JSON handling
    const isFormData =
      typeof FormData !== "undefined" && body && body instanceof FormData;

    if (body !== undefined && body !== null && !isFormData) {
      if (!headers["Content-Type"] && !headers["content-type"]) {
        headers["Content-Type"] = "application/json";
      }

      const contentType = headers["Content-Type"] || headers["content-type"];
      if (
        String(contentType).includes("application/json") &&
        typeof body !== "string"
      ) {
        body = JSON.stringify(body);
      }
    }

    const response = await fetch(url, {
      method,
      headers,
      body: method === "GET" || method === "HEAD" ? undefined : body,
    });

    // DEBUG: Log request details
    if (url.includes("/status")) {
      console.log("========== API CLIENT DEBUG (status endpoint) ==========");
      console.log("[apiClient] URL:", url);
      console.log("[apiClient] Method:", method);
      console.log("[apiClient] Headers:", JSON.stringify(headers, null, 2));
      console.log("[apiClient] Body sent:", body);
      console.log("[apiClient] Response status:", response.status);
      console.log("=========================================================");
    }

    const rawText = await response.text();
    const payload =
      safeJsonParse(rawText) ?? (rawText ? { message: rawText } : null);

    if (response.ok) {
      // SPFE success wrapper: { data, paging?, filter? }
      if (
        payload &&
        typeof payload === "object" &&
        Object.prototype.hasOwnProperty.call(payload, "data")
      ) {
        return payload;
      }
      // some endpoints might not return wrapper consistently
      return { data: payload };
    }

    const normalizedError = normalizeErrorPayload(payload, response.status);

    // Handle 401 globally per requirement
    if (Number(normalizedError.statusCode) === 401) {
      clearAuthCookie(res);
      redirectToSignin(req, res);
      throw new ApiUnauthorizedError(normalizedError.message, {
        statusCode: 401,
        errorKey: normalizedError.errorKey,
        raw: payload,
        url,
        method,
      });
    }

    throw new ApiError(normalizedError.message, {
      statusCode: normalizedError.statusCode,
      errorKey: normalizedError.errorKey,
      raw: payload,
      url,
      method,
    });
  }

  return {
    get: (path, options) => request("GET", path, options),
    post: (path, options) => request("POST", path, options),
    patch: (path, options) => request("PATCH", path, options),
    delete: (path, options) => request("DELETE", path, options),
    request,
    ApiError,
    ApiUnauthorizedError,
  };
}

// Optional helper to reduce try/catch repetition in controllers
function withApi(handler, options = {}) {
  return async (req, res, next) => {
    const api = createApiClient(req, res, options.api || {});

    try {
      await handler(req, res, api);
    } catch (err) {
      // If 401: createApiClient already cleared cookie + redirected.
      if (
        err &&
        (err.name === "ApiUnauthorizedError" || err.statusCode === 401)
      ) {
        if (res.headersSent) return;
        clearAuthCookie(res);
        redirectToSignin(req, res);
        return;
      }

      if (typeof options.onError === "function") {
        return options.onError(err, req, res, next);
      }

      return next ? next(err) : undefined;
    }
  };
}

module.exports = {
  createApiClient,
  withApi,
  ApiError,
  ApiUnauthorizedError,
  DEFAULT_BASE_URL,
};
