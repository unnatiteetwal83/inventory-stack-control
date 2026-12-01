
import { useState, useEffect } from 'react';
import './App.css';

import ManagerDashboard from './ManagerDashboard';
import StaffDashboard from './StaffDashboard';
import Items from './Items';
import Categories from './Categories';
import Locations from './Locations';
import StockManagement from './StockManagement';
import StockHistory from './StockHistory';
import LowStockAlerts from './LowStockAlerts';
import { apiRequest } from './api';
import Login from './Login';

function App() {
  // STATES
  const [categories, setCategories] = useState([]);
  const [activePage, setActivePage] = useState('Dashboard');
  const [userRole, setUserRole] = useState('Manager');
  const [lowStockCount, setLowStockCount] = useState(3);
  const [items, setItems] = useState([]);
  const [locations, setLocations] = useState([]);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [isRestoringSession, setIsRestoringSession] = useState(true);

  // RESTORE LOGIN SESSION AFTER REFRESH
  useEffect(() => {
    const restoreSession = async () => {
      const token = localStorage.getItem('inventoryToken');

      if (!token) {
        setIsRestoringSession(false);
        return;
      }

      try {
        const data = await apiRequest('/auth/me');

        setCurrentUser(data.user);
        setUserRole(
          data.user.role.toLowerCase() === 'manager'
            ? 'Manager'
            : 'Staff'
        );
        setIsLoggedIn(true);
      } catch (error) {
        console.error('Session restore failed:', error);
        localStorage.removeItem('inventoryToken');
        setCurrentUser(null);
        setIsLoggedIn(false);
      } finally {
        setIsRestoringSession(false);
      }
    };

    restoreSession();
  }, []);

  // LOAD LOCATIONS FROM DATABASE AFTER LOGIN
  useEffect(() => {
    if (!isLoggedIn) return;

    const loadLocations = async () => {
      try {
        const data = await apiRequest('/locations');
        setLocations(data.locations || []);
      } catch (error) {
        console.error('Failed to load locations:', error);
      }
    };

    loadLocations();
  }, [isLoggedIn]);

  // LOAD INVENTORY ITEMS FROM DATABASE AFTER LOGIN
  useEffect(() => {
    if (!isLoggedIn || userRole !== 'Manager') return;

    const loadItems = async () => {
      try {
        const data = await apiRequest('/items?limit=100');

        const formattedItems = (data.items || []).map((item) => ({
          id: item.id,
          sku: item.sku,
          name: item.name,
          description: item.description || '',
          unit: item.uom,
          reorderLevel: Number(item.reorder_level || 0),
          category: item.category_name || '',
          categoryId: item.category_id,
          onHand: Number(item.on_hand || 0),
          archived: item.is_archived,
        }));

        setItems(formattedItems);
      } catch (error) {
        console.error('Failed to load inventory items:', error);
      }
    };

    loadItems();
  }, [isLoggedIn, userRole]);

  // LOGIN FUNCTION
  const handleLogin = async ({ email, password }) => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        alert(data.message || 'Login failed');
        return;
      }

      localStorage.setItem('inventoryToken', data.token);

      setCurrentUser(data.user);

      setUserRole(
        data.user.role.toLowerCase() === 'manager'
          ? 'Manager'
          : 'Staff'
      );

      setActivePage('Dashboard');
      setIsLoggedIn(true);
    } catch (error) {
      console.error('Login error:', error);
      alert('Unable to connect to the server. Please try again.');
    }
  };

  // NAVIGATION MENU
  const menuItems =
    userRole === 'Manager'
      ? [
          { icon: '⌂', label: 'Dashboard' },
          { icon: '▤', label: 'Inventory' },
          { icon: '▦', label: 'Categories' },
          { icon: '⇄', label: 'Stock Management' },
          { icon: '◷', label: 'Stock History' },
          { icon: '⚠', label: 'Low Stock Alerts' },
          { icon: '⌖', label: 'Locations' },
        ]
      : [
          { icon: '⌂', label: 'Dashboard' },
          { icon: '⇄', label: 'Stock Management' },
          { icon: '◷', label: 'Stock History' },
        ];

  const stats = [
    { label: 'Total Products', value: '--', icon: '▤', color: 'pink' },
    { label: 'Categories', value: '--', icon: '▦', color: 'purple' },
    { label: 'Low Stock Items', value: '--', icon: '⚠', color: 'blue' },
    { label: 'Total Stock Value', value: '--', icon: '₹', color: 'mint' },
  ];

  // WAIT WHILE SESSION IS RESTORING
  if (isRestoringSession) {
    return <div>Restoring session...</div>;
  }

  // SHOW LOGIN PAGE
  if (!isLoggedIn) {
    return <Login onLogin={handleLogin} />;
  }

  // MAIN APPLICATION
  return (
    <div className="app">
      {/* TOP NAVIGATION */}
      <nav className="main-navigation">
        <div className="brand">
          <span className="brand-icon">✦</span>
          Inventory<span>Pro</span>
        </div>

        <div className="navigation-links">
          {menuItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => setActivePage(item.label)}
              className={
                activePage === item.label
                  ? 'nav-link active'
                  : 'nav-link'
              }
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}

              {item.label === 'Low Stock Alerts' &&
                lowStockCount > 0 && (
                  <span className="low-stock-nav-badge">
                    {lowStockCount}
                  </span>
                )}
            </button>
          ))}
        </div>

        <div className="navigation-user">
          <div className="user-avatar">
            {currentUser?.name?.charAt(0).toUpperCase() || 'U'}
          </div>

          <span>{currentUser?.name || 'User'}</span>
        </div>
      </nav>

      {/* MAIN DASHBOARD */}
      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="breadcrumb">
              WORKSPACE / {activePage.toUpperCase()}
            </p>

            <h1>{activePage}</h1>

            <p className="welcome-text">
              Here's what's happening with your inventory today.
            </p>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="logout-btn"
              onClick={() => {
                localStorage.removeItem('inventoryToken');
                setCurrentUser(null);
                setIsLoggedIn(false);
                setActivePage('Dashboard');
                setUserRole('Manager');
                setItems([]);
                setLocations([]);
              }}
            >
              Logout
            </button>
          </div>
        </header>

        {/* ROLE-BASED ACCESS */}
        {userRole === 'Staff' &&
        ['Inventory', 'Categories', 'Locations', 'Low Stock Alerts'].includes(activePage) ? (
          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <h2>Access Restricted</h2>
                <p>You don't have permission to access this page.</p>
              </div>
            </div>

            <div className="stock-empty">
              <div className="stock-empty-icon">🔒</div>
              <h3>Manager Access Required</h3>
              <p>Please contact your manager for access.</p>
            </div>
          </section>
        ) : activePage === 'Dashboard' ? (
          userRole === 'Manager' ? (
            <ManagerDashboard />
          ) : (
            <StaffDashboard onNavigate={setActivePage} />
          )
        ) : activePage === 'Inventory' ? (
          <Items
            items={items}
            setItems={setItems}
            locations={locations}
            categories={categories}
          />
        ) : activePage === 'Categories' ? (
          <Categories
            categories={categories}
            setCategories={setCategories}
          />
        ) : activePage === 'Locations' ? (
          <Locations
            locations={locations}
            setLocations={setLocations}
          />
        ) : activePage === 'Stock Management' ? (
          <StockManagement
            items={items}
            setItems={setItems}
            locations={locations}
          />
        ) : activePage === 'Stock History' ? (
          <StockHistory />
        ) : activePage === 'Low Stock Alerts' ? (
          <LowStockAlerts
            onDismiss={() =>
              setLowStockCount((prev) => Math.max(0, prev - 1))
            }
          />
        ) : (
          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <h2>{activePage}</h2>
                <p>Manage your {activePage.toLowerCase()} here.</p>
              </div>
            </div>

            <div className="stock-empty">
              <div className="stock-empty-icon">✦</div>
              <h3>{activePage} page is ready</h3>
              <p>We will build this section next.</p>
            </div>
          </section>
        )}

        {/* FOOTER */}
        <footer className="footer">
          <p>InventoryPro · Inventory Management System</p>
          <p>Made with care ✦</p>
        </footer>
      </main>
    </div>
  );
}

export default App;
