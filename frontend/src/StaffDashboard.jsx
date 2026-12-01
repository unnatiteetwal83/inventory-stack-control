

function StaffDashboard({ onNavigate }) {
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

  return (
    <section className="dashboard-panel role-workspace">
      <div className="panel-heading">
        <div>
          <h2>Warehouse Staff Workspace</h2>
          <p>Manage daily stock operations at your assigned locations.</p>
        </div>
        <span className="live-status">WAREHOUSE STAFF</span>
      </div>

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
    </section>
  );
}

export default StaffDashboard;
