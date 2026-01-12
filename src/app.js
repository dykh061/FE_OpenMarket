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
      includes: (array, value) => Array.isArray(array) && array.includes(value),

      ifEquals: (a, b, options) =>
        a === b ? options.fn(this) : options.inverse(this),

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
    },
  })
);

app.set("view engine", "hbs");
app.set("views", path.join(__dirname, "views"));

// ======================
// middleware load user profile cho TOÀN SITE
// ======================
const BE_BASE_URL = "http://localhost:8080/v1";

app.use(async (req, res, next) => {
  const token = req.cookies?.access_token;
  res.locals.currentUser = null;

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

const PORT = 3000;
app.listen(PORT, () =>
  console.log(`Server running at http://localhost:${PORT}`)
);
