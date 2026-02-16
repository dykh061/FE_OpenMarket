// src/middleware/admin-auth.middleware.js
// Middleware riêng cho Admin - KHÔNG dùng user token

const BE_BASE_URL = process.env.BE_BASE_URL || "http://localhost:8080/v1";

/**
 * Middleware kiểm tra admin authentication
 * - Đọc admin_token từ cookie
 * - Gọi API /admin/profile để verify
 * - Set res.locals.adminUser nếu hợp lệ
 * - Redirect đến /admin/login nếu không hợp lệ
 */
async function requireAdminAuth(req, res, next) {
  const adminToken = req.cookies?.admin_token;

  // Không có token → redirect login
  if (!adminToken) {
    return res.redirect("/admin/login");
  }

  try {
    const response = await fetch(`${BE_BASE_URL}/admin/profile`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });

    if (!response.ok) {
      // Token không hợp lệ hoặc hết hạn
      res.clearCookie("admin_token");
      return res.redirect("/admin/login");
    }

    const result = await response.json();
    res.locals.adminUser = result.data;

    return next();
  } catch (err) {
    console.error("ADMIN AUTH ERROR:", err?.message || err);
    res.clearCookie("admin_token");
    return res.redirect("/admin/login");
  }
}

/**
 * Helper: Tạo API client cho Admin
 * Dùng admin_token thay vì access_token
 */
function createAdminApiClient(req, res) {
  const baseUrl = BE_BASE_URL;

  async function request(method, path, options = {}) {
    const adminToken = req.cookies?.admin_token;

    const url = new URL(`${baseUrl}${path}`);

    // Add query params
    if (options.query) {
      Object.entries(options.query).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
          url.searchParams.set(key, String(value));
        }
      });
    }

    const headers = {
      ...(options.headers || {}),
    };

    if (adminToken) {
      headers.Authorization = `Bearer ${adminToken}`;
    }

    let body = options.body;
    if (body && typeof body === "object" && !(body instanceof FormData)) {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(body);
    }

    const response = await fetch(url.toString(), {
      method,
      headers,
      body: method === "GET" || method === "HEAD" ? undefined : body,
    });

    const rawText = await response.text();
    let payload = null;
    try {
      payload = rawText ? JSON.parse(rawText) : null;
    } catch {
      payload = { message: rawText };
    }

    if (!response.ok) {
      const error = new Error(
        payload?.message || payload?.error || "Request failed"
      );
      error.statusCode = response.status;
      error.errorKey = payload?.error_key;
      error.raw = payload;

      // Handle 401 - redirect to login
      if (response.status === 401) {
        res.clearCookie("admin_token");
      }

      throw error;
    }

    return payload;
  }

  return {
    get: (path, options) => request("GET", path, options),
    post: (path, options) => request("POST", path, options),
    patch: (path, options) => request("PATCH", path, options),
    delete: (path, options) => request("DELETE", path, options),
  };
}

module.exports = {
  requireAdminAuth,
  createAdminApiClient,
};
