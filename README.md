# OpenMarket FE – Danh sách trang hiện có & dữ liệu có thể lấy từ BE

Tài liệu này liệt kê **toàn bộ trang giao diện hiện đang render được từ FE** theo route tại [`src/routes/web.js`](src/routes/web.js), kèm **những thành phần hiển thị** và **những dữ liệu nên/ có thể lấy từ BE** để đổ ra UI.

---

## 1) Layout/Partial dùng chung (global UI)

### Layout chính

- Layout mặc định: [`src/views/layouts/main.hbs`](src/views/layouts/main.hbs)  
  Gồm:

  - Header: [`src/views/partials/header.hbs`](src/views/partials/header.hbs) (logo, location, search, account, orders, cart badge)
  - Sidebar (offcanvas): [`src/views/partials/sidebar.hbs`](src/views/partials/sidebar.hbs)
  - Footer: [`src/views/partials/footer.hbs`](src/views/partials/footer.hbs)

- Layout dashboard: [`src/views/layouts/dashboard.hbs`](src/views/layouts/dashboard.hbs)  
  Gồm:
  - Header: [`src/views/partials/header.hbs`](src/views/partials/header.hbs)
  - Sidebar dashboard (nav trái + user info hardcode trong layout)
  - Footer: [`src/views/partials/footer.hbs`](src/views/partials/footer.hbs)

### Partial/UI components

- Thẻ sản phẩm: [`src/views/partials/product-card.hbs`](src/views/partials/product-card.hbs)
- Pagination: [`src/views/partials/pagination.hbs`](src/views/partials/pagination.hbs)
- Rating: [`src/views/partials/rating.hbs`](src/views/partials/rating.hbs) (hiện chưa dùng đồng nhất mọi nơi)
- Filter sidebar (bản đơn giản): [`src/views/partials/filter-sidebar.hbs`](src/views/partials/filter-sidebar.hbs) (hiện trang products đang dùng filter inline, không include partial này)
- Dashboard sidebar (bản đơn giản): [`src/views/partials/dashboard-sidebar.hbs`](src/views/partials/dashboard-sidebar.hbs) (layout dashboard hiện tự render nav, chưa include partial này)

### CSS

- CSS chính: [`src/public/css/style.css`](src/public/css/style.css)

---

## 2) Danh sách trang theo route hiện có

> Router: [`src/routes/web.js`](src/routes/web.js)

### 2.1 Trang chủ

- URL: `GET /`
- Controller: [`src/controllers/home.controller.js`](src/controllers/home.controller.js) → `exports.home`
- View: [`src/views/pages/home.hbs`](src/views/pages/home.hbs)
- Layout: `main` (mặc định)

**Trong giao diện có gì**

- Hero carousel (slide, CTA)
- Danh mục (category cards)
- “Ưu đãi hôm nay” + “Sản phẩm nổi bật” (grid sản phẩm dùng `{{> product-card}}`)
- Newsletter section

**Dữ liệu nên lấy từ BE**

- `heroSlides[]`: `{ title, subtitle, image, cta, link }`
- `categories[]`: `{ id, name, image, link }` (hoặc link dựa trên id/slug)
- `featuredProducts[]`: sản phẩm nổi bật (id, title, price, originalPrice, rating, reviewCount, image, dealBadge, discount…)
- `dealsOfTheDay[]`: danh sách sản phẩm “deal”
- `cartItemCount`: số lượng item trong cart (theo user/session)

---

### 2.2 Danh sách sản phẩm + lọc + phân trang

- URL: `GET /products`
- Controller: [`src/controllers/product.controller.js`](src/controllers/product.controller.js) → `exports.list`
- View: [`src/views/pages/products.hbs`](src/views/pages/products.hbs)
- Layout: `main`

**Trong giao diện có gì**

- Sidebar filter (department, brand, min/max price, rating)
- Header kết quả: “tìm thấy X sản phẩm” + dropdown sort (hiện UI-only)
- Grid sản phẩm (partial `product-card`)
- Pagination (partial `pagination`)

**Dữ liệu nên lấy từ BE**

- `products[]`: danh sách sản phẩm theo filter/page
  - Field tối thiểu để render card: `{ id, title, image, price, originalPrice?, rating, reviewCount, dealBadge?, discount? }`
- `filters` (data để render filter):
  - `filters.department[]`, `filters.brand[]` (tốt nhất lấy động từ BE theo catalog)
- `activeFilters` (từ query, BE echo lại hoặc FE tự đọc query)
- `pagination`:
  - `page`, `limit`, `totalItems`, `totalPages`
  - `pages[]` (hoặc BE trả `totalPages` để FE tự build)
- `sort`:
  - BE nên hỗ trợ `sort` query (vd: `price_asc`, `price_desc`, `rating_desc`, `popular`)

**Lưu ý hiện trạng**

- Controller hiện chỉ filter theo `department`, `minPrice`, `maxPrice`; **brand/rating/sort** đang là UI, chưa áp logic ở [`src/controllers/product.controller.js`](src/controllers/product.controller.js).

---

### 2.3 Chi tiết sản phẩm

- URL: `GET /product/:id`
- Controller: [`src/controllers/product.controller.js`](src/controllers/product.controller.js) → `exports.detail`
- View: [`src/views/pages/product-detail.hbs`](src/views/pages/product-detail.hbs)
- Layout: `main`

**Trong giao diện có gì**

- Breadcrumb (category → title)
- Ảnh sản phẩm + thumbnail gallery
- Tên sản phẩm, rating, review count, brand
- Giá + % giảm (nếu có originalPrice)
- Delivery info (đang demo)
- Chọn màu (demo), chọn số lượng (demo)
- Button “Thêm vào giỏ”, “Mua ngay”
- Wishlist/share (demo)
- Mô tả sản phẩm (demo text)
- Khối “Đánh giá của khách hàng” (rating stars + progress bars demo)
- “Sản phẩm tương tự” (grid)

**Dữ liệu nên lấy từ BE**

- `product`:
  - `{ id, title, description, images[], price, originalPrice?, discount?, rating, reviewCount, brand?, category/department, stockStatus, variants? }`
- `ratingBreakdown` (để thay phần progress demo):
  - ví dụ `{ 5: 62, 4: 18, 3: 10, 2: 6, 1: 4 }` (% hoặc count)
- `reviews[]` (nếu muốn render review list)
- `similarProducts[]` (recommendation, cùng category/related)
- `cartItemCount`

---

### 2.4 Giỏ hàng

- URL: `GET /cart`
- Controller: [`src/controllers/cart.controller.js`](src/controllers/cart.controller.js) → `exports.index`
- View: [`src/views/pages/cart.hbs`](src/views/pages/cart.hbs)
- Layout: `main`

**Trong giao diện có gì**

- Danh sách item: ảnh, title, giá, originalPrice, quantity
- Form update quantity (POST)
- Nút remove (POST)
- Order summary: subtotal + link checkout

**Dữ liệu nên lấy từ BE**

- `cartItems[]`:
  - `{ id, productId, title, image, price, originalPrice?, quantity, stockStatus? }`
- `subtotal`, `discountTotal?`, `shippingFee?`, `tax?`, `grandTotal?`
- `cartItemCount`

**Lưu ý hiện trạng**

- Route hiện khai báo:
  - `POST /cart/add/:id`, `POST /cart/update/:id`, `POST /cart/remove/:id` tại [`src/routes/web.js`](src/routes/web.js)
- Nhưng UI `product-card` đang dùng link `href="/cart/add/{{id}}"` (GET) ở [`src/views/partials/product-card.hbs`](src/views/partials/product-card.hbs) → sẽ **không match** route POST hiện tại.

---

### 2.5 Checkout (multi-step qua query)

- URL: `GET /checkout` (query `step=address|delivery|payment|review`)
- Controller: [`src/controllers/checkout.controller.js`](src/controllers/checkout.controller.js) → `exports.index`
- View: [`src/views/pages/checkout.hbs`](src/views/pages/checkout.hbs)
- Layout: `main`
- Submit: `POST /checkout` → `exports.process`

**Trong giao diện có gì**

- Step badge
- Form theo step: address → delivery → payment → review
- Review hiển thị tổng

**Dữ liệu nên lấy từ BE**

- `checkoutState` theo user/session:
  - `step`, `shippingAddress`, `deliveryMethod`, `paymentMethod`
- `totals`: subtotal/ship/tax/discount/grandTotal
- `cartSnapshot[]` (để review đơn)
- `availableDeliveryMethods[]`, `availablePaymentMethods[]`

---

### 2.6 Đăng nhập / Đăng ký (cùng 1 view)

- URL: `GET /signin` (query `mode=signup` để chuyển UI)
- Controller: [`src/controllers/auth.controller.js`](src/controllers/auth.controller.js) → `exports.signin`
- View: [`src/views/pages/signin.hbs`](src/views/pages/signin.hbs)
- Layout: `main`
- Submit: `POST /signin` → `exports.login` (đang redirect demo)

**Trong giao diện có gì**

- Form login hoặc signup (UI)
- Hero panel bên phải

**Dữ liệu nên lấy từ BE**

- Thường không cần data để render, nhưng có thể có:
  - CSRF token
  - OAuth providers list (Google/Facebook…)
  - Form errors/messages (invalid credentials, email exists…)

---

### 2.7 Dashboard người dùng (nhiều tab)

- URL: `GET /dashboard/:tab?` (`orders|wishlist|account|addresses|payment|settings`)
- Controller: [`src/controllers/dashboard.controller.js`](src/controllers/dashboard.controller.js) → `exports.index`
- Layout: `dashboard` ([`src/views/layouts/dashboard.hbs`](src/views/layouts/dashboard.hbs))

#### Tab Orders

- View: [`src/views/pages/dashboard/orders.hbs`](src/views/pages/dashboard/orders.hbs)
- BE
