
function ManagerDashboard() {
  const stats = [
    {
      title: 'Active Items',
      value: '128',
      note: 'Currently active inventory items',
      icon: '▤',
      color: 'blue',
    },
    {
      title: 'Low Stock Items',
      value: '3',
      note: 'Items at or below reorder level',
      icon: '⚠',
      color: 'pink',
    },
    {
      title: 'Movements Today',
      value: '24',
      note: 'Receipts, issues and transfers',
      icon: '⇄',
      color: 'purple',
    },
    {
      title: 'Items Moved This Week',
      value: '36',
      note: 'Distinct inventory items moved',
      icon: '▥',
      color: 'mint',
    },
  ];

  const categories = [
    { name: 'Electronics', quantity: 420, percentage: 84 },
    { name: 'Accessories', quantity: 310, percentage: 62 },
    { name: 'Furniture', quantity: 225, percentage: 45 },
    { name: 'Stationery', quantity: 150, percentage: 30 },
  ];

  const locations = [
    { name: 'Main Warehouse', quantity: 580, percentage: 90 },
    { name: 'North Branch', quantity: 340, percentage: 60 },
    { name: 'South Branch', quantity: 185, percentage: 35 },
  ];

  const weeklyMovements = [
    { week: 'Week 1', receipts: 35, issues: 20 },
    { week: 'Week 2', receipts: 48, issues: 30 },
    { week: 'Week 3', receipts: 40, issues: 25 },
    { week: 'Week 4', receipts: 60, issues: 38 },
    { week: 'Week 5', receipts: 52, issues: 32 },
    { week: 'Week 6', receipts: 70, issues: 45 },
    { week: 'Week 7', receipts: 58, issues: 40 },
    { week: 'Week 8', receipts: 75, issues: 50 },
  ];
const recentMovements = [
  {
    id: 1,
    item: 'Wireless Mouse',
    sku: 'ITEM001',
    type: 'Receipt',
    quantity: 50,
    location: 'Main Warehouse',
    date: 'Nov 29, 10:30 AM',
    actor: 'Admin',
  },
  {
    id: 2,
    item: 'USB Keyboard',
    sku: 'ITEM002',
    type: 'Issue',
    quantity: 5,
    location: 'Main Warehouse',
    date: 'Nov 29, 11:15 AM',
    actor: 'Staff',
  },
  {
    id: 3,
    item: 'Wireless Mouse',
    sku: 'ITEM001',
    type: 'Transfer',
    quantity: 10,
    location: 'Main Warehouse → Branch Store',
    date: 'Nov 29, 12:00 PM',
    actor: 'Admin',
  },
  {
    id: 4,
    item: 'USB Keyboard',
    sku: 'ITEM002',
    type: 'Adjustment',
    quantity: 2,
    location: 'Branch Store',
    date: 'Nov 29, 01:20 PM',
    actor: 'Admin',
  },
];
const lowStockItems = [
  {
    id: 1,
    name: 'Wireless Mouse',
    sku: 'ITEM001',
    available: 5,
    reorderLevel: 15,
    location: 'Main Warehouse',
  },
  {
    id: 2,
    name: 'USB Keyboard',
    sku: 'ITEM002',
    available: 8,
    reorderLevel: 20,
    location: 'Branch Store',
  },
  {
    id: 3,
    name: 'Monitor',
    sku: 'ITEM003',
    available: 2,
    reorderLevel: 10,
    location: 'Main Warehouse',
  },
];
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
            <span className="chart-tag">DEMO DATA</span>
          </div>

          {categories.map((category) => (
            <div className="breakdown-item" key={category.name}>
              <div className="breakdown-label">
                <span>{category.name}</span>
                <strong>{category.quantity} units</strong>
              </div>
              <div className="breakdown-track">
                <div
                  className="breakdown-fill category-fill"
                  style={{ width: `${category.percentage}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h2>Stock by Location</h2>
              <p>Inventory available at each location</p>
            </div>
            <span className="chart-tag">DEMO DATA</span>
          </div>

          {locations.map((location) => (
            <div className="breakdown-item" key={location.name}>
              <div className="breakdown-label">
                <span>{location.name}</span>
                <strong>{location.quantity} units</strong>
              </div>
              <div className="breakdown-track">
                <div
                  className="breakdown-fill location-fill"
                  style={{ width: `${location.percentage}%` }}
                />
              </div>
            </div>
          ))}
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
          {weeklyMovements.map((week) => (
            <div className="weekly-column" key={week.week}>
              <div className="weekly-bars">
                <div
                  className="weekly-bar receipt-bar"
                  style={{ height: `${week.receipts}%` }}
                  title={`Receipts: ${week.receipts}`}
                />
                <div
                  className="weekly-bar issue-bar"
                  style={{ height: `${week.issues}%` }}
                  title={`Issues: ${week.issues}`}
                />
              </div>
              <span>{week.week}</span>
            </div>
          ))}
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
    <span className="chart-tag">LATEST 4</span>
  </div>

  <div className="recent-movements-list">
    {recentMovements.map((movement) => (
      <div className="recent-movement-row" key={movement.id}>
        <div className="recent-movement-info">
          <strong>{movement.item}</strong>
          <span>{movement.sku}</span>
        </div>

        <span className={`history-type ${movement.type.toLowerCase()}`}>
          {movement.type}
        </span>

        <strong className="recent-movement-quantity">
          {movement.quantity} units
        </strong>

        <div className="recent-movement-location">
          <span>{movement.location}</span>
          <small>{movement.date} · {movement.actor}</small>
        </div>
      </div>
    ))}
  </div>
</div>
<div className="dashboard-panel low-stock-dashboard-panel">
  <div className="panel-heading">
    <div>
      <h2>Low Stock Summary</h2>
      <p>Items that need replenishment.</p>
    </div>
    <span className="chart-tag">3 ACTIVE ALERTS</span>
  </div>

  <div className="low-stock-dashboard-list">
    {lowStockItems.map((item) => (
      <div className="low-stock-dashboard-row" key={item.id}>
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
    ))}
  </div>
</div>
      <p className="analytics-disclaimer">
        * Dashboard figures are sample data. Live inventory analytics will be
        connected to the backend.
      </p>
    </section>
  );
}

export default ManagerDashboard;
