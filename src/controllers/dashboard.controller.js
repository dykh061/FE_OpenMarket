const { withApi } = require("../helper/apiClient");

function normalizeStatus(value) {
  if (value === undefined || value === null) return "";
  const raw = Array.isArray(value) ? value[0] : value;
  return String(raw || "").trim();
}

function statusLabel(status) {
  const s = String(status || "").toLowerCase();
  if (s === "pending") return "Pending";
  if (s === "processing") return "Processing";
  if (s === "shipping") return "Shipping";
  if (s === "completed") return "Completed";
  if (s === "cancelled" || s === "canceled") return "Cancelled";
  return status || "Unknown";
}

function statusBadgeClass(status) {
  const s = String(status || "").toLowerCase();
  if (s === "completed") return "bg-success";
  if (s === "shipping") return "bg-primary";
  if (s === "processing") return "bg-info";
  if (s === "cancelled" || s === "canceled") return "bg-secondary";
  if (s === "pending") return "bg-warning text-dark";
  return "bg-light text-dark";
}

function toVariantText(attributes) {
  // Handle empty/null/undefined
  if (!attributes) return "";

  // New API format: object key-value (e.g., { "Kích thước": "L", "Màu sắc": "Đen" })
  if (typeof attributes === "object" && !Array.isArray(attributes)) {
    const entries = Object.entries(attributes);
    if (entries.length === 0) return "";
    return entries
      .filter(
        ([key, value]) =>
          key && value !== undefined && value !== null && value !== ""
      )
      .map(([key, value]) => `${key}: ${value}`)
      .join(" • ");
  }

  // Legacy array format fallback
  if (!Array.isArray(attributes) || attributes.length === 0) return "";
  const parts = attributes
    .map((a) => {
      const name = a?.name || a?.attribute_name || a?.key;
      const value = a?.value || a?.attribute_value || a?.val;
      if (!name || value === undefined || value === null || value === "")
        return null;
      return `${name}: ${value}`;
    })
    .filter(Boolean);
  return parts.join(" • ");
}

// Helper to load user profile
async function loadUserProfile(api) {
  try {
    const profileRes = await api.get("/users/profile");
    const data = profileRes?.data || null;
    return {
      name: data?.name || data?.full_name || "",
      email: data?.email || "",
      phone: data?.phone || data?.phone_number || "",
    };
  } catch (err) {
    console.error("PROFILE ERROR:", err?.message || err);
    return { name: "", email: "", phone: "" };
  }
}

exports.index = withApi(
  async (req, res, api) => {
    const tab = req.params.tab || "orders";

    const viewMap = {
      orders: "pages/dashboard/orders",
      wishlist: "pages/dashboard/wishlist",
      account: "pages/dashboard/account",
      addresses: "pages/dashboard/addresses",
      payment: "pages/dashboard/payment",
      settings: "pages/dashboard/settings",
    };

    const view = viewMap[tab] || viewMap.orders;

    // Load user profile ONCE for all dashboard tabs (global)
    const user = await loadUserProfile(api);

    // Orders: SSR list + optional status filter
    if (tab === "orders") {
      const selectedStatus = normalizeStatus(req.query?.status);
      const query = selectedStatus ? { status: selectedStatus } : undefined;

      const listRes = await api.get("/orders", { query });
      const ordersRaw = Array.isArray(listRes?.data) ? listRes.data : [];

      const orders = await Promise.all(
        ordersRaw.map(async (order) => {
          let detailData = null;
          try {
            const detailRes = await api.get(`/orders/${order?.id}`);
            detailData = detailRes?.data || null;
          } catch (err) {
            console.error("ORDER DETAIL ERROR:", err?.message || err);
          }

          const itemsRaw = Array.isArray(detailData?.items)
            ? detailData.items
            : [];
          const items = itemsRaw.map((item) => {
            return {
              variant_id: item?.variant_id,
              title: item?.name || "Sản phẩm",
              image: item?.image || null,
              quantity: Number(item?.quantity) || 0,
              price: item?.price,
              variantText: toVariantText(item?.attributes),
            };
          });

          const status = detailData?.status || order?.status;
          return {
            id: order?.id,
            status,
            statusLabel: statusLabel(status),
            badgeClass: statusBadgeClass(status),
            created_at: detailData?.created_at || order?.created_at,
            total_amount: detailData?.total_amount || order?.total_amount,
            items,
          };
        })
      );

      return res.render(view, {
        layout: "dashboard",
        activeTab: tab,
        user,
        orders,
        selectedStatus,
        errorMsg: req.query?.error ? decodeURIComponent(req.query.error) : null,
      });
    }

    // Account tab - user already loaded globally
    if (tab === "account") {
      const successMsg =
        req.query?.success === "1" ? "Cập nhật thành công!" : null;
      const errorMsg = req.query?.error
        ? decodeURIComponent(req.query.error)
        : null;

      return res.render(view, {
        layout: "dashboard",
        activeTab: tab,
        user,
        successMsg,
        errorMsg,
      });
    }

    // Addresses tab
    if (tab === "addresses") {
      const addrRes = await api.get("/address");
      const addresses = Array.isArray(addrRes?.data) ? addrRes.data : [];

      return res.render(view, {
        layout: "dashboard",
        activeTab: tab,
        user,
        addresses,
        errorMsg: req.query?.error ? decodeURIComponent(req.query.error) : null,
      });
    }

    // Settings tab - handle success/error messages
    if (tab === "settings") {
      const successMsg =
        req.query?.success === "1" ? "Đổi mật khẩu thành công!" : null;
      const errorMsg = req.query?.error
        ? decodeURIComponent(req.query.error)
        : null;

      return res.render(view, {
        layout: "dashboard",
        activeTab: tab,
        user,
        successMsg,
        errorMsg,
      });
    }

    // Default: other tabs
    return res.render(view, {
      layout: "dashboard",
      activeTab: tab,
      user,
    });
  },
  {
    onError: (err, req, res) => {
      console.error("DASHBOARD ERROR:", err?.message || err);
      if (res.headersSent) return;
      const tab = req.params.tab || "orders";
      const viewMap = {
        orders: "pages/dashboard/orders",
        wishlist: "pages/dashboard/wishlist",
        account: "pages/dashboard/account",
        addresses: "pages/dashboard/addresses",
        payment: "pages/dashboard/payment",
        settings: "pages/dashboard/settings",
      };
      const view = viewMap[tab] || viewMap.orders;
      return res.render(view, {
        layout: "dashboard",
        activeTab: tab,
        user: { name: "", email: "", phone: "" },
        ...(tab === "addresses" ? { addresses: [] } : {}),
        ...(tab === "orders"
          ? { orders: [], selectedStatus: normalizeStatus(req.query?.status) }
          : {}),
      });
    },
  }
);

// Update user profile handler
exports.updateProfile = withApi(
  async (req, res, api) => {
    const { name, email, phone } = req.body || {};

    // Build payload with only non-empty fields
    const payload = {};
    if (name && name.trim()) payload.name = name.trim();
    if (email && email.trim()) payload.email = email.trim();
    if (phone !== undefined) payload.phone = phone.trim(); // Allow empty to clear phone

    if (Object.keys(payload).length === 0) {
      return res.redirect(
        "/dashboard/account?error=" +
          encodeURIComponent("Không có thay đổi nào")
      );
    }

    try {
      const updateRes = await api.patch("/users", { body: payload });
      if (updateRes?.data === true || updateRes?.data) {
        return res.redirect("/dashboard/account?success=1");
      } else {
        return res.redirect(
          "/dashboard/account?error=" + encodeURIComponent("Cập nhật thất bại")
        );
      }
    } catch (err) {
      console.error("UPDATE PROFILE ERROR:", err?.message || err);
      const errMsg =
        err?.response?.data?.message || err?.message || "Lỗi hệ thống";
      return res.redirect(
        "/dashboard/account?error=" + encodeURIComponent(errMsg)
      );
    }
  },
  {
    onError: (err, req, res) => {
      console.error("UPDATE PROFILE ERROR:", err?.message || err);
      return res.redirect(
        "/dashboard/account?error=" + encodeURIComponent("Lỗi hệ thống")
      );
    },
  }
);

// Cancel order handler
exports.cancelOrder = withApi(
  async (req, res, api) => {
    const orderId = Number(req.params.id);
    const reason = String(req.body?.reason || "").trim();

    if (!orderId || !Number.isFinite(orderId)) {
      return res.redirect("/dashboard/orders");
    }

    try {
      await api.patch("/orders", {
        body: {
          order_id: orderId,
          reason: reason || "Người dùng hủy đơn",
        },
      });
      return res.redirect("/dashboard/orders");
    } catch (err) {
      console.error("CANCEL ORDER ERROR:", err?.message || err);
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Không thể hủy đơn hàng. Vui lòng thử lại.";
      return res.redirect(
        "/dashboard/orders?error=" + encodeURIComponent(errMsg)
      );
    }
  },
  {
    onError: (err, req, res) => {
      console.error("CANCEL ORDER ERROR:", err?.message || err);
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Không thể hủy đơn hàng. Vui lòng thử lại.";
      return res.redirect(
        "/dashboard/orders?error=" + encodeURIComponent(errMsg)
      );
    },
  }
);

// Change password handler
exports.changePassword = withApi(
  async (req, res, api) => {
    const oldPassword = String(req.body?.old_password || "").trim();
    const newPassword = String(req.body?.new_password || "").trim();

    // Validate: new password must differ from old
    if (newPassword === oldPassword) {
      return res.redirect(
        "/dashboard/settings?error=" +
          encodeURIComponent("Mật khẩu mới phải khác mật khẩu cũ.")
      );
    }

    // Validate: both fields required
    if (!oldPassword || !newPassword) {
      return res.redirect(
        "/dashboard/settings?error=" +
          encodeURIComponent("Vui lòng điền đầy đủ mật khẩu.")
      );
    }

    try {
      await api.patch("/users/password", {
        body: {
          old_password: oldPassword,
          new_password: newPassword,
        },
      });
      return res.redirect("/dashboard/settings?success=1");
    } catch (err) {
      console.error("CHANGE PASSWORD ERROR:", err?.message || err);
      const errMsg =
        err?.response?.data?.message || err?.message || "Đổi mật khẩu thất bại";
      return res.redirect(
        "/dashboard/settings?error=" + encodeURIComponent(errMsg)
      );
    }
  },
  {
    onError: (err, req, res) => {
      console.error("CHANGE PASSWORD ERROR:", err?.message || err);
      return res.redirect(
        "/dashboard/settings?error=" + encodeURIComponent("Lỗi hệ thống")
      );
    },
  }
);
