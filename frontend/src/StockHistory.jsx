
import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from './api';
import './StockHistory.css';

function StockHistory({ userRole = 'Manager' }) {
  const isManager = userRole === 'Manager';

  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState('All');

  const [items, setItems] = useState([]);
  const [locations, setLocations] = useState([]);
  const [selectedItem, setSelectedItem] = useState('');

  const [movements, setMovements] = useState([]);
  const [itemTimeline, setItemTimeline] = useState([]);

  const [loadingItems, setLoadingItems] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [error, setError] = useState('');

 
  // LOAD ITEMS AND LOCATIONS INDEPENDENTLY
  

useEffect(() => {
  let cancelled = false;

  const loadInitialData = async () => {
    setLoadingItems(true);
    setError('');

    try {
      const itemsEndpoint = isManager
        ? '/items'
        : '/staff/items';

      let loadedItems = [];

      if (isManager) {
        const firstPage = await apiRequest(
          `${itemsEndpoint}?page=1&limit=100`
        );

        loadedItems = [...(firstPage.items || [])];

        const totalPages = Number(firstPage.total_pages || 1);

        for (let page = 2; page <= totalPages; page++) {
          const pageData = await apiRequest(
            `${itemsEndpoint}?page=${page}&limit=100`
          );

          loadedItems.push(...(pageData.items || []));
        }
      } else {
        const itemsData = await apiRequest(itemsEndpoint);
        loadedItems = itemsData.items || [];
      }

      if (cancelled) return;

      setItems(loadedItems);

      setSelectedItem(
        loadedItems.length > 0
          ? String(loadedItems[0].id)
          : ''
      );
    } catch (err) {
      if (!cancelled) {
        console.error('Failed to load items:', err);
        setError(err.message || 'Failed to load items.');
      }
    }

    // Locations ko items se independently load karo
    try {
      const locationsData = await apiRequest('/locations');

      if (!cancelled) {
        setLocations(locationsData.locations || []);
      }
    } catch (err) {
      if (!cancelled) {
        console.error('Failed to load locations:', err);
        setLocations([]);
      }
    }

    if (!cancelled) {
      setLoadingItems(false);
    }
  };

  loadInitialData();

  return () => {
    cancelled = true;
  };
}, [isManager]);

  // LOAD MOVEMENTS AND MANAGER AUDIT TIMELINE SEPARATELY
  useEffect(() => {
    if (!selectedItem) {
      setMovements([]);
      setItemTimeline([]);
      return;
    }

    let cancelled = false;

    const loadItemHistory = async () => {
      try {
        setLoadingHistory(true);
        setError('');

        const movementResult = await apiRequest(
          `/items/${selectedItem}/movements`
        );

        if (cancelled) return;

        setMovements(movementResult.movements || []);

        // Item audit timeline is Manager-only.
        // Staff receive their stock movement history.
        if (isManager) {
          try {
            const historyResult = await apiRequest(
              `/items/${selectedItem}/history`
            );

            if (!cancelled) {
              setItemTimeline(historyResult.history || []);
            }
          } catch (historyError) {
            console.error(
              'Failed to load item audit timeline:',
              historyError
            );

            if (!cancelled) {
              setItemTimeline([]);
            }
          }
        } else {
          setItemTimeline([]);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Failed to load item movements:', err);
          setError(err.message || 'Failed to load stock movements.');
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
  }, [selectedItem, isManager]);

  // STRING COMPARISON PREVENTS ID TYPE MISMATCH
  const selectedItemDetails = items.find(
    (item) => String(item.id) === String(selectedItem)
  );

  const getLocationName = (locationId) => {
    if (locationId === null || locationId === undefined) {
      return '—';
    }

    const location = locations.find(
      (loc) => String(loc.id) === String(locationId)
    );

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
      source:
        movement.source_location_name ||
        getLocationName(movement.source_location_id),
      destination:
        movement.destination_location_name ||
        getLocationName(movement.destination_location_id),
    };
  }

  return {
    source:
      movement.location_name ||
      getLocationName(
        movement.location_id ?? movement.source_location_id
      ),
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

  const filteredMovements = normalizedMovements.filter(
    (movement) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        (selectedItemDetails?.name || '')
          .toLowerCase()
          .includes(searchText) ||
        (selectedItemDetails?.sku || '')
          .toLowerCase()
          .includes(searchText) ||
        (movement.reason || '')
          .toLowerCase()
          .includes(searchText);

      const matchesType =
        selectedType === 'All' ||
        movement.displayType === selectedType;

      return matchesSearch && matchesType;
    }
  );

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
          <p>
            Track and review your inventory transactions.
          </p>
        </div>

        <span className="history-total">
          {filteredMovements.length} Records
        </span>
      </div>

      {error && (
        <div className="history-error" role="alert">
          {error}
        </div>
      )}

      {/* MANAGER-ONLY ITEM AUDIT TIMELINE */}
      {isManager && (
        <div className="item-timeline-section">
          <div className="timeline-header">
            <div>
              <h3>Item Activity Timeline</h3>
              <p>
                View the complete history of an inventory item.
              </p>
            </div>

            <select
              value={selectedItem}
              onChange={(e) => setSelectedItem(e.target.value)}
            >
              {items.length === 0 && (
                <option value="">No items available</option>
              )}

              {items.map((item) => (
                <option
                  key={item.id}
                  value={String(item.id)}
                >
                  {item.name} ({item.sku})
                </option>
              ))}
            </select>
          </div>

          <div className="item-timeline">
            {loadingHistory ? (
              <p>Loading item timeline...</p>
            ) : itemTimeline.length > 0 ? (
              itemTimeline.map((event) => (
                <div
                  className="timeline-event"
                  key={event.id}
                >
                  <div className="timeline-dot"></div>

                  <div className="timeline-event-content">
                    <div className="timeline-event-top">
                      <h4>{getTimelineAction(event)}</h4>
                      <span>
                        {formatDate(event.created_at)}
                      </span>
                    </div>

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
      )}

      {/* STOCK MOVEMENT SUMMARY */}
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

      {/* MOVEMENT HISTORY TABLE */}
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

            {isManager && (
              <option value="Adjustment">Adjustment</option>
            )}
          </select>
        </div>

        {/* ITEM SELECTOR FOR STAFF AND MANAGER */}
        <div className="history-toolbar">
          <select
            value={selectedItem}
            onChange={(e) => setSelectedItem(e.target.value)}
          >
            {items.length === 0 && (
              <option value="">No items available</option>
            )}

            {items.map((item) => (
              <option
                key={item.id}
                value={String(item.id)}
              >
                {item.name} ({item.sku})
              </option>
            ))}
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
                        {selectedItemDetails?.name || 'Unknown Item'}
                      </div>

                      <div className="history-item-sku">
                        {selectedItemDetails?.sku || '—'}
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

                    <td>
                      {formatDate(movement.created_at)}
                    </td>

                    <td>
                      {getActor(movement.recorded_by)}
                    </td>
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
