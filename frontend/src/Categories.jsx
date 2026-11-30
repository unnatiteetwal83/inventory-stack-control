
import { useState } from 'react';
import './Categories.css';

function Categories() {
  const [categories, setCategories] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showArchived, setShowArchived] = useState(false);
  const [categoryName, setCategoryName] = useState('');
  const [description, setDescription] = useState('');

  const visibleCategories = categories.filter((category) =>
    showArchived ? category.archived : !category.archived
  );

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setCategoryName('');
    setDescription('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const trimmedName = categoryName.trim();

    if (!trimmedName) return;

    const duplicate = categories.some(
      (category) =>
        category.name.toLowerCase() === trimmedName.toLowerCase() &&
        category.id !== editingId
    );

    if (duplicate) {
      alert('This category already exists.');
      return;
    }

    if (editingId !== null) {
      setCategories((prev) =>
        prev.map((category) =>
          category.id === editingId
            ? { ...category, name: trimmedName, description }
            : category
        )
      );
    } else {
      setCategories((prev) => [
        ...prev,
        {
          id: Date.now(),
          name: trimmedName,
          description,
          archived: false,
        },
      ]);
    }

    closeForm();
  };

  const handleEdit = (category) => {
    setEditingId(category.id);
    setCategoryName(category.name);
    setDescription(category.description);
    setShowForm(true);
  };

  const toggleArchive = (id) => {
    setCategories((prev) =>
      prev.map((category) =>
        category.id === id
          ? { ...category, archived: !category.archived }
          : category
      )
    );
  };

  return (
    <div className="categories-page">
      <div className="categories-header">
        <div>
          <h2>Category Management</h2>
          <p>Organize your inventory items into categories.</p>
        </div>

        <button
          className="category-primary-btn"
          onClick={() => setShowForm(true)}
        >
          + Add Category
        </button>
      </div>

      <div className="categories-toolbar">
        <h3>{showArchived ? 'Archived Categories' : 'Active Categories'}</h3>

        <button
          className="category-secondary-btn"
          onClick={() => setShowArchived(!showArchived)}
        >
          {showArchived ? 'View Active' : 'View Archived'}
        </button>
      </div>

      {showForm && (
        <form className="category-form" onSubmit={handleSubmit}>
          <h3>{editingId !== null ? 'Edit Category' : 'Create Category'}</h3>

          <div className="category-form-grid">
            <input
              type="text"
              placeholder="Category Name"
              value={categoryName}
              onChange={(e) => setCategoryName(e.target.value)}
              required
            />

            <input
              type="text"
              placeholder="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="category-form-actions">
            <button type="submit" className="category-primary-btn">
              {editingId !== null ? 'Save Changes' : 'Create Category'}
            </button>

            <button
              type="button"
              className="category-secondary-btn"
              onClick={closeForm}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="categories-table-wrapper">
        <table className="categories-table">
          <thead>
            <tr>
              <th>CATEGORY NAME</th>
              <th>DESCRIPTION</th>
              <th>STATUS</th>
              <th>ACTIONS</th>
            </tr>
          </thead>

          <tbody>
            {visibleCategories.length === 0 ? (
              <tr>
                <td colSpan="4" className="category-empty">
                  No categories found. Add your first category.
                </td>
              </tr>
            ) : (
              visibleCategories.map((category) => (
                <tr key={category.id}>
                  <td>{category.name}</td>
                  <td>{category.description || '—'}</td>
                  <td>
                    <span className={`category-status ${category.archived ? 'archived' : 'active'}`}>
                      {category.archived ? 'Archived' : 'Active'}
                    </span>
                  </td>
                  <td>
                    <div className="category-actions">
                      {!showArchived && (
                        <button onClick={() => handleEdit(category)}>
                          Edit
                        </button>
                      )}

                      <button onClick={() => toggleArchive(category.id)}>
                        {showArchived ? 'Restore' : 'Archive'}
                      </button>
                    </div>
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

export default Categories;
