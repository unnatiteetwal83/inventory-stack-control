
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

// Add a new inventory item
app.post("/api/items", async (req, res) => {
    try {
        const {
            sku,
            name,
            description,
            uom,
            category_id,
            reorder_level
        } = req.body;

        // Validate required fields
        if (!sku || !name || !uom) {
            return res.status(400).json({
                success: false,
                message: "SKU, name and UOM are required"
            });
        }

        // Validate reorder level
        const reorderLevel =
            reorder_level === undefined ? 0 : Number(reorder_level);

        if (!Number.isFinite(reorderLevel) || reorderLevel < 0) {
            return res.status(400).json({
                success: false,
                message: "Reorder level must be a valid non-negative number"
            });
        }

        const result = await pool.query(
            `INSERT INTO items
            (sku, name, description, uom, category_id, reorder_level)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *`,
            [
                sku.trim(),
                name.trim(),
                description || null,
                uom.trim(),
                category_id || null,
                reorderLevel
            ]
        );

        res.status(201).json({
            success: true,
            message: "Inventory item added successfully!",
            item: result.rows[0]
        });

    } catch (error) {
        console.error("Add item error:", error.message);

        if (error.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "SKU already exists"
            });
        }

        if (error.code === "23503") {
            return res.status(400).json({
                success: false,
                message: "Invalid category ID"
            });
        }

        res.status(500).json({
            success: false,
            message: "Failed to add inventory item"
        });
    }
});

 // Get all categories
app.get("/api/categories", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT id, name, created_at
            FROM categories
            ORDER BY name ASC
        `);

        res.status(200).json({
            success: true,
            count: result.rows.length,
            categories: result.rows
        });

    } catch (error) {
        console.error("Get categories error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to fetch categories"
        });
    }
});

// Create a new category
app.post("/api/categories", async (req, res) => {
    try {
        const { name } = req.body;

        if (!name || typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Category name is required"
            });
        }

        const result = await pool.query(
            `INSERT INTO categories (name)
             VALUES ($1)
             RETURNING id, name, created_at`,
            [name.trim()]
        );

        res.status(201).json({
            success: true,
            message: "Category created successfully!",
            category: result.rows[0]
        });

    } catch (error) {
        console.error("Create category error:", error.message);

        if (error.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "Category already exists"
            });
        }

        res.status(500).json({
            success: false,
            message: "Failed to create category"
        });
    }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
