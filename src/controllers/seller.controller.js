// src/controllers/seller.controller.js

const { withApi } = require("../helper/apiClient");
const multer = require("multer");
const FormData = require("form-data");
const fs = require("fs");
const path = require("path");

// Import category tree utilities
const {
  getCategoryPath,
  getCategoryLevels,
  isLeafCategory,
} = require("../helper/handlebar");

// Configure multer for temporary file storage
const upload = multer({ dest: path.join(__dirname, "../uploads/") });
exports.galleryUpload = upload.single("file");

// ======================
// GET /seller/register
// ======================
exports.registerPage = (req, res) => {
  const errorMsg = req.query?.error
    ? decodeURIComponent(req.query.error)
    : null;
  const successMsg = req.query?.success === "1" ? "Đăng ký thành công!" : null;

  res.render("pages/seller/register", {
    errorMsg,
    successMsg,
  });
};

// ======================
// POST /seller/register
// ======================
exports.register = withApi(
  async (req, res, api) => {
    const shopName = String(req.body?.shop_name || "").trim();
    const description = String(req.body?.description || "").trim();

    if (!shopName) {
      return res.redirect(
        "/seller/register?error=" +
          encodeURIComponent("Vui lòng nhập tên shop.")
      );
    }

    await api.post("/sellers", {
      body: {
        shop_name: shopName,
        description: description,
      },
    });

    return res.redirect("/seller/dashboard");
  },
  {
    onError: (err, req, res) => {
      console.error("SELLER REGISTER ERROR:", err?.message || err);
      if (res.headersSent) return;
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Không thể đăng ký seller. Vui lòng thử lại.";
      return res.redirect(
        "/seller/register?error=" + encodeURIComponent(errMsg)
      );
    },
  }
);

// ======================
// GET /seller/dashboard
// ======================
exports.dashboard = withApi(
  async (req, res, api) => {
    const sellerRes = await api.get("/sellers/me");
    const seller = sellerRes?.data || null;

    return res.render("pages/seller/dashboard", {
      seller,
      errorMsg: req.query?.error ? decodeURIComponent(req.query.error) : null,
    });
  },
  {
    onError: (err, req, res) => {
      console.error("SELLER DASHBOARD ERROR:", err?.message || err);
      if (res.headersSent) return;
      // If not a seller yet, redirect to register
      if (err?.response?.status === 404 || err?.response?.status === 403) {
        return res.redirect("/seller/register");
      }
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Không thể tải thông tin seller.";
      return res.render("pages/seller/dashboard", {
        seller: null,
        errorMsg,
      });
    },
  }
);

// ======================
// GET /seller/products
// ======================
exports.products = withApi(
  async (req, res, api) => {
    const productsRes = await api.get("/seller/products");
    const products = Array.isArray(productsRes?.data) ? productsRes.data : [];

    return res.render("pages/seller/products", {
      products,
      errorMsg: req.query?.error ? decodeURIComponent(req.query.error) : null,
      successMsg: req.query?.success === "1" ? "Thao tác thành công!" : null,
    });
  },
  {
    onError: (err, req, res) => {
      console.error("SELLER PRODUCTS ERROR:", err?.message || err);
      if (res.headersSent) return;
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Không thể tải danh sách sản phẩm.";
      return res.render("pages/seller/products", {
        products: [],
        errorMsg: errMsg,
      });
    },
  }
);

// ======================
// GET /seller/products/new
// ======================
exports.newProductPage = withApi(
  async (req, res, api) => {
    // Load categories for cascading select
    let categories = [];
    try {
      const catRes = await api.get("/categories");
      categories = Array.isArray(catRes?.data) ? catRes.data : [];
    } catch (e) {
      console.error("LOAD CATEGORIES ERROR:", e?.message);
    }

    // Build category levels for cascading UI (no selection yet)
    const categoryLevels = getCategoryLevels(categories, []);

    return res.render("pages/seller/product-form", {
      product: null,
      categories, // flat list for JS
      categoryLevels, // structured levels for initial render
      selectedCategoryPath: [], // no selection
      isEdit: false,
      errorMsg: req.query?.error ? decodeURIComponent(req.query.error) : null,
    });
  },
  {
    onError: (err, req, res) => {
      console.error("SELLER NEW PRODUCT PAGE ERROR:", err?.message || err);
      if (res.headersSent) return;
      return res.redirect(
        "/seller/products?error=" + encodeURIComponent("Không thể tải form.")
      );
    },
  }
);

// ======================
// POST /seller/products
// ======================
exports.createProduct = withApi(
  async (req, res, api) => {
    const name = String(req.body?.name || "").trim();
    const description = String(req.body?.description || "").trim();
    const basePrice = Number(req.body?.base_price) || 0;
    const categoryId = Number(req.body?.category_id) || null;

    if (!name) {
      return res.redirect(
        "/seller/products/new?error=" +
          encodeURIComponent("Vui lòng nhập tên sản phẩm.")
      );
    }

    const body = {
      name,
      description,
      base_price: basePrice,
    };
    if (categoryId) body.category_id = categoryId;

    await api.post("/seller/products", { body });

    return res.redirect("/seller/products?success=1");
  },
  {
    onError: (err, req, res) => {
      console.error("SELLER CREATE PRODUCT ERROR:", err?.message || err);
      if (res.headersSent) return;
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Không thể tạo sản phẩm.";
      return res.redirect(
        "/seller/products/new?error=" + encodeURIComponent(errMsg)
      );
    },
  }
);

// ======================
// GET /seller/products/:id/edit
// ======================
exports.editProductPage = withApi(
  async (req, res, api) => {
    const productId = req.params.id;

    const [productRes, catRes] = await Promise.all([
      api.get(`/seller/products/${productId}`),
      api.get("/categories").catch(() => ({ data: [] })),
    ]);

    const product = productRes?.data || null;
    const categories = Array.isArray(catRes?.data) ? catRes.data : [];

    if (!product) {
      return res.redirect(
        "/seller/products?error=" +
          encodeURIComponent("Không tìm thấy sản phẩm.")
      );
    }

    // Build category path for prefill (from leaf to root)
    const selectedCategoryPath = getCategoryPath(
      categories,
      product.category_id
    );

    // Build category levels for cascading UI with current selection
    const categoryLevels = getCategoryLevels(categories, selectedCategoryPath);

    // Load galleries for product
    // Try multiple sources: product.galleries, product.images, or separate API call
    let galleries = [];

    // First check if product response includes galleries
    if (Array.isArray(product.galleries) && product.galleries.length > 0) {
      galleries = product.galleries.map((img) => ({
        id: img.id,
        url: img.url || img.image_url,
        is_main: img.is_main || false,
      }));
    } else if (Array.isArray(product.images) && product.images.length > 0) {
      // Fallback to images array if available
      galleries = product.images.map((img, idx) => ({
        id: img.id || idx,
        url: img.url || img.image_url || img,
        is_main: img.is_main || idx === 0,
      }));
    } else {
      // Last resort: call galleries API
      try {
        const galRes = await api.get(`/products/${productId}/galleries`);
        galleries = Array.isArray(galRes?.data) ? galRes.data : [];
      } catch (e) {
        console.error("LOAD GALLERIES ERROR:", e?.message);
      }
    }

    return res.render("pages/seller/product-form", {
      product,
      categories, // flat list for JS
      categoryLevels, // structured levels for initial render
      selectedCategoryPath, // [level1Id, level2Id, level3Id]
      galleries,
      isEdit: true,
      errorMsg: req.query?.error ? decodeURIComponent(req.query.error) : null,
      successMsg: req.query?.success === "1" ? "Thao tác thành công!" : null,
    });
  },
  {
    onError: (err, req, res) => {
      console.error("SELLER EDIT PRODUCT PAGE ERROR:", err?.message || err);
      if (res.headersSent) return;
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Không thể tải sản phẩm.";
      return res.redirect(
        "/seller/products?error=" + encodeURIComponent(errMsg)
      );
    },
  }
);

// ======================
// POST /seller/products/:id/update
// ======================
exports.updateProduct = withApi(
  async (req, res, api) => {
    const productId = req.params.id;
    const name = String(req.body?.name || "").trim();
    const description = String(req.body?.description || "").trim();
    const basePrice = Number(req.body?.base_price) || 0;

    // Parse category_id - ensure it's sent as integer to BE
    const rawCategoryId = req.body?.category_id;
    const categoryId = rawCategoryId ? parseInt(rawCategoryId, 10) : null;

    const body = {};
    if (name) body.name = name;
    if (description !== undefined) body.description = description;
    if (basePrice > 0) body.base_price = basePrice;

    // Always include category_id if valid (> 0), even when changing category
    if (categoryId && categoryId > 0) {
      body.category_id = categoryId;
    }

    // Debug log to verify payload
    console.log("UPDATE PRODUCT PAYLOAD:", { productId, body });

    await api.patch(`/seller/products/${productId}`, { body });

    return res.redirect(`/seller/products/${productId}/edit?success=1`);
  },
  {
    onError: (err, req, res) => {
      console.error("SELLER UPDATE PRODUCT ERROR:", err?.message || err);
      if (res.headersSent) return;
      const productId = req.params.id;
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Không thể cập nhật sản phẩm.";
      return res.redirect(
        `/seller/products/${productId}/edit?error=` + encodeURIComponent(errMsg)
      );
    },
  }
);

// ======================
// POST /seller/products/:id/delete
// ======================
exports.deleteProduct = withApi(
  async (req, res, api) => {
    const productId = req.params.id;

    await api.delete(`/seller/products/${productId}`);

    return res.redirect("/seller/products?success=1");
  },
  {
    onError: (err, req, res) => {
      console.error("SELLER DELETE PRODUCT ERROR:", err?.message || err);
      if (res.headersSent) return;
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Không thể xóa sản phẩm.";
      return res.redirect(
        "/seller/products?error=" + encodeURIComponent(errMsg)
      );
    },
  }
);

// ======================
// GET /seller/products/:product_id/variants
// ======================
exports.productVariants = withApi(
  async (req, res, api) => {
    const productId = req.params.product_id;

    // Fetch product info for breadcrumb context
    let product = null;
    try {
      const productRes = await api.get(`/seller/products/${productId}`);
      product = productRes?.data || null;
    } catch (err) {
      console.error("LOAD PRODUCT ERROR:", err?.message);
    }

    if (!product) {
      return res.redirect(
        "/seller/products?error=" +
          encodeURIComponent("Không tìm thấy sản phẩm.")
      );
    }

    // Fetch variants for this product (public API)
    const variantsRes = await api.get(`/products/${productId}/variants`);
    const variantsRaw = Array.isArray(variantsRes?.data)
      ? variantsRes.data
      : [];

    // Map variants for UI
    const variants = variantsRaw.map((v) => {
      // Format attributes: array of {name, value} -> "Key: Value • Key: Value"
      let attributesText = "";
      if (Array.isArray(v.attributes) && v.attributes.length > 0) {
        attributesText = v.attributes
          .filter((a) => a?.name && a?.value !== undefined && a?.value !== null)
          .map((a) => `${a.name}: ${a.value}`)
          .join(" • ");
      }

      return {
        id: v.id,
        sku: v.sku || `VAR-${v.id}`,
        attributesText,
        price: v.price,
        stock_quantity: v.stock_quantity,
        status: v.status || "active",
      };
    });

    return res.render("pages/seller/variants", {
      product,
      productId,
      variants,
      errorMsg: req.query?.error ? decodeURIComponent(req.query.error) : null,
      successMsg: req.query?.success === "1" ? "Thao tác thành công!" : null,
    });
  },
  {
    onError: (err, req, res) => {
      console.error("SELLER VARIANTS ERROR:", err?.message || err);
      if (res.headersSent) return;
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Không thể tải danh sách biến thể.";
      return res.redirect(
        "/seller/products?error=" + encodeURIComponent(errMsg)
      );
    },
  }
);

// ======================
// GET /seller/products/:product_id/variants/new
// ======================
exports.newVariantPage = withApi(
  async (req, res, api) => {
    const productId = req.params.product_id;

    // Fetch product info for breadcrumb context
    let product = null;
    try {
      const productRes = await api.get(`/seller/products/${productId}`);
      product = productRes?.data || null;
    } catch (err) {
      console.error("LOAD PRODUCT ERROR:", err?.message);
    }

    if (!product) {
      return res.redirect(
        "/seller/products?error=" +
          encodeURIComponent("Không tìm thấy sản phẩm.")
      );
    }

    // Load attributes from CATEGORY (NOT from product!) - REQUIRED by SPFE
    // API: GET /v1/categories/:category_id/attributes
    let attributes = [];
    const categoryId = product.category_id;
    console.log("[newVariantPage] product.category_id =", categoryId);
    if (categoryId) {
      try {
        const attrRes = await api.get(`/categories/${categoryId}/attributes`);
        console.log(
          "[newVariantPage] attrRes.data =",
          JSON.stringify(attrRes?.data, null, 2)
        );
        attributes = Array.isArray(attrRes?.data) ? attrRes.data : [];
        console.log("[newVariantPage] attributes.length =", attributes.length);
      } catch (err) {
        console.error("LOAD CATEGORY ATTRIBUTES ERROR:", err?.message);
        console.error("Full error:", err?.response?.data || err);
      }
    } else {
      console.warn("Product has no category_id, cannot load attributes");
    }

    return res.render("pages/seller/variant-form", {
      product,
      productId,
      categoryId,
      variant: null,
      attributes,
      isEdit: false,
      errorMsg: req.query?.error ? decodeURIComponent(req.query.error) : null,
    });
  },
  {
    onError: (err, req, res) => {
      console.error("SELLER NEW VARIANT PAGE ERROR:", err?.message || err);
      if (res.headersSent) return;
      const productId = req.params.product_id;
      return res.redirect(
        `/seller/products/${productId}/variants?error=` +
          encodeURIComponent("Không thể tải form.")
      );
    },
  }
);

// ======================
// POST /seller/products/:product_id/variants
// ======================
exports.createVariant = withApi(
  async (req, res, api) => {
    const productId = req.params.product_id;
    const price = req.body?.price;
    const stockQuantity = Number(req.body?.stock_quantity) || 0;

    // Parse attribute_value_ids from form (array of int IDs)
    let attributeValueIds = [];
    if (req.body?.attribute_value_ids) {
      // Handle both array and single value
      const rawIds = Array.isArray(req.body.attribute_value_ids)
        ? req.body.attribute_value_ids
        : [req.body.attribute_value_ids];
      attributeValueIds = rawIds
        .map((id) => parseInt(id, 10))
        .filter((id) => !isNaN(id) && id > 0);
    }

    // Validation
    if (!price || Number(price) <= 0) {
      return res.redirect(
        `/seller/products/${productId}/variants/new?error=` +
          encodeURIComponent("Vui lòng nhập giá bán hợp lệ.")
      );
    }

    if (stockQuantity < 0) {
      return res.redirect(
        `/seller/products/${productId}/variants/new?error=` +
          encodeURIComponent("Số lượng tồn kho không hợp lệ.")
      );
    }

    const body = {
      price: String(price),
      stock_quantity: stockQuantity,
      attribute_value_ids: attributeValueIds,
    };

    await api.post(`/seller/products/${productId}/variants`, { body });

    return res.redirect(`/seller/products/${productId}/variants?success=1`);
  },
  {
    onError: (err, req, res) => {
      console.error("SELLER CREATE VARIANT ERROR:", err?.message || err);
      if (res.headersSent) return;
      const productId = req.params.product_id;
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Không thể tạo biến thể.";
      return res.redirect(
        `/seller/products/${productId}/variants/new?error=` +
          encodeURIComponent(errMsg)
      );
    },
  }
);

// ======================
// GET /seller/products/:product_id/variants/:variant_id/edit
// Edit variant: ONLY price/stock can be edited, attributes are READ-ONLY
// ======================
exports.editVariantPage = withApi(
  async (req, res, api) => {
    const productId = req.params.product_id;
    const variantId = parseInt(req.params.variant_id, 10);

    // Fetch product info for breadcrumb context
    let product = null;
    try {
      const productRes = await api.get(`/seller/products/${productId}`);
      product = productRes?.data || null;
    } catch (err) {
      console.error("LOAD PRODUCT ERROR:", err?.message);
    }

    if (!product) {
      return res.redirect(
        "/seller/products?error=" +
          encodeURIComponent("Không tìm thấy sản phẩm.")
      );
    }

    // Fetch variant from list (SPFE: GET /products/:id/variants - PUBLIC)
    let variantRaw = null;
    try {
      const variantsRes = await api.get(`/products/${productId}/variants`);
      const variants = Array.isArray(variantsRes?.data) ? variantsRes.data : [];
      variantRaw = variants.find((v) => v.id === variantId) || null;
    } catch (err) {
      console.error("LOAD VARIANTS ERROR:", err?.message);
    }

    if (!variantRaw) {
      return res.redirect(
        `/seller/products/${productId}/variants?error=` +
          encodeURIComponent("Không tìm thấy biến thể.")
      );
    }

    // Build variant object for template
    // Attributes are READ-ONLY - just display what BE returns
    const variant = {
      id: variantRaw.id,
      sku: variantRaw.sku,
      price: variantRaw.price,
      stock_quantity: variantRaw.stock_quantity,
      status: variantRaw.status || 1,
      // For read-only display: [{ name: "Color", value: "Red" }, ...]
      attributesDisplay: Array.isArray(variantRaw.attributes)
        ? variantRaw.attributes
        : [],
    };

    return res.render("pages/seller/variant-form", {
      product,
      productId,
      variant,
      isEdit: true,
      errorMsg: req.query?.error ? decodeURIComponent(req.query.error) : null,
    });
  },
  {
    onError: (err, req, res) => {
      console.error("SELLER EDIT VARIANT PAGE ERROR:", err?.message || err);
      if (res.headersSent) return;
      const productId = req.params.product_id;
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Không thể tải biến thể.";
      return res.redirect(
        `/seller/products/${productId}/variants?error=` +
          encodeURIComponent(errMsg)
      );
    },
  }
);

// ======================
// POST /seller/products/:product_id/variants/:variant_id/update
// ======================
exports.updateVariant = withApi(
  async (req, res, api) => {
    const productId = req.params.product_id;
    const variantId = req.params.variant_id;
    const price = req.body?.price;
    const stockQuantity = Number(req.body?.stock_quantity) || 0;

    // Validation
    if (!price || Number(price) <= 0) {
      return res.redirect(
        `/seller/products/${productId}/variants/${variantId}/edit?error=` +
          encodeURIComponent("Vui lòng nhập giá bán hợp lệ.")
      );
    }

    if (stockQuantity < 0) {
      return res.redirect(
        `/seller/products/${productId}/variants/${variantId}/edit?error=` +
          encodeURIComponent("Số lượng tồn kho không hợp lệ.")
      );
    }

    // SPFE 5.7.6: Update variant only accepts price and stock_quantity
    const body = {
      price: String(price),
      stock_quantity: stockQuantity,
    };

    // Note: BE API uses /variant/:vid (singular) for update
    await api.patch(`/seller/products/${productId}/variant/${variantId}`, {
      body,
    });

    return res.redirect(`/seller/products/${productId}/variants?success=1`);
  },
  {
    onError: (err, req, res) => {
      console.error("SELLER UPDATE VARIANT ERROR:", err?.message || err);
      if (res.headersSent) return;
      const productId = req.params.product_id;
      const variantId = req.params.variant_id;
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Không thể cập nhật biến thể.";
      return res.redirect(
        `/seller/products/${productId}/variants/${variantId}/edit?error=` +
          encodeURIComponent(errMsg)
      );
    },
  }
);

// ======================
// POST /seller/products/:product_id/variants/:variant_id/toggle-status
// API: PATCH /v1/seller/products/:id/variant/:vid/status
// ======================
exports.toggleVariantStatus = withApi(
  async (req, res, api) => {
    const productId = req.params.product_id;
    const variantId = req.params.variant_id;
    const currentStatus = String(req.body?.current_status || "").toLowerCase();

    // Determine new status: active (1) -> inactive (0), inactive (0) -> active (1)
    // Also handle numeric status: 1 -> 0, 0 -> 1
    let newStatus;
    if (currentStatus === "active" || currentStatus === "1") {
      newStatus = 0;
    } else {
      newStatus = 1;
    }

    console.log("========== TOGGLE VARIANT STATUS DEBUG ==========");
    console.log("[toggleVariantStatus] productId =", productId);
    console.log("[toggleVariantStatus] variantId =", variantId);
    console.log(
      "[toggleVariantStatus] currentStatus (from form) =",
      currentStatus
    );
    console.log("[toggleVariantStatus] newStatus (to send) =", newStatus);
    console.log("[toggleVariantStatus] typeof newStatus =", typeof newStatus);

    // Use correct API endpoint: /variant/:vid/status
    const apiUrl = `/seller/products/${productId}/variant/${variantId}/status`;
    const payload = { status: newStatus };

    console.log("[toggleVariantStatus] API URL =", apiUrl);
    console.log("[toggleVariantStatus] Payload Object =", payload);
    console.log(
      "[toggleVariantStatus] Payload JSON =",
      JSON.stringify(payload)
    );
    console.log("==================================================");

    const result = await api.patch(apiUrl, { body: payload });

    console.log(
      "[toggleVariantStatus] SUCCESS! Result:",
      JSON.stringify(result, null, 2)
    );
    return res.redirect(`/seller/products/${productId}/variants?success=1`);
  },
  {
    onError: (err, req, res) => {
      console.error("========== TOGGLE VARIANT STATUS ERROR ==========");
      console.error("[toggleVariantStatus] Error message:", err?.message);
      console.error("[toggleVariantStatus] Error statusCode:", err?.statusCode);
      console.error(
        "[toggleVariantStatus] Error raw:",
        JSON.stringify(err?.raw, null, 2)
      );
      console.error("[toggleVariantStatus] Full error:", err);
      console.error("==================================================");

      if (res.headersSent) return;
      const productId = req.params.product_id;
      const errMsg =
        err?.response?.data?.message ||
        err?.raw?.message ||
        err?.message ||
        "Không thể thay đổi trạng thái biến thể.";
      return res.redirect(
        `/seller/products/${productId}/variants?error=` +
          encodeURIComponent(errMsg)
      );
    },
  }
);

// ======================
// POST /seller/products/:product_id/variants/:variant_id/delete
// API: DELETE /v1/seller/products/:id/variant/:vid
// ======================
exports.deleteVariant = withApi(
  async (req, res, api) => {
    const productId = req.params.product_id;
    const variantId = req.params.variant_id;

    await api.delete(`/seller/products/${productId}/variant/${variantId}`);

    return res.redirect(
      `/seller/products/${productId}/variants?success=1&msg=` +
        encodeURIComponent("Đã xóa biến thể thành công.")
    );
  },
  {
    onError: (err, req, res) => {
      console.error("SELLER DELETE VARIANT ERROR:", err?.message || err);
      if (res.headersSent) return;
      const productId = req.params.product_id;
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Không thể xóa biến thể.";
      return res.redirect(
        `/seller/products/${productId}/variants?error=` +
          encodeURIComponent(errMsg)
      );
    },
  }
);

// ======================
// POST /seller/products/:product_id/galleries
// Add gallery image to product (multipart/form-data)
// Requires galleryUpload middleware before this handler
// ======================
exports.addProductGallery = async (req, res) => {
  const productId = req.params.product_id;
  const token = req.cookies?.access_token;
  const isMain = req.body?.is_main === "1" || req.body?.is_main === "true";

  // Check if file was uploaded
  if (!req.file) {
    return res.redirect(
      `/seller/products/${productId}/edit?error=` +
        encodeURIComponent("Vui lòng chọn file ảnh.")
    );
  }

  try {
    // Create FormData with the uploaded file
    const formData = new FormData();
    formData.append("file", fs.createReadStream(req.file.path), {
      filename: req.file.originalname,
      contentType: req.file.mimetype,
    });
    formData.append("is_main", isMain ? "true" : "false");

    // Forward to BE
    const axios = require("axios");
    const BE_BASE_URL = process.env.BE_BASE_URL || "http://localhost:8080/v1";

    await axios.post(
      `${BE_BASE_URL}/seller/products/${productId}/galleries`,
      formData,
      {
        headers: {
          ...formData.getHeaders(),
          Authorization: `Bearer ${token}`,
        },
      }
    );

    // Clean up temp file
    fs.unlink(req.file.path, (err) => {
      if (err) console.error("CLEANUP TEMP FILE ERROR:", err);
    });

    return res.redirect(`/seller/products/${productId}/edit?success=1`);
  } catch (err) {
    console.error("SELLER ADD GALLERY ERROR:", err?.message || err);

    // Clean up temp file on error
    if (req.file?.path) {
      fs.unlink(req.file.path, () => {});
    }

    const errMsg =
      err?.response?.data?.message || err?.message || "Không thể thêm ảnh.";
    return res.redirect(
      `/seller/products/${productId}/edit?error=` + encodeURIComponent(errMsg)
    );
  }
};

// ======================
// POST /seller/products/:product_id/galleries/:gallery_id/delete
// Delete gallery image
// ======================
exports.deleteProductGallery = withApi(
  async (req, res, api) => {
    const productId = req.params.product_id;
    const galleryId = req.params.gallery_id;

    await api.delete(`/seller/products/${productId}/galleries/${galleryId}`);

    return res.redirect(`/seller/products/${productId}/edit?success=1`);
  },
  {
    onError: (err, req, res) => {
      console.error("SELLER DELETE GALLERY ERROR:", err?.message || err);
      if (res.headersSent) return;
      const productId = req.params.product_id;
      const errMsg =
        err?.response?.data?.message || err?.message || "Không thể xóa ảnh.";
      return res.redirect(
        `/seller/products/${productId}/edit?error=` + encodeURIComponent(errMsg)
      );
    },
  }
);

// ======================
// POST /seller/products/:product_id/galleries/:gallery_id/set-main
// Set gallery image as main
// API: PATCH /v1/seller/products/:id/galleries/:gallery_id/main
// ======================
exports.setMainGallery = withApi(
  async (req, res, api) => {
    const productId = req.params.product_id;
    const galleryId = req.params.gallery_id;

    // Use correct API endpoint: /galleries/:id/main
    await api.patch(
      `/seller/products/${productId}/galleries/${galleryId}/main`
    );

    return res.redirect(`/seller/products/${productId}/edit?success=1`);
  },
  {
    onError: (err, req, res) => {
      console.error("SELLER SET MAIN GALLERY ERROR:", err?.message || err);
      if (res.headersSent) return;
      const productId = req.params.product_id;
      const errMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Không thể đặt ảnh chính.";
      return res.redirect(
        `/seller/products/${productId}/edit?error=` + encodeURIComponent(errMsg)
      );
    },
  }
);
