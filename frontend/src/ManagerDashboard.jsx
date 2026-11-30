
function ManagerDashboard() {
  const managerFeatures = [
    {
      title: 'Manage Items',
      description: 'Create, edit, archive and restore inventory items.',
      icon: '▤',
    },
    {
      title: 'Manage Categories',
      description: 'Organize inventory into categories.',
      icon: '▦',
    },
    {
      title: 'Manage Locations',
      description: 'Create locations and assign warehouse staff.',
      icon: '⌖',
    },
    {
      title: 'Stock Adjustments',
      description: 'Record stock adjustments with a reason.',
      icon: '⇄',
    },
    {
      title: 'Stock Reports',
      description: 'Review inventory activity and stock levels.',
      icon: '▥',
    },
  ];

  return (
    <section className="dashboard-panel role-workspace">
      <div className="panel-heading">
        <div>
          <h2>Manager Workspace</h2>
          <p>Manage your inventory operations and team.</p>
        </div>
        <span className="live-status">MANAGER</span>
      </div>

      <div className="stats">
        {managerFeatures.map((feature) => (
          <div className="stat-card pink" key={feature.title}>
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

export default ManagerDashboard;
