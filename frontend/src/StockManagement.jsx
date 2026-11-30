
import { useState } from 'react';
import './StockManagement.css';

function StockManagement({ items, setItems,locations }) {
  const [activeTab, setActiveTab] = useState('Receipt');
  const [movements, setMovements] = useState([]);
const [receiptImportReport, setReceiptImportReport] = useState(null);
const [toast, setToast] = useState({
  message: '',
  type: '',
});  
const [isSubmitting, setIsSubmitting] = useState(false);
const [isImporting, setIsImporting] = useState(false);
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
const showToast = (message, type = 'success') => {
  setToast({ message, type });

  setTimeout(() => {
    setToast({ message: '', type: '' });
  }, 3000);
};
const getLocationStock = (item, locationId) => {
  const stock = item.stockByLocation || {};

  if (Object.keys(stock).length === 0) {
    return Number(item.onHand ?? 0);
  }

  return Number(stock[String(locationId)] ?? 0);
};

const updateLocationStock = (item, changes, legacyLocationId) => {
  const stock = { ...(item.stockByLocation || {}) };

  // Preserve old aggregate stock when migrating to location-wise stock.
  if (Object.keys(stock).length === 0) {
    stock[String(legacyLocationId)] = Number(item.onHand ?? 0);
  }

  Object.entries(changes).forEach(([locationId, quantity]) => {
    stock[String(locationId)] = quantity;
  });

  const onHand = Object.values(stock).reduce(
    (total, quantity) => total + Number(quantity || 0),
    0
  );

  return {
    ...item,
    stockByLocation: stock,
    onHand,
  };
};
 const handleSubmit = (e) => {
  e.preventDefault();

  if (isSubmitting) return;

  const quantity = Number(form.quantity);
  const isAdjustment = activeTab === 'Adjustment';

  if (
    !form.item.trim() ||
    !form.location ||
    !Number.isFinite(quantity) ||
    (isAdjustment ? quantity < 0 : quantity <= 0)
  ) {
    showToast('Please enter valid item, quantity and location.', 'error');
    return;
  }

  const sourceLocation = locations.find(
    (location) =>
      String(location.id) === String(form.location) &&
      !location.archived
  );

  if (!sourceLocation) {
    showToast('Please select a valid active location.', 'error');
    return;
  }

  let destinationLocation = null;

  if (activeTab === 'Transfer') {
    destinationLocation = locations.find(
      (location) =>
        String(location.id) === String(form.destination) &&
        !location.archived
    );

    if (!destinationLocation) {
      showToast('Please select a valid destination location.', 'error');
      return;
    }

    if (String(sourceLocation.id) === String(destinationLocation.id)) {
      showToast('Source and destination locations must be different.', 'error');
      return;
    }
  }

  if (isAdjustment && !form.reason.trim()) {
    showToast('Please enter an adjustment reason.', 'error');
    return;
  }

  const matchedItem = items.find(
    (item) =>
      item.name.trim().toLowerCase() === form.item.trim().toLowerCase() ||
      item.sku.trim().toLowerCase() === form.item.trim().toLowerCase()
  );

  if (!matchedItem) {
    showToast('Item not found. Please enter a valid item name or SKU.', 'error');
    return;
  }

  const availableStock = getLocationStock(
    matchedItem,
    sourceLocation.id
  );

  if (
    (activeTab === 'Issue' || activeTab === 'Transfer') &&
    availableStock < quantity
  ) {
    showToast(
      `Insufficient stock at ${sourceLocation.name}. Available: ${availableStock}`,
      'error'
    );
    return;
  }

  setIsSubmitting(true);

  setTimeout(() => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== matchedItem.id) return item;

        const sourceId = String(sourceLocation.id);

        if (activeTab === 'Receipt') {
          return updateLocationStock(
            item,
            {
              [sourceId]: getLocationStock(item, sourceId) + quantity,
            },
            sourceId
          );
        }

        if (activeTab === 'Issue') {
          return updateLocationStock(
            item,
            {
              [sourceId]: getLocationStock(item, sourceId) - quantity,
            },
            sourceId
          );
        }

        if (activeTab === 'Transfer') {
          const destinationId = String(destinationLocation.id);

          return updateLocationStock(
            item,
            {
              [sourceId]: getLocationStock(item, sourceId) - quantity,
             
                [destinationId]:
  Number(item.stockByLocation?.[destinationId] ?? 0) + quantity,
            },
            sourceId
          );
        }

        if (activeTab === 'Adjustment') {
          return updateLocationStock(
            item,
            {
              [sourceId]: quantity,
            },
            sourceId
          );
        }

        return item;
      })
    );

    const newMovement = {
      id: Date.now(),
      item: form.item.trim(),
      type: activeTab,
      quantity,
      location: sourceLocation.name,
      locationId: sourceLocation.id,
      destination: destinationLocation?.name || '',
      destinationId: destinationLocation?.id || '',
      reason: form.reason.trim(),
      notes: form.notes.trim(),
      date: new Date().toLocaleString(),
    };

    setMovements((prev) => [newMovement, ...prev]);

    showToast(`${activeTab} recorded successfully!`, 'success');

    setForm({
      item: '',
      quantity: '',
      location: '',
      destination: '',
      reason: '',
      notes: '',
    });

    setIsSubmitting(false);
  }, 1000);
};
 const parseCSVLine = (line) => {
  const values = [];
  let currentValue = '';
  let insideQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const nextChar = line[i + 1];

    if (char === '"' && insideQuotes && nextChar === '"') {
      currentValue += '"';
      i++;
    } else if (char === '"') {
      insideQuotes = !insideQuotes;
    } else if (char === ',' && !insideQuotes) {
      values.push(currentValue.trim());
      currentValue = '';
    } else {
      currentValue += char;
    }
  }

  values.push(currentValue.trim());
  return values;
}; 
const handleReceiptCSVImport = (e) => {
  const file = e.target.files[0];

  if (!file) return;

  if (!file.name.toLowerCase().endsWith('.csv')) {
    showToast('Please select a CSV file.', 'error');
    e.target.value = '';
    setIsImporting(false);
    return;
  }
  setIsImporting(true);
  const reader = new FileReader();

  reader.onload = (event) => {
    const text = event.target.result;
    const lines = text.trim().split(/\r?\n/);

    if (lines.length < 2) {
      showToast('CSV file is empty or has no data rows.', 'error');
      e.target.value = '';
      setIsImporting(false);
      return;
    }

   const headers = parseCSVLine(lines[0]).map((header) =>
  header.trim().toLowerCase()
);
    const requiredHeaders = ['item', 'quantity', 'location'];

    const missingHeaders = requiredHeaders.filter(
      (header) => !headers.includes(header)
    );

    if (missingHeaders.length > 0) {
    showToast(`Missing columns: ${missingHeaders.join(', ')}`, 'error');
      e.target.value = '';
      setIsImporting(false);
      return;
    }

    const validMovements = [];
    const errors = [];

    lines.slice(1).forEach((line, index) => {
      if (!line.trim()) return;
      const values = parseCSVLine(line);
      const row = {};

      headers.forEach((header, i) => {
        row[header] = values[i] ?? '';
      });

      const quantity = Number(row.quantity);
      const rowErrors = [];

      if (!row.item) rowErrors.push('Item is required');
      if (!row.location) rowErrors.push('Location is required');
const matchedLocation = locations.find(
  (location) =>
    !location.archived &&
    (
      location.name.trim().toLowerCase() === row.location.trim().toLowerCase() ||
      location.code.trim().toLowerCase() === row.location.trim().toLowerCase()
    )
);

if (row.location && !matchedLocation) {
  rowErrors.push('Location not found or archived');
}
      const matchedItem = items.find(
  (item) =>
    item.name.trim().toLowerCase() === row.item.trim().toLowerCase() ||
    item.sku.trim().toLowerCase() === row.item.trim().toLowerCase()
);

if (row.item && !matchedItem) {
  rowErrors.push('Item not found in Inventory');
}
      if (
        row.quantity === '' ||
        !Number.isFinite(quantity) ||
        quantity <= 0
      ) {
        rowErrors.push('Invalid quantity');
      }

      if (rowErrors.length > 0) {
        errors.push({
          row: index + 2,
          item: row.item || 'N/A',
          reason: rowErrors.join(', '),
        });
        return;
      }

      validMovements.push({
        id: Date.now() + index,
        item: row.item,
        type: 'Receipt',
        quantity,
        location: matchedLocation.name,
locationId: matchedLocation.id,
        destination: '',
        reason: '',
        notes: row.notes || '',
        date: new Date().toLocaleString(),
      });
    });
if (validMovements.length > 0) {
  setMovements((prev) => [...validMovements, ...prev]);

  setItems((prev) =>
    prev.map((item) => {
      const updatedItem = { ...item };
      let result = updatedItem;

      validMovements.forEach((movement) => {
        const matchesItem =
          movement.item.trim().toLowerCase() === item.name.trim().toLowerCase() ||
          movement.item.trim().toLowerCase() === item.sku.trim().toLowerCase();

        if (!matchesItem) return;

        const locationId = String(movement.locationId);
        const currentStock = getLocationStock(result, locationId);

        result = updateLocationStock(
          result,
          {
            [locationId]: currentStock + Number(movement.quantity),
          },
          locationId
        );
      });

      return result;
    })
  );
}

    setReceiptImportReport({
      imported: validMovements.length,
      failed: errors.length,
      errors,
    });
if (validMovements.length > 0 && errors.length === 0) {
  showToast('CSV receipts imported successfully!', 'success');
} else if (validMovements.length > 0 && errors.length > 0) {
  showToast('CSV imported with some failed rows.', 'error');
} else {
  showToast('No valid rows found in CSV.', 'error');
}
    e.target.value = '';
    setIsImporting(false);
  };
reader.onerror = () => {
  setIsImporting(false);
  showToast('Unable to read CSV file. Please try again.', 'error');
  e.target.value = '';
};
  reader.readAsText(file);
};
  return (
    <div className="stock-management-page">
        {toast.message && (
  <div className={`stock-toast ${toast.type}`}>
    {toast.message}
  </div>
)}
      <div className="stock-management-header">
  <div>
    <h2>Stock Management</h2>
    <p>Record and manage inventory stock movements.</p>
  </div>
<label className="stock-import-btn">
  {isImporting ? 'Importing CSV...' : 'Import Receipts CSV'}

  <input
    type="file"
    accept=".csv"
    onChange={handleReceiptCSVImport}
    disabled={isImporting}
    hidden
  />
</label>
</div>
{receiptImportReport && (
  <div className="receipt-import-report">
    <h3>Stock Receipt Import Report</h3>
<div className="receipt-import-summary">
  <div className="receipt-import-success">
    Successfully Imported: {receiptImportReport.imported}
  </div>

  <div className="receipt-import-failed">
    Failed Rows: {receiptImportReport.failed}
  </div>
</div>
    {receiptImportReport.errors.length > 0 && (
      <div>
        <h4>Import Errors</h4>
{receiptImportReport.errors.map((error, index) => (
  <div className="receipt-import-error" key={index}>
    <strong>Row {error.row}</strong>
    {' | '}
    Item: {error.item}
    {' | '}
    {error.reason}
  </div>
))}
      </div>
    )}

    <button
      type="button"
      onClick={() => setReceiptImportReport(null)}
    >
      Close Report
    </button>
  </div>
)}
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

        <form onSubmit={handleSubmit} noValidate>
          <div className="stock-form-grid">
            <div className="stock-field">
  <label>Item (Name or SKU)</label>
  <input
    type="text"
    name="item"
    value={form.item}
    onChange={handleChange}
    placeholder="Enter item name or SKU"
    required
  />
</div>
          <div className="stock-field">
  <label>
    {activeTab === 'Transfer' ? 'Source Location' : 'Location'}
  </label>

  <select
    name="location"
    value={form.location}
    onChange={handleChange}
    required
  >
    <option value="">Select location</option>
    {locations
      .filter((location) => !location.archived)
      .map((location) => (
        <option key={location.id} value={String(location.id)}>
          {location.name} ({location.code})
        </option>
      ))}
  </select>
</div>

            <div className="stock-field">
              <label>
  {activeTab === 'Adjustment' ? 'New Physical Count' : 'Quantity'}
</label>
              <input
                type="number"
                name="quantity"
                min={activeTab === 'Adjustment' ? '0' : '0.01'}
                step="0.01"
                value={form.quantity}
                onChange={handleChange}
                placeholder="Enter quantity"
                required
              />
            </div>

  

            {activeTab === 'Transfer' && (
              <div className="stock-field">
                <label>Destination Location</label>
                <select
  name="destination"
  value={form.destination}
  onChange={handleChange}
  required
>
  <option value="">Select destination</option>
  {locations
    .filter(
      (location) =>
        !location.archived &&
        String(location.id) !== String(form.location)
    )
    .map((location) => (
      <option key={location.id} value={String(location.id)}>
        {location.name} ({location.code})
      </option>
    ))}
</select>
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

        <button
  type="submit"
  className="stock-submit-btn"
  disabled={isSubmitting}
>
  {isSubmitting ? (
    <>
      <span className="stock-spinner"></span>
      Recording...
    </>
  ) : (
    `Record ${activeTab}`
  )}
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
