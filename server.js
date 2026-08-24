require("dotenv").config();
const path = require("path");

const mongoUri = process.env.MONGO_URI;
if (!mongoUri || mongoUri.includes("<username>") || mongoUri.includes("replace_this")) {
  console.log("⚠️  No valid MONGO_URI in .env. Initializing local JSON database...");
  const Module = require("module");
  const originalResolveFilename = Module._resolveFilename;
  Module._resolveFilename = function (request, parent, isMain, options) {
    if (request === "mongoose") {
      return path.join(__dirname, "config", "mockMongoose.js");
    }
    return originalResolveFilename.apply(this, arguments);
  };
}

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const productRoutes = require("./routes/productRoutes");
const cartRoutes = require("./routes/cartRoutes");
const orderRoutes = require("./routes/orderRoutes");

const app = express();

connectDB();

app.use(cors());          // allows your frontend (a different origin) to call this API
app.use(express.json());  // lets the server read JSON request bodies

// Route groups — everything under each prefix goes to that router
app.use("/api/auth", authRoutes);       // signup, login, logout, me
app.use("/api/products", productRoutes); // browse + admin manage products
app.use("/api/cart", cartRoutes);        // add/update/remove/view cart
app.use("/api/orders", orderRoutes);     // checkout, order history, order confirmation

app.get("/", (req, res) => {
  res.send("Hivaali Organics API is running");
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🌿 Server running on http://localhost:${PORT}`));
