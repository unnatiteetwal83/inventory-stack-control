
import { useState } from 'react';
import './Items.css';

function Items() {
  const [items, setItems] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showArchived, setShowArchived] = useState(false);

  const emptyForm = {
    sku: '',
    name: '',
    description: '',
    unit: '',
    reorderLevel: '',
    category: '',
  };

  const [form, setForm] = useState(emptyForm);

  const visibleItems = items.filter((item) =>
    showArchived ? item.archived : !item.archived
  );

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (editingId !== null) {
      setItems(items.map((item) =>
        item.id === editingId ? { ...item, ...form } : item
      ));
    } else {
      setItems([
        ...items,
        {
          ...form,
          id: Date.now(),
          archived: false,
        },
      ]);
    }

    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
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
    setItems(items.map((item) =>
      item.id === id
        ? { ...item, archived: !item.archived }
        : item
    ));
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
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

      <div className="items-toolbar">
        <h3>{showArchived ? 'Archived Items' : 'Active Items'}</h3>

        <button
          className="items-secondary-btn"
          onClick={() => setShowArchived(!showArchived)}
        >
          {showArchived ? 'View Active Items' : 'View Archived Items'}
        </button>
      </div>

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

            <input
              name="category"
              placeholder="Category"
              value={form.category}
              onChange={handleChange}
              required
            />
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

      <div className="items-table-wrapper">
        <table className="items-table">
          <thead>
            <tr>
              <th>SKU</th>
              <th>ITEM NAME</th>
              <th>CATEGORY</th>
              <th>UNIT</th>
              <th>REORDER LEVEL</th>
              <th>ACTIONS</th>
            </tr>
          </thead>

          <tbody>
            {visibleItems.length === 0 ? (
              <tr>
                <td colSpan="6" className="items-empty">
                  No items found. Add your first inventory item.
                </td>
              </tr>
            ) : (
              visibleItems.map((item) => (
                <tr key={item.id}>
                  <td>{item.sku}</td>
                  <td>
                    <strong>{item.name}</strong>
                    <small>{item.description}</small>
                  </td>
                  <td>{item.category}</td>
                  <td>{item.unit}</td>
                  <td>{item.reorderLevel}</td>
                  <td>
                    {!showArchived && (
                      <button onClick={() => handleEdit(item)}>
                        Edit
                      </button>
                    )}

                    <button onClick={() => toggleArchive(item.id)}>
                      {showArchived ? 'Restore' : 'Archive'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Items;
