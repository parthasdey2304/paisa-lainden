import React, { useContext, useState, useEffect, lazy, Suspense } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { StudentProvider, StudentContext } from './context/StudentContext';
import LoginPage from './components/LoginPage';
import DesktopNotificationAlert from './components/DesktopNotificationAlert';
import InteractiveBackground from './components/InteractiveBackground';
import ThemeControls from './components/ThemeControls';
import FloatingActionMenu from './components/FloatingActionMenu';
import { isAuthenticated, login } from './utils/auth';
import './index.css';

const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const StudentListPage = lazy(() => import('./pages/StudentListPage'));
const ExpensesPage = lazy(() => import('./pages/ExpensesPage'));

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

function MonthPicker() {
  const { selectedMonth, setSelectedMonth, currentMonthKey } = useContext(StudentContext);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const [year, month] = selectedMonth.split('-').map(Number);

  const changeMonth = (delta) => {
    const date = new Date(year, month - 1 + delta, 1);
    const newKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    setSelectedMonth(newKey);
  };

  const isCurrentMonth = selectedMonth === currentMonthKey;

  const dropdownOptions = Array.from({ length: 5 }, (_, i) => {
    const delta = i - 2;
    const d = new Date(year, month - 1 + delta, 1);
    const mYear = d.getFullYear();
    const mNum = String(d.getMonth() + 1).padStart(2, '0');
    return {
      key: `${mYear}-${mNum}`,
      label: `${MONTH_NAMES[d.getMonth()]} ${mYear}`,
      isNow: `${mYear}-${mNum}` === currentMonthKey
    };
  });

  // Close dropdown if clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest('.month-picker__label')) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  return (
    <div className="month-picker">
      <button
        id="month-prev-btn"
        className="month-picker__arrow"
        onClick={() => changeMonth(-1)}
        title="Previous month"
        aria-label="Previous month"
      >
        ‹
      </button>

      <div 
        className="month-picker__label" 
        style={{ position: 'relative', cursor: 'pointer' }}
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
      >
        <span className="month-picker__name">{MONTH_NAMES[month - 1]}</span>
        <span className="month-picker__year">{year}</span>
        {isCurrentMonth && <span className="month-picker__badge">NOW</span>}
        <span style={{ fontSize: '0.8rem', marginLeft: '0.5rem' }}>▼</span>

        {isDropdownOpen && (
          <div className="month-dropdown" style={{
            position: 'absolute',
            top: '100%',
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'var(--surface)',
            border: 'var(--border-width) solid var(--border)',
            zIndex: 100,
            width: '220px',
            marginTop: '0.5rem',
            boxShadow: '4px 4px 0px var(--border)'
          }}>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {dropdownOptions.map((opt, idx) => (
                <li 
                  key={opt.key}
                  style={{
                    padding: '0.75rem',
                    borderBottom: idx === 4 ? 'none' : '2px solid var(--border)',
                    background: opt.key === selectedMonth ? 'var(--warning)' : 'transparent',
                    textAlign: 'center',
                    fontWeight: opt.key === selectedMonth ? 'bold' : 'normal',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedMonth(opt.key);
                    setIsDropdownOpen(false);
                  }}
                >
                  {opt.label} {opt.isNow && <span className="month-picker__badge" style={{ transform: 'scale(0.8)' }}>NOW</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <button
        id="month-next-btn"
        className="month-picker__arrow"
        onClick={() => changeMonth(1)}
        disabled={isCurrentMonth}
        title="Next month"
        aria-label="Next month"
        style={{ opacity: isCurrentMonth ? 0.35 : 1, cursor: isCurrentMonth ? 'not-allowed' : 'pointer' }}
      >
        ›
      </button>
    </div>
  );
}

function App() {
  const location = useLocation();
  const [isLoggedIn, setIsLoggedIn] = useState(() => isAuthenticated());
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  // Theme State
  const [isDark, setIsDark] = useState(() => {
    return localStorage.getItem('theme-dark') === 'true';
  });
  const [themeColor, setThemeColor] = useState('#facc15'); // Default to yellow

  // Apply Theme
  useEffect(() => {
    // 1. Update the primary accent color across the app
    document.documentElement.style.setProperty('--warning', themeColor);

    if (isDark) {
      document.documentElement.setAttribute('data-theme', 'dark');
      // Mix the chosen color with 85% dark off-black for dark mode
      document.documentElement.style.setProperty('--background', `color-mix(in srgb, ${themeColor} 15%, #050500)`);
    } else {
      document.documentElement.removeAttribute('data-theme');
      // Mix the chosen color with 80% white to create a pale pastel background for light mode
      document.documentElement.style.setProperty('--background', `color-mix(in srgb, ${themeColor} 20%, #ffffff)`);
    }
    
    // Persist ONLY dark mode to local storage (Color reverts on refresh)
    localStorage.setItem('theme-dark', isDark);
    localStorage.removeItem('theme-color'); // Clean up old saved color
  }, [isDark, themeColor]);

  // Close mobile menu when route changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  if (!isLoggedIn) {
    return <LoginPage onLoginSuccess={() => {
      login();
      setIsLoggedIn(true);
    }} />;
  }

  return (
    <StudentProvider>
      <div className="app-container" style={{ position: 'relative', overflow: 'hidden' }}>
        <ThemeControls 
          isDark={isDark} 
          setIsDark={setIsDark} 
          themeColor={themeColor} 
          setThemeColor={setThemeColor} 
        />
        <InteractiveBackground />
        <DesktopNotificationAlert />
        <header className="header">
          {/* Logo + mobile actions (dark mode toggle + hamburger menu) */}
          <div className="header-top-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
            <h1>
              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>
              StudentManager
            </h1>

            <div className="mobile-only" style={{ gap: '0.5rem', flexShrink: 0 }}>
              {/* Mobile-only dark/light mode toggle */}
              <button
                className="btn"
                onClick={() => setIsDark(!isDark)}
                title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                style={{
                  padding: '0.4rem',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'var(--surface)',
                  border: '3px solid var(--border)',
                  boxShadow: '3px 3px 0px var(--border)',
                  width: '40px',
                  height: '40px',
                  flexShrink: 0,
                }}
              >
                {isDark ? (
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--text-main)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--text-main)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
                )}
              </button>

              {/* Mobile-only Hamburger button */}
              <button
                className="btn hamburger-btn"
                onClick={() => setIsMobileMenuOpen(prev => !prev)}
                aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={isMobileMenuOpen}
                style={{
                  padding: '0.4rem',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: isMobileMenuOpen ? 'var(--warning)' : 'var(--surface)',
                  color: isMobileMenuOpen ? '#000000' : 'var(--text-main)',
                  border: '3px solid var(--border)',
                  boxShadow: '3px 3px 0px var(--border)',
                  width: '40px',
                  height: '40px',
                  flexShrink: 0,
                }}
              >
                {isMobileMenuOpen ? (
                  <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
                )}
              </button>
            </div>
          </div>

          {/* Mobile-only collapsible Hamburger menu */}
          {isMobileMenuOpen && (
            <nav className="mobile-drawer-nav" aria-label="Mobile navigation">
              <Link
                to="/dashboard"
                className={location.pathname === '/dashboard' ? 'active' : ''}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Dashboard
              </Link>
              <Link
                to="/students"
                className={location.pathname === '/students' ? 'active' : ''}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Students
              </Link>
              <Link
                to="/expenses"
                className={location.pathname === '/' || location.pathname === '/expenses' ? 'active' : ''}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Expenses
              </Link>
            </nav>
          )}

          {/* Desktop Center nav — hidden on mobile via .desktop-only-nav */}
          <nav className="nav-links desktop-only-nav">
            <Link to="/dashboard" className={location.pathname === '/dashboard' ? 'active' : ''}>Dashboard</Link>
            <Link to="/students" className={location.pathname === '/students' ? 'active' : ''}>Students</Link>
          </nav>

          {/* Month Picker — on desktop this becomes the right grid column */}
          <MonthPicker />
        </header>

        <main>
          <Suspense fallback={
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '300px', fontWeight: 800, fontSize: '1.2rem' }}>
              Loading...
            </div>
          }>
            <Routes>
              <Route path="/" element={<ExpensesPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/students" element={<StudentListPage />} />
              <Route path="/expenses" element={<ExpensesPage />} />
            </Routes>
          </Suspense>
        </main>
        <FloatingActionMenu />
      </div>
    </StudentProvider>
  );
}

export default App;
