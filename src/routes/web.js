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

// AUTH
router.get("/signin", authController.signin);
router.post("/signin", authController.login);

// [ADD] LOGOUT
router.get("/logout", authController.logout);

// DASHBOARD
router.get("/dashboard/:tab?", dashboardController.index);

// ADMIN
router.get("/admin/:section?", adminController.index);

module.exports = router;
