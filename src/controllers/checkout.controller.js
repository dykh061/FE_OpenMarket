const { withApi, createApiClient } = require("../helper/apiClient");

function parseAddressId(value) {
  if (value === undefined || value === null) return null;
  const raw = Array.isArray(value) ? value[0] : value;
  const s = String(raw).trim();
  return s ? s : null;
}

// Helper to load cart items and calculate total
async function loadCartData(api) {
  try {
    const cartRes = await api.get("/carts/items/detail");
    const items = Array.isArray(cartRes?.data) ? cartRes.data : [];

    let subtotal = 0;
    const cartItems = items.map((item) => {
      const price = Number(item?.price) || 0;
      const quantity = Number(item?.quantity) || 0;
      subtotal += price * quantity;

      return {
        variant_id: item?.variant_id,
        title: item?.product?.name || "Sản phẩm",
        image: item?.product?.image || null,
        price,
        quantity,
        attributes: item?.attributes,
      };
    });

    return { cartItems, total: subtotal };
  } catch (err) {
    console.error("LOAD CART ERROR:", err?.message || err);
    return { cartItems: [], total: 0 };
  }
}

exports.index = withApi(
  async (req, res, api) => {
    const step = req.query.step || "address";
    const addressId = parseAddressId(req.query.address_id);

    // Load cart for all steps to show total
    const { cartItems, total } = await loadCartData(api);

    // Step: Address - load addresses
    if (step === "address") {
      const addrRes = await api.get("/address", {
        headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
      });
      const addresses = Array.isArray(addrRes?.data) ? addrRes.data : [];

      return res.render("pages/checkout", {
        step,
        total,
        cartItems,
        addresses,
        addressId,
      });
    }

    // Step: Payment or Review
    return res.render("pages/checkout", {
      step,
      total,
      cartItems,
      addressId,
    });
  },
  {
    onError: (err, req, res) => {
      console.error("CHECKOUT ERROR:", err?.message || err);
      if (res.headersSent) return;
      const step = req.query.step || "address";
      const addressId = parseAddressId(req.query.address_id);
      return res.render("pages/checkout", {
        step,
        total: 0,
        cartItems: [],
        addressId,
        ...(step === "address" ? { addresses: [] } : {}),
        errorMessage: err?.message || "Đã xảy ra lỗi",
      });
    },
  }
);

exports.process = withApi(
  async (req, res, api) => {
    const step = req.query.step || "address";

    // Preserve address_id through the wizard.
    const addressId =
      parseAddressId(req.body?.address_id) ||
      parseAddressId(req.query.address_id);

    if (step === "payment") {
      // From Address -> Payment (render step=payment via GET)
      const nextUrl = addressId
        ? `/checkout?step=payment&address_id=${encodeURIComponent(addressId)}`
        : "/checkout?step=payment";
      return res.redirect(nextUrl);
    }

    if (step === "review") {
      // From Payment -> Review (render step=review via GET)
      const nextUrl = addressId
        ? `/checkout?step=review&address_id=${encodeURIComponent(addressId)}`
        : "/checkout?step=review";
      return res.redirect(nextUrl);
    }

    // Place order
    if (step === "place-order") {
      // Load cart to check if empty and for potential error rendering
      const { cartItems, total } = await loadCartData(api);

      // Guard: empty cart
      if (!cartItems.length) {
        return res.render("pages/checkout", {
          step: "review",
          total,
          cartItems,
          addressId,
          errorMessage: "Giỏ hàng trống, không thể đặt hàng.",
        });
      }

      if (!addressId) {
        return res.render("pages/checkout", {
          step: "review",
          total,
          cartItems,
          addressId: null,
          errorMessage: "Vui lòng chọn địa chỉ giao hàng trước khi đặt hàng.",
        });
      }

      const orderPayload = {
        address_id: addressId,
      };

      console.log("[CHECKOUT][PLACE_ORDER][PAYLOAD]", orderPayload);

      const orderRes = await api.post("/orders", {
        headers: {
          "Content-Type": "application/json",
        },
        body: orderPayload,
      });

      // Capture order_id and redirect to confirmation page
      const orderId = orderRes?.data?.id;
      if (orderId) {
        return res.redirect(`/order-success/${orderId}`);
      }

      // Fallback if no order_id returned
      return res.redirect("/dashboard/orders");
    }

    // Default: keep existing behavior
    return res.redirect("/checkout?step=review");
  },
  {
    onError: async (err, req, res, next) => {
      console.error("CHECKOUT PROCESS ERROR:", err?.message || err);
      if (res.headersSent) return;

      const step = req.query.step || "address";
      const addressId =
        parseAddressId(req.body?.address_id) ||
        parseAddressId(req.query.address_id);

      // Soft error: render back the same step with a message.
      // NOTE: withApi's onError does not receive an `api` instance.
      if (step === "address") {
        try {
          const api = createApiClient(req, res);
          const addrRes = await api.get("/address", {
            headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
          });
          const addresses = Array.isArray(addrRes?.data) ? addrRes.data : [];
          return res.render("pages/checkout", {
            step,
            total: 0,
            cartItems: [],
            addresses,
            addressId,
            errorMessage: err?.message || "Checkout failed",
          });
        } catch {
          return res.render("pages/checkout", {
            step,
            total: 0,
            cartItems: [],
            addresses: [],
            addressId,
            errorMessage: err?.message || "Checkout failed",
          });
        }
      }

      return res.render("pages/checkout", {
        step,
        total: 0,
        cartItems: [],
        addressId,
        errorMessage: err?.message || "Checkout failed",
      });
    },
  }
);
