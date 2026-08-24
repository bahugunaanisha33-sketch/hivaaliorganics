const express = require("express");
const router = express.Router();
const {
  placeOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
} = require("../controllers/orderController");
const { requireAuth, requireAdmin } = require("../middleware/auth");

router.use(requireAuth); // every order route requires login

router.post("/", placeOrder);              // checkout
router.get("/", getMyOrders);              // my order history
router.get("/admin/all", requireAdmin, getAllOrders); // admin: all orders
router.get("/:id", getOrderById);          // one order (order confirmation page)
router.put("/:id/status", requireAdmin, updateOrderStatus); // admin: update status

module.exports = router;
