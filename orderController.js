const User = require("../models/User");
const Order = require("../models/Order");

// POST /api/orders — checkout: turns the logged-in user's cart into an order
// body: { shippingAddress: { line1, city, state, pincode, phone } }
exports.placeOrder = async (req, res) => {
  const { shippingAddress } = req.body;
  if (!shippingAddress) {
    return res.status(400).json({ message: "Shipping address is required" });
  }

  const user = await User.findById(req.user.id).populate("cart.product");
  if (!user.cart.length) {
    return res.status(400).json({ message: "Your cart is empty" });
  }

  const items = user.cart.map((item) => ({
    product: item.product._id,
    name: item.product.name,
    price: item.product.price,
    quantity: item.quantity,
  }));

  const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const order = await Order.create({
    user: user._id,
    items,
    totalAmount,
    shippingAddress,
    status: "confirmed", // order confirmation happens here
  });

  // empty the cart now that the order has been placed
  user.cart = [];
  await user.save();

  res.status(201).json({
    message: "Order placed successfully",
    order,
  });
};

// GET /api/orders — logged-in user's own order history
exports.getMyOrders = async (req, res) => {
  const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 });
  res.json(orders);
};

// GET /api/orders/:id — a single order (must belong to the logged-in user, or be admin)
exports.getOrderById = async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ message: "Order not found" });

  if (order.user.toString() !== req.user.id && req.user.role !== "admin") {
    return res.status(403).json({ message: "Not your order" });
  }
  res.json(order);
};

// GET /api/orders/admin/all — admin only, see every order
exports.getAllOrders = async (req, res) => {
  const orders = await Order.find().populate("user", "name email").sort({ createdAt: -1 });
  res.json(orders);
};

// PUT /api/orders/:id/status — admin only, update order status
exports.updateOrderStatus = async (req, res) => {
  const { status } = req.body;
  const order = await Order.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!order) return res.status(404).json({ message: "Order not found" });
  res.json(order);
};
