exports.index = (req, res) => {
  const tab = req.params.tab || "orders";

  const viewMap = {
    orders: "pages/dashboard/orders",
    wishlist: "pages/dashboard/wishlist",
    account: "pages/dashboard/account",
    addresses: "pages/dashboard/addresses",
    payment: "pages/dashboard/payment",
    settings: "pages/dashboard/settings",
  };

  res.render(viewMap[tab], {
    layout: "dashboard",
    activeTab: tab,
  });
};
