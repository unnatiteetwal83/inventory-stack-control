
import { useState } from 'react';
import './App.css';
import ManagerDashboard from './ManagerDashboard';
import StaffDashboard from './StaffDashboard';
import Items from './Items';
import Categories from './Categories';
import Locations from './Locations';
import StockManagement from './StockManagement';
import StockHistory from './StockHistory';
import LowStockAlerts from './LowStockAlerts';
import Login from './Login';
function App() {
  const [categories, setCategories] = useState([]);
  const [activePage, setActivePage] = useState('Dashboard');
  const [userRole, setUserRole] = useState('Manager');
 const [lowStockCount, setLowStockCount] = useState(3);
  const [items, setItems] = useState([]);
  const [locations, setLocations] = useState([]);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
const handleLogin = ({ email, password }) => {
  const normalizedEmail = email.trim().toLowerCase();

  if (!password) return;

  if (normalizedEmail === 'manager@inventorypro.com') {
    setUserRole('Manager');
    setActivePage('Dashboard');
    setIsLoggedIn(true);
  } else if (normalizedEmail === 'staff@inventorypro.com') {
    setUserRole('Staff');
    setActivePage('Dashboard');
    setIsLoggedIn(true);
  } else {
    alert('Invalid demo email. Please try again.');
  }
};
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
if (!isLoggedIn) {
  return <Login onLogin={handleLogin} />;
}

if (!isLoggedIn) {
  return <Login onLogin={handleLogin} />;
}

return (
  <div className="app">
    

      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">✦</span>
          Inventory<span>Pro</span>
        </div>

        <p className="menu-heading">WORKSPACE</p>

        <nav className="sidebar-nav">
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

{item.label === 'Low Stock Alerts' && lowStockCount > 0 && (
  <span className="low-stock-nav-badge">
    {lowStockCount}
  </span>
)}
    </button>
  ))}
</nav>

        <div className="sidebar-bottom">
          <div className="user-avatar">A</div>
          <div>
            <h4>Administrator</h4>
            <p>Inventory Manager</p>
          </div>
        </div>
      </aside>

      {/* MAIN DASHBOARD */}
      <main className="main-content">

        <header className="topbar">
         

          <div>
            <p className="breadcrumb">WORKSPACE / {activePage.toUpperCase()}</p>
            <h1>{activePage}</h1>
            <p className="welcome-text">
              Here's what's happening with your inventory today.
            </p>
          </div>

         
<div className="topbar-actions">
  <div className="role-switcher">
    <button
      type="button"
      onClick={() => {
        setUserRole('Manager');
        setActivePage('Dashboard');
      }}
      className={userRole === 'Manager' ? 'active' : ''}
    >
      Manager
    </button>

    <button
      type="button"
      onClick={() => {
        setUserRole('Staff');
        setActivePage('Dashboard');
      }}
      className={userRole === 'Staff' ? 'active' : ''}
    >
      Staff
    </button>
  </div>

  <button className="notification-btn" aria-label="Notifications">
    ♡
  </button>

  <div className="top-profile">A</div>
  <button
  type="button"
  className="logout-btn"
  onClick={() => {
    setIsLoggedIn(false);
    setActivePage('Dashboard');
    setUserRole('Manager');
  }}
>
  Logout
</button>
</div>

        </header>

        
{userRole === 'Staff' &&
['Inventory', 'Categories', 'Locations', 'Low Stock Alerts'].includes(activePage)? (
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
    <StaffDashboard />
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
  <Locations locations={locations} setLocations={setLocations} />
) : activePage === 'Stock Management' ? (
  <StockManagement items={items} setItems={setItems} locations={locations} />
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


        <footer className="footer">
          <p>InventoryPro · Inventory Management System</p>
          <p>Made with care ✦</p>
        </footer>

      </main>
    </div>
  );
}

export default App;
