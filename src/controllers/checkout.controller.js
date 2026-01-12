exports.index = (req, res) => {
  const step = req.query.step || "address";

  res.render("pages/checkout", {
    step,
    total: "299.99",
  });
};

exports.process = (req, res) => {
  res.redirect("/checkout?step=review");
};
