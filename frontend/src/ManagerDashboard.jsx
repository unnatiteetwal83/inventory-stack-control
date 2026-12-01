
import { useEffect, useState } from 'react';
import { apiRequest } from './api';

function ManagerDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [recentMovements, setRecentMovements] = useState([]);
  const [lowStockItems, setLowStockItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const loadDashboard = async () => {
      setLoading(true);
      setError('');

      try {
        const [dashboardData, itemsData, alertsData] =
          await Promise.all([
            apiRequest('/dashboard'),
            apiRequest('/items?limit=100'),
            apiRequest('/alerts/low-stock'),
          ]);

        if (cancelled) return;

        setDashboard(dashboardData);

        const items = itemsData.items || [];
        const alerts = alertsData.alerts || [];

        setLowStockItems(
          alerts.map((item) => ({
            id: item.item_id,
            name: item.name,
            sku: item.sku,
            available: Number(item.total_stock || 0),
            reorderLevel: Number(item.reorder_level || 0),
            location: 'All locations',
          }))
        );

        // Load actual movement history for inventory items.
        const movementResults = await Promise.allSettled(
          items.map(async (item) => {
            const data = await apiRequest(
              `/items/${item.id}/movements`
            );

            return (data.movements || []).map((movement) => ({
              id: movement.id,
              item: item.name,
              sku: item.sku,
              type: movement.movement_type,
              quantity: Number(movement.quantity || 0),
              sourceLocationId:
                movement.source_location_id || movement.location_id,
              destinationLocationId:
                movement.destination_location_id,
              locationId: movement.location_id,
              dateValue: movement.created_at,
              date: movement.created_at
                ? new Date(movement.created_at).toLocaleString()
                : '—',
              actor: 'Recorded',
            }));
          })
        );

        if (cancelled) return;

        const allMovements = movementResults
          .filter((result) => result.status === 'fulfilled')
          .flatMap((result) => result.value)
          .sort(
            (a, b) =>
              new Date(b.dateValue).getTime() -
              new Date(a.dateValue).getTime()
          )
          .slice(0, 4);

        setRecentMovements(allMovements);
      } catch (err) {
        if (!cancelled) {
          console.error('Dashboard loading error:', err);
          setError(err.message || 'Unable to load dashboard data.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <section className="manager-analytics">
        <div className="panel-heading">
          <h2>Loading Manager Dashboard...</h2>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="manager-analytics">
        <div className="dashboard-panel">
          <h2>Unable to load dashboard</h2>
          <p>{error}</p>
          <p>Please check your backend server and try refreshing.</p>
        </div>
      </section>
    );
  }

  const summary = dashboard?.summary || {};

  const stats = [
    {
      title: 'Active Items',
      value: Number(summary.active_items || 0),
      note: 'Currently active inventory items',
      icon: '▤',
      color: 'blue',
    },
    {
      title: 'Low Stock Items',
      value: Number(summary.low_stock_items || 0),
      note: 'Items at or below reorder level',
      icon: '⚠',
      color: 'pink',
    },
    {
      title: 'Movements Today',
      value: Number(summary.movements_today || 0),
      note: 'Receipts, issues and transfers',
      icon: '⇄',
      color: 'purple',
    },
    {
      title: 'Items Moved This Week',
      value: Number(summary.items_moved_this_week || 0),
      note: 'Distinct inventory items moved',
      icon: '▥',
      color: 'mint',
    },
  ];

  const categories = (dashboard?.stock_by_category || []).map(
    (category) => ({
      name: category.category,
      quantity: Number(category.total_stock || 0),
    })
  );

  const maxCategoryStock = Math.max(
    1,
    ...categories.map((category) => category.quantity)
  );

  const locations = (dashboard?.stock_by_location || []).map(
    (location) => ({
      id: location.location_id,
      name: location.location,
      quantity: Number(location.total_stock || 0),
    })
  );

  const maxLocationStock = Math.max(
    1,
    ...locations.map((location) => location.quantity)
  );

  const weeklyMovements = (
    dashboard?.weekly_movements || []
  ).map((week) => ({
    week: week.week,
    receipts: Number(week.receipts || 0),
    issues: Number(week.issues || 0),
  }));

  const maxWeeklyMovement = Math.max(
    1,
    ...weeklyMovements.flatMap((week) => [
      week.receipts,
      week.issues,
    ])
  );

  const getLocationName = (locationId) => {
    const location = locations.find(
      (entry) => String(entry.id) === String(locationId)
    );

    return location?.name || 'Unknown Location';
  };

  const formatMovementType = (type) => {
    if (!type) return 'Other';

    return type.charAt(0).toUpperCase() +
      type.slice(1).toLowerCase();
  };

  return (
    <section className="manager-analytics">
      <div className="panel-heading">
        <div>
          <h2>Inventory Overview</h2>
          <p>Monitor your inventory performance and activity.</p>
        </div>
        <span className="live-status">MANAGER</span>
      </div>

      <div className="stats analytics-stats">
        {stats.map((stat) => (
          <div className={`stat-card ${stat.color}`} key={stat.title}>
            <div className="stat-top">
              <span className="stat-label">{stat.title}</span>
              <span className="stat-icon">{stat.icon}</span>
            </div>
            <h3>{stat.value}</h3>
            <p className="stat-note">{stat.note}</p>
          </div>
        ))}
      </div>

      <div className="manager-breakdown">
        <div className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h2>Stock by Category</h2>
              <p>Current quantity across categories</p>
            </div>
          </div>

          {categories.length === 0 ? (
            <p>No category stock data available.</p>
          ) : (
            categories.map((category) => (
              <div className="breakdown-item" key={category.name}>
                <div className="breakdown-label">
                  <span>{category.name}</span>
                  <strong>{category.quantity} units</strong>
                </div>
                <div className="breakdown-track">
                  <div
                    className="breakdown-fill category-fill"
                    style={{
                      width: `${
                        (category.quantity / maxCategoryStock) * 100
                      }%`,
                    }}
                  />
                </div>
              </div>
            ))
          )}
        </div>

        <div className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h2>Stock by Location</h2>
              <p>Inventory available at each location</p>
            </div>
          </div>

          {locations.length === 0 ? (
            <p>No location stock data available.</p>
          ) : (
            locations.map((location) => (
              <div className="breakdown-item" key={location.id}>
                <div className="breakdown-label">
                  <span>{location.name}</span>
                  <strong>{location.quantity} units</strong>
                </div>
                <div className="breakdown-track">
                  <div
                    className="breakdown-fill location-fill"
                    style={{
                      width: `${
                        (location.quantity / maxLocationStock) * 100
                      }%`,
                    }}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="dashboard-panel weekly-panel">
        <div className="panel-heading">
          <div>
            <h2>Weekly Stock Movements</h2>
            <p>Receipts vs issues over the last 8 weeks</p>
          </div>
          <span className="chart-tag">LAST 8 WEEKS</span>
        </div>

        <div className="weekly-chart">
          {weeklyMovements.length === 0 ? (
            <p>No weekly movement data available.</p>
          ) : (
            weeklyMovements.map((week) => (
              <div className="weekly-column" key={week.week}>
                <div className="weekly-bars">
                  <div
                    className="weekly-bar receipt-bar"
                    style={{
                      height: `${
                        (week.receipts / maxWeeklyMovement) * 100
                      }%`,
                    }}
                    title={`Receipts: ${week.receipts}`}
                  />
                  <div
                    className="weekly-bar issue-bar"
                    style={{
                      height: `${
                        (week.issues / maxWeeklyMovement) * 100
                      }%`,
                    }}
                    title={`Issues: ${week.issues}`}
                  />
                </div>
                <span>{week.week}</span>
              </div>
            ))
          )}
        </div>

        <div className="chart-legend">
          <span><i className="receipt-dot" /> Receipts</span>
          <span><i className="issue-dot" /> Issues</span>
        </div>
      </div>

      <div className="dashboard-panel recent-movements-panel">
        <div className="panel-heading">
          <div>
            <h2>Recent Stock Movements</h2>
            <p>Latest inventory transactions across locations.</p>
          </div>
          <span className="chart-tag">
            LATEST {recentMovements.length}
          </span>
        </div>

        <div className="recent-movements-list">
          {recentMovements.length === 0 ? (
            <p>No recent stock movements found.</p>
          ) : (
            recentMovements.map((movement) => (
              <div className="recent-movement-row" key={movement.id}>
                <div className="recent-movement-info">
                  <strong>{movement.item}</strong>
                  <span>{movement.sku}</span>
                </div>

                <span
                  className={`history-type ${
                    String(movement.type).toLowerCase()
                  }`}
                >
                  {formatMovementType(movement.type)}
                </span>

                <strong className="recent-movement-quantity">
                  {movement.quantity} units
                </strong>

                <div className="recent-movement-location">
                  <span>
                    {movement.type === 'transfer'
                      ? `${getLocationName(
                          movement.sourceLocationId
                        )} → ${getLocationName(
                          movement.destinationLocationId
                        )}`
                      : getLocationName(
                          movement.locationId ||
                          movement.sourceLocationId
                        )}
                  </span>
                  <small>{movement.date} · {movement.actor}</small>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="dashboard-panel low-stock-dashboard-panel">
        <div className="panel-heading">
          <div>
            <h2>Low Stock Summary</h2>
            <p>Items that need replenishment.</p>
          </div>
          <span className="chart-tag">
            {lowStockItems.length} ACTIVE ALERTS
          </span>
        </div>

        <div className="low-stock-dashboard-list">
          {lowStockItems.length === 0 ? (
            <p>No active low-stock alerts.</p>
          ) : (
            lowStockItems.map((item) => (
              <div
                className="low-stock-dashboard-row"
                key={item.id}
              >
                <div className="low-stock-dashboard-item">
                  <strong>{item.name}</strong>
                  <span>{item.sku}</span>
                </div>

                <div className="low-stock-dashboard-quantity">
                  <strong>{item.available}</strong>
                  <span>Available</span>
                </div>

                <div className="low-stock-dashboard-reorder">
                  <strong>{item.reorderLevel}</strong>
                  <span>Reorder Level</span>
                </div>

                <div className="low-stock-dashboard-location">
                  {item.location}
                </div>

                <span className="low-stock-dashboard-status">
                  Low Stock
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}

export default ManagerDashboard;
