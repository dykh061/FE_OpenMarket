// src/app.js

const express = require("express");
const morgan = require("morgan");
const path = require("path");
const cookieParser = require("cookie-parser");

// ======================
// [ADD] middleware cart count
// ======================
const cartCountMiddleware = require("./middleware/cart-count.middleware.js");

const webRoutes = require("./routes/web");

const app = express();

// ======================
// middleware cơ bản
// ======================
app.use(morgan("dev"));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());

// ======================
// static files
// ======================
app.use(express.static(path.join(__dirname, "public")));

// ======================
// view engine
// ======================
const { engine } = require("express-handlebars");

app.engine(
  "hbs",
  engine({
    extname: ".hbs",
    defaultLayout: "main",
    layoutsDir: path.join(__dirname, "views/layouts"),
    partialsDir: path.join(__dirname, "views/partials"),
    helpers: {
      // Check if array includes a value (for attribute checkbox prefilling)
      includes: (array, value) => {
        if (!Array.isArray(array)) return false;
        // Handle both string and number comparison
        return array.some((item) => String(item) === String(value));
      },

      ifEquals: function (a, b, options) {
        // Support both block helper and subexpression modes
        if (options && typeof options.fn === "function") {
          return String(a) === String(b)
            ? options.fn(this)
            : options.inverse(this);
        }
        return String(a) === String(b);
      },

      multiply: (a, b) => a * b,

      array: (...args) => {
        args.pop();
        return args;
      },

      formatVND: (value) => {
        if (value === null || value === undefined) return "";
        const number = Number(value);
        if (isNaN(number)) return value;
        return number.toLocaleString("vi-VN") + " ₫";
      },

      json: (context) => JSON.stringify(context),

      // Greater than helper for pagination
      gt: (a, b) => a > b,

      // Substring helper for getting first character, etc.
      substring: (str, start, end) => {
        if (!str || typeof str !== "string") return "";
        return str.substring(start, end);
      },
    },
  })
);

app.set("view engine", "hbs");
app.set("views", path.join(__dirname, "views"));

// ======================
// middleware load user profile cho TOÀN SITE
// ======================
const BE_BASE_URL = process.env.BE_BASE_URL || "http://localhost:8080/v1";

app.use(async (req, res, next) => {
  const token = req.cookies?.access_token;
  res.locals.currentUser = null;
  res.locals.isSeller = false;

  if (!token) return next();

  try {
    const response = await fetch(`${BE_BASE_URL}/users/profile`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (response.ok) {
      const result = await response.json();
      res.locals.currentUser = result.data;

      // Check if user is a seller
      try {
        const sellerRes = await fetch(`${BE_BASE_URL}/sellers/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (sellerRes.ok) {
          const sellerData = await sellerRes.json();
          if (sellerData?.data) {
            res.locals.isSeller = true;
            res.locals.sellerShop = sellerData.data;
          }
        }
      } catch (sellerErr) {
        // User is not a seller - ignore
      }
    }
  } catch (err) {
    // ignore
  }

  next();
});

// ======================
// [ADD] middleware load cart count (PHẢI ĐẶT SAU cookieParser)
// ======================
app.use(cartCountMiddleware);

// ======================
// routes
// ======================
app.use(webRoutes);

const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;
app.listen(PORT, () =>
  console.log(`Server running at http://localhost:${PORT}`)
);
