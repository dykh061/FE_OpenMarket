// src/controllers/product.controller.js

const { withApi } = require("../helper/apiClient");

// ======================
// GET /products
// ======================
exports.list = withApi(
  async (req, res, api) => {
    // Parse query params
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = 12;

    const search = String(req.query.search || "").trim();
    const categoryId = req.query.category_id
      ? Number(req.query.category_id)
      : null;
    const minPrice = req.query.min_price ? Number(req.query.min_price) : null;
    const maxPrice = req.query.max_price ? Number(req.query.max_price) : null;

    // Build query object (only include non-empty values)
    const query = { page, limit };
    if (search) query.search = search;
    if (categoryId && Number.isFinite(categoryId))
      query.category_id = categoryId;
    if (minPrice && Number.isFinite(minPrice) && minPrice > 0)
      query.min_price = minPrice;
    if (maxPrice && Number.isFinite(maxPrice) && maxPrice > 0)
      query.max_price = maxPrice;

    // Validate: min <= max
    if (
      query.min_price &&
      query.max_price &&
      query.min_price > query.max_price
    ) {
      // Swap if invalid
      const temp = query.min_price;
      query.min_price = query.max_price;
      query.max_price = temp;
    }

    // Fetch products
    const result = await api.get("/products", { query });
    const products = (result.data || []).map((p) => ({
      id: p.id,
      title: p.name,
      price: Number(p.base_price),
      image: p.image_url,
    }));

    // Fetch categories for dropdown
    let categories = [];
    try {
      const catRes = await api.get("/categories");
      categories = Array.isArray(catRes?.data) ? catRes.data : [];
    } catch (e) {
      console.error("LOAD CATEGORIES ERROR:", e?.message);
    }

    // Build pagination
    const totalItems = result.paging?.total || products.length;
    const totalPages = Math.max(Math.ceil(totalItems / limit), 1);

    const pages = [];
    for (let i = 1; i <= totalPages; i++) {
      pages.push({ number: i, active: i === page });
    }

    // Build query string for pagination links (preserve filters)
    const filterParams = new URLSearchParams();
    if (search) filterParams.set("search", search);
    if (categoryId) filterParams.set("category_id", categoryId);
    if (minPrice) filterParams.set("min_price", minPrice);
    if (maxPrice) filterParams.set("max_price", maxPrice);
    const filterQueryString = filterParams.toString();
    const baseQueryString = filterQueryString ? `&${filterQueryString}` : "";

    const pagination = {
      page,
      totalPages,
      totalItems,
      isFirstPage: page === 1,
      isLastPage: page >= totalPages,
      prevPage: page - 1,
      nextPage: page + 1,
      pages,
      baseQueryString,
    };

    // Active filters for UI
    const activeFilters = {
      search,
      category_id: categoryId,
      min_price: minPrice,
      max_price: maxPrice,
    };

    const hasActiveFilters = search || categoryId || minPrice || maxPrice;

    res.render("pages/products", {
      products,
      categories,
      activeFilters,
      hasActiveFilters,
      pagination,
      searchQuery: search, // For header search input
    });
  },
  {
    onError: (err, req, res) => {
      console.error("PRODUCTS LIST ERROR:", err?.message || err);
      if (res.headersSent) return;
      res.render("pages/products", {
        products: [],
        categories: [],
        activeFilters: {},
        hasActiveFilters: false,
        pagination: null,
        errorMsg: "Không thể tải danh sách sản phẩm.",
      });
    },
  }
);

// ======================
// GET /product/:id
// ======================
exports.detail = withApi(
  async (req, res, api) => {
    const { id } = req.params;

    const result = await api.get(`/products/${id}`);
    const p = result.data;

    if (!p) {
      return res.redirect("/products");
    }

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
  },
  {
    onError: (err, req, res) => {
      console.error("PRODUCT DETAIL ERROR:", err?.message || err);
      if (res.headersSent) return;
      res.redirect("/products");
    },
  }
);
