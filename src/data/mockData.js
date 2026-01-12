const mockProducts = [
  {
    id: "1",
    title: "Wireless Bluetooth Headphones",
    price: 89.99,
    originalPrice: 149.99,
    rating: 4.5,
    reviewCount: 1245,
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400",
    category: "Electronics",
    department: "Electronics",
    brand: "Brand A",
    dealBadge: "Deal",
  },
  {
    id: "2",
    title: "Smart Watch Fitness Tracker",
    price: 199.99,
    originalPrice: 299.99,
    rating: 4.2,
    reviewCount: 980,
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400",
    category: "Electronics",
    department: "Electronics",
    brand: "Brand B",
  },
  {
    id: "3",
    title: "Modern Wooden Chair",
    price: 129.99,
    rating: 4.0,
    reviewCount: 230,
    image: "https://images.unsplash.com/photo-1567016432779-094069958ea5?w=400",
    category: "Home & Kitchen",
    department: "Home & Kitchen",
    brand: "Brand C",
  },
  {
    id: "4",
    title: "Best Selling Novel Book",
    price: 19.99,
    rating: 4.8,
    reviewCount: 5400,
    image: "https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400",
    category: "Books",
    department: "Books",
    brand: "Brand D",
    dealBadge: "Best Seller",
  },
];

const mockOrders = [
  {
    id: "ORD-001",
    status: "Delivered",
    total: 299.99,
  },
  {
    id: "ORD-002",
    status: "In Transit",
    total: 159.49,
  },
];

module.exports = {
  mockProducts,
  mockOrders,
};
