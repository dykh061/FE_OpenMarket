exports.index = (req, res) => {
  const section = req.params.section || "index";

  res.render(`pages/admin/${section}`, {});
};
