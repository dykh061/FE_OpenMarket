// src/controllers/cart.controller.js

const BE_BASE_URL = "http://localhost:8080/v1";

// ======================
// GET /cart
// ======================
exports.index = async (req, res) => {
  try {
    const token = req.cookies?.access_token;
    if (!token) return res.redirect("/signin");

    // ✅ GỌI API DETAIL (ĐÚNG)
    const detailRes = await fetch(`${BE_BASE_URL}/carts/items/detail`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const detailJson = await detailRes.json();

    if (!detailRes.ok) {
      throw new Error(detailJson?.message || "Cannot load cart detail");
    }

    const items = detailJson.data || [];

    let subtotal = 0;

    const cartItems = items.map((item) => {
      const price = Number(item.price);
      const quantity = item.quantity;

      subtotal += price * quantity;

      return {
        variant_id: item.variant_id,
        title: item.product.name,
        image: item.product.image,
        price,
        quantity,
        attributes: item.attributes, // nếu sau muốn render
      };
    });

    res.render("pages/cart", {
      cartItems,
      subtotal,
    });
  } catch (err) {
    console.error("CART INDEX ERROR:", err.message);
    res.render("pages/cart", {
      cartItems: [],
      subtotal: 0,
    });
  }
};

// ======================
// POST /cart/add
// ======================
exports.add = async (req, res) => {
  try {
    const token = req.cookies?.access_token;
    if (!token) return res.redirect("/signin");

    const { variant_id, quantity } = req.body;

    await fetch(`${BE_BASE_URL}/carts/items`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        variant_id: Number(variant_id),
        quantity: Number(quantity),
      }),
    });

    res.redirect("/cart");
  } catch (err) {
    console.error("ADD CART ERROR:", err.message);
    res.redirect("back");
  }
};

// ======================
// POST /cart/update
// ======================
exports.update = async (req, res) => {
  try {
    const token = req.cookies?.access_token;
    if (!token) return res.redirect("/signin");

    const { variant_id, quantity } = req.body;

    await fetch(`${BE_BASE_URL}/carts/items`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        variant_id: Number(variant_id),
        quantity: Number(quantity),
      }),
    });

    res.redirect("/cart");
  } catch (err) {
    console.error("UPDATE CART ERROR:", err.message);
    res.redirect("back");
  }
};

// ======================
// POST /cart/remove
// ======================
exports.remove = async (req, res) => {
  try {
    const token = req.cookies?.access_token;
    if (!token) return res.redirect("/signin");

    const { variant_id } = req.body;

    await fetch(`${BE_BASE_URL}/carts/items`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        variant_id: Number(variant_id),
      }),
    });

    res.redirect("/cart");
  } catch (err) {
    console.error("REMOVE CART ERROR:", err.message);
    res.redirect("back");
  }
};
