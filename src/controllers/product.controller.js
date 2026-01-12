// src/controllers/product.controller.js
const BE_BASE_URL = "http://localhost:8080/v1";

exports.list = async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = 12;

    const response = await fetch(
      `${BE_BASE_URL}/products?page=${page}&limit=${limit}`
    );
    const result = await response.json();

    if (!response.ok) {
      throw new Error("Không tải được danh sách sản phẩm");
    }

    const products = (result.data || []).map((p) => ({
      id: p.id,
      title: p.name,
      price: Number(p.base_price),
      image: p.image_url,
    }));

    res.render("pages/products", { products });
  } catch (err) {
    console.error(err.message);
    res.render("pages/products", { products: [] });
  }
};

exports.detail = async (req, res) => {
  try {
    const { id } = req.params;

    const response = await fetch(`${BE_BASE_URL}/products/${id}`);
    const result = await response.json();
    if (!response.ok) throw new Error("Cannot get product detail");

    const p = result.data;

    const variants = (p.variants || []).map((v) => {
      const attrs = {};
      (v.attributes || []).forEach((a) => {
        attrs[a.name] = a.value;
      });

      return {
        id: v.id,
        price: Number(v.price),
        stock: v.stock_quantity,
        attributes: attrs,
      };
    });

    const attributesMap = {};
    variants.forEach((v) => {
      Object.entries(v.attributes).forEach(([k, val]) => {
        if (!attributesMap[k]) attributesMap[k] = new Set();
        attributesMap[k].add(val);
      });
    });

    Object.keys(attributesMap).forEach((k) => {
      attributesMap[k] = Array.from(attributesMap[k]);
    });

    res.render("pages/product-detail", {
      product: {
        id: p.id,
        title: p.name,
        description: p.description,
      },
      images: p.images || [],
      variants,
      attributesMap,
    });
  } catch (err) {
    console.error("PRODUCT DETAIL ERROR:", err.message);
    res.redirect("/products");
  }
};
