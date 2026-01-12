// src/routes/web.js

const express = require("express");
const router = express.Router();

const homeController = require("../controllers/home.controller");
const productController = require("../controllers/product.controller");
const cartController = require("../controllers/cart.controller");
const checkoutController = require("../controllers/checkout.controller");
const authController = require("../controllers/auth.controller");
const dashboardController = require("../controllers/dashboard.controller");
const adminController = require("../controllers/admin.controller");
const addressController = require("../controllers/address.controller");
const orderController = require("../controllers/order.controller");

// HOME
router.get("/", homeController.home);

// PRODUCTS
router.get("/products", productController.list);
router.get("/product/:id", productController.detail);

// CART
router.get("/cart", cartController.index);
router.post("/cart/add", cartController.add);
router.post("/cart/update", cartController.update);
router.post("/cart/remove", cartController.remove);

// CHECKOUT
router.get("/checkout", checkoutController.index);
router.post("/checkout", checkoutController.process);

// ORDER SUCCESS
router.get("/order-success/:id", orderController.success);

// AUTH
router.get("/signin", authController.signin);
router.post("/signin", authController.login);

// [ADD] LOGOUT
router.get("/logout", authController.logout);

// DASHBOARD
router.get("/dashboard/:tab?", dashboardController.index);
router.post("/dashboard/account/update", dashboardController.updateProfile);
router.post(
  "/dashboard/settings/change-password",
  dashboardController.changePassword
);
router.post("/dashboard/orders/:id/cancel", dashboardController.cancelOrder);

// DASHBOARD - ADDRESSES (mutation only)
router.post("/dashboard/addresses/create", addressController.create);
router.post("/dashboard/addresses/:id/update", addressController.update);
router.post("/dashboard/addresses/:id/delete", addressController.remove);

// SELLER
const sellerController = require("../controllers/seller.controller");
router.get("/seller/register", sellerController.registerPage);
router.post("/seller/register", sellerController.register);
router.get("/seller/dashboard", sellerController.dashboard);
router.get("/seller/products", sellerController.products);
router.get("/seller/products/new", sellerController.newProductPage);
router.post("/seller/products", sellerController.createProduct);
router.get("/seller/products/:id/edit", sellerController.editProductPage);
router.post("/seller/products/:id/update", sellerController.updateProduct);
router.post("/seller/products/:id/delete", sellerController.deleteProduct);

// SELLER VARIANTS
router.get(
  "/seller/products/:product_id/variants",
  sellerController.productVariants
);
router.get(
  "/seller/products/:product_id/variants/new",
  sellerController.newVariantPage
);
router.post(
  "/seller/products/:product_id/variants",
  sellerController.createVariant
);
router.get(
  "/seller/products/:product_id/variants/:variant_id/edit",
  sellerController.editVariantPage
);
router.post(
  "/seller/products/:product_id/variants/:variant_id/update",
  sellerController.updateVariant
);
router.post(
  "/seller/products/:product_id/variants/:variant_id/toggle-status",
  sellerController.toggleVariantStatus
);
router.post(
  "/seller/products/:product_id/variants/:variant_id/delete",
  sellerController.deleteVariant
);

// SELLER PRODUCT GALLERIES
router.post(
  "/seller/products/:product_id/galleries",
  sellerController.galleryUpload,
  sellerController.addProductGallery
);
router.post(
  "/seller/products/:product_id/galleries/:gallery_id/delete",
  sellerController.deleteProductGallery
);
router.post(
  "/seller/products/:product_id/galleries/:gallery_id/set-main",
  sellerController.setMainGallery
);

// ADMIN
const { requireAdminAuth } = require("../middleware/admin-auth.middleware");

// Admin public routes (no auth)
router.get("/admin/login", adminController.loginPage);
router.post("/admin/login", adminController.login);
router.get("/admin/logout", adminController.logout);

// Admin protected routes (requires admin auth)
router.get("/admin", requireAdminAuth, adminController.dashboard);
router.get("/admin/sellers", requireAdminAuth, adminController.sellers);
router.get(
  "/admin/sellers/:id",
  requireAdminAuth,
  adminController.sellerDetail
);
router.post(
  "/admin/sellers/:id/lock",
  requireAdminAuth,
  adminController.lockSeller
);
router.post(
  "/admin/sellers/:id/unlock",
  requireAdminAuth,
  adminController.unlockSeller
);

module.exports = router;
