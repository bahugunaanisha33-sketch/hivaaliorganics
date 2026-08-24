const User = require("../models/User");
const Product = require("../models/Product");

// GET /api/cart — requires login
exports.getCart = async (req, res) => {
  const user = await User.findById(req.user.id).populate("cart.product");
  res.json(user.cart);
};

// POST /api/cart — body: { productId, quantity } — requires login
exports.addToCart = async (req, res) => {
  const { productId, quantity = 1 } = req.body;

  const product = await Product.findById(productId);
  if (!product) return res.status(404).json({ message: "Product not found" });

  const user = await User.findById(req.user.id);
  const existingItem = user.cart.find((item) => item.product.toString() === productId);

  if (existingItem) {
    existingItem.quantity += quantity;
  } else {
    user.cart.push({ product: productId, quantity });
  }

  await user.save();
  const updatedUser = await User.findById(req.user.id).populate("cart.product");
  res.json(updatedUser.cart);
};

// PUT /api/cart/:productId — body: { quantity } — requires login
exports.updateCartItem = async (req, res) => {
  const { quantity } = req.body;
  const user = await User.findById(req.user.id);

  const item = user.cart.find((i) => i.product.toString() === req.params.productId);
  if (!item) return res.status(404).json({ message: "Item not in cart" });

  if (quantity <= 0) {
    user.cart = user.cart.filter((i) => i.product.toString() !== req.params.productId);
  } else {
    item.quantity = quantity;
  }

  await user.save();
  const updatedUser = await User.findById(req.user.id).populate("cart.product");
  res.json(updatedUser.cart);
};

// DELETE /api/cart/:productId — requires login
exports.removeFromCart = async (req, res) => {
  const user = await User.findById(req.user.id);
  user.cart = user.cart.filter((i) => i.product.toString() !== req.params.productId);
  await user.save();
  const updatedUser = await User.findById(req.user.id).populate("cart.product");
  res.json(updatedUser.cart);
};
