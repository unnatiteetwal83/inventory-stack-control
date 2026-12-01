import { useEffect, useState } from 'react';
import { apiRequest } from './api';
import './StockManagement.css';

function StockManagement({ items, setItems, locations }) {
  const [activeTab, setActiveTab] = useState('Receipt');
  const [movements, setMovements] = useState([]);
  const [isLoadingMovements, setIsLoadingMovements] = useState(false);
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

  const showToast = (message, type = 'success') => {
    setToast({ message, type });

    setTimeout(() => {
      setToast({ message: '', type: '' });
    }, 3000);
  };

  // LOAD RECENT STOCK MOVEMENTS FROM DATABASE
  const loadRecentMovements = async () => {
    if (!items || items.length === 0) {
      setMovements([]);
      return;
    }

    setIsLoadingMovements(true);

    try {
      const results = await Promise.allSettled(
        items.map(async (item) => {
          const data = await apiRequest(`/items/${item.id}/movements`);

          return (data.movements || []).map((movement) => {
            const sourceId =
              movement.source_location_id || movement.location_id;

            const sourceLocation = locations.find(
              (location) =>
                String(location.id) === String(sourceId)
            );

            const destinationLocation = locations.find(
              (location) =>
                String(location.id) ===
                String(movement.destination_location_id)
            );

            const type = movement.movement_type
              ? movement.movement_type.charAt(0).toUpperCase() +
                movement.movement_type.slice(1).toLowerCase()
              : 'Other';

            return {
              id: movement.id,
              item: item.name,
              type,
              quantity: movement.quantity,
              location: sourceLocation?.name || 'Unknown Location',
              destination: destinationLocation?.name || '',
              timestamp: movement.created_at
                ? new Date(movement.created_at).getTime()
                : 0,
              date: movement.created_at
                ? new Date(movement.created_at).toLocaleString()
                : '—',
            };
          });
        })
      );

      const allMovements = results
        .filter((result) => result.status === 'fulfilled')
        .flatMap((result) => result.value)
        .sort((a, b) => b.timestamp - a.timestamp);

      results.forEach((result) => {
        if (result.status === 'rejected') {
          console.error(
            'Failed to load movements for an item:',
            result.reason
          );
        }
      });

      setMovements(allMovements);
    } catch (error) {
      console.error('Failed to load saved stock movements:', error);
      showToast(
        error.message || 'Unable to load stock movements.',
        'error'
      );
    } finally {
      setIsLoadingMovements(false);
    }
  };

  useEffect(() => {
    loadRecentMovements();
  }, [items, locations]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // GET STOCK AVAILABLE AT A LOCATION
  const getLocationStock = (item, locationId) => {
    const stock = item.stockByLocation || {};

    if (Object.keys(stock).length === 0) {
      return Number(item.onHand ?? 0);
    }

    return Number(stock[String(locationId)] ?? 0);
  };

  // UPDATE LOCAL STOCK AFTER SUCCESSFUL API REQUEST
  const updateLocationStock = (item, changes, legacyLocationId) => {
    const stock = { ...(item.stockByLocation || {}) };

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

  // RECORD STOCK RECEIPT, ISSUE, TRANSFER OR ADJUSTMENT
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isSubmitting) return;

    const enteredQuantity = Number(form.quantity);
    const isAdjustment = activeTab === 'Adjustment';

    if (
      !form.item.trim() ||
      !form.location ||
      !Number.isFinite(enteredQuantity) ||
      enteredQuantity < 0 ||
      (!isAdjustment && enteredQuantity <= 0)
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
        showToast(
          'Source and destination locations must be different.',
          'error'
        );
        return;
      }
    }

    if (isAdjustment && !form.reason.trim()) {
      showToast('Please enter an adjustment reason.', 'error');
      return;
    }

    const matchedItem = items.find(
      (item) =>
        item.name?.trim().toLowerCase() === form.item.trim().toLowerCase() ||
        item.sku?.trim().toLowerCase() === form.item.trim().toLowerCase()
    );

    if (!matchedItem) {
      showToast(
        'Item not found. Please enter a valid item name or SKU.',
        'error'
      );
      return;
    }

    const availableStock = getLocationStock(
      matchedItem,
      sourceLocation.id
    );

    let endpoint;
    let payload;
    let movementQuantity = enteredQuantity;
    let adjustmentDirection = '';

    if (
      (activeTab === 'Issue' || activeTab === 'Transfer') &&
      availableStock < enteredQuantity
    ) {
      showToast(
        `Insufficient stock at ${sourceLocation.name}. Available: ${availableStock}`,
        'error'
      );
      return;
    }

    const reason = form.reason.trim() || form.notes.trim() || null;

    if (activeTab === 'Receipt' || activeTab === 'Issue') {
      endpoint =
        activeTab === 'Receipt'
          ? '/stock/receipt'
          : '/stock/issue';

      payload = {
        item_id: matchedItem.id,
        location_id: sourceLocation.id,
        quantity: enteredQuantity,
        reason,
      };
    } else if (activeTab === 'Transfer') {
      endpoint = '/stock/transfer';

      payload = {
        item_id: matchedItem.id,
        source_location_id: sourceLocation.id,
        destination_location_id: destinationLocation.id,
        quantity: enteredQuantity,
        reason,
      };
    } else {
      const difference = enteredQuantity - availableStock;

      if (difference === 0) {
        showToast(
          'Physical count matches current stock. No adjustment is needed.',
          'error'
        );
        return;
      }

      adjustmentDirection =
        difference > 0 ? 'increase' : 'decrease';

      movementQuantity = Math.abs(difference);

      endpoint = '/stock/adjustment';

      payload = {
        item_id: matchedItem.id,
        location_id: sourceLocation.id,
        quantity: movementQuantity,
        direction: adjustmentDirection,
        reason: form.reason.trim(),
      };
    }

    setIsSubmitting(true);

    try {
      const response = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      setItems((prev) =>
        prev.map((item) => {
          if (String(item.id) !== String(matchedItem.id)) {
            return item;
          }

          const sourceId = String(sourceLocation.id);
          const changes = {};
          const currentSource = getLocationStock(item, sourceId);

          if (activeTab === 'Receipt') {
            changes[sourceId] = currentSource + enteredQuantity;
          }

          if (activeTab === 'Issue') {
            changes[sourceId] = currentSource - enteredQuantity;
          }

          if (activeTab === 'Transfer') {
            const destinationId = String(destinationLocation.id);

            changes[sourceId] = currentSource - enteredQuantity;

            changes[destinationId] =
              getLocationStock(item, destinationId) + enteredQuantity;
          }

          if (isAdjustment) {
            changes[sourceId] = enteredQuantity;
          }

          return updateLocationStock(item, changes, sourceId);
        })
      );

      // RELOAD MOVEMENTS AFTER SAVING TRANSACTION
      await loadRecentMovements();

      showToast(
        response.message || `${activeTab} recorded successfully!`,
        'success'
      );

      setForm({
        item: '',
        quantity: '',
        location: '',
        destination: '',
        reason: '',
        notes: '',
      });
    } catch (error) {
      showToast(
        error.message || `Failed to record ${activeTab.toLowerCase()}.`,
        'error'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // CSV PARSER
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

  // IMPORT STOCK RECEIPTS THROUGH CSV
  const handleReceiptCSVImport = async (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.csv')) {
      showToast('Please select a CSV file.', 'error');
      e.target.value = '';
      return;
    }

    setIsImporting(true);

    try {
      const csvText = await file.text();
      const lines = csvText.trim().split(/\r?\n/);

      if (lines.length < 2) {
        showToast('CSV file is empty or has no data rows.', 'error');
        return;
      }

      const headers = parseCSVLine(lines[0]).map(
        (header) => header.trim().toLowerCase()
      );

      const requiredHeaders = ['item', 'quantity', 'location'];

      const missingHeaders = requiredHeaders.filter(
        (header) => !headers.includes(header)
      );

      if (missingHeaders.length) {
        showToast(
          `Missing columns: ${missingHeaders.join(', ')}`,
          'error'
        );
        return;
      }

      const importedMovements = [];
      const errors = [];

      for (let index = 1; index < lines.length; index++) {
        if (!lines[index].trim()) continue;

        const values = parseCSVLine(lines[index]);
        const row = {};

        headers.forEach((header, i) => {
          row[header] = values[i] ?? '';
        });

        const rowQuantity = Number(row.quantity);

        const matchedLocation = locations.find(
          (location) =>
            !location.archived &&
            (
              location.name?.trim().toLowerCase() ===
                row.location.trim().toLowerCase() ||
              location.code?.trim().toLowerCase() ===
                row.location.trim().toLowerCase()
            )
        );

        const matchedItem = items.find(
          (item) =>
            item.name?.trim().toLowerCase() ===
              row.item.trim().toLowerCase() ||
            item.sku?.trim().toLowerCase() ===
              row.item.trim().toLowerCase()
        );

        const rowErrors = [];

        if (!row.item.trim()) {
          rowErrors.push('Item is required');
        }

        if (!row.location.trim()) {
          rowErrors.push('Location is required');
        }

        if (row.location.trim() && !matchedLocation) {
          rowErrors.push('Location not found or archived');
        }

        if (row.item.trim() && !matchedItem) {
          rowErrors.push('Item not found in Inventory');
        }

        if (
          !row.quantity.trim() ||
          !Number.isFinite(rowQuantity) ||
          rowQuantity <= 0
        ) {
          rowErrors.push('Invalid quantity');
        }

        if (rowErrors.length) {
          errors.push({
            row: index + 1,
            item: row.item || 'N/A',
            reason: rowErrors.join(', '),
          });

          continue;
        }

        try {
          const response = await apiRequest('/stock/receipt', {
            method: 'POST',
            body: JSON.stringify({
              item_id: matchedItem.id,
              location_id: matchedLocation.id,
              quantity: rowQuantity,
              reason:
                row.reason?.trim() ||
                row.notes?.trim() ||
                'CSV stock receipt',
            }),
          });

          importedMovements.push({
            id: response.movement?.id || `${Date.now()}-${index}`,
            item: matchedItem.name,
            type: 'Receipt',
            quantity: rowQuantity,
            location: matchedLocation.name,
            locationId: matchedLocation.id,
            destination: '',
            reason: row.reason || '',
            notes: row.notes || '',
            date: response.movement?.created_at
              ? new Date(
                  response.movement.created_at
                ).toLocaleString()
              : new Date().toLocaleString(),
          });

          setItems((prev) =>
            prev.map((item) => {
              if (String(item.id) !== String(matchedItem.id)) {
                return item;
              }

              const locationId = String(matchedLocation.id);

              return updateLocationStock(
                item,
                {
                  [locationId]:
                    getLocationStock(item, locationId) + rowQuantity,
                },
                locationId
              );
            })
          );
        } catch (error) {
          errors.push({
            row: index + 1,
            item: row.item || 'N/A',
            reason: error.message || 'Receipt could not be saved',
          });
        }
      }

      if (importedMovements.length) {
        await loadRecentMovements();
      }

      setReceiptImportReport({
        imported: importedMovements.length,
        failed: errors.length,
        errors,
      });

      if (importedMovements.length && !errors.length) {
        showToast('CSV receipts imported successfully!', 'success');
      } else if (importedMovements.length) {
        showToast('CSV imported with some failed rows.', 'error');
      } else {
        showToast(
          'No valid rows were saved from this CSV.',
          'error'
        );
      }
    } catch (error) {
      showToast(
        error.message || 'Unable to read CSV file. Please try again.',
        'error'
      );
    } finally {
      e.target.value = '';
      setIsImporting(false);
    }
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
                <div
                  className="receipt-import-error"
                  key={index}
                >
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
            className={
              activeTab === tab
                ? 'stock-tab active'
                : 'stock-tab'
            }
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="stock-form-card">
        <h3>{activeTab} Stock</h3>

        <p className="stock-form-description">
          Enter the details below to record a stock{' '}
          {activeTab.toLowerCase()}.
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
                {activeTab === 'Transfer'
                  ? 'Source Location'
                  : 'Location'}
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
                    <option
                      key={location.id}
                      value={String(location.id)}
                    >
                      {location.name} ({location.code})
                    </option>
                  ))}
              </select>
            </div>

            <div className="stock-field">
              <label>
                {activeTab === 'Adjustment'
                  ? 'New Physical Count'
                  : 'Quantity'}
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
                        String(location.id) !==
                          String(form.location)
                    )
                    .map((location) => (
                      <option
                        key={location.id}
                        value={String(location.id)}
                      >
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
              {isLoadingMovements ? (
                <tr>
                  <td colSpan="5" className="stock-empty">
                    Loading stock movements...
                  </td>
                </tr>
              ) : movements.length === 0 ? (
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
                      <span
                        className={`stock-type ${movement.type.toLowerCase()}`}
                      >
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