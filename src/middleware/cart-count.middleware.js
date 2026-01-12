const BE_BASE_URL = "http://localhost:8080/v1";

module.exports = async function cartCountMiddleware(req, res, next) {
  try {
    // Nếu chưa đăng nhập → giỏ hàng = 0
    if (!req.cookies?.access_token) {
      res.locals.cartItemCount = 0;
      return next();
    }

    // BE đang expose endpoint trả chi tiết item + quantity
    // (cart.controller cũng dùng endpoint này)
    const response = await fetch(`${BE_BASE_URL}/carts/items/detail`, {
      headers: {
        Authorization: `Bearer ${req.cookies.access_token}`,
      },
    });

    if (!response.ok) {
      res.locals.cartItemCount = 0;
      return next();
    }

    const result = await response.json();

    const items = Array.isArray(result?.data) ? result.data : [];

    // Hiển thị số sản phẩm KHÁC NHAU trong giỏ (số dòng item)
    res.locals.cartItemCount = items.length;
  } catch (err) {
    console.error("CART COUNT ERROR:", err.message);
    res.locals.cartItemCount = 0;
  }

  next();
};
