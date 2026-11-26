const express = require("express");
const pool = require("../db");

const router = express.Router();

// GET all items
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT item_id, item_name, category_id, quantity, unit_price, sku, created_at
      FROM items
      ORDER BY item_id
    `);

    res.json({
      success: true,
      count: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ success: false, message: "Failed to fetch items" });
  }
});

// GET item by ID
router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: "Invalid item ID" });
  }

  try {
    const result = await pool.query(
      "SELECT * FROM items WHERE item_id = $1",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: "Item not found" });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ success: false, message: "Failed to fetch item" });
  }
});

// CREATE item
router.post("/", async (req, res) => {
  const { item_name, category_id, quantity, unit_price, sku } = req.body;

  if (
    !item_name?.trim() ||
    !Number.isInteger(Number(category_id)) ||
    Number(category_id) <= 0 ||
    !Number.isInteger(Number(quantity)) ||
    Number(quantity) < 0 ||
    !Number.isFinite(Number(unit_price)) ||
    Number(unit_price) < 0 ||
    !sku?.trim()
  ) {
    return res.status(400).json({
      success: false,
      message: "Provide valid item_name, category_id, quantity, unit_price, and sku",
    });
  }

  try {
    const result = await pool.query(
      `INSERT INTO items (item_name, category_id, quantity, unit_price, sku)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        item_name.trim(),
        Number(category_id),
        Number(quantity),
        Number(unit_price),
        sku.trim(),
      ]
    );

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error(error.message);

    if (error.code === "23505") {
      return res.status(409).json({ success: false, message: "SKU already exists" });
    }

    if (error.code === "23503") {
      return res.status(400).json({ success: false, message: "Category does not exist" });
    }

    res.status(500).json({ success: false, message: "Failed to create item" });
  }
});

// UPDATE item
router.put("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { item_name, category_id, quantity, unit_price, sku } = req.body;

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid item ID",
    });
  }

  try {
    const result = await pool.query(
      `UPDATE items
       SET item_name = $1,
           category_id = $2,
           quantity = $3,
           unit_price = $4,
           sku = $5
       WHERE item_id = $6
       RETURNING *`,
      [item_name, category_id, quantity, unit_price, sku, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Item not found",
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error("PUT error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to update item",
    });
  }
});

// DELETE item
router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: "Invalid item ID" });
  }

  try {
    const result = await pool.query(
      "DELETE FROM items WHERE item_id = $1 RETURNING item_id",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: "Item not found" });
    }

    res.json({
      success: true,
      message: "Item deleted successfully",
      item_id: result.rows[0].item_id,
    });
  } catch (error) {
    console.error(error.message);

    if (error.code === "23503") {
      return res.status(409).json({
        success: false,
        message: "This item has stock history and cannot be deleted",
      });
    }

    res.status(500).json({ success: false, message: "Failed to delete item" });
  }
});

module.exports = router;