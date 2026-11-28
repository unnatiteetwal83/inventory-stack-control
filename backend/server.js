
const express = require("express");
const cors = require("cors");
const pool = require("./db");

require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

// Check API status
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "Inventory API is running!"
    });
});

// Test PostgreSQL database connection
app.get("/api/db-test", async (req, res) => {
    try {
        const result = await pool.query("SELECT NOW()");

        res.json({
            success: true,
            message: "PostgreSQL connected successfully!",
            databaseTime: result.rows[0].now
        });
    } catch (error) {
        console.error("Database connection error:", error.message);

        res.status(500).json({
            success: false,
            message: "Database connection failed"
        });
    }
});

// Get all active inventory items
app.get("/api/items", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                i.id,
                i.sku,
                i.name,
                i.description,
                i.uom,
                i.reorder_level,
                i.category_id,
                c.name AS category_name,
                COALESCE(stock.total_stock, 0) AS total_stock,
                i.created_at,
                i.updated_at
            FROM items i
            LEFT JOIN categories c
                ON i.category_id = c.id
            LEFT JOIN (
                SELECT
                    item_id,
                    SUM(
                        CASE
                            WHEN movement_type = 'receipt'
                                THEN quantity
                            WHEN movement_type = 'issue'
                                THEN -quantity
                            ELSE 0
                        END
                    ) AS total_stock
                FROM stock_movements
                GROUP BY item_id
            ) stock
                ON i.id = stock.item_id
            WHERE i.is_archived = FALSE
            ORDER BY i.created_at DESC;
        `);

        res.status(200).json({
            success: true,
            count: result.rows.length,
            items: result.rows
        });

    } catch (error) {
        console.error("Get items error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to fetch inventory items"
        });
    }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
