const itemsRouter = require("./routes/items");
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const pool = require("./db");

const app = express();

app.use(cors());
app.use(express.json());

// Home route
app.get("/", (req, res) => {
  res.json({
    message: "CleanTech Day 10 API is running",
  });
});

// PostgreSQL connection test
app.get("/api/health", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW() AS server_time");

    res.json({
      status: "success",
      message: "PostgreSQL connected successfully",
      databaseTime: result.rows[0].server_time,
    });
  } catch (error) {
    console.error("Database connection error:", error.message);

    res.status(500).json({
      status: "error",
      message: "Database connection failed",
    });
  }
});

const PORT = process.env.PORT || 5000;
app.use("/api/items", itemsRouter);

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});