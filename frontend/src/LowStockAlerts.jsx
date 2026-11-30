import { useState } from 'react';
import './LowStockAlerts.css';

function LowStockAlerts({ onDismiss }) {
  const [alerts, setAlerts] = useState([
    {
      id: 1,
      name: 'Wireless Mouse',
      sku: 'ITEM001',
      category: 'Electronics',
      available: 5,
      reorderLevel: 15,
      location: 'Main Warehouse',
    },
    {
      id: 2,
      name: 'USB Keyboard',
      sku: 'ITEM002',
      category: 'Accessories',
      available: 8,
      reorderLevel: 20,
      location: 'Branch Store',
    },
    {
      id: 3,
      name: 'Monitor',
      sku: 'ITEM003',
      category: 'Electronics',
      available: 2,
      reorderLevel: 10,
      location: 'Main Warehouse',
    },
  ]);

  return (
    <div className="low-stock-page">
      <div className="low-stock-header">
        <div>
          <h2>Low Stock Alerts</h2>
          <p>Monitor items that need replenishment.</p>
        </div>

        <span className="low-stock-count">
          {alerts.length} Active Alerts
        </span>
      </div>

      <div className="low-stock-summary">
        <div className="low-stock-stat">
          <span>Active Alerts</span>
          <h3>{alerts.length}</h3>
        </div>

        <div className="low-stock-stat">
          <span>Critical Items</span>
          <h3>{alerts.filter((item) => item.available <= item.reorderLevel / 2).length}</h3>
        </div>

        <div className="low-stock-stat">
          <span>Items to Reorder</span>
          <h3>{alerts.length}</h3>
        </div>
      </div>

      <div className="low-stock-table-wrapper">
        <table className="low-stock-table">
          <thead>
            <tr>
              <th>ITEM</th>
              <th>CATEGORY</th>
              <th>LOCATION</th>
              <th>AVAILABLE</th>
              <th>REORDER LEVEL</th>
              <th>STATUS</th>
            </tr>
          </thead>

          <tbody>
            {alerts.map((item) => (
              <tr key={item.id}>
                <td>
                  <strong>{item.name}</strong>
                  <small>{item.sku}</small>
                </td>

                <td>{item.category}</td>
                <td>{item.location}</td>
                <td>{item.available}</td>
                <td>{item.reorderLevel}</td>

                <td>
                 <div className="low-stock-actions">
  <span className="low-stock-status">
    Low Stock
  </span>

  <button
    type="button"
    className="dismiss-alert-btn"
    onClick={() => {
  setAlerts((prev) =>
    prev.filter((alert) => alert.id !== item.id)
  );

  onDismiss?.();
}}
  >
    Dismiss
  </button>
</div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default LowStockAlerts;