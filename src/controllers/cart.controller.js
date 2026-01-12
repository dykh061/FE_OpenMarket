// src/controllers/cart.controller.js

const { withApi, ApiError } = require("../helper/apiClient");

function ensureSignedIn(req, res) {
  const token = req.cookies?.access_token;
  if (!token) {
    res.redirect("/signin");
    return false;
  }
  return true;
}

// ======================
// GET /cart
// ======================
exports.index = withApi(
  async (req, res, api) => {
    if (!ensureSignedIn(req, res)) return;

    // REQUIRED API (BE decision): GET /v1/carts/items/detail
    // Returns enriched cart items for UI.
    const detailRes = await api.get("/carts/items/detail");
    const itemsRaw = Array.isArray(detailRes?.data) ? detailRes.data : [];

    let subtotal = 0;

    const cartItems = itemsRaw.map((item) => {
      const variantId = item?.variant_id;
      const quantity = Number(item?.quantity);
      const price = Number(item?.price);

      subtotal += price * quantity;

      return {
        variant_id: variantId,
        title: item?.product?.name,
        image: item?.product?.image,
        price,
        quantity,
        attributes: item?.attributes,
      };
    });

    res.render("pages/cart", {
      cartItems,
      subtotal,
      errorMessage: req.query?.error
        ? decodeURIComponent(req.query.error)
        : null,
    });
  },
  {
    onError: (err, req, res) => {
      console.error("CART INDEX ERROR:", err?.message || err);
      if (res.headersSent) return;
      res.render("pages/cart", {
        cartItems: [],
        subtotal: 0,
      });
    },
  }
);

// ======================
// POST /cart/add
// ======================
exports.add = withApi(
  async (req, res, api) => {
    if (!ensureSignedIn(req, res)) return;

    const variantId = Number(req.body?.variant_id);
    const quantity = Number(req.body?.quantity ?? 1);
    if (!variantId || !Number.isFinite(variantId)) return res.redirect("back");

    const body = {
      variant_id: variantId,
      quantity: Number.isFinite(quantity) ? quantity : 1,
    };

    try {
      await api.post("/carts/items", { body });
    } catch (err) {
      // If cart does not exist yet, init it then retry once.
      if (
        err instanceof ApiError &&
        (err.statusCode === 400 || err.statusCode === 404)
      ) {
        await api.post("/carts");
        await api.post("/carts/items", { body });
      } else {
        throw err;
      }
    }

    res.redirect("/cart");
  },
  {
    onError: (err, req, res) => {
      console.error("ADD CART ERROR:", err?.message || err);
      if (res.headersSent) return;
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Không thể thêm vào giỏ hàng. Vui lòng thử lại.";
      res.redirect("/cart?error=" + encodeURIComponent(errMsg));
    },
  }
);

// ======================
// POST /cart/update
// ======================
exports.update = withApi(
  async (req, res, api) => {
    if (!ensureSignedIn(req, res)) return;

    const variantId = Number(req.body?.variant_id);
    const delta = Number(req.body?.quantity);
    if (!variantId || !Number.isFinite(variantId)) return res.redirect("back");
    if (!Number.isFinite(delta) || delta === 0) return res.redirect("/cart");

    // NOTE: BE currently treats quantity as "adjust delta".
    await api.patch("/carts/items", {
      body: {
        variant_id: variantId,
        quantity: delta,
      },
    });

    res.redirect("/cart");
  },
  {
    onError: (err, req, res) => {
      console.error("UPDATE CART ERROR:", err?.message || err);
      if (res.headersSent) return;
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Không thể cập nhật giỏ hàng. Vui lòng thử lại.";
      res.redirect("/cart?error=" + encodeURIComponent(errMsg));
    },
  }
);

// ======================
// POST /cart/remove
// ======================
exports.remove = withApi(
  async (req, res, api) => {
    if (!ensureSignedIn(req, res)) return;

    const variantId = Number(req.body?.variant_id);
    if (!variantId || !Number.isFinite(variantId)) return res.redirect("back");

    await api.delete("/carts/items", {
      body: {
        variant_id: variantId,
      },
    });

    res.redirect("/cart");
  },
  {
    onError: (err, req, res) => {
      console.error("REMOVE CART ERROR:", err?.message || err);
      if (res.headersSent) return;
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Không thể xóa sản phẩm. Vui lòng thử lại.";
      res.redirect("/cart?error=" + encodeURIComponent(errMsg));
    },
  }
);
