const Product = require("../models/Product");

// GET /api/products  — public, supports ?category=achaar filtering
exports.getProducts = async (req, res) => {
  const { category } = req.query;
  const filter = category && category !== "all" ? { category } : {};
  const products = await Product.find(filter).sort({ createdAt: -1 });
  res.json(products);
};

// GET /api/products/:id — public
exports.getProductById = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: "Product not found" });
  res.json(product);
};

// POST /api/products — admin only
exports.createProduct = async (req, res) => {
  try {
    const { name, category, description, price, image, stock } = req.body;
    const product = await Product.create({ name, category, description, price, image, stock });
    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ message: "Could not create product", error: err.message });
  }
};

// PUT /api/products/:id — admin only
exports.updateProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  } catch (err) {
    res.status(400).json({ message: "Could not update product", error: err.message });
  }
};

// DELETE /api/products/:id — admin only
exports.deleteProduct = async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) return res.status(404).json({ message: "Product not found" });
  res.json({ message: "Product deleted" });
};
