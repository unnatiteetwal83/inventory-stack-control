
import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from './api';
import './StockHistory.css';

function StockHistory() {
  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState('All');

  const [items, setItems] = useState([]);
  const [locations, setLocations] = useState([]);
  const [selectedItem, setSelectedItem] = useState('all');

  const [movements, setMovements] = useState([]);
  const [itemTimeline, setItemTimeline] = useState([]);

  const [loadingItems, setLoadingItems] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [error, setError] = useState('');

  // Load real inventory items and locations
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setError('');

        const [itemsData, locationsData] = await Promise.all([
          apiRequest('/items'),
          apiRequest('/locations'),
        ]);

        const loadedItems = itemsData.items || [];

        setItems(loadedItems);
        setLocations(locationsData.locations || []);

        if (loadedItems.length > 0) {
          setSelectedItem('all');
        } else {
          setSelectedItem('');
        }
      } catch (err) {
        console.error('Failed to load stock history data:', err);
        setError(err.message || 'Failed to load inventory data.');
      } finally {
        setLoadingItems(false);
      }
    };

    loadInitialData();
  }, []);

  // Load history for one item or all items
  useEffect(() => {
    if (!selectedItem || items.length === 0) {
      setMovements([]);
      setItemTimeline([]);
      return;
    }

    let cancelled = false;

    const loadItemHistory = async () => {
      try {
        setLoadingHistory(true);
        setError('');

        const selectedItems =
          selectedItem === 'all'
            ? items
            : items.filter((item) => item.id === selectedItem);

        const historyResults = await Promise.all(
          selectedItems.map(async (item) => {
            const [movementData, historyData] = await Promise.all([
              apiRequest(`/items/${item.id}/movements`),
              apiRequest(`/items/${item.id}/history`),
            ]);

            return {
              movements: (movementData.movements || []).map((movement) => ({
                ...movement,
                itemName: item.name,
                itemSku: item.sku,
              })),
              history: (historyData.history || []).map((event) => ({
                ...event,
                itemName: item.name,
                itemSku: item.sku,
              })),
            };
          })
        );

        if (cancelled) return;

        setMovements(historyResults.flatMap((result) => result.movements));
        setItemTimeline(historyResults.flatMap((result) => result.history));
      } catch (err) {
        if (!cancelled) {
          console.error('Failed to load item history:', err);
          setError(err.message || 'Failed to load item history.');
          setMovements([]);
          setItemTimeline([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingHistory(false);
        }
      }
    };

    loadItemHistory();

    return () => {
      cancelled = true;
    };
  }, [selectedItem, items]);

  const getLocationName = (locationId) => {
    if (!locationId) return '—';

    const location = locations.find((loc) => loc.id === locationId);

    return location?.name || 'Unknown Location';
  };

  const formatDate = (dateValue) => {
    if (!dateValue) return '—';

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return '—';

    return date.toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  };

  const formatMovementType = (type) => {
    const normalized = (type || '').toLowerCase();

    if (normalized === 'receipt') return 'Receipt';
    if (normalized === 'issue') return 'Issue';
    if (normalized === 'transfer') return 'Transfer';
    if (normalized === 'adjustment') return 'Adjustment';

    return type || 'Other';
  };

  const getMovementLocation = (movement) => {
    const type = (movement.movement_type || '').toLowerCase();

    if (type === 'transfer') {
      return {
        source: getLocationName(movement.source_location_id),
        destination: getLocationName(movement.destination_location_id),
      };
    }

    return {
      source: getLocationName(movement.location_id),
      destination: null,
    };
  };

  const normalizedMovements = useMemo(() => {
    return movements.map((movement) => {
      const location = getMovementLocation(movement);

      return {
        ...movement,
        displayType: formatMovementType(movement.movement_type),
        source: location.source,
        destination: location.destination,
      };
    });
  }, [movements, locations]);

  const filteredMovements = normalizedMovements.filter((movement) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      (movement.itemName || '').toLowerCase().includes(searchText) ||
      (movement.itemSku || '').toLowerCase().includes(searchText) ||
      (movement.reason || '').toLowerCase().includes(searchText);

    const matchesType =
      selectedType === 'All' ||
      movement.displayType === selectedType;

    return matchesSearch && matchesType;
  });

  const filteredTimeline = itemTimeline.filter((event) => {
    const searchText = search.toLowerCase();

    return (
      (event.itemName || '').toLowerCase().includes(searchText) ||
      (event.itemSku || '').toLowerCase().includes(searchText) ||
      (event.note || '').toLowerCase().includes(searchText) ||
      (event.field_name || '').toLowerCase().includes(searchText)
    );
  });

  const getActor = (actorId) => {
    if (!actorId) return 'System';
    return `User (${String(actorId).slice(0, 8)}...)`;
  };

  const getTimelineAction = (event) => {
    return (event.event_type || 'Item Updated')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  };

  if (loadingItems) {
    return (
      <div className="stock-history-page">
        <h2>Stock History</h2>
        <p>Loading inventory history...</p>
      </div>
    );
  }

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

      {error && (
        <div className="history-error">
          {error}
        </div>
      )}

      <div className="item-timeline-section">
        <div className="timeline-header">
          <div>
            <h3>Item Activity Timeline</h3>
            <p>View the complete history of inventory items.</p>
          </div>

          <select
            value={selectedItem}
            onChange={(e) => setSelectedItem(e.target.value)}
          >
            {items.length > 0 ? (
              <>
                <option value="all">All Items</option>

                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({item.sku})
                  </option>
                ))}
              </>
            ) : (
              <option value="">No items available</option>
            )}
          </select>
        </div>

        <div className="item-timeline">
          {loadingHistory ? (
            <p>Loading item timeline...</p>
          ) : filteredTimeline.length > 0 ? (
            filteredTimeline.map((event) => (
              <div className="timeline-event" key={event.id}>
                <div className="timeline-dot"></div>

                <div className="timeline-event-content">
                  <div className="timeline-event-top">
                    <h4>{getTimelineAction(event)}</h4>
                    <span>{formatDate(event.created_at)}</span>
                  </div>

                  <p className="timeline-field">
                    <strong>{event.itemName} ({event.itemSku})</strong>
                  </p>

                  <p className="timeline-field">
                    {event.field_name || 'Event'}:{' '}
                    {event.old_value ?? '—'} →{' '}
                    {event.new_value ?? '—'}
                  </p>

                  <p className="timeline-notes">
                    {event.note || 'No additional notes.'}
                  </p>

                  <span className="timeline-actor">
                    Recorded by: {getActor(event.actor_id)}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <p className="history-empty">
              No item audit history available.
            </p>
          )}
        </div>
      </div>

      <div className="history-summary">
        <div className="history-stat">
          <span>Total Movements</span>
          <h3>{movements.length}</h3>
        </div>

        <div className="history-stat">
          <span>Receipts</span>
          <h3>
            {normalizedMovements.filter(
              (m) => m.displayType === 'Receipt'
            ).length}
          </h3>
        </div>

        <div className="history-stat">
          <span>Issues</span>
          <h3>
            {normalizedMovements.filter(
              (m) => m.displayType === 'Issue'
            ).length}
          </h3>
        </div>

        <div className="history-stat">
          <span>Transfers</span>
          <h3>
            {normalizedMovements.filter(
              (m) => m.displayType === 'Transfer'
            ).length}
          </h3>
        </div>
      </div>

      <div className="history-content">
        <div className="history-toolbar">
          <input
            type="text"
            placeholder="Search by item name, SKU or reason..."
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
              {loadingHistory ? (
                <tr>
                  <td colSpan="6" className="history-empty">
                    Loading stock movements...
                  </td>
                </tr>
              ) : filteredMovements.length === 0 ? (
                <tr>
                  <td colSpan="6" className="history-empty">
                    No stock movements found.
                  </td>
                </tr>
              ) : (
                filteredMovements.map((movement) => (
                  <tr key={movement.id}>
                    <td>
                      <div className="history-item-name">
                        {movement.itemName || 'Unknown Item'}
                      </div>

                      <div className="history-item-sku">
                        {movement.itemSku || '—'}
                      </div>
                    </td>

                    <td>
                      <span
                        className={`history-type ${movement.displayType.toLowerCase()}`}
                      >
                        {movement.displayType}
                      </span>
                    </td>

                    <td>{movement.quantity}</td>

                    <td>
                      {movement.displayType === 'Transfer' ? (
                        <div className="history-location">
                          <span>{movement.source}</span>
                          <span>→ {movement.destination}</span>
                        </div>
                      ) : (
                        movement.source
                      )}
                    </td>

                    <td>{formatDate(movement.created_at)}</td>

                    <td>{getActor(movement.recorded_by)}</td>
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
