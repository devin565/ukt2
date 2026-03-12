const express = require("express");
const jwt = require("jsonwebtoken");
const pool = require("../db");

const router = express.Router();

// Middleware to verify JWT and extract user info
const authenticate = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "Unauthorized" });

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

// GET /api/products - Get all products
router.get("/", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM products ORDER BY created_at DESC");
    res.json(result.rows);
  } catch (err) {
    console.error("Fetch products error:", err);
    res.status(500).json({ error: "Failed to fetch products: " + (err.message || "Internal server error") });
  }
});

// GET /api/products/:id - Get a single product by ID
router.get("/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query("SELECT * FROM products WHERE id = $1", [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: "Product not found" });
    res.json(result.rows[0]);
  } catch (err) {
    console.error("Fetch product detail error:", err);
    res.status(500).json({ error: "Failed to fetch product details: " + (err.message || "Internal server error") });
  }
});

// POST /api/products - Create a new product (Admin only)
router.post("/", authenticate, isAdmin, async (req, res) => {
  const { name, price, image, tag, description, stock, category } = req.body;
  
  if (!name || !price) {
    return res.status(400).json({ error: "Name and price are required" });
  }

  try {
    const result = await pool.query(
      "INSERT INTO products (name, price, image, tag, description, stock, category) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *",
      [name, price, image, tag, description, stock, category]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error("Create product error:", err);
    res.status(500).json({ error: "Failed to create product: " + (err.message || "Internal server error") });
  }
});

// POST /api/products/update/:id - Update an existing product (Admin only)
router.post("/update/:id", authenticate, isAdmin, async (req, res) => {
  const { id } = req.params;
  const { name, price, image, tag, description, stock, category } = req.body;

  // Basic validation
  if (!name || !price) {
    return res.status(400).json({ error: "Name and price are required" });
  }

  try {
    const result = await pool.query(
      "UPDATE products SET name = $1, price = $2, image = $3, tag = $4, description = $5, stock = $6, category = $7 WHERE id = $8 RETURNING *",
      [name, price, image, tag, description, stock, category, id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Product not found" });
    }
    
    res.json(result.rows[0]);
  } catch (err) {
    console.error("Update product error:", err);
    res.status(500).json({ error: "Failed to update product: " + (err.message || "Internal server error") });
  }
});

// DELETE /api/products/:id - Delete a product (Admin only)
router.delete("/:id", authenticate, isAdmin, async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query("DELETE FROM products WHERE id = $1 RETURNING *", [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: "Product not found" });
    res.json({ message: "Product deleted successfully" });
  } catch (err) {
    console.error("Delete product error:", err);
    res.status(500).json({ error: "Failed to delete product: " + (err.message || "Internal server error") });
  }
});

module.exports = router;
