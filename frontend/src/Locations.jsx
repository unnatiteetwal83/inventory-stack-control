
import { useState } from 'react';
import './Locations.css';
import { apiRequest } from './api';

function Locations({ locations, setLocations }) {
  // Temporary staff list (backend integration pending)
  const [staffMembers] = useState([
    { id: 1, name: 'Staff Member 1' },
    { id: 2, name: 'Staff Member 2' },
    { id: 3, name: 'Staff Member 3' },
  ]);

  const [assignments, setAssignments] = useState({});
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showArchived, setShowArchived] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const emptyForm = {
    name: '',
    code: '',
    address: '',
    description: '',
  };

  const [form, setForm] = useState(emptyForm);

  const visibleLocations = locations.filter((location) =>
    showArchived ? location.archived : !location.archived
  );

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  // CREATE LOCATION USING BACKEND
  const handleSubmit = async (e) => {
    e.preventDefault();

    const name = form.name.trim();
    const code = form.code.trim();
    const address = form.address.trim();

    if (!name || !code) {
      alert('Location name and code are required.');
      return;
    }

    const duplicate = locations.some(
      (location) =>
        (
          location.name?.toLowerCase() === name.toLowerCase() ||
          location.code?.toLowerCase() === code.toLowerCase()
        ) &&
        location.id !== editingId
    );

    if (duplicate) {
      alert('Location name or code already exists.');
      return;
    }

    // Current backend does not support editing locations.
    if (editingId !== null) {
      alert('Location editing is not yet supported by the backend.');
      return;
    }

    try {
      setIsSaving(true);

      const data = await apiRequest('/locations', {
        method: 'POST',
        body: JSON.stringify({
          name,
          address,
        }),
      });

      if (!data.location?.id) {
        throw new Error('Location was saved but its ID was not returned.');
      }

      // Use the real UUID returned by PostgreSQL.
      const newLocation = {
        ...data.location,
        code,
        description: form.description.trim(),
        archived: false,
      };

      setLocations((prev) => [...prev, newLocation]);

      alert('Location created successfully!');
      closeForm();
    } catch (error) {
      console.error('Create location error:', error);
      alert(error.message || 'Failed to create location.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleEdit = () => {
    alert('Location editing is not yet supported by the backend.');
  };

  const toggleArchive = () => {
    alert('Location archive and restore are not yet supported by the backend.');
  };

  const toggleStaffAssignment = (locationId, staffId) => {
    setAssignments((prev) => {
      const currentStaff = prev[locationId] || [];

      const updatedStaff = currentStaff.includes(staffId)
        ? currentStaff.filter((id) => id !== staffId)
        : [...currentStaff, staffId];

      return {
        ...prev,
        [locationId]: updatedStaff,
      };
    });
  };

  return (
    <div className="locations-page">
      <div className="locations-header">
        <div>
          <h2>Location Management</h2>
          <p>Create and manage your inventory storage locations.</p>
        </div>

        <button
          className="location-primary-btn"
          onClick={() => {
            setEditingId(null);
            setForm(emptyForm);
            setShowForm(true);
          }}
        >
          + Add Location
        </button>
      </div>

      <div className="locations-toolbar">
        <h3>{showArchived ? 'Archived Locations' : 'Active Locations'}</h3>

        <button
          className="location-secondary-btn"
          onClick={() => setShowArchived(!showArchived)}
        >
          {showArchived ? 'View Active' : 'View Archived'}
        </button>
      </div>

      {showForm && (
        <form className="location-form" onSubmit={handleSubmit}>
          <h3>{editingId !== null ? 'Edit Location' : 'Create Location'}</h3>

          <div className="location-form-grid">
            <input
              name="name"
              placeholder="Location Name"
              value={form.name}
              onChange={handleChange}
              required
            />

            <input
              name="code"
              placeholder="Location Code"
              value={form.code}
              onChange={handleChange}
              required
            />

            <input
              name="address"
              placeholder="Address"
              value={form.address}
              onChange={handleChange}
            />

            <input
              name="description"
              placeholder="Description"
              value={form.description}
              onChange={handleChange}
            />
          </div>

          <div className="location-form-actions">
            <button
              type="submit"
              className="location-primary-btn"
              disabled={isSaving}
            >
              {isSaving
                ? 'Saving...'
                : editingId !== null
                  ? 'Save Changes'
                  : 'Create Location'}
            </button>

            <button
              type="button"
              className="location-secondary-btn"
              onClick={closeForm}
              disabled={isSaving}
            >
              Cancel
            </button>
          </div>

          <small>
            Note: Only location name and address are currently stored in the database.
          </small>
        </form>
      )}

      <div className="locations-table-wrapper">
        <table className="locations-table">
          <thead>
            <tr>
              <th>LOCATION NAME</th>
              <th>CODE</th>
              <th>ADDRESS</th>
              <th>STATUS</th>
              <th>ASSIGNED STAFF</th>
              <th>ACTIONS</th>
            </tr>
          </thead>

          <tbody>
            {visibleLocations.length === 0 ? (
              <tr>
                <td colSpan="6" className="location-empty">
                  No locations found. Add your first location.
                </td>
              </tr>
            ) : (
              visibleLocations.map((location) => (
                <tr key={location.id}>
                  <td>{location.name}</td>
                  <td>{location.code || '—'}</td>
                  <td>{location.address || '—'}</td>

                  <td>
                    <span
                      className={`location-status ${
                        location.archived ? 'archived' : 'active'
                      }`}
                    >
                      {location.archived ? 'Archived' : 'Active'}
                    </span>
                  </td>

                  <td>
                    <div className="location-staff-assignments">
                      {staffMembers.map((staff) => (
                        <label
                          key={staff.id}
                          className="staff-assignment-option"
                        >
                          <input
                            type="checkbox"
                            checked={(assignments[location.id] || []).includes(
                              staff.id
                            )}
                            onChange={() =>
                              toggleStaffAssignment(location.id, staff.id)
                            }
                            disabled={location.archived}
                          />
                          {staff.name}
                        </label>
                      ))}
                    </div>

                    <small>
                      {(assignments[location.id] || []).length} staff assigned
                    </small>
                  </td>

                  <td>
                    <div className="location-actions">
                      {!showArchived && (
                        <button onClick={() => handleEdit(location)}>
                          Edit
                        </button>
                      )}

                      <button onClick={() => toggleArchive(location.id)}>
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

export default Locations;
