
import { useState } from 'react';
import './Locations.css';

function Locations() {
  const [locations, setLocations] = useState([]);
  // Temporary staff list (backend integration later)
const [staffMembers] = useState([
  { id: 1, name: 'Staff Member 1' },
  { id: 2, name: 'Staff Member 2' },
  { id: 3, name: 'Staff Member 3' },
]);

// Stores staff assignments location-wise
const [assignments, setAssignments] = useState({});
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showArchived, setShowArchived] = useState(false);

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

  const handleSubmit = (e) => {
    e.preventDefault();

    const name = form.name.trim();
    const code = form.code.trim();

    if (!name || !code) return;

    const duplicate = locations.some(
      (location) =>
        (location.name.toLowerCase() === name.toLowerCase() ||
          location.code.toLowerCase() === code.toLowerCase()) &&
        location.id !== editingId
    );

    if (duplicate) {
      alert('Location name or code already exists.');
      return;
    }

    if (editingId !== null) {
      setLocations((prev) =>
        prev.map((location) =>
          location.id === editingId
            ? { ...location, ...form, name, code }
            : location
        )
      );
    } else {
      setLocations((prev) => [
        ...prev,
        {
          ...form,
          id: Date.now(),
          name,
          code,
          archived: false,
        },
      ]);
    }

    closeForm();
  };

  const handleEdit = (location) => {
    setForm({
      name: location.name,
      code: location.code,
      address: location.address,
      description: location.description,
    });

    setEditingId(location.id);
    setShowForm(true);
  };

  const toggleArchive = (id) => {
    setLocations((prev) =>
      prev.map((location) =>
        location.id === id
          ? { ...location, archived: !location.archived }
          : location
      )
    );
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
          onClick={() => setShowForm(true)}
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
            <button type="submit" className="location-primary-btn">
              {editingId !== null ? 'Save Changes' : 'Create Location'}
            </button>

            <button
              type="button"
              className="location-secondary-btn"
              onClick={closeForm}
            >
              Cancel
            </button>
          </div>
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
                  <td>{location.code}</td>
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
      <label key={staff.id} className="staff-assignment-option">
        <input
          type="checkbox"
          checked={(assignments[location.id] || []).includes(staff.id)}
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
