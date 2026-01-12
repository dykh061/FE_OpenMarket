const { withApi } = require("../helper/apiClient");

function statusLabel(status) {
  const s = String(status || "").toLowerCase();
  if (s === "pending") return "Chờ xử lý";
  if (s === "processing") return "Đang xử lý";
  if (s === "shipping") return "Đang giao";
  if (s === "completed") return "Hoàn thành";
  if (s === "cancelled" || s === "canceled") return "Đã hủy";
  return status || "Unknown";
}

function toVariantText(attributes) {
  if (!attributes) return "";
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

exports.success = withApi(
  async (req, res, api) => {
    const orderId = req.params.id;

    if (!orderId) {
      return res.redirect("/");
    }

    try {
      const orderRes = await api.get(`/orders/${orderId}`);
      const orderData = orderRes?.data || null;

      if (!orderData) {
        return res.redirect("/dashboard/orders");
      }

      const itemsRaw = Array.isArray(orderData?.items) ? orderData.items : [];
      const items = itemsRaw.map((item) => ({
        variant_id: item?.variant_id,
        title: item?.name || "Sản phẩm",
        image: item?.image || null,
        quantity: Number(item?.quantity) || 0,
        price: item?.price,
        variantText: toVariantText(item?.attributes),
      }));

      const order = {
        id: orderData?.id || orderId,
        status: orderData?.status || "pending",
        statusLabel: statusLabel(orderData?.status),
        created_at: orderData?.created_at,
        total_amount: orderData?.total_amount,
        items,
      };

      return res.render("pages/order-success", { order });
    } catch (err) {
      console.error("ORDER SUCCESS ERROR:", err?.message || err);
      return res.redirect("/dashboard/orders");
    }
  },
  {
    onError: (err, req, res) => {
      console.error("ORDER SUCCESS ERROR:", err?.message || err);
      return res.redirect("/dashboard/orders");
    },
  }
);
