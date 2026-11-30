
import { useState } from 'react';
import './StockManagement.css';

function StockManagement() {
  const [activeTab, setActiveTab] = useState('Receipt');
  const [movements, setMovements] = useState([]);

  const [form, setForm] = useState({
    item: '',
    quantity: '',
    location: '',
    destination: '',
    reason: '',
    notes: '',
  });

  const tabs = ['Receipt', 'Issue', 'Transfer', 'Adjustment'];

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!form.item.trim() || Number(form.quantity) <= 0 || !form.location.trim()) {
      alert('Please enter valid item, quantity and location.');
      return;
    }

    if (activeTab === 'Transfer' && !form.destination.trim()) {
      alert('Please enter destination location.');
      return;
    }

    if (activeTab === 'Adjustment' && !form.reason.trim()) {
      alert('Please enter an adjustment reason.');
      return;
    }

    const newMovement = {
      id: Date.now(),
      item: form.item.trim(),
      type: activeTab,
      quantity: Number(form.quantity),
      location: form.location.trim(),
      destination: form.destination.trim(),
      reason: form.reason.trim(),
      date: new Date().toLocaleString(),
    };

    setMovements((prev) => [newMovement, ...prev]);

    setForm({
      item: '',
      quantity: '',
      location: '',
      destination: '',
      reason: '',
      notes: '',
    });

    alert(`${activeTab} recorded successfully!`);
  };

  return (
    <div className="stock-management-page">
      <div className="stock-management-header">
        <div>
          <h2>Stock Management</h2>
          <p>Record and manage inventory stock movements.</p>
        </div>
      </div>

      <div className="stock-tabs">
        {tabs.map((tab) => (
          <button
            key={tab}
            className={activeTab === tab ? 'stock-tab active' : 'stock-tab'}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="stock-form-card">
        <h3>{activeTab} Stock</h3>
        <p className="stock-form-description">
          Enter the details below to record a stock {activeTab.toLowerCase()}.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="stock-form-grid">
            <div className="stock-field">
              <label>Item Name / SKU</label>
              <input
                name="item"
                value={form.item}
                onChange={handleChange}
                placeholder="Enter item name or SKU"
                required
              />
            </div>

            <div className="stock-field">
              <label>Quantity</label>
              <input
                type="number"
                name="quantity"
                min="0.01"
                step="0.01"
                value={form.quantity}
                onChange={handleChange}
                placeholder="Enter quantity"
                required
              />
            </div>

            <div className="stock-field">
              <label>
                {activeTab === 'Transfer' ? 'Source Location' : 'Location'}
              </label>
              <input
                name="location"
                value={form.location}
                onChange={handleChange}
                placeholder="Enter location"
                required
              />
            </div>

            {activeTab === 'Transfer' && (
              <div className="stock-field">
                <label>Destination Location</label>
                <input
                  name="destination"
                  value={form.destination}
                  onChange={handleChange}
                  placeholder="Enter destination"
                  required
                />
              </div>
            )}

            {activeTab === 'Adjustment' && (
              <div className="stock-field">
                <label>Adjustment Reason</label>
                <input
                  name="reason"
                  value={form.reason}
                  onChange={handleChange}
                  placeholder="Why is stock being adjusted?"
                  required
                />
              </div>
            )}

            <div className="stock-field full-width">
              <label>Notes (Optional)</label>
              <textarea
                name="notes"
                value={form.notes}
                onChange={handleChange}
                placeholder="Add additional details..."
                rows="3"
              />
            </div>
          </div>

          <button type="submit" className="stock-submit-btn">
            Record {activeTab}
          </button>
        </form>
      </div>

      <div className="stock-history-card">
        <div className="stock-history-header">
          <div>
            <h3>Recent Stock Movements</h3>
            <p>Latest recorded inventory transactions.</p>
          </div>
          <span>{movements.length} Records</span>
        </div>

        <div className="stock-table-wrapper">
          <table className="stock-table">
            <thead>
              <tr>
                <th>ITEM</th>
                <th>TYPE</th>
                <th>QUANTITY</th>
                <th>LOCATION</th>
                <th>DATE</th>
              </tr>
            </thead>

            <tbody>
              {movements.length === 0 ? (
                <tr>
                  <td colSpan="5" className="stock-empty">
                    No stock movements recorded yet.
                  </td>
                </tr>
              ) : (
                movements.map((movement) => (
                  <tr key={movement.id}>
                    <td>{movement.item}</td>
                    <td>
                      <span className={`stock-type ${movement.type.toLowerCase()}`}>
                        {movement.type}
                      </span>
                    </td>
                    <td>{movement.quantity}</td>
                    <td>
                      {movement.type === 'Transfer'
                        ? `${movement.location} → ${movement.destination}`
                        : movement.location}
                    </td>
                    <td>{movement.date}</td>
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

export default StockManagement;
