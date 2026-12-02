const path = require("path");
const express = require("express");
const cors = require("cors");
const pool = require("./db");
const multer = require("multer");
const csv = require("csv-parser");
const { Readable } = require("stream");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024
    },
    fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();

        if (ext !== ".csv") {
            return cb(null, false);
        }

        cb(null, true);
    }
});
app.use((req, res, next) => {
    console.log("INCOMING REQUEST:", req.method, req.originalUrl);
    next();
});
// Register new staff user
app.post("/api/auth/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Name, email and password are required"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters"
            });
        }

        const existingUser = await pool.query(
            "SELECT id FROM app_users WHERE LOWER(email) = LOWER($1)",
            [email.trim()]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const result = await pool.query(
            `INSERT INTO app_users (name, email, password_hash, role)
             VALUES ($1, $2, $3, 'staff')
             RETURNING id, name, email, role`,
            [name.trim(), email.trim().toLowerCase(), passwordHash]
        );

        res.status(201).json({
            success: true,
            message: "Staff registered successfully",
            user: result.rows[0]
        });

    } catch (error) {
        console.error("Registration error:", error.message);

        res.status(500).json({
            success: false,
            message: "Registration failed"
        });
    }
});
// Login user
app.post("/api/auth/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        const result = await pool.query(
            `SELECT id, name, email, password_hash, role
             FROM app_users
             WHERE LOWER(email) = LOWER($1)`,
            [email.trim()]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const user = result.rows[0];

        const isMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const token = jwt.sign(
            {
                id: user.id,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.json({
            success: true,
            message: "Login successful",
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login error:", error.message);

        res.status(500).json({
            success: false,
            message: "Login failed"
        });
    }
});
// Verify JWT authentication
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            success: false,
            message: "Access token required"
        });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({
                success: false,
                message: "Invalid or expired token"
            });
        }

        req.user = user;
        next();
    });
};// Check user role
const authorizeRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "Access denied: insufficient permissions"
            });
        }

        next();
    };
};
// Check whether staff is assigned to the requested locations
const checkAssignedLocation = async (req, res, next) => {
    try {
        // Managers can access all locations
        if (req.user.role === "manager") {
            return next();
        }

        const locationIds = [
            req.body.location_id,
            req.body.source_location_id,
            req.body.destination_location_id
        ].filter(Boolean);

        if (locationIds.length === 0) {
            return next();
        }
const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

if (locationIds.some(id => !uuidRegex.test(id))) {
    return res.status(400).json({
        success: false,
        message: "Invalid location ID"
    });
}
        const result = await pool.query(
            `SELECT location_id
             FROM user_locations
             WHERE user_id = $1
             AND location_id = ANY($2::uuid[])`,
            [req.user.id, [...new Set(locationIds)]]
        );

        if (result.rows.length !== new Set(locationIds).size) {
            return res.status(403).json({
                success: false,
                message: "Access denied: location not assigned to staff"
            });
        }

        next();

    } catch (error) {
        console.error("Location permission error:", error.message);

        res.status(500).json({
            success: false,
            message: "Location permission check failed"
        });
    }
};
// Check API status
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "Inventory API is running!"
    });
});
app.get(
    "/api/auth/test",
    authenticateToken,
    (req, res) => {
        res.json({
            success: true,
            message: "Authentication verified",
            user: req.user
        });
    }
);



// Get current logged-in user's profile
app.get(
    "/api/auth/me",
    authenticateToken,
    async (req, res) => {
        try {
            const result = await pool.query(
                `SELECT id, name, email, role
                 FROM app_users
                 WHERE id = $1`,
                [req.user.id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "User not found"
                });
            }

            return res.json({
                success: true,
                user: result.rows[0]
            });

        } catch (error) {
            console.error("Current user error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Failed to fetch current user"
            });
        }
    }
);


// Get inventory items with search, filters, sorting and pagination
app.get(
    "/api/items",
    authenticateToken,
    authorizeRole("manager"),
    async (req, res) => {
    try {
        const {
            search = "",
            category_id,
            location_id,
            archived = "false",
            low_stock = "false",
            sort_by = "name",
            sort_order = "asc",
            page = "1",
            limit = "10"
        } = req.query;

        const pageNumber = Math.max(1, parseInt(page, 10) || 1);
        const pageLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
        const offset = (pageNumber - 1) * pageLimit;

        const allowedSortFields = {
            name: "name",
            on_hand: "on_hand",
            reorder_level: "reorder_level"
        };

        const sortColumn = allowedSortFields[sort_by] || "name";
        const sortDirection =
            sort_order.toLowerCase() === "desc" ? "DESC" : "ASC";
const values = [];
const conditions = [];
let locationParam = null;
        const addCondition = (condition, value) => {
            values.push(value);
            conditions.push(condition.replace("?", `$${values.length}`));
        };

        if (archived === "true") {
            conditions.push("i.is_archived = TRUE");
        } else if (archived === "all") {
            // Include both active and archived items
        } else {
            conditions.push("i.is_archived = FALSE");
        }

        if (search.trim()) {
            addCondition(
                "(i.name ILIKE ? OR i.sku ILIKE ?)",
                `%${search.trim()}%`
            );
            const searchParam = values.length;
            conditions[conditions.length - 1] =
                `(i.name ILIKE $${searchParam} OR i.sku ILIKE $${searchParam})`;
        }

        if (category_id) {
            addCondition("i.category_id = ?", category_id);
        }

        if (location_id) {
            addCondition(
                `EXISTS (
                    SELECT 1 FROM stock_movements lm
                    WHERE lm.item_id = i.id
                    AND (
                        lm.location_id = ?
                        OR lm.source_location_id = ?
                        OR lm.destination_location_id = ?
                    )
                )`,
                location_id
            );

            locationParam = values.length;
            conditions[conditions.length - 1] =
                `EXISTS (
                    SELECT 1 FROM stock_movements lm
                    WHERE lm.item_id = i.id
                    AND (
                        lm.location_id = $${locationParam}
                        OR lm.source_location_id = $${locationParam}
                        OR lm.destination_location_id = $${locationParam}
                    )
                )`;
        }

        const whereClause = conditions.length
            ? `WHERE ${conditions.join(" AND ")}`
            : "";

        const stockQuery = `
            WITH stock_by_location AS (
                SELECT
                    item_id,
                    location_id,
                    SUM(stock_change) AS current_stock
                FROM (
                    SELECT
                        item_id,
                        location_id,
                        CASE
                            WHEN movement_type = 'receipt' THEN quantity
                            WHEN movement_type = 'issue' THEN -quantity
                            WHEN movement_type = 'adjustment'
                                AND adjustment_direction = 'increase'
                                THEN quantity
                            WHEN movement_type = 'adjustment'
                                AND adjustment_direction = 'decrease'
                                THEN -quantity
                            ELSE 0
                        END AS stock_change
                    FROM stock_movements
                    WHERE location_id IS NOT NULL

                    UNION ALL

                    SELECT
                        item_id,
                        source_location_id AS location_id,
                        -quantity AS stock_change
                    FROM stock_movements
                    WHERE movement_type = 'transfer'

                    UNION ALL

                    SELECT
                        item_id,
                        destination_location_id AS location_id,
                        quantity AS stock_change
                    FROM stock_movements
                    WHERE movement_type = 'transfer'
                ) movements
                GROUP BY item_id, location_id
            ),
            item_stock AS (
                SELECT
                    item_id,
                    SUM(current_stock) AS total_stock
                FROM stock_by_location
                GROUP BY item_id
            ),
            filtered_items AS (
                SELECT
                    i.id,
                    i.sku,
                    i.name,
                    i.description,
                    i.uom,
                    i.reorder_level,
                    i.category_id,
                    c.name AS category_name,
                    COALESCE(
    ${
        locationParam
            ? `(SELECT current_stock
                FROM stock_by_location
                WHERE item_id = i.id
                AND location_id = $${locationParam})`
            : "s.total_stock"
    },
    0
) AS on_hand,
                    i.is_archived,
                    i.created_at,
                    i.updated_at
                FROM items i
                LEFT JOIN categories c ON c.id = i.category_id
                LEFT JOIN item_stock s ON s.item_id = i.id
                ${whereClause}
            )
        `;

        let finalWhere = "";

        if (low_stock === "true") {
            finalWhere = "WHERE on_hand <= reorder_level";
        }

        const countResult = await pool.query(
            `${stockQuery}
             SELECT COUNT(*) AS total
             FROM filtered_items
             ${finalWhere}`,
            values
        );

        const totalMatches = Number(countResult.rows[0].total);

        const dataValues = [...values, pageLimit, offset];

        const result = await pool.query(
            `${stockQuery}
             SELECT *
             FROM filtered_items
             ${finalWhere}
             ORDER BY ${sortColumn} ${sortDirection}, id ASC
             LIMIT $${dataValues.length - 1}
             OFFSET $${dataValues.length}`,
            dataValues
        );

        res.status(200).json({
            success: true,
            total_matches: totalMatches,
            page: pageNumber,
            limit: pageLimit,
            total_pages: Math.ceil(totalMatches / pageLimit),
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

    

// Get inventory items only for locations assigned to the staff member
app.get(
    "/api/staff/items",
    authenticateToken,
    authorizeRole("staff"),
    async (req, res) => {
        try {
            const {
                search = "",
                category_id,
                location_id,
                low_stock = "false",
                sort_by = "name",
                sort_order = "asc",
                page = "1",
                limit = "100"
            } = req.query;

            const pageNumber = Math.max(1, parseInt(page, 10) || 1);
            const pageLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
            const offset = (pageNumber - 1) * pageLimit;

            const values = [req.user.id];
            const conditions = ["i.is_archived = FALSE"];

            const addCondition = (condition, value) => {
                values.push(value);
                conditions.push(condition.replace("?", `$${values.length}`));
            };

            if (search.trim()) {
                values.push(`%${search.trim()}%`);
                conditions.push(
                    `(i.name ILIKE $${values.length} OR i.sku ILIKE $${values.length})`
                );
            }

            if (category_id) {
                addCondition("i.category_id = ?", category_id);
            }

            if (location_id) {
                addCondition(
                    `EXISTS (
                        SELECT 1
                        FROM stock_by_location sl
                        WHERE sl.item_id = i.id
                        AND sl.location_id = ?
                    )`,
                    location_id
                );
            }

            if (low_stock === "true") {
                conditions.push("COALESCE(s.total_stock, 0) <= i.reorder_level");
            }

            const whereClause = conditions.join(" AND ");

            const sortFields = {
                name: "i.name",
                on_hand: "COALESCE(s.total_stock, 0)",
                reorder_level: "i.reorder_level"
            };

            const sortColumn = sortFields[sort_by] || "i.name";
            const sortDirection =
                sort_order.toLowerCase() === "desc" ? "DESC" : "ASC";

            const stockQuery = `
                WITH assigned_locations AS (
                    SELECT location_id
                    FROM user_locations
                    WHERE user_id = $1
                ),
                movement_rows AS (
                    SELECT
                        item_id,
                        location_id,
                        CASE
                            WHEN movement_type = 'receipt' THEN quantity
                            WHEN movement_type = 'issue' THEN -quantity
                            WHEN movement_type = 'adjustment'
                                AND adjustment_direction = 'increase'
                                THEN quantity
                            WHEN movement_type = 'adjustment'
                                AND adjustment_direction = 'decrease'
                                THEN -quantity
                            ELSE 0
                        END AS stock_change
                    FROM stock_movements
                    WHERE location_id IS NOT NULL
                    AND movement_type IN ('receipt', 'issue', 'adjustment')

                    UNION ALL

                    SELECT
                        item_id,
                        source_location_id AS location_id,
                        -quantity AS stock_change
                    FROM stock_movements
                    WHERE movement_type = 'transfer'

                    UNION ALL

                    SELECT
                        item_id,
                        destination_location_id AS location_id,
                        quantity AS stock_change
                    FROM stock_movements
                    WHERE movement_type = 'transfer'
                ),
                stock_by_location AS (
                    SELECT
                        mr.item_id,
                        mr.location_id,
                        SUM(mr.stock_change) AS current_stock
                    FROM movement_rows mr
                    INNER JOIN assigned_locations al
                        ON al.location_id = mr.location_id
                    GROUP BY mr.item_id, mr.location_id
                ),
                item_stock AS (
                    SELECT
                        item_id,
                        SUM(current_stock) AS total_stock,
                        jsonb_object_agg(
                            location_id::text,
                            current_stock
                        ) AS stock_by_location
                    FROM stock_by_location
                    GROUP BY item_id
                )
                SELECT
                    i.id,
                    i.sku,
                    i.name,
                    i.description,
                    i.uom,
                    i.reorder_level,
                    i.category_id,
                    c.name AS category_name,
                    COALESCE(s.total_stock, 0) AS on_hand,
                    COALESCE(s.stock_by_location, '{}'::jsonb)
                        AS stock_by_location,
                    i.is_archived,
                    i.created_at,
                    i.updated_at
                FROM items i
                LEFT JOIN categories c ON c.id = i.category_id
                LEFT JOIN item_stock s ON s.item_id = i.id
                WHERE ${whereClause}
                AND s.item_id IS NOT NULL
            `;

            const countResult = await pool.query(
                `WITH assigned_locations AS (
                    SELECT location_id
                    FROM user_locations
                    WHERE user_id = $1
                ),
                movement_rows AS (
                    SELECT item_id, location_id,
                        CASE
                            WHEN movement_type = 'receipt' THEN quantity
                            WHEN movement_type = 'issue' THEN -quantity
                            WHEN movement_type = 'adjustment'
                                AND adjustment_direction = 'increase' THEN quantity
                            WHEN movement_type = 'adjustment'
                                AND adjustment_direction = 'decrease' THEN -quantity
                            ELSE 0
                        END AS stock_change
                    FROM stock_movements
                    WHERE location_id IS NOT NULL
                    AND movement_type IN ('receipt', 'issue', 'adjustment')

                    UNION ALL

                    SELECT item_id, source_location_id, -quantity
                    FROM stock_movements
                    WHERE movement_type = 'transfer'

                    UNION ALL

                    SELECT item_id, destination_location_id, quantity
                    FROM stock_movements
                    WHERE movement_type = 'transfer'
                ),
                stock_by_location AS (
                    SELECT mr.item_id, mr.location_id,
                        SUM(mr.stock_change) AS current_stock
                    FROM movement_rows mr
                    INNER JOIN assigned_locations al
                        ON al.location_id = mr.location_id
                    GROUP BY mr.item_id, mr.location_id
                ),
                item_stock AS (
                    SELECT item_id, SUM(current_stock) AS total_stock
                    FROM stock_by_location
                    GROUP BY item_id
                )
                SELECT COUNT(*) AS total
                FROM items i
                LEFT JOIN categories c ON c.id = i.category_id
                LEFT JOIN item_stock s ON s.item_id = i.id
                WHERE ${whereClause}
                AND s.item_id IS NOT NULL`,
                values
            );

            const totalMatches = Number(countResult.rows[0].total);

            const dataValues = [...values, pageLimit, offset];

            const result = await pool.query(
                `${stockQuery}
                 ORDER BY ${sortColumn} ${sortDirection}, i.id ASC
                 LIMIT $${dataValues.length - 1}
                 OFFSET $${dataValues.length}`,
                dataValues
            );

            return res.status(200).json({
                success: true,
                total_matches: totalMatches,
                page: pageNumber,
                limit: pageLimit,
                total_pages: Math.ceil(totalMatches / pageLimit),
                items: result.rows
            });

        } catch (error) {
            console.error("Get staff items error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Failed to fetch staff inventory items"
            });
        }
    }
);


// Add a new inventory item and record its creation event
app.post(
    "/api/items",
    authenticateToken,
    authorizeRole("manager"),
    async (req, res) => {
        const {
            sku,
            name,
            description,
            uom,
            category_id,
            reorder_level
        } = req.body;

        if (!sku || !name || !uom) {
            return res.status(400).json({
                success: false,
                message: "SKU, name and UOM are required"
            });
        }

        const reorderLevel =
            reorder_level === undefined ? 0 : Number(reorder_level);

        if (!Number.isFinite(reorderLevel) || reorderLevel < 0) {
            return res.status(400).json({
                success: false,
                message: "Reorder level must be a valid non-negative number"
            });
        }

        let client;

        try {
            client = await pool.connect();
            await client.query("BEGIN");

            const result = await client.query(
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

            const item = result.rows[0];

            await client.query(
                `INSERT INTO item_events
                (item_id, event_type, field_name, old_value, new_value, note, actor_id)
                VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                [
                    item.id,
                    "created",
                    "item",
                    null,
                    `${item.sku} - ${item.name}`,
                    "Inventory item created",
                    req.user.id
                ]
            );

            await client.query("COMMIT");

            res.status(201).json({
                success: true,
                message: "Inventory item added successfully!",
                item
            });

        } catch (error) {
            if (client) {
                await client.query("ROLLBACK");
            }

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
                    message: "Invalid category or user ID"
                });
            }

            res.status(500).json({
                success: false,
                message: "Failed to add inventory item"
            });

        } finally {
            if (client) client.release();
        }
    }
);


// Update inventory item and record field changes
app.put(
    "/api/items/:id",
    authenticateToken,
    authorizeRole("manager"),
    async (req, res) => {
        const { id } = req.params;
        const allowedFields = [
            "sku",
            "name",
            "description",
            "uom",
            "category_id",
            "reorder_level"
        ];

        const updates = {};
        const client = await pool.connect();
        let transactionStarted = false;

        try {
            const inputFields = Object.keys(req.body);

            if (inputFields.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide fields to update"
                });
            }

            const invalidFields = inputFields.filter(
                field => !allowedFields.includes(field)
            );

            if (invalidFields.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid fields provided",
                    invalid_fields: invalidFields
                });
            }

            for (const field of inputFields) {
                let value = req.body[field];

                if (["sku", "name", "uom"].includes(field)) {
                    if (typeof value !== "string" || !value.trim()) {
                        return res.status(400).json({
                            success: false,
                            message: `${field} cannot be empty`
                        });
                    }
                    value = value.trim();
                }

                if (field === "description" && value === "") {
                    value = null;
                }

                if (field === "reorder_level") {
                    value = Number(value);

                    if (!Number.isFinite(value) || value < 0) {
                        return res.status(400).json({
                            success: false,
                            message: "Reorder level must be non-negative"
                        });
                    }
                }

                updates[field] = value;
            }

            await client.query("BEGIN");
            transactionStarted = true;

            const existingResult = await client.query(
                `SELECT * FROM items
                 WHERE id = $1 AND is_archived = FALSE
                 FOR UPDATE`,
                [id]
            );

            if (existingResult.rows.length === 0) {
                await client.query("ROLLBACK");
                transactionStarted = false;

                return res.status(404).json({
                    success: false,
                    message: "Active inventory item not found"
                });
            }

            const existingItem = existingResult.rows[0];
            const changedFields = [];

            for (const field of Object.keys(updates)) {
                const oldValue = existingItem[field];
                const newValue = updates[field];

                if (String(oldValue ?? "") !== String(newValue ?? "")) {
                    changedFields.push({
                        field,
                        oldValue: oldValue == null ? null : String(oldValue),
                        newValue: newValue == null ? null : String(newValue)
                    });
                }
            }

            if (changedFields.length === 0) {
                await client.query("COMMIT");
                transactionStarted = false;

                return res.json({
                    success: true,
                    message: "No changes detected",
                    item: existingItem
                });
            }

            const values = [];
            const setClauses = [];

            for (const change of changedFields) {
                values.push(updates[change.field]);
                setClauses.push(
                    `${change.field} = $${values.length}`
                );
            }

            values.push(id);

            const updateResult = await client.query(
                `UPDATE items
                 SET ${setClauses.join(", ")},
                     updated_at = NOW()
                 WHERE id = $${values.length}
                 RETURNING *`,
                values
            );

            for (const change of changedFields) {
                await client.query(
                    `INSERT INTO item_events
                     (item_id, event_type, field_name,
                      old_value, new_value, note, actor_id)
                     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                    [
                        id,
                        "updated",
                        change.field,
                        change.oldValue,
                        change.newValue,
                        `Inventory item ${change.field} updated`,
                        req.user.id
                    ]
                );
            }

            await client.query("COMMIT");
            transactionStarted = false;

            return res.json({
                success: true,
                message: "Inventory item updated successfully!",
                updated_fields: changedFields.map(change => change.field),
                item: updateResult.rows[0]
            });

        } catch (error) {
            if (transactionStarted) {
                await client.query("ROLLBACK");
            }

            console.error("Update item error:", error.message);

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

            return res.status(500).json({
                success: false,
                message: "Failed to update inventory item"
            });

        } finally {
            client.release();
        }
    }
);

// Bulk import inventory items from CSV
app.post(
    "/api/items/import",
    authenticateToken,
    authorizeRole("manager"),
    upload.single("file"),
    async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please upload a CSV file using the file field"
            });
        }

        if (!req.file.originalname.toLowerCase().endsWith(".csv")) {
            return res.status(400).json({
                success: false,
                message: "Only CSV files are allowed"
            });
        }

        const rows = [];
        const parser = Readable
            .from(req.file.buffer)
            .pipe(csv());

        for await (const row of parser) {
            rows.push(row);
        }

        if (rows.length === 0) {
            return res.status(400).json({
                success: false,
                message: "CSV file is empty"
            });
        }

        let importedCount = 0;
        const failedRows = [];

        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            const rowNumber = i + 2;

            try {
                const sku = row.sku?.trim();
                const name = row.name?.trim();
                const description = row.description?.trim() || null;
                const uom = row.uom?.trim();
                const categoryId = row.category_id?.trim() || null;

                const reorderLevel =
                    row.reorder_level?.trim() === undefined ||
                    row.reorder_level?.trim() === ""
                        ? 0
                        : Number(row.reorder_level);

                if (!sku || !name || !uom) {
                    throw new Error("SKU, name and UOM are required");
                }

                if (!Number.isFinite(reorderLevel) || reorderLevel < 0) {
                    throw new Error("Invalid reorder level");
                }


const client = await pool.connect();

try {
    await client.query("BEGIN");

    const result = await client.query(
        `INSERT INTO items
        (sku, name, description, uom, category_id, reorder_level)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *`,
        [
            sku,
            name,
            description,
            uom,
            categoryId,
            reorderLevel
        ]
    );

    const item = result.rows[0];

    await client.query(
        `INSERT INTO item_events
        (item_id, event_type, field_name, old_value, new_value, note, actor_id)
        VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
            item.id,
            "created",
            "item",
            null,
            `${item.sku} - ${item.name}`,
            "Inventory item created via CSV import",
            req.user.id
        ]
    );

    await client.query("COMMIT");
    importedCount++;

} catch (error) {
    await client.query("ROLLBACK");
    throw error;

} finally {
    client.release();
}

            } catch (error) {
                let reason = error.message;

                if (error.code === "23505") {
                    reason = "SKU already exists";
                } else if (error.code === "23503") {
                    reason = "Invalid category ID";
                }

                failedRows.push({
                    row: rowNumber,
                    sku: row.sku || null,
                    reason
                });
            }
        }

        res.status(200).json({
            success: true,
            message: "CSV import processing completed",
            total_rows: rows.length,
            imported: importedCount,
            failed: failedRows.length,
            failed_rows: failedRows
        });

    } catch (error) {
        console.error("CSV import error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to process CSV file"
        });
    }
});

// Record stock receipt

// Record stock receipt
app.post(
    "/api/stock/receipt",
    authenticateToken,
    checkAssignedLocation,
    async (req, res) => {
    const { item_id, location_id, quantity, reason } = req.body;

    if (!item_id || !location_id || quantity === undefined) {
        return res.status(400).json({
            success: false,
            message: "Item ID, location ID and quantity are required"
        });
    }

    const receivedQuantity = Number(quantity);

    if (!Number.isFinite(receivedQuantity) || receivedQuantity <= 0) {
        return res.status(400).json({
            success: false,
            message: "Quantity must be greater than zero"
        });
    }

    let client;

    try {
        client = await pool.connect();
        await client.query("BEGIN");

        const itemResult = await client.query(
            `SELECT id FROM items
             WHERE id = $1 AND is_archived = FALSE
             FOR UPDATE`,
            [item_id]
        );

        if (itemResult.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                success: false,
                message: "Active inventory item not found"
            });
        }

        const locationResult = await client.query(
            `SELECT id FROM locations WHERE id = $1`,
            [location_id]
        );

        if (locationResult.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                success: false,
                message: "Warehouse location not found"
            });
        }

        const result = await client.query(
            `INSERT INTO stock_movements
             (item_id, movement_type, quantity, location_id, reason, recorded_by)
             VALUES ($1, 'receipt', $2, $3, $4, $5)
             RETURNING *`,
            [item_id, receivedQuantity, location_id, reason, req.user.id]
        );
// Check total stock across all locations
const stockAfterReceipt = await client.query(
    `SELECT
        COALESCE(SUM(
            CASE
                WHEN movement_type = 'receipt' THEN quantity
                WHEN movement_type = 'issue' THEN -quantity
                WHEN movement_type = 'adjustment'
                    AND adjustment_direction = 'increase'
                    THEN quantity
                WHEN movement_type = 'adjustment'
                    AND adjustment_direction = 'decrease'
                    THEN -quantity
                ELSE 0
            END
        ), 0) AS total_stock
     FROM stock_movements
     WHERE item_id = $1`,
    [item_id]
);

const reorderResult = await client.query(
    `SELECT reorder_level
     FROM items
     WHERE id = $1`,
    [item_id]
);

if (
    Number(stockAfterReceipt.rows[0].total_stock) >
    Number(reorderResult.rows[0].reorder_level)
) {
    await client.query(
        `DELETE FROM alert_dismissals
         WHERE item_id = $1`,
        [item_id]
    );
}
        await client.query("COMMIT");

        res.status(201).json({
            success: true,
            message: "Stock received successfully!",
            movement: result.rows[0]
        });

    } catch (error) {
        if (client) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Stock receipt error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to record stock receipt"
        });

    } finally {
        if (client) {
            client.release();
        }
    }
});

// Bulk stock receipt import from CSV
app.post(
    "/api/stock/receipt/import",
    authenticateToken,
    upload.single("file"),
    async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please upload a CSV file"
            });
        }

        if (!req.file.originalname.toLowerCase().endsWith(".csv")) {
            return res.status(400).json({
                success: false,
                message: "Only CSV files are allowed"
            });
        }

        const rows = [];
        const parser = Readable
            .from(req.file.buffer)
            .pipe(csv());

        for await (const row of parser) {
            rows.push(row);
        }

        if (rows.length === 0) {
            return res.status(400).json({
                success: false,
                message: "CSV file is empty"
            });
        }

        let importedCount = 0;
        const failedRows = [];

        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            const rowNumber = i + 2;

            try {
                const itemId = row.item_id?.trim();
                const locationId = row.location_id?.trim();
                const quantity = Number(row.quantity);
                const reason = row.reason?.trim() || null;

                if (!itemId || !locationId || !row.quantity?.trim()) {
                    throw new Error("Item ID, location ID and quantity are required");
                }

                if (!Number.isFinite(quantity) || quantity <= 0) {
                    throw new Error("Quantity must be greater than zero");
                }

                const itemResult = await pool.query(
                    `SELECT id FROM items
                     WHERE id = $1 AND is_archived = FALSE`,
                    [itemId]
                );

                if (itemResult.rows.length === 0) {
                    throw new Error("Active item not found");
                }

                const locationResult = await pool.query(
                    `SELECT id FROM locations WHERE id = $1`,
                    [locationId]
                );

                if (locationResult.rows.length === 0) {
                    throw new Error("Location not found");
                }
// Staff can import stock only for assigned locations
if (req.user.role === "staff") {
    const assignmentResult = await pool.query(
        `SELECT 1
         FROM user_locations
         WHERE user_id = $1
         AND location_id = $2`,
        [req.user.id, locationId]
    );

    if (assignmentResult.rows.length === 0) {
        throw new Error("You are not assigned to this location");
    }
}
                await pool.query(
                    `INSERT INTO stock_movements
                    (item_id, movement_type, quantity, location_id, reason, recorded_by)
                    VALUES ($1, 'receipt', $2, $3, $4, $5)`,
                    [itemId, quantity, locationId, reason, req.user.id]
                );
// Check total stock across all locations
const stockAfterReceipt = await pool.query(
    `SELECT
        COALESCE(SUM(
            CASE
                WHEN movement_type = 'receipt' THEN quantity
                WHEN movement_type = 'issue' THEN -quantity
                WHEN movement_type = 'adjustment'
                    AND adjustment_direction = 'increase'
                    THEN quantity
                WHEN movement_type = 'adjustment'
                    AND adjustment_direction = 'decrease'
                    THEN -quantity
                ELSE 0
            END
        ), 0) AS total_stock
     FROM stock_movements
     WHERE item_id = $1`,
    [itemId]
);

const reorderResult = await pool.query(
    `SELECT reorder_level
     FROM items
     WHERE id = $1`,
    [itemId]
);

if (
    Number(stockAfterReceipt.rows[0].total_stock) >
    Number(reorderResult.rows[0].reorder_level)
) {
    await pool.query(
        `DELETE FROM alert_dismissals
         WHERE item_id = $1`,
        [itemId]
    );
}
                importedCount++;

            } catch (error) {
                let reason = error.message;

                if (error.code === "22P02") {
                    reason = "Invalid item ID or location ID";
                }

                failedRows.push({
                    row: rowNumber,
                    item_id: row.item_id || null,
                    reason
                });
            }
        }

        return res.status(200).json({
            success: true,
            message: "Bulk stock receipt import completed",
            total_rows: rows.length,
            imported: importedCount,
            failed: failedRows.length,
            failed_rows: failedRows
        });

    } catch (error) {
        console.error("Bulk receipt import error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to process stock receipt CSV"
        });
    }
});


 // Record stock issue
app.post(
    "/api/stock/issue",
    authenticateToken,
    checkAssignedLocation,
    async (req, res) => {
    const { item_id, location_id, quantity, reason } = req.body;

    if (!item_id || !location_id || quantity === undefined) {
        return res.status(400).json({
            success: false,
            message: "Item ID, location ID and quantity are required"
        });
    }
const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
console.log("ISSUE UUID DEBUG:", {
    item_id,
    item_id_valid: uuidRegex.test(item_id),
    location_id,
    location_id_valid: uuidRegex.test(location_id)
});
if (!uuidRegex.test(item_id) || !uuidRegex.test(location_id)) {
    return res.status(400).json({
        success: false,
        message: "Invalid item ID or location ID"
    });
}
    const issueQuantity = Number(quantity);

    if (!Number.isFinite(issueQuantity) || issueQuantity <= 0) {
        return res.status(400).json({
            success: false,
            message: "Quantity must be greater than zero"
        });
    }

    let client;

    try {
        client = await pool.connect();
        await client.query("BEGIN");

        const itemResult = await client.query(
            `SELECT id FROM items
             WHERE id = $1 AND is_archived = FALSE
             FOR UPDATE`,
            [item_id]
        );

        if (itemResult.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                success: false,
                message: "Active inventory item not found"
            });
        }

        const locationResult = await client.query(
            `SELECT id FROM locations WHERE id = $1`,
            [location_id]
        );

        if (locationResult.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                success: false,
                message: "Warehouse location not found"
            });
        }

       // Calculate current stock including transfers and adjustments
const stockResult = await client.query(
    `SELECT COALESCE(SUM(
        CASE
            WHEN movement_type = 'receipt'
                AND location_id = $2 THEN quantity

            WHEN movement_type = 'issue'
                AND location_id = $2 THEN -quantity

            WHEN movement_type = 'transfer'
                AND source_location_id = $2 THEN -quantity

            WHEN movement_type = 'transfer'
                AND destination_location_id = $2 THEN quantity

            WHEN movement_type = 'adjustment'
                AND location_id = $2
                AND adjustment_direction = 'increase' THEN quantity

            WHEN movement_type = 'adjustment'
                AND location_id = $2
                AND adjustment_direction = 'decrease' THEN -quantity

            ELSE 0
        END
    ), 0) AS available_stock
    FROM stock_movements
    WHERE item_id = $1`,
    [item_id, location_id]
);



        const availableStock = Number(
            stockResult.rows[0].available_stock
        );

        if (issueQuantity > availableStock) {
            await client.query("ROLLBACK");
            return res.status(400).json({
                success: false,
                message: "Insufficient stock",
                available_stock: availableStock,
                requested_quantity: issueQuantity
            });
        }

        const result = await client.query(
            `INSERT INTO stock_movements
            (item_id, movement_type, quantity, location_id, reason, recorded_by)
            VALUES ($1, 'issue', $2, $3, $4, $5)
            RETURNING *`,
            [item_id, issueQuantity, location_id, reason,req.user.id]
        );

        await client.query("COMMIT");

        res.status(201).json({
            success: true,
            message: "Stock issued successfully!",
            movement: result.rows[0],
            remaining_stock: availableStock - issueQuantity
        });

    } catch (error) {
        if (client) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Stock issue error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to issue stock"
        });

    } finally {
        if (client) {
            client.release();
        }
    }
});

// Get stock movement history for an item
app.get("/api/items/:id/movements", authenticateToken, async (req, res) => {
    const { id } = req.params;

    try {
        const result = await pool.query(
            `SELECT
    sm.id,
    sm.item_id,
    sm.movement_type,
    sm.quantity,
    sm.location_id,
    sm.source_location_id,
    sm.destination_location_id,
    l.name AS location_name,
    source_loc.name AS source_location_name,
    destination_loc.name AS destination_location_name,
    sm.reason,
    sm.recorded_by,
    sm.created_at
FROM stock_movements sm
LEFT JOIN locations l
    ON l.id = sm.location_id
LEFT JOIN locations source_loc
    ON source_loc.id = sm.source_location_id
LEFT JOIN locations destination_loc
    ON destination_loc.id = sm.destination_location_id
WHERE item_id = $1
AND (
    $2 = 'manager'
    OR (
        location_id IN (
            SELECT location_id
            FROM user_locations
            WHERE user_id = $3
        )
        OR (
            source_location_id IN (
                SELECT location_id
                FROM user_locations
                WHERE user_id = $3
            )
            AND destination_location_id IN (
                SELECT location_id
                FROM user_locations
                WHERE user_id = $3
            )
        )
    )
)
ORDER BY created_at DESC`,
[id, req.user.role, req.user.id]
        );

        res.status(200).json({
            success: true,
            total_movements: result.rows.length,
            movements: result.rows
        });

    } catch (error) {
        console.error("Stock history error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to fetch stock movement history"
        });
    }
});

// Get complete audit history for an inventory item
app.get("/api/items/:id/history", authenticateToken, async (req, res) => {
    const { id } = req.params;

    try {
        // Check whether the inventory item exists
        const itemResult = await pool.query(
            `SELECT id, sku, name
             FROM items
             WHERE id = $1`,
            [id]
        );

        if (itemResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Inventory item not found"
            });
        }

        // Fetch all recorded events for this item
        const historyResult = await pool.query(
            `SELECT
                id,
                item_id,
                event_type,
                field_name,
                old_value,
                new_value,
                note,
                actor_id,
                created_at
             FROM item_events
             WHERE item_id = $1
             ORDER BY created_at DESC`,
            [id]
        );

        return res.status(200).json({
            success: true,
            item: itemResult.rows[0],
            total_events: historyResult.rows.length,
            history: historyResult.rows
        });

    } catch (error) {
        console.error("Item history error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch item history"
        });
    }
});
// Add a note to an inventory item's audit timeline
app.post("/api/items/:id/notes", authenticateToken, async (req, res) => {
    const { id } = req.params;
    const { note } = req.body;

    if (typeof note !== "string" || !note.trim()) {
        return res.status(400).json({
            success: false,
            message: "Note is required"
        });
    }

    if (note.trim().length > 2000) {
        return res.status(400).json({
            success: false,
            message: "Note cannot exceed 2000 characters"
        });
    }

    try {
        const itemResult = await pool.query(
            "SELECT id FROM items WHERE id = $1",
            [id]
        );

        if (itemResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Inventory item not found"
            });
        }

        const result = await pool.query(
            `INSERT INTO item_events
             (item_id, event_type, field_name, old_value,
              new_value, note, actor_id)
             VALUES ($1, 'note', NULL, NULL, NULL, $2, $3)
             RETURNING *`,
            [id, note.trim(), req.user.id]
        );

        return res.status(201).json({
            success: true,
            message: "Note added successfully",
            event: result.rows[0]
        });

    } catch (error) {
        console.error("Add item note error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to add note"
        });
    }
});
// Transfer stock between warehouse locations
app.post(
    "/api/stock/transfer",
    authenticateToken,
    checkAssignedLocation,
    async (req, res) => {
    const {
        item_id,
        source_location_id,
        destination_location_id,
        quantity,
        reason
    } = req.body;

    if (!item_id || !source_location_id ||
        !destination_location_id || quantity === undefined) {
        return res.status(400).json({
            success: false,
            message: "Item, source, destination and quantity are required"
        });
    }

    const transferQuantity = Number(quantity);

    if (!Number.isFinite(transferQuantity) || transferQuantity <= 0) {
        return res.status(400).json({
            success: false,
            message: "Quantity must be greater than zero"
        });
    }

    if (source_location_id === destination_location_id) {
        return res.status(400).json({
            success: false,
            message: "Source and destination must be different"
        });
    }

    let client;

    try {
        client = await pool.connect();
        await client.query("BEGIN");

        // Lock item row to serialize stock movements
        const itemResult = await client.query(
            `SELECT id FROM items
             WHERE id = $1 AND is_archived = FALSE
             FOR UPDATE`,
            [item_id]
        );

        if (itemResult.rows.length === 0) {
            throw new Error("Active inventory item not found");
        }

        // Verify both warehouse locations
        const locationsResult = await client.query(
            `SELECT id FROM locations
             WHERE id = ANY($1::uuid[])`,
            [[source_location_id, destination_location_id]]
        );

        if (locationsResult.rows.length !== 2) {
            throw new Error("One or both warehouse locations not found");
        }

       // Calculate source warehouse stock including adjustments
const stockResult = await client.query(
    `SELECT COALESCE(SUM(
        CASE
            WHEN movement_type = 'receipt'
                AND location_id = $2 THEN quantity

            WHEN movement_type = 'issue'
                AND location_id = $2 THEN -quantity

            WHEN movement_type = 'transfer'
                AND source_location_id = $2 THEN -quantity

            WHEN movement_type = 'transfer'
                AND destination_location_id = $2 THEN quantity

            WHEN movement_type = 'adjustment'
                AND location_id = $2
                AND adjustment_direction = 'increase' THEN quantity

            WHEN movement_type = 'adjustment'
                AND location_id = $2
                AND adjustment_direction = 'decrease' THEN -quantity

            ELSE 0
        END
    ), 0) AS available_stock
    FROM stock_movements
    WHERE item_id = $1`,
    [item_id, source_location_id]
);



        const availableStock = Number(
            stockResult.rows[0].available_stock
        );

        if (transferQuantity > availableStock) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                success: false,
                message: "Insufficient stock for transfer",
                available_stock: availableStock,
                requested_quantity: transferQuantity
            });
        }

        // Record transfer in stock ledger
        const transferResult = await client.query(
            `INSERT INTO stock_movements
            (
                item_id,
                movement_type,
                quantity,
                source_location_id,
                destination_location_id,
                reason,
                recorded_by
            )
            VALUES ($1, 'transfer', $2, $3, $4, $5, $6)
            RETURNING *`,
            [
                item_id,
                transferQuantity,
                source_location_id,
                destination_location_id,
                reason,
                req.user.id
            ]
        );

        await client.query("COMMIT");

        res.status(201).json({
            success: true,
            message: "Stock transferred successfully!",
            movement: transferResult.rows[0],
            source_remaining_stock: availableStock - transferQuantity
        });

    } catch (error) {
        if (client) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Stock transfer error:", error.message);

        res.status(400).json({
            success: false,
            message: error.message || "Failed to transfer stock"
        });

    } finally {
        if (client) {
            client.release();
        }
    }
});

// Adjust stock with mandatory reason
app.post(
    "/api/stock/adjustment",
    authenticateToken,
    authorizeRole("manager"),
    async (req, res) => {
    const {
        item_id,
        location_id,
        quantity,
        direction,
        reason
    } = req.body;

    if (!item_id || !location_id || quantity === undefined ||
        !direction || !reason || !reason.trim()) {
        return res.status(400).json({
            success: false,
            message: "Item, location, quantity, direction and reason are required"
        });
    }

    const adjustmentQuantity = Number(quantity);

    if (!Number.isFinite(adjustmentQuantity) || adjustmentQuantity <= 0) {
        return res.status(400).json({
            success: false,
            message: "Quantity must be greater than zero"
        });
    }

    if (!["increase", "decrease"].includes(direction)) {
        return res.status(400).json({
            success: false,
            message: "Direction must be increase or decrease"
        });
    }

    let client;

    try {
        client = await pool.connect();
        await client.query("BEGIN");

        // Lock item to prevent concurrent stock changes
        const itemResult = await client.query(
            `SELECT id FROM items
             WHERE id = $1 AND is_archived = FALSE
             FOR UPDATE`,
            [item_id]
        );

        if (itemResult.rows.length === 0) {
            throw new Error("Active inventory item not found");
        }

        // Verify warehouse location
        const locationResult = await client.query(
            `SELECT id FROM locations WHERE id = $1`,
            [location_id]
        );

        if (locationResult.rows.length === 0) {
            throw new Error("Warehouse location not found");
        }

        // Calculate current stock including transfers and adjustments
        const stockResult = await client.query(
            `SELECT COALESCE(SUM(
                CASE
                    WHEN movement_type = 'receipt'
                        AND location_id = $2 THEN quantity
                    WHEN movement_type = 'issue'
                        AND location_id = $2 THEN -quantity
                    WHEN movement_type = 'transfer'
                        AND source_location_id = $2 THEN -quantity
                    WHEN movement_type = 'transfer'
                        AND destination_location_id = $2 THEN quantity
                    WHEN movement_type = 'adjustment'
                        AND location_id = $2
                        AND adjustment_direction = 'increase' THEN quantity
                    WHEN movement_type = 'adjustment'
                        AND location_id = $2
                        AND adjustment_direction = 'decrease' THEN -quantity
                    ELSE 0
                END
            ), 0) AS available_stock
            FROM stock_movements
            WHERE item_id = $1`,
            [item_id, location_id]
        );

        const availableStock = Number(
            stockResult.rows[0].available_stock
        );

        if (direction === "decrease" &&
            adjustmentQuantity > availableStock) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                success: false,
                message: "Adjustment cannot make stock negative",
                available_stock: availableStock,
                requested_quantity: adjustmentQuantity
            });
        }

        const adjustmentResult = await client.query(
            `INSERT INTO stock_movements
            (
                item_id,
                movement_type,
                quantity,
                location_id,
                adjustment_direction,
                reason,
                recorded_by
            )
            VALUES ($1, 'adjustment', $2, $3, $4, $5, $6)
            RETURNING *`,
            [
                item_id,
                adjustmentQuantity,
                location_id,
                direction,
                reason.trim(),
                req.user.id
            ]
        );
// Check total stock across all locations after adjustment
const stockAfterAdjustment = await client.query(
    `SELECT
        COALESCE(SUM(
            CASE
                WHEN movement_type = 'receipt' THEN quantity
                WHEN movement_type = 'issue' THEN -quantity
                WHEN movement_type = 'adjustment'
                    AND adjustment_direction = 'increase'
                    THEN quantity
                WHEN movement_type = 'adjustment'
                    AND adjustment_direction = 'decrease'
                    THEN -quantity
                ELSE 0
            END
        ), 0) AS total_stock
     FROM stock_movements
     WHERE item_id = $1`,
    [item_id]
);

const reorderResult = await client.query(
    `SELECT reorder_level
     FROM items
     WHERE id = $1`,
    [item_id]
);

if (
    Number(stockAfterAdjustment.rows[0].total_stock) >
    Number(reorderResult.rows[0].reorder_level)
) {
    await client.query(
        `DELETE FROM alert_dismissals
         WHERE item_id = $1`,
        [item_id]
    );
}
        await client.query("COMMIT");

        const newStock = direction === "increase"
            ? availableStock + adjustmentQuantity
            : availableStock - adjustmentQuantity;

        res.status(201).json({
            success: true,
            message: "Stock adjusted successfully!",
            movement: adjustmentResult.rows[0],
            previous_stock: availableStock,
            current_stock: newStock
        });

    } catch (error) {
        if (client) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Stock adjustment error:", error.message);

        res.status(400).json({
            success: false,
            message: error.message || "Failed to adjust stock"
        });

    } finally {
        if (client) {
            client.release();
        }
    }
});

 // Get stock balance by item and warehouse
app.get(
    "/api/stock/balance/:itemId",
    authenticateToken,
    async (req, res) => {
    const { itemId } = req.params;

    try {
        const result = await pool.query(
            `SELECT
                l.id AS location_id,
                l.name AS location_name,
                COALESCE(SUM(
                    CASE
                        WHEN sm.movement_type = 'receipt'
                            AND sm.location_id = l.id
                            THEN sm.quantity

                        WHEN sm.movement_type = 'issue'
                            AND sm.location_id = l.id
                            THEN -sm.quantity

                        WHEN sm.movement_type = 'transfer'
                            AND sm.source_location_id = l.id
                            THEN -sm.quantity

                        WHEN sm.movement_type = 'transfer'
                            AND sm.destination_location_id = l.id
                            THEN sm.quantity

                        WHEN sm.movement_type = 'adjustment'
                            AND sm.location_id = l.id
                            AND sm.adjustment_direction = 'increase'
                            THEN sm.quantity

                        WHEN sm.movement_type = 'adjustment'
                            AND sm.location_id = l.id
                            AND sm.adjustment_direction = 'decrease'
                            THEN -sm.quantity

                        ELSE 0
                    END
                ), 0) AS current_stock
            FROM locations l
            LEFT JOIN stock_movements sm
                ON sm.item_id = $1
                AND (
                    sm.location_id = l.id
                    OR sm.source_location_id = l.id
                    OR sm.destination_location_id = l.id
                )
                        WHERE (
                $2 = 'manager'
                OR l.id IN (
                    SELECT location_id
                    FROM user_locations
                    WHERE user_id = $3
                )
            )
            GROUP BY l.id, l.name
            ORDER BY l.name`,
            [itemId, req.user.role, req.user.id]
        );

        const totalStock = result.rows.reduce(
            (sum, row) => sum + Number(row.current_stock),
            0
        );

        res.json({
            success: true,
            item_id: itemId,
            total_stock: totalStock,
            locations: result.rows
        });

    } catch (error) {
        console.error("Stock balance error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to fetch stock balance"
        });
    }
});

 // Export current stock by item and warehouse as CSV
app.get(
    "/api/stock/export",
    authenticateToken,
    authorizeRole("manager"),
    async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                i.sku,
                i.name AS item_name,
                l.name AS location_name,
                COALESCE(SUM(
                    CASE
                        WHEN sm.movement_type = 'receipt'
                            AND sm.location_id = l.id
                            THEN sm.quantity

                        WHEN sm.movement_type = 'issue'
                            AND sm.location_id = l.id
                            THEN -sm.quantity

                        WHEN sm.movement_type = 'transfer'
                            AND sm.source_location_id = l.id
                            THEN -sm.quantity

                        WHEN sm.movement_type = 'transfer'
                            AND sm.destination_location_id = l.id
                            THEN sm.quantity

                        WHEN sm.movement_type = 'adjustment'
                            AND sm.location_id = l.id
                            AND sm.adjustment_direction = 'increase'
                            THEN sm.quantity

                        WHEN sm.movement_type = 'adjustment'
                            AND sm.location_id = l.id
                            AND sm.adjustment_direction = 'decrease'
                            THEN -sm.quantity

                        ELSE 0
                    END
                ), 0) AS current_stock
            FROM items i
            CROSS JOIN locations l
            LEFT JOIN stock_movements sm
                ON sm.item_id = i.id
                AND (
                    sm.location_id = l.id
                    OR sm.source_location_id = l.id
                    OR sm.destination_location_id = l.id
                )
            WHERE i.is_archived = FALSE
            GROUP BY i.id, i.sku, i.name, l.id, l.name
            ORDER BY i.name, l.name`
        );

        const escapeCSV = (value) =>
            `"${String(value ?? "").replace(/"/g, '""')}"`;

        const csvRows = [
            ["SKU", "Item Name", "Location", "Current Stock"]
                .map(escapeCSV)
                .join(",")
        ];

        for (const row of result.rows) {
            csvRows.push([
                row.sku,
                row.item_name,
                row.location_name,
                row.current_stock
            ].map(escapeCSV).join(","));
        }

        const csvContent = csvRows.join("\n");

        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader(
            "Content-Disposition",
            'attachment; filename="current_stock.csv"'
        );

        res.status(200).send(csvContent);

    } catch (error) {
        console.error("Stock export error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to export current stock"
        });
    }
});
// Archive an inventory item
 

// Archive an inventory item
app.patch(
    "/api/items/:id/archive",
    authenticateToken,
    authorizeRole("manager"),
    async (req, res) => {
        const { id } = req.params;
        const client = await pool.connect();

        try {
            await client.query("BEGIN");

            const result = await client.query(
                `UPDATE items
                 SET is_archived = TRUE
                 WHERE id = $1 AND is_archived = FALSE
                 RETURNING *`,
                [id]
            );

            if (result.rows.length === 0) {
                await client.query("ROLLBACK");
                return res.status(404).json({
                    success: false,
                    message: "Active item not found"
                });
            }

            const item = result.rows[0];

            await client.query(
                `INSERT INTO item_events
                 (item_id, event_type, field_name, old_value, new_value, note, actor_id)
                 VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                [
                    item.id,
                    "archived",
                    "is_archived",
                    "false",
                    "true",
                    "Inventory item archived",
                    req.user.id
                ]
            );

            await client.query("COMMIT");

            return res.json({
                success: true,
                message: "Item archived successfully!",
                item
            });

        } catch (error) {
            await client.query("ROLLBACK");
            console.error("Archive item error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Failed to archive item"
            });
        } finally {
            client.release();
        }
    }
);


// Restore an archived inventory item
app.patch(
    "/api/items/:id/restore",
    authenticateToken,
    authorizeRole("manager"),
    async (req, res) => {
        const { id } = req.params;
        const client = await pool.connect();

        try {
            await client.query("BEGIN");

            const result = await client.query(
                `UPDATE items
                 SET is_archived = FALSE
                 WHERE id = $1 AND is_archived = TRUE
                 RETURNING *`,
                [id]
            );

            if (result.rows.length === 0) {
                await client.query("ROLLBACK");
                return res.status(404).json({
                    success: false,
                    message: "Archived item not found"
                });
            }

            const item = result.rows[0];

            await client.query(
                `INSERT INTO item_events
                 (item_id, event_type, field_name, old_value, new_value, note, actor_id)
                 VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                [
                    item.id,
                    "restored",
                    "is_archived",
                    "true",
                    "false",
                    "Inventory item restored",
                    req.user.id
                ]
            );

            await client.query("COMMIT");

            return res.json({
                success: true,
                message: "Item restored successfully!",
                item
            });

        } catch (error) {
            await client.query("ROLLBACK");
            console.error("Restore item error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Failed to restore item"
            });
        } finally {
            client.release();
        }
    }
);

 // Get all categories
app.get("/api/categories", authenticateToken, async (req, res) => {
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
app.post(
    "/api/categories",
    authenticateToken,
    authorizeRole("manager"),
    async (req, res) => {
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

 

// Optimized Staff Dashboard summary API
app.get(
    "/api/staff/dashboard",
    authenticateToken,
    authorizeRole("staff"),
    async (req, res) => {
        try {
            const userId = req.user.id;

            // Run all independent dashboard queries in parallel
            const [
                locations,
                inventory,
                movementsToday,
                recentMovements
            ] = await Promise.all([

                // 1. Assigned locations
                pool.query(
                    `SELECT l.id, l.name
                     FROM locations l
                     INNER JOIN user_locations ul
                        ON ul.location_id = l.id
                     WHERE ul.user_id = $1
                     ORDER BY l.name ASC`,
                    [userId]
                ),

                // 2. Inventory summary for assigned locations
                pool.query(
                    `WITH assigned_locations AS (
                        SELECT location_id
                        FROM user_locations
                        WHERE user_id = $1
                    ),
                    item_stock AS (
                        SELECT
                            i.id AS item_id,
                            i.name,
                            i.sku,
                            i.reorder_level,
                            COALESCE(SUM(
                                CASE
                                    WHEN sm.movement_type = 'receipt'
                                        AND sm.location_id = al.location_id
                                        THEN sm.quantity

                                    WHEN sm.movement_type = 'issue'
                                        AND sm.location_id = al.location_id
                                        THEN -sm.quantity

                                    WHEN sm.movement_type = 'transfer'
                                        AND sm.source_location_id = al.location_id
                                        THEN -sm.quantity

                                    WHEN sm.movement_type = 'transfer'
                                        AND sm.destination_location_id = al.location_id
                                        THEN sm.quantity

                                    WHEN sm.movement_type = 'adjustment'
                                        AND sm.location_id = al.location_id
                                        AND sm.adjustment_direction = 'increase'
                                        THEN sm.quantity

                                    WHEN sm.movement_type = 'adjustment'
                                        AND sm.location_id = al.location_id
                                        AND sm.adjustment_direction = 'decrease'
                                        THEN -sm.quantity

                                    ELSE 0
                                END
                            ), 0) AS current_stock
                        FROM items i
                        CROSS JOIN assigned_locations al
                        LEFT JOIN stock_movements sm
                            ON sm.item_id = i.id
                            AND (
                                sm.location_id = al.location_id
                                OR sm.source_location_id = al.location_id
                                OR sm.destination_location_id = al.location_id
                            )
                        WHERE i.is_archived = FALSE
                        GROUP BY
                            i.id,
                            i.name,
                            i.sku,
                            i.reorder_level
                        HAVING COUNT(sm.id) > 0
                    )
                    SELECT
                        COUNT(*) AS tracked_items,
                        COUNT(*) FILTER (
                            WHERE current_stock <= reorder_level
                        ) AS low_stock_items,
                        COALESCE(SUM(current_stock), 0) AS total_stock
                    FROM item_stock`,
                    [userId]
                ),

                // 3. Today's movements
                pool.query(
                    `SELECT COUNT(*) AS movements_today
                     FROM stock_movements sm
                     WHERE sm.created_at >= CURRENT_DATE
                       AND sm.created_at < CURRENT_DATE + INTERVAL '1 day'
                       AND (
                            sm.location_id IN (
                                SELECT location_id
                                FROM user_locations
                                WHERE user_id = $1
                            )
                            OR sm.source_location_id IN (
                                SELECT location_id
                                FROM user_locations
                                WHERE user_id = $1
                            )
                            OR sm.destination_location_id IN (
                                SELECT location_id
                                FROM user_locations
                                WHERE user_id = $1
                            )
                       )`,
                    [userId]
                ),

                // 4. Latest 5 movements
                pool.query(
                    `SELECT
                        sm.id,
                        sm.item_id,
                        i.name AS item_name,
                        sm.movement_type,
                        sm.quantity,
                        sm.reason,
                        sm.created_at,
                        l.name AS location_name
                     FROM stock_movements sm
                     INNER JOIN items i
                        ON i.id = sm.item_id
                     LEFT JOIN locations l
                        ON l.id = COALESCE(
                            sm.location_id,
                            sm.source_location_id,
                            sm.destination_location_id
                        )
                     WHERE (
                        sm.location_id IN (
                            SELECT location_id
                            FROM user_locations
                            WHERE user_id = $1
                        )
                        OR sm.source_location_id IN (
                            SELECT location_id
                            FROM user_locations
                            WHERE user_id = $1
                        )
                        OR sm.destination_location_id IN (
                            SELECT location_id
                            FROM user_locations
                            WHERE user_id = $1
                        )
                     )
                     ORDER BY sm.created_at DESC
                     LIMIT 5`,
                    [userId]
                )
            ]);

            return res.json({
                success: true,
                summary: {
                    assigned_locations: locations.rows.length,
                    tracked_items: Number(
                        inventory.rows[0].tracked_items
                    ),
                    low_stock_items: Number(
                        inventory.rows[0].low_stock_items
                    ),
                    total_stock: Number(
                        inventory.rows[0].total_stock
                    ),
                    movements_today: Number(
                        movementsToday.rows[0].movements_today
                    )
                },
                locations: locations.rows,
                recent_movements: recentMovements.rows
            });

        } catch (error) {
            console.error("Staff dashboard error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Failed to fetch staff dashboard data"
            });
        }
    }
);


// Get warehouse locations based on user role
app.get("/api/locations", authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT l.id, l.name, l.address, l.created_at
             FROM locations l
             WHERE
                $1 = 'manager'
                OR EXISTS (
                    SELECT 1
                    FROM user_locations ul
                    WHERE ul.location_id = l.id
                    AND ul.user_id = $2
                )
             ORDER BY l.name ASC`,
            [req.user.role, req.user.id]
        );

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            locations: result.rows
        });

    } catch (error) {
        console.error("Get locations error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch locations"
        });
    }
});

// Create new warehouse location
app.post("/api/locations", authenticateToken, authorizeRole("manager"), async (req, res) => {
    try {
        const { name, address } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Location name is required"
            });
        }

        const result = await pool.query(
            `INSERT INTO locations (name, address)
             VALUES ($1, $2)
             RETURNING id, name, address, created_at`,
            [name.trim(), address || null]
        );

        return res.status(201).json({
            success: true,
            message: "Location created successfully",
            location: result.rows[0]
        });

    } catch (error) {
        console.error("Create location error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to create location"
        });
    }
});
// Assign location to staff
app.post(
    "/api/users/assign-location",
    authenticateToken,
    authorizeRole("manager"),
    async (req, res) => {
        try {
          const { user_id, location_id } = req.body || {};
            if (!user_id || !location_id) {
                return res.status(400).json({
                    success: false,
                    message: "User ID and Location ID are required"
                });
            }

            const user = await pool.query(
                "SELECT id, role FROM app_users WHERE id = $1",
                [user_id]
            );

            if (user.rows.length === 0 || user.rows[0].role !== "staff") {
                return res.status(400).json({
                    success: false,
                    message: "Valid staff user not found"
                });
            }

            const location = await pool.query(
                "SELECT id FROM locations WHERE id = $1",
                [location_id]
            );

            if (location.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Location not found"
                });
            }

            await pool.query(
                `INSERT INTO user_locations (user_id, location_id)
                 VALUES ($1, $2)
                 ON CONFLICT (user_id, location_id) DO NOTHING`,
                [user_id, location_id]
            );

            res.status(200).json({
                success: true,
                message: "Location assigned successfully"
            });

        } catch (error) {
            console.error("Location assignment error:", error.message);

            res.status(500).json({
                success: false,
                message: "Location assignment failed"
            });
        }
    }
);
// Check whether staff is assigned to the requested locations

// Get all staff members (Manager only)
app.get(
    "/api/users/staff",
    authenticateToken,
    authorizeRole("manager"),
    async (req, res) => {
        console.log("STAFF API HANDLER REACHED");
        try {
            const result = await pool.query(
                `SELECT id, name, email, role
                 FROM app_users
                 WHERE role = 'staff'
                 ORDER BY name ASC`
            );

            return res.status(200).json({
                success: true,
                count: result.rows.length,
                staff: result.rows
            });
        } catch (error) {
            console.error("Get staff error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Failed to fetch staff members"
            });
        }
    }
);

// Get staff assigned to a particular location (Manager only)
app.get(
    "/api/locations/:locationId/staff",
    authenticateToken,
    authorizeRole("manager"),
    async (req, res) => {
        try {
            const { locationId } = req.params;

            const result = await pool.query(
                `SELECT
                    u.id,
                    u.name,
                    u.email,
                    u.role
                 FROM app_users u
                 INNER JOIN user_locations ul
                    ON ul.user_id = u.id
                 WHERE ul.location_id = $1
                   AND u.role = 'staff'
                 ORDER BY u.name ASC`,
                [locationId]
            );

            return res.status(200).json({
                success: true,
                count: result.rows.length,
                staff: result.rows
            });
        } catch (error) {
            console.error("Get assigned staff error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Failed to fetch assigned staff"
            });
        }
    }
);

// Remove staff assignment from a location (Manager only)
app.delete(
    "/api/users/assign-location",
    authenticateToken,
    authorizeRole("manager"),
    async (req, res) => {
        try {
            const { user_id, location_id } = req.body;

            if (!user_id || !location_id) {
                return res.status(400).json({
                    success: false,
                    message: "User ID and Location ID are required"
                });
            }

            const result = await pool.query(
                `DELETE FROM user_locations
                 WHERE user_id = $1
                   AND location_id = $2
                 RETURNING user_id, location_id`,
                [user_id, location_id]
            );

            if (result.rowCount === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Staff assignment not found"
                });
            }

            return res.status(200).json({
                success: true,
                message: "Staff unassigned successfully"
            });
        } catch (error) {
            console.error("Remove staff assignment error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Failed to remove staff assignment"
            });
        }
    }
);

// Get low-stock alerts for manager
app.get(
    "/api/alerts/low-stock",
    authenticateToken,
    authorizeRole("manager"),
    async (req, res) => {
        try {
            const result = await pool.query(`
                WITH stock_by_item AS (
                    SELECT
                        i.id AS item_id,
                        i.sku,
                        i.name,
                        i.reorder_level,
                        COALESCE(SUM(
                            CASE
                                WHEN sm.movement_type = 'receipt'
                                    THEN sm.quantity

                                WHEN sm.movement_type = 'issue'
                                    THEN -sm.quantity

                                WHEN sm.movement_type = 'adjustment'
                                    AND sm.adjustment_direction = 'increase'
                                    THEN sm.quantity

                                WHEN sm.movement_type = 'adjustment'
                                    AND sm.adjustment_direction = 'decrease'
                                    THEN -sm.quantity

                                ELSE 0
                            END
                        ), 0) AS total_stock
                    FROM items i
                    LEFT JOIN stock_movements sm
                        ON sm.item_id = i.id
                    WHERE i.is_archived = FALSE
                    GROUP BY i.id, i.sku, i.name, i.reorder_level
                )
                SELECT
                    s.item_id,
                    s.sku,
                    s.name,
                    s.reorder_level,
                    s.total_stock
                FROM stock_by_item s
                WHERE s.total_stock <= s.reorder_level
                  AND NOT EXISTS (
                      SELECT 1
                      FROM alert_dismissals ad
                      WHERE ad.item_id = s.item_id
                  )
                ORDER BY s.name ASC
            `);

            res.json({
                success: true,
                count: result.rows.length,
                alerts: result.rows
            });

        } catch (error) {
            console.error("Low-stock alerts error:", error.message);

            res.status(500).json({
                success: false,
                message: "Failed to fetch low-stock alerts"
            });
        }
    }
);

// Dismiss a low-stock alert (manager only)
app.post(
    "/api/alerts/low-stock/:itemId/dismiss",
    authenticateToken,
    authorizeRole("manager"),
    async (req, res) => {
        const { itemId } = req.params;

        try {
            // Check whether item exists and is active
            // Check whether item exists, is active, and has low stock
const item = await pool.query(
    `SELECT
        i.id,
        i.reorder_level,
        COALESCE(SUM(
            CASE
                WHEN sm.movement_type = 'receipt'
                    THEN sm.quantity
                WHEN sm.movement_type = 'issue'
                    THEN -sm.quantity
                WHEN sm.movement_type = 'adjustment'
                    AND sm.adjustment_direction = 'increase'
                    THEN sm.quantity
                WHEN sm.movement_type = 'adjustment'
                    AND sm.adjustment_direction = 'decrease'
                    THEN -sm.quantity
                ELSE 0
            END
        ), 0) AS total_stock
     FROM items i
     LEFT JOIN stock_movements sm ON sm.item_id = i.id
     WHERE i.id = $1 AND i.is_archived = FALSE
     GROUP BY i.id, i.reorder_level`,
    [itemId]
);

if (item.rows.length === 0) {
    return res.status(404).json({
        success: false,
        message: "Active item not found"
    });
}

if (
    Number(item.rows[0].total_stock) >
    Number(item.rows[0].reorder_level)
) {
    return res.status(400).json({
        success: false,
        message: "Cannot dismiss alert: item is not low on stock"
    });
}
            

            // Record alert dismissal
          
          await pool.query(
    `INSERT INTO alert_dismissals (item_id, dismissed_by)
     VALUES ($1, $2)
     ON CONFLICT (item_id)
     DO UPDATE SET
        dismissed_by = EXCLUDED.dismissed_by,
        dismissed_at = NOW()`,
    [itemId, req.user.id]
);
            return res.json({
                success: true,
                message: "Low-stock alert dismissed successfully"
            });

        } catch (error) {
            console.error("Dismiss alert error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Failed to dismiss alert"
            });
        }
    }
);

// Dashboard summary API
app.get(
    "/api/dashboard",
    authenticateToken,
    authorizeRole("manager"),
    async (req, res) => {
        try {
            // Overall inventory summary
            const summary = await pool.query(`
                WITH stock_by_item AS (
                    SELECT
                        i.id,
                        i.reorder_level,
                        COALESCE(SUM(
                            CASE
                                WHEN sm.movement_type = 'receipt'
                                    THEN sm.quantity
                                WHEN sm.movement_type = 'issue'
                                    THEN -sm.quantity
                                WHEN sm.movement_type = 'adjustment'
                                    AND sm.adjustment_direction = 'increase'
                                    THEN sm.quantity
                                WHEN sm.movement_type = 'adjustment'
                                    AND sm.adjustment_direction = 'decrease'
                                    THEN -sm.quantity
                                ELSE 0
                            END
                        ), 0) AS total_stock
                    FROM items i
                    LEFT JOIN stock_movements sm
                        ON sm.item_id = i.id
                    WHERE i.is_archived = FALSE
                    GROUP BY i.id, i.reorder_level
                )
                SELECT
                    (SELECT COUNT(*)
                     FROM items
                     WHERE is_archived = FALSE) AS active_items,

                    (SELECT COUNT(*)
                     FROM stock_by_item
                     WHERE total_stock <= reorder_level)
                    AS low_stock_items,

                    (SELECT COUNT(*)
                     FROM stock_movements
                     WHERE created_at::date = CURRENT_DATE)
                    AS movements_today,

                    (SELECT COUNT(DISTINCT item_id)
                     FROM stock_movements
                     WHERE created_at >= CURRENT_DATE - INTERVAL '7 days')
                    AS items_moved_this_week
            `);

            // Category-wise total stock
            const categoryStock = await pool.query(`
                SELECT
                    COALESCE(c.name, 'Uncategorized') AS category,
                    COALESCE(SUM(
                        CASE
                            WHEN sm.movement_type = 'receipt'
                                THEN sm.quantity
                            WHEN sm.movement_type = 'issue'
                                THEN -sm.quantity
                            WHEN sm.movement_type = 'adjustment'
                                AND sm.adjustment_direction = 'increase'
                                THEN sm.quantity
                            WHEN sm.movement_type = 'adjustment'
                                AND sm.adjustment_direction = 'decrease'
                                THEN -sm.quantity
                            ELSE 0
                        END
                    ), 0) AS total_stock
                FROM items i
                LEFT JOIN categories c ON c.id = i.category_id
                LEFT JOIN stock_movements sm ON sm.item_id = i.id
                WHERE i.is_archived = FALSE
                GROUP BY c.name
                ORDER BY category
            `);

            // Location-wise stock
           
// Location-wise stock
const locationStock = await pool.query(`
    SELECT
        l.id AS location_id,
        l.name AS location,
        COALESCE(SUM(
            CASE
                WHEN sm.movement_type = 'receipt'
                    AND sm.location_id = l.id
                    THEN sm.quantity

                WHEN sm.movement_type = 'issue'
                    AND sm.location_id = l.id
                    THEN -sm.quantity

                WHEN sm.movement_type = 'transfer'
                    AND sm.destination_location_id = l.id
                    THEN sm.quantity

                WHEN sm.movement_type = 'transfer'
                    AND sm.source_location_id = l.id
                    THEN -sm.quantity

                WHEN sm.movement_type = 'adjustment'
                    AND sm.location_id = l.id
                    AND sm.adjustment_direction = 'increase'
                    THEN sm.quantity

                WHEN sm.movement_type = 'adjustment'
                    AND sm.location_id = l.id
                    AND sm.adjustment_direction = 'decrease'
                    THEN -sm.quantity

                ELSE 0
            END
        ), 0) AS total_stock
    FROM locations l
    LEFT JOIN stock_movements sm
        ON (
            sm.location_id = l.id
            OR sm.source_location_id = l.id
            OR sm.destination_location_id = l.id
        )
        AND EXISTS (
            SELECT 1
            FROM items i
            WHERE i.id = sm.item_id
            AND i.is_archived = FALSE
        )
    GROUP BY l.id, l.name
    ORDER BY l.name
`);
            // Last 8 weeks receipt and issue trends
            // Last 8 weeks receipt and issue trends
const weeklyMovements = await pool.query(`
    WITH weeks AS (
        SELECT generate_series(
            DATE_TRUNC('week', CURRENT_DATE) - INTERVAL '7 weeks',
            DATE_TRUNC('week', CURRENT_DATE),
            INTERVAL '1 week'
        ) AS week_start
    ),
    movement_totals AS (
        SELECT
            DATE_TRUNC('week', created_at) AS week_start,
            SUM(
                CASE
                    WHEN movement_type = 'receipt'
                    THEN quantity
                    ELSE 0
                END
            ) AS receipts,
            SUM(
                CASE
                    WHEN movement_type = 'issue'
                    THEN quantity
                    ELSE 0
                END
            ) AS issues
        FROM stock_movements
        WHERE created_at >=
            DATE_TRUNC('week', CURRENT_DATE) - INTERVAL '7 weeks'
            AND created_at <
            DATE_TRUNC('week', CURRENT_DATE) + INTERVAL '1 week'
            AND movement_type IN ('receipt', 'issue')
        GROUP BY DATE_TRUNC('week', created_at)
    )
    SELECT
        TO_CHAR(weeks.week_start, 'DD Mon') AS week,
        weeks.week_start,
        COALESCE(movement_totals.receipts, 0) AS receipts,
        COALESCE(movement_totals.issues, 0) AS issues
    FROM weeks
    LEFT JOIN movement_totals
        ON weeks.week_start = movement_totals.week_start
    ORDER BY weeks.week_start ASC
`);

// Get latest 4 stock movements for Manager Dashboard
const recentMovements = await pool.query(`
    SELECT
        sm.id,
        sm.item_id,
        i.name AS item_name,
        i.sku,
        sm.movement_type,
        sm.quantity,
        sm.location_id,
        sm.source_location_id,
        sm.destination_location_id,
        sm.created_at
    FROM stock_movements sm
    INNER JOIN items i ON i.id = sm.item_id
    WHERE i.is_archived = FALSE
    ORDER BY sm.created_at DESC
    LIMIT 4
`);

res.json({
    success: true,
    summary: summary.rows[0],
    stock_by_category: categoryStock.rows,
    stock_by_location: locationStock.rows,
    weekly_movements: weeklyMovements.rows,
    recent_movements: recentMovements.rows
});

        } catch (error) {
            console.error("Dashboard error details:", error);

            res.status(500).json({
                success: false,
                message: "Failed to fetch dashboard data"
            });
        }
    }
);



const staffRoute = app.router.stack.find(
    (layer) => layer.route?.path === "/api/users/staff"
);

console.log("STAFF ROUTE DETAILS:", {
    path: staffRoute?.route?.path,
    methods: staffRoute?.route?.methods,
    index: app.router.stack.indexOf(staffRoute),
    totalLayers: app.router.stack.length
});
const PORT = process.env.PORT || 5000;

console.log(
    app.router.stack.map((layer, index) => ({
        index,
        path: layer.route?.path || "middleware",
        methods: layer.route?.methods
            ? Object.keys(layer.route.methods)
            : "ALL"
    }))
);
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
});