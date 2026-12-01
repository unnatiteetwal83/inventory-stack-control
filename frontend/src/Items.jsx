
import { useState, useEffect } from 'react';
import { apiRequest } from './api';
import './Items.css';

function Items({ items, setItems,locations,categories }) {
  
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [archiveFilter, setArchiveFilter] = useState('Active');
const [importReport, setImportReport] = useState(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [stockFilter, setStockFilter] = useState('All');
 const [locationFilter, setLocationFilter] = useState('All');
  const [sortBy, setSortBy] = useState('name');
  const [currentPage, setCurrentPage] = useState(1);

  const itemsPerPage = 5;

  const emptyForm = {
    sku: '',
    name: '',
    description: '',
    unit: '',
    reorderLevel: '',
    category: '',
  };

  const [form, setForm] = useState(emptyForm);

useEffect(() => {
  let isMounted = true;

  const loadItems = async () => {
    try {
      const data = await apiRequest('/items?limit=100')

      if (isMounted) {
        const formattedItems = (data.items || []).map((item) => ({
          id: item.id,
          sku: item.sku,
          name: item.name,
          description: item.description || '',
          unit: item.uom,
          reorderLevel: item.reorder_level,
          category: item.category_name || '',
          categoryId: item.category_id,
          onHand: Number(item.on_hand || 0),
          archived: item.is_archived,
        }));

        setItems(formattedItems);
      }
    } catch (error) {
      console.error('Failed to load items:', error);
      alert(error.message || 'Unable to load inventory items');
    }
  };

  loadItems();

  return () => {
    isMounted = false;
  };
}, [setItems]);

  const visibleItems = items.filter((item) => {
  if (archiveFilter === 'Active') return !item.archived;
  if (archiveFilter === 'Archived') return item.archived;
  return true;
});
  const activeCategories = (categories || []).filter(
  (category) => !category.archived
);
  const filteredItems = visibleItems.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.sku.toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      categoryFilter === 'All' || item.category === categoryFilter;

   const currentOnHand =
  locationFilter === 'All'
    ? Number(item.onHand ?? 0)
    : Number(
        item.stockByLocation?.[String(locationFilter)] ?? 0
      );

const isLowStock =
  currentOnHand <= Number(item.reorderLevel);

const matchesLocation =
  locationFilter === 'All' ||
  Object.prototype.hasOwnProperty.call(
    item.stockByLocation || {},
    String(locationFilter)
  );
const matchesStock =
  stockFilter === 'All' ||
  (stockFilter === 'At or Below Reorder Level' && isLowStock) ||
  (stockFilter === 'Above Reorder Level' && !isLowStock);
    return (
  matchesSearch &&
  matchesCategory &&
  matchesStock &&
  matchesLocation
);
  });
  const sortedItems = [...filteredItems].sort((a, b) => {
    if (sortBy === 'name') {
      return a.name.localeCompare(b.name);
    }

    if (sortBy === 'reorderLevel') {
      return Number(b.reorderLevel) - Number(a.reorderLevel);
    }
    if (sortBy === 'onHand') {
  return Number(a.onHand ?? 0) - Number(b.onHand ?? 0);
}

    return 0;
  });

  const totalPages = Math.ceil(sortedItems.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;

  const paginatedItems = sortedItems.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

 
const handleSubmit = async (e) => {
  e.preventDefault();

  const duplicateSku = items.some(
    (item) =>
      item.sku.toLowerCase() === form.sku.trim().toLowerCase() &&
      item.id !== editingId
  );

  if (duplicateSku) {
    alert('SKU already exists. Please use a unique SKU.');
    return;
  }

  // Edit functionality will be connected separately
  if (editingId !== null) {
    setItems((prev) =>
      prev.map((item) =>
        item.id === editingId ? { ...item, ...form } : item
      )
    );
  } else {
    try {
      const selectedCategory = categories.find(
        (category) => category.name === form.category
      );

      await apiRequest('/items', {
        method: 'POST',
        body: JSON.stringify({
          sku: form.sku.trim(),
          name: form.name.trim(),
          description: form.description.trim(),
          uom: form.unit.trim(),
          category_id: selectedCategory?.id || null,
          reorder_level: Number(form.reorderLevel),
        }),
      });

      const data = await apiRequest('/items');

      const formattedItems = (data.items || []).map((item) => ({
        id: item.id,
        sku: item.sku,
        name: item.name,
        description: item.description || '',
        unit: item.uom,
        reorderLevel: item.reorder_level,
        category: item.category_name || '',
        categoryId: item.category_id,
        onHand: Number(item.on_hand || 0),
        archived: item.is_archived,
      }));

      setItems(formattedItems);
      alert('Inventory item added successfully!');
    } catch (error) {
      console.error('Add item error:', error);
      alert(error.message || 'Failed to add inventory item');
      return;
    }
  }

  setForm(emptyForm);
  setEditingId(null);
  setShowForm(false);
  setCurrentPage(1);
};

  const handleEdit = (item) => {
    setForm({
      sku: item.sku,
      name: item.name,
      description: item.description,
      unit: item.unit,
      reorderLevel: item.reorderLevel,
      category: item.category,
    });

    setEditingId(item.id);
    setShowForm(true);
  };

  const toggleArchive = (id) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, archived: !item.archived }
          : item
      )
    );
    setCurrentPage(1);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const resetFilters = () => {
    setSearch('');
    setCategoryFilter('All');
    setStockFilter('All');
    setSortBy('name');
    setCurrentPage(1);
    setArchiveFilter('Active');
  };
const handleImportCSV = (e) => {
  const file = e.target.files[0];

  if (!file) return;

  if (!file.name.toLowerCase().endsWith('.csv')) {
    alert('Please select a CSV file.');
    e.target.value = '';
    return;
  }

  const reader = new FileReader();

  reader.onload = (event) => {
    const text = event.target.result;
    const lines = text.trim().split(/\r?\n/);

    if (lines.length < 2) {
      alert('CSV file is empty or has no data rows.');
      return;
    }

    const headers = lines[0]
      .split(',')
      .map((header) => header.trim().toLowerCase());

    const requiredHeaders = [
      'sku',
      'name',
      'description',
      'unit',
      'reorderlevel',
      'category',
    ];

    const missingHeaders = requiredHeaders.filter(
      (header) => !headers.includes(header)
    );

    if (missingHeaders.length > 0) {
      alert(`Missing columns: ${missingHeaders.join(', ')}`);
      return;
    }

    const validItems = [];
    const errors = [];
    const seenSkus = new Set(
      items.map((item) => item.sku.trim().toLowerCase())
    );

    lines.slice(1).forEach((line, index) => {
      if (!line.trim()) return;

      const values = line.split(',').map((value) => value.trim());

      const row = {};
      headers.forEach((header, i) => {
        row[header] = values[i] ?? '';
      });

      const sku = row.sku;
      const name = row.name;
      const reorderLevel = Number(row.reorderlevel);

      const rowErrors = [];

      if (!sku) rowErrors.push('SKU is required');
      if (!name) rowErrors.push('Name is required');
      if (!row.unit) rowErrors.push('Unit is required');
      if (!row.category) rowErrors.push('Category is required');

      if (
        row.reorderlevel === '' ||
        !Number.isFinite(reorderLevel) ||
        reorderLevel < 0
      ) {
        rowErrors.push('Invalid reorder level');
      }

      const normalizedSku = sku.toLowerCase();

      if (sku && seenSkus.has(normalizedSku)) {
        rowErrors.push('Duplicate SKU');
      }

      if (rowErrors.length > 0) {
        errors.push({
          row: index + 2,
          sku: sku || 'N/A',
          reason: rowErrors.join(', '),
        });
        return;
      }

      seenSkus.add(normalizedSku);

      validItems.push({
        id: Date.now() + index,
        sku,
        name,
        description: row.description,
        unit: row.unit,
        reorderLevel: String(reorderLevel),
        category: row.category,
        onHand: 0,
        archived: false,
      });
    });

    if (validItems.length > 0) {
      setItems((prev) => [...prev, ...validItems]);
      setCurrentPage(1);
    }

    setImportReport({
      imported: validItems.length,
      failed: errors.length,
      errors,
    });

    e.target.value = '';
  };

  reader.readAsText(file);
};

const handleExportCSV = () => {
  if (sortedItems.length === 0) {
    alert('No items available to export.');
    return;
  }

  const headers = [
    'SKU',
    'Name',
    'Description',
    'Unit',
    'Reorder Level',
    'Category',
    'On Hand',
    'Stock Status',
    'Archived',
  ];

  const escapeCSV = (value) =>
    `"${String(value ?? '').replace(/"/g, '""')}"`;

  const rows = sortedItems.map((item) => [
    item.sku,
    item.name,
    item.description,
    item.unit,
    item.reorderLevel,
    item.category,
    item.onHand ?? 0,
    Number(item.onHand ?? 0) <= Number(item.reorderLevel)
      ? 'Low Stock'
      : 'Healthy',
    item.archived ? 'Yes' : 'No',
  ]);

  const csvContent = [
    headers.map(escapeCSV).join(','),
    ...rows.map((row) => row.map(escapeCSV).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], {
    type: 'text/csv;charset=utf-8;',
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = 'inventory-items.csv';
  link.click();

  URL.revokeObjectURL(url);
};

  return (
    <div className="items-page">
      <div className="items-header">
        <div>
          <h2>Inventory Items</h2>
          <p>Create and manage your inventory products.</p>
        </div>

        <button
          className="items-primary-btn"
          onClick={() => setShowForm(true)}
        >
          + Add New Item
        </button>
      </div>
<label className="items-secondary-btn csv-import-btn">
  Import CSV
  <input
    type="file"
    accept=".csv"
    onChange={handleImportCSV}
    hidden
  />
</label>
<button
  className="items-secondary-btn"
  onClick={handleExportCSV}
>
  Export CSV
</button>
      {showForm && (
        <form className="item-form" onSubmit={handleSubmit}>
          <h3>{editingId !== null ? 'Edit Item' : 'Create New Item'}</h3>

          <div className="item-form-grid">
            <input
              name="sku"
              placeholder="SKU"
              value={form.sku}
              onChange={handleChange}
              required
            />

            <input
              name="name"
              placeholder="Item Name"
              value={form.name}
              onChange={handleChange}
              required
            />

            <input
              name="description"
              placeholder="Description"
              value={form.description}
              onChange={handleChange}
            />

            <input
              name="unit"
              placeholder="Unit (e.g. Pieces)"
              value={form.unit}
              onChange={handleChange}
              required
            />

            <input
              name="reorderLevel"
              type="number"
              min="0"
              placeholder="Reorder Level"
              value={form.reorderLevel}
              onChange={handleChange}
              required
            />

          <select
  name="category"
  value={form.category}
  onChange={handleChange}
  required
>
  <option value="">Select Category</option>

  {activeCategories.map((category) => (
    <option key={category.id} value={category.name}>
      {category.name}
    </option>
  ))}
</select>  
          </div>

          <div className="item-form-actions">
            <button type="submit" className="items-primary-btn">
              {editingId !== null ? 'Save Changes' : 'Create Item'}
            </button>

            <button
              type="button"
              className="items-secondary-btn"
              onClick={closeForm}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

     
<div className="items-toolbar">
  <h3>
    {archiveFilter === 'Archived'
      ? 'Archived Items'
      : archiveFilter === 'All'
      ? 'All Items'
      : 'Active Items'}
  </h3>

  <select
    value={archiveFilter}
    onChange={(e) => {
      setArchiveFilter(e.target.value);
      setCurrentPage(1);
    }}
    aria-label="Filter items by archive status"
  >
    <option value="All">All Items</option>
    <option value="Active">Active Items</option>
    <option value="Archived">Archived Items</option>
  </select>
</div>
      <div className="items-filters">
        <input
          type="text"
          placeholder="Search by item name or SKU..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setCurrentPage(1);
          }}
        />

        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setCurrentPage(1);
          }}
        >
         <option value="All">All Categories</option>
{activeCategories.map((category) => (
  <option key={category.id} value={category.name}>
    {category.name}
  </option>
))}
        </select>
<select
  value={locationFilter}
  onChange={(e) => {
    setLocationFilter(e.target.value);
    setCurrentPage(1);
  }}
>
  <option value="All">All Locations</option>

  {(locations || [])
    .filter((location) => !location.archived)
    .map((location) => (
      <option key={location.id} value={String(location.id)}>
        {location.name}
      </option>
    ))}
</select>
        <select
          value={stockFilter}
          onChange={(e) => {
            setStockFilter(e.target.value);
            setCurrentPage(1);
          }}
        >
          <option value="All">All Stock</option>
<option value="At or Below Reorder Level">
  At or Below Reorder Level
</option>
<option value="Above Reorder Level">
  Above Reorder Level
</option>
        </select>

        <select
          value={sortBy}
          onChange={(e) => {
            setSortBy(e.target.value);
            setCurrentPage(1);
          }}
        >
          <option value="name">Sort by Name</option>
          <option value="reorderLevel">Sort by Reorder Level</option>
          <option value="onHand">Sort by On-Hand Quantity</option>
        </select>

        <button
          className="items-secondary-btn"
          onClick={resetFilters}
        >
          Reset
        </button>
      </div>

      <div className="items-table-wrapper">
        <table className="items-table">
          <thead>
            <tr>
              <th>SKU</th>
              <th>ITEM NAME</th>
              <th>CATEGORY</th>
              <th>UNIT</th>
              <th>REORDER LEVEL</th>
              <th>ON-HAND QTY</th>
              <th>STOCK STATUS</th>
              <th>ACTIONS</th>
            </tr>
          </thead>

          <tbody>
            {paginatedItems.length === 0 ? (
              <tr>
                <td colSpan="8" className="items-empty">
                  No items found. Try changing your filters.
                </td>
              </tr>
            ) : (
              paginatedItems.map((item) => {
               const currentOnHand =
  locationFilter === 'All'
    ? Number(item.onHand ?? 0)
    : Number(
        item.stockByLocation?.[String(locationFilter)] ?? 0
      );

const lowStock =
  currentOnHand <= Number(item.reorderLevel);
                return (
                  <tr key={item.id}>
                    <td>{item.sku}</td>
                    <td>
                      <strong>{item.name}</strong>
                      <small>{item.description}</small>
                    </td>
                    <td>{item.category}</td>
                    <td>{item.unit}</td>
                     <td>{item.reorderLevel}</td>

<td>{Number(item.onHand ?? 0)}</td>

<td>
  <span className={lowStock ? 'item-low-stock' : 'item-healthy-stock'}>
    {lowStock ? 'Low Stock' : 'Healthy'}
  </span>
</td>

<td>
  {!item.archived && (
    <button onClick={() => handleEdit(item)}>
      Edit
    </button>
  )}

  <button onClick={() => toggleArchive(item.id)}>
    {item.archived ? 'Restore' : 'Archive'}
  </button>
</td>        </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="items-pagination">
        <span>
          Showing {sortedItems.length === 0 ? 0 : startIndex + 1}–
          {Math.min(startIndex + itemsPerPage, sortedItems.length)} of {sortedItems.length} items
        </span>

        <div>
          <button
            className="items-secondary-btn"
            disabled={currentPage <= 1}
            onClick={() => setCurrentPage((page) => page - 1)}
          >
            Previous
          </button>

          <span>Page {currentPage} of {Math.max(totalPages, 1)}</span>

          <button
            className="items-secondary-btn"
            disabled={currentPage >= totalPages}
            onClick={() => setCurrentPage((page) => page + 1)}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}

export default Items;
