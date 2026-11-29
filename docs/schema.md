# Database Schema

## Overview

The project uses PostgreSQL to store user, item, location and inventory-related data.

The database is divided into 10 tables. Each table handles a specific part of the application, such as user accounts, item details, stock records and activity history.

UUIDs are used as primary keys for the main tables.

## Tables

| Table | What it stores |
|---|---|
| `app_users` | User details, email, password hash and role |
| `categories` | Available item categories |
| `items` | Inventory items and their details |
| `locations` | Warehouse and storage location details |
| `user_locations` | Locations assigned to staff members |
| `stock_movements` | Records of stock receipts, issues, transfers and adjustments |
| `item_events` | Item updates, activity history and notes |
| `alert_dismissals` | Records of dismissed low-stock alerts |

## Important Fields

### Users (`app_users`)

Stores the details of people who can access the application.

- `id` – Unique user ID.
- `name` – User's name.
- `email` – Unique email address.
- `password_hash` – Hashed password.
- `role` – Either `manager` or `staff`.
- `created_at` – Account creation time.

### Items (`items`)

Stores the information needed to manage inventory items.

- `id` – Unique item ID.
- `sku` – Unique item code.
- `name` – Item name.
- `description` – Optional item description.
- `uom` – Unit of measurement.
- `category_id` – Category linked to the item.
- `reorder_level` – Minimum stock level.
- `is_archived` – Shows whether the item is archived.
- `created_at` and `updated_at` – Timestamps.

### Stock Movements (`stock_movements`)

This table records every stock-related operation.

- `item_id` – Item involved in the movement.
- `movement_type` – Receipt, issue, transfer or adjustment.
- `quantity` – Quantity involved.
- `location_id` – Related location.
- `source_location_id` – Starting location of a transfer.
- `destination_location_id` – Destination of a transfer.
- `reason` – Reason for the movement, when provided.
- `recorded_by` – User who performed the operation.
- `adjustment_direction` – Increase or decrease for adjustments.
- `created_at` – Date and time of the movement.

### Item Events (`item_events`)

Keeps a record of changes made to an item.

- `item_id` – Related item.
- `event_type` – Type of event.
- `field_name` – Field that was changed.
- `old_value` and `new_value` – Previous and updated values.
- `note` – Additional note.
- `actor_id` – User who performed the action.
- `created_at` – Event timestamp.

### Other Tables

**`categories`** stores category names and their creation timestamps.

**`locations`** stores location names, addresses and creation timestamps.

**`user_locations`** connects users with their assigned locations. It uses a composite primary key made up of `user_id` and `location_id`.

**`alert_dismissals`** stores which item alert was dismissed, who dismissed it and when.

## Table Relationships

The tables are connected using foreign keys.

| Table | Column | References |
|---|---|---|
| `items` | `category_id` | `categories.id` |
| `stock_movements` | `item_id` | `items.id` |
| `stock_movements` | `location_id` | `locations.id` |
| `stock_movements` | `source_location_id` | `locations.id` |
| `stock_movements` | `destination_location_id` | `locations.id` |
| `stock_movements` | `recorded_by` | `app_users.id` |
| `item_events` | `item_id` | `items.id` |
| `item_events` | `actor_id` | `app_users.id` |
| `alert_dismissals` | `item_id` | `items.id` |
| `alert_dismissals` | `dismissed_by` | `app_users.id` |
| `user_locations` | `user_id` | `app_users.id` |
| `user_locations` | `location_id` | `locations.id` |

## Constraints

Some important rules are enforced directly by the database:

- A user's role can only be `manager` or `staff`.
- Email addresses, item SKUs and category names must be unique.
- An item cannot have a negative reorder level.
- Stock movement quantity must be greater than zero.
- Movement type must be one of the four supported types.
- Adjustment direction can be `increase`, `decrease` or NULL.
- An item can have only one alert dismissal record.
- Required fields cannot be NULL.

Primary keys and foreign keys are also used to maintain data integrity.

## Indexes

Indexes are added to columns that are commonly used in searches and filters.

| Index | Used for |
|---|---|
| `idx_items_category` | Filtering items by category |
| `idx_items_name` | Searching items by name |
| `idx_movements_date` | Fetching movements by date |
| `idx_movements_item` | Fetching movement history for an item |
| `idx_movements_location` | Filtering movements by location |

The database also has primary-key and unique indexes.

## Stock Management

The application does not depend on a manually maintained stock quantity. Instead, the current stock is calculated from the stock movement records.

- Receipts add stock.
- Issues reduce stock.
- Transfers move stock between locations.
- Adjustments record stock corrections.

Before an issue or transfer, the application checks whether enough stock is available. Transfers are handled using database transactions so that a partial transfer is not saved.

Existing stock movement records cannot be updated or deleted. Database triggers enforce this rule.

The item activity timeline is protected in the same way.

## Validation

Validation is handled at two levels.

**Database level:**
- Primary and foreign keys.
- Unique and NOT NULL constraints.
- Checks for valid roles, movement types, quantities and reorder levels.
- Triggers that protect the stock ledger and item timeline.

**Application level:**
- Login and JWT authentication.
- Manager and staff permissions.
- Staff location access checks.
- Stock availability checks.
- Adjustment reason validation.
- Archived item restrictions.
- CSV import validation and error reporting.

## Design Notes

Stock movements are stored separately from item details so that inventory changes can be tracked over time.

The `item_events` table maintains a separate history of item-related changes. This makes it easier to understand who changed an item and what was updated.

Indexes on frequently searched fields help support item listing, filtering and movement history queries.