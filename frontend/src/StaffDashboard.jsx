
function StaffDashboard() {
  const staffFeatures = [
    {
      title: 'Receive Stock',
      description: 'Record incoming stock at your assigned locations.',
      icon: '↓',
    },
    {
      title: 'Issue Stock',
      description: 'Record stock issued from your assigned locations.',
      icon: '↑',
    },
    {
      title: 'Transfer Stock',
      description: 'Move stock between permitted locations.',
      icon: '⇄',
    },
    {
      title: 'Stock History',
      description: 'View your inventory movement history.',
      icon: '◷',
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
          <div className="stat-card purple" key={feature.title}>
            <div className="stat-top">
              <span className="stat-icon">{feature.icon}</span>
            </div>
            <h3>{feature.title}</h3>
            <p className="stat-note">{feature.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export default StaffDashboard;
