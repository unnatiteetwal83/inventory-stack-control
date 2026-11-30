
import { useState } from 'react';
import './StockHistory.css';

function StockHistory() {
  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState('All');

  // Temporary sample data for UI preview.
  const [movements] = useState([
    {
      id: 1,
      item: 'Wireless Mouse',
      sku: 'ITEM001',
      type: 'Receipt',
      quantity: 50,
      source: 'Main Warehouse',
      destination: '—',
      date: '2026-11-29 10:30 AM',
      actor: 'Admin',
    },
    {
      id: 2,
      item: 'USB Keyboard',
      sku: 'ITEM002',
      type: 'Issue',
      quantity: 5,
      source: 'Main Warehouse',
      destination: '—',
      date: '2026-11-29 11:15 AM',
      actor: 'Staff',
    },
    {
      id: 3,
      item: 'Wireless Mouse',
      sku: 'ITEM001',
      type: 'Transfer',
      quantity: 10,
      source: 'Main Warehouse',
      destination: 'Branch Store',
      date: '2026-11-29 12:00 PM',
      actor: 'Admin',
    },
    {
      id: 4,
      item: 'USB Keyboard',
      sku: 'ITEM002',
      type: 'Adjustment',
      quantity: 2,
      source: 'Branch Store',
      destination: '—',
      date: '2026-11-29 01:20 PM',
      actor: 'Admin',
    },
  ]);

  const filteredMovements = movements.filter((movement) => {
    const matchesSearch =
      movement.item.toLowerCase().includes(search.toLowerCase()) ||
      movement.sku.toLowerCase().includes(search.toLowerCase());

    const matchesType =
      selectedType === 'All' || movement.type === selectedType;

    return matchesSearch && matchesType;
  });

  return (
    <div className="stock-history-page">
      <div className="stock-history-page-header">
        <div>
          <h2>Stock History</h2>
          <p>Track and review all inventory transactions.</p>
        </div>
        <span className="history-total">
          {filteredMovements.length} Records
        </span>
      </div>

      <div className="history-summary">
        <div className="history-stat">
          <span>Total Movements</span>
          <h3>{movements.length}</h3>
        </div>

        <div className="history-stat">
          <span>Receipts</span>
          <h3>{movements.filter((m) => m.type === 'Receipt').length}</h3>
        </div>

        <div className="history-stat">
          <span>Issues</span>
          <h3>{movements.filter((m) => m.type === 'Issue').length}</h3>
        </div>

        <div className="history-stat">
          <span>Transfers</span>
          <h3>{movements.filter((m) => m.type === 'Transfer').length}</h3>
        </div>
      </div>

      <div className="history-content">
        <div className="history-toolbar">
          <input
            type="text"
            placeholder="Search by item name or SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
          >
            <option value="All">All Movements</option>
            <option value="Receipt">Receipt</option>
            <option value="Issue">Issue</option>
            <option value="Transfer">Transfer</option>
            <option value="Adjustment">Adjustment</option>
          </select>
        </div>

        <div className="history-table-wrapper">
          <table className="history-table">
            <thead>
              <tr>
                <th>ITEM DETAILS</th>
                <th>TYPE</th>
                <th>QUANTITY</th>
                <th>LOCATION</th>
                <th>DATE & TIME</th>
                <th>RECORDED BY</th>
              </tr>
            </thead>

            <tbody>
              {filteredMovements.length === 0 ? (
                <tr>
                  <td colSpan="6" className="history-empty">
                    No stock movements found.
                  </td>
                </tr>
              ) : (
                filteredMovements.map((movement) => (
                  <tr key={movement.id}>
                    <td>
                      <div className="history-item-name">{movement.item}</div>
                      <div className="history-item-sku">{movement.sku}</div>
                    </td>

                    <td>
                      <span className={`history-type ${movement.type.toLowerCase()}`}>
                        {movement.type}
                      </span>
                    </td>

                    <td>{movement.quantity}</td>

                    <td>
                      {movement.type === 'Transfer' ? (
                        <div className="history-location">
                          <span>{movement.source}</span>
                          <span>→ {movement.destination}</span>
                        </div>
                      ) : (
                        movement.source
                      )}
                    </td>

                    <td>{movement.date}</td>
                    <td>{movement.actor}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default StockHistory;
