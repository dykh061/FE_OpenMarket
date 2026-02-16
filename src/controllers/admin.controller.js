// src/controllers/admin.controller.js
// Admin Panel Controller - Tách biệt hoàn toàn với User/Seller

const { createAdminApiClient } = require("../middleware/admin-auth.middleware");

const BE_BASE_URL = process.env.BE_BASE_URL || "http://localhost:8080/v1";

// ======================
// GET /admin/login
// ======================
exports.loginPage = (req, res) => {
  // Nếu đã login → redirect dashboard
  if (req.cookies?.admin_token) {
    return res.redirect("/admin");
  }

  res.render("pages/admin/login", {
    layout: false, // Không dùng layout cho login page
    error: req.query?.error ? decodeURIComponent(req.query.error) : null,
  });
};

// ======================
// POST /admin/login
// ======================
exports.login = async (req, res) => {
  const { username, password } = req.body;

  try {
    // Validate input
    if (!username || !password) {
      throw new Error("Vui lòng nhập username và password");
    }

    // Call BE API
    const response = await fetch(`${BE_BASE_URL}/admin/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    let result = null;
    const rawText = await response.text();
    try {
      result = rawText ? JSON.parse(rawText) : {};
    } catch {
      result = {};
    }

    if (!response.ok) {
      throw new Error(
        result?.message || result?.error || "Username hoặc password không đúng"
      );
    }

    // Lưu admin token vào cookie
    const token = result?.data?.token?.token;
    if (!token) {
      throw new Error("Không nhận được token từ server");
    }

    res.cookie("admin_token", token, {
      httpOnly: true,
      sameSite: "lax",
      // maxAge có thể set theo result.data.token.expiry nếu cần
    });

    return res.redirect("/admin");
  } catch (err) {
    return res.redirect(
      `/admin/login?error=${encodeURIComponent(err.message)}`
    );
  }
};

// ======================
// GET /admin/logout
// ======================
exports.logout = (req, res) => {
  res.clearCookie("admin_token");
  return res.redirect("/admin/login");
};

// ======================
// GET /admin (Dashboard)
// ======================
exports.dashboard = (req, res) => {
  res.render("pages/admin/dashboard", {
    layout: "admin",
    pageTitle: "Dashboard",
    activeMenu: "dashboard",
    adminUser: res.locals.adminUser,
  });
};

// ======================
// GET /admin/sellers
// ======================
exports.sellers = async (req, res) => {
  const api = createAdminApiClient(req, res);

  try {
    // Parse query params
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const status = req.query.status || ""; // "", "1" (active), "0" (locked)
    const keyword = req.query.keyword || "";

    const query = { page, limit };
    if (status !== "") query.status = status;
    if (keyword) query.keyword = keyword;

    const result = await api.get("/admin/sellers", { query });

    const sellers = result?.data || [];
    const paging = result?.paging || { page: 1, limit: 10, total: 0 };
    const filter = result?.filter || {};

    // Calculate pagination
    const totalPages = Math.ceil(paging.total / paging.limit) || 1;

    res.render("pages/admin/sellers", {
      layout: "admin",
      pageTitle: "Quản lý Sellers",
      activeMenu: "sellers",
      adminUser: res.locals.adminUser,
      sellers,
      paging,
      filter: {
        status,
        keyword,
      },
      pagination: {
        currentPage: page,
        totalPages,
        hasPrev: page > 1,
        hasNext: page < totalPages,
        prevPage: page - 1,
        nextPage: page + 1,
      },
      successMsg: req.query?.success
        ? decodeURIComponent(req.query.success)
        : null,
      errorMsg: req.query?.error ? decodeURIComponent(req.query.error) : null,
    });
  } catch (err) {
    console.error("ADMIN SELLERS ERROR:", err?.message || err);

    // If 401, middleware should have redirected
    if (err.statusCode === 401) {
      return res.redirect("/admin/login");
    }

    res.render("pages/admin/sellers", {
      layout: "admin",
      pageTitle: "Quản lý Sellers",
      activeMenu: "sellers",
      adminUser: res.locals.adminUser,
      sellers: [],
      paging: { page: 1, limit: 10, total: 0 },
      filter: { status: "", keyword: "" },
      pagination: {
        currentPage: 1,
        totalPages: 1,
        hasPrev: false,
        hasNext: false,
      },
      errorMsg: err?.message || "Không thể tải danh sách sellers",
    });
  }
};

// ======================
// GET /admin/sellers/:id
// ======================
exports.sellerDetail = async (req, res) => {
  const api = createAdminApiClient(req, res);
  const sellerId = req.params.id;

  try {
    const result = await api.get(`/admin/sellers/${sellerId}`);
    const seller = result?.data || null;

    if (!seller) {
      return res.redirect(
        "/admin/sellers?error=" + encodeURIComponent("Seller không tồn tại")
      );
    }

    res.render("pages/admin/seller-detail", {
      layout: "admin",
      pageTitle: `Chi tiết Shop: ${seller.shop_name || "N/A"}`,
      activeMenu: "sellers",
      adminUser: res.locals.adminUser,
      seller,
      successMsg: req.query?.success
        ? decodeURIComponent(req.query.success)
        : null,
      errorMsg: req.query?.error ? decodeURIComponent(req.query.error) : null,
    });
  } catch (err) {
    console.error("ADMIN SELLER DETAIL ERROR:", err?.message || err);

    if (err.statusCode === 401) {
      return res.redirect("/admin/login");
    }

    return res.redirect(
      "/admin/sellers?error=" +
        encodeURIComponent(err?.message || "Lỗi tải seller")
    );
  }
};

// ======================
// POST /admin/sellers/:id/lock
// ======================
exports.lockSeller = async (req, res) => {
  const api = createAdminApiClient(req, res);
  const sellerId = req.params.id;
  const reason = req.body?.reason || "";

  try {
    await api.post(`/admin/sellers/${sellerId}/lock`, {
      body: { reason },
    });

    return res.redirect(
      `/admin/sellers/${sellerId}?success=` +
        encodeURIComponent("Đã khóa shop thành công")
    );
  } catch (err) {
    console.error("ADMIN LOCK SELLER ERROR:", err?.message || err);

    if (err.statusCode === 401) {
      return res.redirect("/admin/login");
    }

    return res.redirect(
      `/admin/sellers/${sellerId}?error=` +
        encodeURIComponent(err?.message || "Không thể khóa shop")
    );
  }
};

// ======================
// POST /admin/sellers/:id/unlock
// ======================
exports.unlockSeller = async (req, res) => {
  const api = createAdminApiClient(req, res);
  const sellerId = req.params.id;

  try {
    await api.post(`/admin/sellers/${sellerId}/unlock`);

    return res.redirect(
      `/admin/sellers/${sellerId}?success=` +
        encodeURIComponent("Đã mở khóa shop thành công")
    );
  } catch (err) {
    console.error("ADMIN UNLOCK SELLER ERROR:", err?.message || err);

    if (err.statusCode === 401) {
      return res.redirect("/admin/login");
    }

    return res.redirect(
      `/admin/sellers/${sellerId}?error=` +
        encodeURIComponent(err?.message || "Không thể mở khóa shop")
    );
  }
};
