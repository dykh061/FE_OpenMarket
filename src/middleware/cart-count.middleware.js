const { createApiClient, ApiError } = require("../helper/apiClient");

module.exports = async function cartCountMiddleware(req, res, next) {
  try {
    // Nếu chưa đăng nhập → giỏ hàng = 0
    if (!req.cookies?.access_token) {
      res.locals.cartItemCount = 0;
      return next();
    }

    const api = createApiClient(req, res);

    // SPFE: GET /v1/carts
    const cartRes = await api.get("/carts");
    const cart = cartRes?.data || {};
    const items = Array.isArray(cart.items) ? cart.items : [];

    // Hiển thị số sản phẩm KHÁC NHAU trong giỏ (số dòng item)
    res.locals.cartItemCount = items.length;
  } catch (err) {
    // Nếu cart chưa được init hoặc lỗi khác → count = 0
    if (
      err instanceof ApiError &&
      (err.statusCode === 400 || err.statusCode === 404)
    ) {
      res.locals.cartItemCount = 0;
      return next();
    }

    console.error("CART COUNT ERROR:", err?.message || err);
    res.locals.cartItemCount = 0;
  }

  next();
};
