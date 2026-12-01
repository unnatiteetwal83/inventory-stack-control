
import { useEffect, useState } from 'react';
import { apiRequest } from './api';

function StaffDashboard({ onNavigate }) {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError('');

        const data = await apiRequest('/staff/dashboard');
        setDashboard(data);
      } catch (err) {
        setError(err.message || 'Failed to load staff dashboard');
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const staffFeatures = [
    {
      title: 'Receive Stock',
      description: 'Record incoming stock at your assigned locations.',
      icon: '↓',
      page: 'Stock Management',
    },
    {
      title: 'Issue Stock',
      description: 'Record stock issued from your assigned locations.',
      icon: '↑',
      page: 'Stock Management',
    },
    {
      title: 'Transfer Stock',
      description: 'Move stock between permitted locations.',
      icon: '⇄',
      page: 'Stock Management',
    },
    {
      title: 'Stock History',
      description: 'View your inventory movement history.',
      icon: '◷',
      page: 'Stock History',
    },
  ];

  const summary = dashboard?.summary;

  const stats = [
    {
      title: 'Assigned Locations',
      value: summary?.assigned_locations ?? 0,
      icon: '⌖',
    },
    {
      title: 'Tracked Items',
      value: summary?.tracked_items ?? 0,
      icon: '▣',
    },
    {
      title: 'Low Stock Items',
      value: summary?.low_stock_items ?? 0,
      icon: '⚠',
    },
    {
      title: 'Total Stock',
      value: summary?.total_stock ?? 0,
      icon: '▤',
    },
    {
      title: "Today's Movements",
      value: summary?.movements_today ?? 0,
      icon: '↕',
    },
  ];

  const recentMovements = dashboard?.recent_movements ?? [];
  const assignedLocations = dashboard?.locations ?? [];

  const formatDate = (date) => {
    if (!date) return 'N/A';

    return new Date(date).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  };

  return (
    <section className="dashboard-panel role-workspace">
      <div className="panel-heading">
        <div>
          <h2>Warehouse Staff Workspace</h2>
          <p>Manage daily stock operations at your assigned locations.</p>
        </div>
        <span className="live-status">WAREHOUSE STAFF</span>
      </div>

      {loading && <p>Loading your dashboard data...</p>}

      {error && (
        <p role="alert" style={{ color: '#dc2626' }}>
          {error}
        </p>
      )}

      {!loading && !error && dashboard && (
        <>
          <h3>My Dashboard Overview</h3>

          <div className="stats">
            {stats.map((stat) => (
              <div className="stat-card purple" key={stat.title}>
                <div className="stat-top">
                  <span className="stat-icon">{stat.icon}</span>
                </div>
                <h3>{stat.value}</h3>
                <p className="stat-note">{stat.title}</p>
              </div>
            ))}
          </div>

          <div className="staff-dashboard-section">
            <h3>My Assigned Locations</h3>

            {assignedLocations.length > 0 ? (
              <div className="stats">
                {assignedLocations.map((location) => (
                  <div className="stat-card purple" key={location.id}>
                    <h3>{location.name}</h3>
                    <p className="stat-note">Assigned Location</p>
                  </div>
                ))}
              </div>
            ) : (
              <p>No locations assigned yet.</p>
            )}
          </div>

          <div className="staff-dashboard-section">
            <h3>Recent Stock Movements</h3>

            {recentMovements.length > 0 ? (
              <div className="staff-movements-list">
                {recentMovements.map((movement) => (
                  <div
                    className="staff-movement-item"
                    key={movement.id}
                  >
                    <div>
                      <strong>{movement.item_name || 'Inventory Item'}</strong>
                      <p>
                        {movement.movement_type?.toUpperCase()} —{' '}
                        {movement.location_name || 'Location'}
                      </p>
                      <small>{formatDate(movement.created_at)}</small>
                    </div>

                    <strong>Qty: {movement.quantity}</strong>
                  </div>
                ))}
              </div>
            ) : (
              <p>No recent stock movements found.</p>
            )}
          </div>
        </>
      )}

      <div className="staff-dashboard-section">
        <h3>Stock Operations</h3>

        <div className="stats">
          {staffFeatures.map((feature) => (
            <button
              type="button"
              className="stat-card purple staff-feature-button"
              key={feature.title}
              onClick={() => onNavigate(feature.page)}
            >
              <div className="stat-top">
                <span className="stat-icon">{feature.icon}</span>
              </div>
              <h3>{feature.title}</h3>
              <p className="stat-note">{feature.description}</p>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export default StaffDashboard;
