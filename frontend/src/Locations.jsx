
import { useState, useEffect } from 'react';
import './Locations.css';
import { apiRequest } from './api';

function Locations({ locations, setLocations, userRole }) {
  const isManager = userRole === 'Manager';

  const [staffMembers, setStaffMembers] = useState([]);
  const [assignments, setAssignments] = useState({});
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showArchived, setShowArchived] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingStaff, setIsLoadingStaff] = useState(false);
  const [savingAssignments, setSavingAssignments] = useState({});

  const emptyForm = {
    name: '',
    code: '',
    address: '',
    description: '',
  };

  const [form, setForm] = useState(emptyForm);

  // Fetch real staff and location assignments from backend
  useEffect(() => {
    if (!isManager) return;

    let isActive = true;

    const fetchStaffAndAssignments = async () => {
      try {
        setIsLoadingStaff(true);

        const staffData = await apiRequest('/users/staff');

        if (!isActive) return;

        setStaffMembers(staffData.staff || []);

        const assignmentResults = await Promise.all(
          locations.map(async (location) => {
            try {
              const data = await apiRequest(
                `/locations/${location.id}/staff`
              );

              return {
                locationId: location.id,
                staffIds: (data.staff || []).map((staff) => staff.id),
              };
            } catch (error) {
              console.error(
                `Failed to fetch staff for location ${location.id}:`,
                error
              );

              return {
                locationId: location.id,
                staffIds: [],
              };
            }
          })
        );

        if (!isActive) return;

        const updatedAssignments = {};

        assignmentResults.forEach(({ locationId, staffIds }) => {
          updatedAssignments[locationId] = staffIds;
        });

        setAssignments(updatedAssignments);
      } catch (error) {
        console.error('Fetch staff and assignments error:', error);
        if (isActive) {
          alert(error.message || 'Failed to fetch staff members.');
        }
      } finally {
        if (isActive) {
          setIsLoadingStaff(false);
        }
      }
    };

    fetchStaffAndAssignments();

    return () => {
      isActive = false;
    };
  }, [isManager, locations]);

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

    if (!isManager) return;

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
    if (!isManager) return;

    alert('Location editing is not yet supported by the backend.');
  };

  const toggleArchive = () => {
    if (!isManager) return;

    alert('Location archive and restore are not supported by the backend.');
  };

  // ASSIGN / UNASSIGN STAFF USING BACKEND
  const toggleStaffAssignment = async (locationId, staffId, isChecked) => {
    if (!isManager) return;

    const assignmentKey = `${locationId}-${staffId}`;

    try {
      setSavingAssignments((prev) => ({
        ...prev,
        [assignmentKey]: true,
      }));

      if (isChecked) {
        await apiRequest('/users/assign-location', {
          method: 'POST',
          body: JSON.stringify({
            user_id: staffId,
            location_id: locationId,
          }),
        });
      } else {
        await apiRequest('/users/assign-location', {
          method: 'DELETE',
          body: JSON.stringify({
            user_id: staffId,
            location_id: locationId,
          }),
        });
      }

      setAssignments((prev) => {
        const currentStaff = prev[locationId] || [];

        const updatedStaff = isChecked
          ? [...new Set([...currentStaff, staffId])]
          : currentStaff.filter((id) => id !== staffId);

        return {
          ...prev,
          [locationId]: updatedStaff,
        };
      });
    } catch (error) {
      console.error('Staff assignment error:', error);
      alert(error.message || 'Failed to update staff assignment.');
    } finally {
      setSavingAssignments((prev) => ({
        ...prev,
        [assignmentKey]: false,
      }));
    }
  };

  return (
    <div className="locations-page">
      <div className="locations-header">
        <div>
          <h2>Location Management</h2>
          <p>Create and manage your inventory storage locations.</p>
        </div>

        {isManager && (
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
        )}
      </div>

      <div className="locations-toolbar">
        <h3>{showArchived ? 'Archived Locations' : 'Active Locations'}</h3>

        {isManager && (
          <button
            className="location-secondary-btn"
            onClick={() => setShowArchived(!showArchived)}
          >
            {showArchived ? 'View Active' : 'View Archived'}
          </button>
        )}
      </div>

      {isManager && showForm && (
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
            Note: Only location name and address are currently stored in the
            database.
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
                  No locations found.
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
                    {isManager ? (
                      <>
                        <div className="location-staff-assignments">
                          {isLoadingStaff ? (
                            <span>Loading staff...</span>
                          ) : staffMembers.length === 0 ? (
                            <span>No staff members found.</span>
                          ) : (
                            staffMembers.map((staff) => {
                              const assignmentKey =
                                `${location.id}-${staff.id}`;

                              return (
                                <label
                                  key={staff.id}
                                  className="staff-assignment-option"
                                >
                                  <input
                                    type="checkbox"
                                    checked={(
                                      assignments[location.id] || []
                                    ).includes(staff.id)}
                                    onChange={(e) =>
                                      toggleStaffAssignment(
                                        location.id,
                                        staff.id,
                                        e.target.checked
                                      )
                                    }
                                    disabled={
                                      location.archived ||
                                      savingAssignments[assignmentKey] ||
                                      isLoadingStaff
                                    }
                                  />

                                  {staff.name}

                                  {savingAssignments[assignmentKey] && (
                                    <small> Saving...</small>
                                  )}
                                </label>
                              );
                            })
                          )}
                        </div>

                        <small>
                          {(assignments[location.id] || []).length} staff
                          assigned
                        </small>
                      </>
                    ) : (
                      <span>Manager-managed</span>
                    )}
                  </td>

                  <td>
                    {isManager && (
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
                    )}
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
