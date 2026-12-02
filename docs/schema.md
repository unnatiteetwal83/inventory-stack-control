# Database Schema

## 1. Overview

The project uses **Supabase PostgreSQL** as its database.

The database contains 8 tables:

1. `app_users`
2. `categories`
3. `items`
4. `locations`
5. `user_locations`
6. `stock_movements`
7. `item_events`
8. `alert_dismissals`

UUID is used for primary identifiers. Most tables use `gen_random_uuid()` as the default ID.

## 2. Tables and Columns

### 2.1 app_users

Stores application users and their roles.

| Column | Data Type | Nullable | Default |
|---|---|---|---|
| id | UUID | No | gen_random_uuid() |
| name | VARCHAR | No | — |
| email | VARCHAR | No | — |
| password_hash | TEXT | No | — |
| role | VARCHAR | No | — |
| created_at | TIMESTAMPTZ | Yes | now() |

**Constraints:**
- Primary key: `id`
- Unique: `email`
- Role must be `manager` or `staff`.

### 2.2 categories

Stores inventory item categories.

| Column | Data Type | Nullable | Default |
|---|---|---|---|
| id | UUID | No | gen_random_uuid() |
| name | VARCHAR | No | — |
| created_at | TIMESTAMPTZ | Yes | now() |

**Constraints:**
- Primary key: `id`
- Unique: `name`

### 2.3 items

Stores inventory item information.

| Column | Data Type | Nullable | Default |
|---|---|---|---|
| id | UUID | No | gen_random_uuid() |
| sku | VARCHAR | No | — |
| name | VARCHAR | No | — |
| description | TEXT | Yes | — |
| uom | VARCHAR | No | — |
| category_id | UUID | Yes | — |
| reorder_level | NUMERIC | No | 0 |
| is_archived | BOOLEAN | Yes | false |
| created_at | TIMESTAMPTZ | Yes | now() |
| updated_at | TIMESTAMPTZ | Yes | now() |

**Constraints:**
- Primary key: `id`
- Unique: `sku`
- Foreign key: `category_id` references `categories(id)`
- `reorder_level` must be greater than or equal to zero.

### 2.4 locations

Stores inventory storage locations.

| Column | Data Type | Nullable | Default |
|---|---|---|---|
| id | UUID | No | gen_random_uuid() |
| name | VARCHAR | No | — |
| address | TEXT | Yes | — |
| created_at | TIMESTAMPTZ | Yes | now() |

**Constraints:**
- Primary key: `id`

### 2.5 user_locations

Connects users with their assigned locations.

| Column | Data Type | Nullable | Default |
|---|---|---|---|
| user_id | UUID | No | — |
| location_id | UUID | No | — |

**Constraints:**
- Composite primary key: `(user_id, location_id)`
- Foreign key: `user_id` references `app_users(id)`
- Foreign key: `location_id` references `locations(id)`

### 2.6 stock_movements

Stores inventory stock movement records.

| Column | Data Type | Nullable | Default |
|---|---|---|---|
| id | UUID | No | gen_random_uuid() |
| item_id | UUID | No | — |
| movement_type | VARCHAR | No | — |
| quantity | NUMERIC | No | — |
| location_id | UUID | Yes | — |
| source_location_id | UUID | Yes | — |
| destination_location_id | UUID | Yes | — |
| reason | TEXT | Yes | — |
| recorded_by | UUID | Yes | — |
| created_at | TIMESTAMPTZ | Yes | now() |
| adjustment_direction | VARCHAR | Yes | — |

**Constraints:**
- Primary key: `id`
- Foreign key: `item_id` references `items(id)`
- Foreign key: `location_id` references `locations(id)`
- Foreign key: `source_location_id` references `locations(id)`
- Foreign key: `destination_location_id` references `locations(id)`
- Foreign key: `recorded_by` references `app_users(id)`
- Quantity must be greater than zero.
- Movement type must be `receipt`, `issue`, `transfer`, or `adjustment`.
- Adjustment direction can be `increase`, `decrease`, or NULL.

### 2.7 item_events

Stores item-related events and field changes.

| Column | Data Type | Nullable | Default |
|---|---|---|---|
| id | UUID | No | gen_random_uuid() |
| item_id | UUID | No | — |
| event_type | VARCHAR | No | — |
| field_name | VARCHAR | Yes | — |
| old_value | TEXT | Yes | — |
| new_value | TEXT | Yes | — |
| note | TEXT | Yes | — |
| actor_id | UUID | Yes | — |
| created_at | TIMESTAMPTZ | Yes | now() |

**Constraints:**
- Primary key: `id`
- Foreign key: `item_id` references `items(id)`
- Foreign key: `actor_id` references `app_users(id)`

### 2.8 alert_dismissals

Stores dismissed low-stock alerts.

| Column | Data Type | Nullable | Default |
|---|---|---|---|
| id | UUID | No | gen_random_uuid() |
| item_id | UUID | No | — |
| dismissed_by | UUID | Yes | — |
| dismissed_at | TIMESTAMPTZ | Yes | now() |

**Constraints:**
- Primary key: `id`
- Unique: `item_id`
- Foreign key: `item_id` references `items(id)`
- Foreign key: `dismissed_by` references `app_users(id)`

## 3. Relationships

- One category can have multiple items.
- Each item can belong to a category.
- Users can be assigned to multiple locations through `user_locations`.
- Locations can be assigned to multiple users.
- Each stock movement belongs to an item.
- Stock movements can reference a location, source location and destination location.
- A stock movement can reference the user who recorded it.
- Item events belong to items and can reference the user who performed the action.
- Alert dismissals belong to items and can reference the user who dismissed them.

## 4. Indexes

The database contains 17 indexes.

| Table | Index | Purpose |
|---|---|---|
| alert_dismissals | alert_dismissals_item_id_key | Unique item ID |
| alert_dismissals | alert_dismissals_pkey | Primary key |
| app_users | app_users_email_key | Unique email lookup |
| app_users | app_users_pkey | Primary key |
| categories | categories_name_key | Unique category name |
| categories | categories_pkey | Primary key |
| item_events | item_events_pkey | Primary key |
| items | idx_items_category | Category lookup |
| items | idx_items_name | Name lookup |
| items | items_pkey | Primary key |
| items | items_sku_key | Unique SKU |
| locations | locations_pkey | Primary key |
| stock_movements | idx_movements_date | Created date lookup |
| stock_movements | idx_movements_item | Item lookup |
| stock_movements | idx_movements_location | Location lookup |
| stock_movements | stock_movements_pkey | Primary key |
| user_locations | user_locations_pkey | Composite primary key |

## 5. Triggers and Data Protection

Two database triggers protect historical records from updates and deletions.

| Table | Trigger | Events | Timing |
|---|---|---|---|
| item_events | prevent_item_events_mutation | UPDATE, DELETE | BEFORE |
| stock_movements | prevent_stock_movements_mutation | UPDATE, DELETE | BEFORE |

These triggers execute their respective protection functions before an update or deletion is performed.

This helps maintain the history of inventory movements and item events.

## 6. Stock Management Approach

The `stock_movements` table stores receipt, issue, transfer and adjustment records.

The application uses these movement records to manage inventory quantities and movement history.

The database also has protection triggers that prevent existing stock movement records from being updated or deleted.

## 7. Design Notes

- UUIDs are used for record identification.
- Foreign keys maintain relationships between related tables.
- Unique constraints prevent duplicate emails, SKUs and category names.
- Indexes support common lookups involving items, categories, locations and movement dates.
- Historical records are protected through database triggers.
- `user_locations` supports user-to-location assignments.
- `alert_dismissals` stores low-stock alert dismissal information.

