// src/controllers/auth.controller.js

const BE_BASE_URL = process.env.BE_BASE_URL || "http://localhost:8080/v1";

// [KEEP] regex kiểm tra email
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

exports.signin = (req, res) => {
  const isSignUp = req.query.mode === "signup";

  res.render("pages/signin", {
    isSignUp,
    error: null,
    cartItemCount: 0,
  });
};

exports.login = async (req, res) => {
  const { email, password, name, mode } = req.body;

  try {
    // =========================
    // FE VALIDATION (KEEP)
    // =========================
    if (!email || !EMAIL_REGEX.test(email)) {
      throw new Error("Email không hợp lệ");
    }

    if (!password || password.length < 8) {
      throw new Error("Mật khẩu phải có ít nhất 8 ký tự");
    }

    if (mode === "signup" && (!name || name.trim().length === 0)) {
      throw new Error("Vui lòng nhập họ và tên");
    }

    let response;
    let result;

    // =========================
    // REGISTER (KEEP)
    // =========================
    if (mode === "signup") {
      response = await fetch(`${BE_BASE_URL}/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || result.message || "Đăng ký thất bại");
      }

      return res.redirect("/signin");
    }

    // =========================
    // LOGIN
    // =========================
    response = await fetch(`${BE_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    // [ADD] đọc body an toàn
    let rawText = await response.text();
    try {
      result = rawText ? JSON.parse(rawText) : {};
    } catch {
      result = {};
    }

    // =========================
    // [ADD] MAP ERROR TỪ BE
    // =========================
    if (!response.ok) {
      // ✅ BE đang trả 500 cho cả sai email / sai password
      // => ưu tiên UX
      throw new Error("Email hoặc mật khẩu không chính xác");
    }

    // =========================
    // LƯU TOKEN (KEEP)
    // =========================
    const token = result?.data?.token;

    if (!token) {
      throw new Error("Không nhận được token từ BE");
    }

    res.cookie("access_token", token, {
      httpOnly: true,
      sameSite: "lax",
    });

    // =========================
    // REDIRECT HOME (KEEP)
    // =========================
    return res.redirect("/");
  } catch (err) {
    return res.render("pages/signin", {
      isSignUp: mode === "signup",
      error: err.message,
      cartItemCount: 0,
    });
  }
};

// =========================
// LOGOUT (KEEP)
// =========================
exports.logout = (req, res) => {
  res.clearCookie("access_token");
  return res.redirect("/signin");
};
