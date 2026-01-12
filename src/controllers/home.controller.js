// src/controllers/home.controller.js

const BE_BASE_URL = "http://localhost:8080/v1";

exports.home = async (req, res) => {
  try {
    // =========================
    // HERO + CATEGORY
    // =========================
    const heroSlides = [
      {
        title: "Welcome to OpenMarket",
        subtitle: "Discover amazing deals on quality products",
        image: "/images/hero-1.jpg",
        cta: "Shop Now",
      },
      {
        title: "Electronics Sale",
        subtitle: "Up to 40% off",
        image: "/images/hero-2.jpg",
        cta: "View Deals",
      },
    ];

    const categories = [
      { name: "Electronics", image: "/images/cat-1.jpg", link: "/products" },
      { name: "Fashion", image: "/images/cat-2.jpg", link: "/products" },
      { name: "Books", image: "/images/cat-3.jpg", link: "/products" },
    ];

    // =========================
    // PAGINATION PARAMS
    // =========================
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = 8;

    // =========================
    // LOAD PRODUCTS FROM BE
    // =========================
    const response = await fetch(
      `${BE_BASE_URL}/products?page=${page}&limit=${limit}`
    );
    const result = await response.json();

    if (!response.ok) {
      throw new Error("Không tải được danh sách sản phẩm");
    }

    const totalItems = result.paging?.total || 0;
    const totalPages = Math.ceil(totalItems / limit);

    // =========================
    // MAP DATA CHO UI
    // =========================
    const featuredProducts = (result.data || []).map((p) => ({
      id: p.id,
      title: p.name,
      price: Number(p.base_price),
      image: p.image_url,
      rating: 4.5,
      reviewCount: 120,
      originalPrice: null,
      dealBadge: null,
    }));

    const dealsOfTheDay = featuredProducts;

    // =========================
    // BUILD PAGINATION OBJECT
    // =========================
    const pages = [];
    for (let i = 1; i <= totalPages; i++) {
      pages.push({
        number: i,
        active: i === page,
      });
    }

    const pagination = {
      page,
      totalPages,
      isFirstPage: page === 1,
      isLastPage: page === totalPages,
      prevPage: page - 1,
      nextPage: page + 1,
      pages,
    };

    // ❌ KHÔNG TRUYỀN cartItemCount NỮA
    res.render("pages/home", {
      heroSlides,
      categories,
      featuredProducts,
      dealsOfTheDay,
      pagination,
    });
  } catch (err) {
    console.error("HOME ERROR:", err.message);

    res.render("pages/home", {
      heroSlides: [],
      categories: [],
      featuredProducts: [],
      dealsOfTheDay: [],
      pagination: null,
    });
  }
};
