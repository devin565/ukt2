const express = require("express");
const jwt = require("jsonwebtoken");
const pool = require("../db");

const router = express.Router();

// Middleware to verify JWT and extract user info
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "Unauthorized" });

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ error: "Invalid token" });
  }
};

// Middleware to check if user is admin
const isAdmin = (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    next();
  } else {
    res.status(403).json({ error: "Forbidden: Admin access required" });
  }
};

// POST /api/orders - Create a new order
router.post("/", authenticate, async (req, res) => {
  const { items, total } = req.body;
  const userId = req.user.id;

  if (!items || !total) {
    return res.status(400).json({ error: "Items and total are required" });
  }

  try {
    console.log("Creating order for user:", userId, "Items:", items.length, "Total:", total);
    const result = await pool.query(
      "INSERT INTO orders (user_id, items, total) VALUES ($1, $2, $3) RETURNING *",
      [userId, JSON.stringify(items), total]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error("Create order error:", err);
    res.status(500).json({ error: "Failed to create order: " + (err.message || "Internal server error") });
  }
});

// GET /api/orders - Get logged-in user's orders
router.get("/", authenticate, async (req, res) => {
  const userId = req.user.id;

  try {
    const result = await pool.query(
      "SELECT * FROM orders WHERE user_id = $1 ORDER BY date DESC",
      [userId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error("Fetch user orders error:", err);
    res.status(500).json({ error: "Failed to fetch orders: " + (err.message || "Internal server error") });
  }
});

// GET /api/orders/all - Get all orders (Admin only)
router.get("/all", authenticate, isAdmin, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT o.*, u.username 
      FROM orders o 
      JOIN users u ON o.user_id = u.id 
      ORDER BY o.date DESC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error("Fetch all orders error:", err);
    res.status(500).json({ error: "Failed to fetch all orders: " + (err.message || "Internal server error") });
  }
});

// PUT /api/orders/:id/status - Update order status (Admin only)
router.put("/:id/status", authenticate, isAdmin, async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!status) return res.status(400).json({ error: "Status is required" });

  try {
    const result = await pool.query(
      "UPDATE orders SET status = $1 WHERE id = $2 RETURNING *",
      [status, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: "Order not found" });
    res.json(result.rows[0]);
  } catch (err) {
    console.error("Update order error:", err);
    res.status(500).json({ error: "Failed to update order: " + (err.message || "Internal server error") });
  }
});

// DELETE /api/orders/:id - Delete an order (Admin only)
router.delete("/:id", authenticate, isAdmin, async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query("DELETE FROM orders WHERE id = $1 RETURNING *", [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: "Order not found" });
    res.json({ message: "Order deleted successfully" });
  } catch (err) {
    console.error("Delete order error:", err);
    res.status(500).json({ error: "Failed to delete order: " + (err.message || "Internal server error") });
  }
});

module.exports = router;
