import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { StudentContext } from '../context/StudentContext';
import ExpenseModal from '../components/ExpenseModal';
import ConfirmModal from '../components/ConfirmModal';

const MONTH_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const MONTH_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const toDateKey = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const parseLocalDate = (raw) => {
  if (!raw || typeof raw !== 'string') return null;
  const part = raw.slice(0, 10);
  const match = part.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  const fallback = new Date(raw);
  return isNaN(fallback.getTime()) ? null : fallback;
};

const formatDisplayDate = (raw) => {
  const d = parseLocalDate(raw);
  if (!d) return raw || 'N/A';
  return `${String(d.getDate()).padStart(2, '0')} ${MONTH_SHORT[d.getMonth()]} ${d.getFullYear()}`;
};

const getWeekBounds = (dateObj) => {
  const start = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
  const dayOfWeek = start.getDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  start.setDate(start.getDate() + diffToMonday);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
  return { start, end };
};

function ExpensesPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [pressingExpenseId, setPressingExpenseId] = useState(null);
  const [expenseToDelete, setExpenseToDelete] = useState(null);
  const [isPeriodDropdownOpen, setIsPeriodDropdownOpen] = useState(false);
  const periodDropdownRef = useRef(null);
  const longPressTimerRef = useRef(null);
  const [viewMode, setViewMode] = useState('day'); // 'day' | 'week' | 'month'
  const [anchorDate, setAnchorDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  });

  const { expenses, deleteExpense, selectedMonth, setSelectedMonth, currentMonthKey } = useContext(StudentContext);

  const todayKey = useMemo(() => toDateKey(new Date()), []);

  // Keep Day/Week anchorDate synced whenever the top navbar's selectedMonth changes
  useEffect(() => {
    const anchorMonthKey = `${anchorDate.getFullYear()}-${String(anchorDate.getMonth() + 1).padStart(2, '0')}`;
    if (anchorMonthKey === selectedMonth) return;

    if (selectedMonth === currentMonthKey) {
      const now = new Date();
      setAnchorDate(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
      return;
    }

    const [y, m] = selectedMonth.split('-').map(Number);
    const maxDay = new Date(y, m, 0).getDate();
    const clampedDay = Math.min(anchorDate.getDate(), maxDay);
    setAnchorDate(new Date(y, m - 1, clampedDay));
  }, [selectedMonth, currentMonthKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const isAtCurrentPeriod = useMemo(() => {
    if (viewMode === 'day') {
      return toDateKey(anchorDate) >= todayKey;
    }
    if (viewMode === 'week') {
      const { end } = getWeekBounds(anchorDate);
      return toDateKey(end) >= todayKey;
    }
    return selectedMonth >= currentMonthKey;
  }, [viewMode, anchorDate, todayKey, selectedMonth, currentMonthKey]);

  const shiftPeriod = (delta) => {
    if (delta > 0 && isAtCurrentPeriod) return;

    if (viewMode === 'day') {
      const next = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), anchorDate.getDate() + delta);
      if (toDateKey(next) > todayKey) return;
      setAnchorDate(next);
      const nextMonthKey = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`;
      if (nextMonthKey !== selectedMonth) setSelectedMonth(nextMonthKey);
    } else if (viewMode === 'week') {
      const next = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), anchorDate.getDate() + delta * 7);
      const { start } = getWeekBounds(next);
      if (toDateKey(start) > todayKey) return;
      setAnchorDate(next);
      const nextMonthKey = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`;
      if (nextMonthKey !== selectedMonth) setSelectedMonth(nextMonthKey);
    } else {
      const [y, m] = selectedMonth.split('-').map(Number);
      const next = new Date(y, m - 1 + delta, 1);
      const nextMonthKey = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`;
      if (nextMonthKey > currentMonthKey) return;
      setSelectedMonth(nextMonthKey);
    }
  };

  // Close period dropdown on outside click or mode switch
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (periodDropdownRef.current && !periodDropdownRef.current.contains(e.target)) {
        setIsPeriodDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setIsPeriodDropdownOpen(false);
  }, [viewMode]);

  const periodDropdownOptions = useMemo(() => {
    if (viewMode === 'day') {
      return Array.from({ length: 14 }, (_, i) => {
        const d = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), anchorDate.getDate() - i);
        const key = toDateKey(d);
        return {
          key,
          date: d,
          label: `${d.getDate()} ${MONTH_SHORT[d.getMonth()]} ${d.getFullYear()}`,
          badge: key === todayKey ? 'TODAY' : null,
          isSelected: i === 0
        };
      });
    }
    if (viewMode === 'week') {
      return Array.from({ length: 12 }, (_, i) => {
        const ref = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), anchorDate.getDate() - i * 7);
        const { start, end } = getWeekBounds(ref);
        const startKey = toDateKey(start);
        const endKey = toDateKey(end);
        const sameMonth = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
        const label = sameMonth
          ? `${start.getDate()} – ${end.getDate()} ${MONTH_SHORT[end.getMonth()]} ${end.getFullYear()}`
          : `${start.getDate()} ${MONTH_SHORT[start.getMonth()]} – ${end.getDate()} ${MONTH_SHORT[end.getMonth()]} ${end.getFullYear()}`;
        const isThisWeek = todayKey >= startKey && todayKey <= endKey;
        return {
          key: startKey,
          date: start,
          label,
          badge: isThisWeek ? 'THIS WEEK' : null,
          isSelected: i === 0
        };
      });
    }
    return [];
  }, [viewMode, anchorDate, todayKey]);

  const handleSelectPeriodOption = (opt) => {
    setAnchorDate(opt.date);
    const nextMonthKey = `${opt.date.getFullYear()}-${String(opt.date.getMonth() + 1).padStart(2, '0')}`;
    if (nextMonthKey !== selectedMonth) {
      setSelectedMonth(nextMonthKey);
    }
    setIsPeriodDropdownOpen(false);
  };

  const periodInfo = useMemo(() => {
    if (viewMode === 'day') {
      const key = toDateKey(anchorDate);
      return {
        label: `${anchorDate.getDate()} ${MONTH_SHORT[anchorDate.getMonth()]} ${anchorDate.getFullYear()}`,
        badge: key === todayKey ? 'TODAY' : null,
        key
      };
    }
    if (viewMode === 'week') {
      const { start, end } = getWeekBounds(anchorDate);
      const startKey = toDateKey(start);
      const endKey = toDateKey(end);
      const sameMonth = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
      const label = sameMonth
        ? `${start.getDate()} – ${end.getDate()} ${MONTH_SHORT[end.getMonth()]} ${end.getFullYear()}`
        : `${start.getDate()} ${MONTH_SHORT[start.getMonth()]} – ${end.getDate()} ${MONTH_SHORT[end.getMonth()]} ${end.getFullYear()}`;
      const isThisWeek = todayKey >= startKey && todayKey <= endKey;
      return { label, badge: isThisWeek ? 'THIS WEEK' : null, startKey, endKey };
    }
    const [y, m] = selectedMonth.split('-').map(Number);
    return {
      label: `${MONTH_FULL[m - 1].toUpperCase()} ${y}`,
      badge: selectedMonth === currentMonthKey ? 'NOW' : null,
      monthKey: selectedMonth
    };
  }, [viewMode, anchorDate, selectedMonth, currentMonthKey, todayKey]);

  const normalizedExpenses = useMemo(() => {
    return expenses.map((e) => {
      const rawDate = e.expense_date || e.date || '';
      const d = parseLocalDate(rawDate);
      const dateKey = d ? toDateKey(d) : '';
      const monthKey = e.month_key || e.monthKey || (dateKey ? dateKey.slice(0, 7) : '');
      return { ...e, _rawDate: rawDate, _dateKey: dateKey, _monthKey: monthKey };
    });
  }, [expenses]);

  const filteredExpenses = useMemo(() => {
    return normalizedExpenses
      .filter((e) => {
        if (viewMode === 'day') {
          return e._dateKey === periodInfo.key;
        }
        if (viewMode === 'week') {
          return e._dateKey >= periodInfo.startKey && e._dateKey <= periodInfo.endKey;
        }
        // Month view: match actual expense date's month first, fallback to stored month_key if date missing
        if (e._dateKey) {
          return e._dateKey.slice(0, 7) === periodInfo.monthKey;
        }
        return e._monthKey === periodInfo.monthKey;
      })
      .sort((a, b) => (b._dateKey || '').localeCompare(a._dateKey || ''));
  }, [normalizedExpenses, viewMode, periodInfo]);

  const previousPeriodStats = useMemo(() => {
    let matches;
    let label;

    if (viewMode === 'day') {
      const prevDay = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), anchorDate.getDate() - 1);
      const prevKey = toDateKey(prevDay);
      matches = normalizedExpenses.filter((e) => e._dateKey === prevKey);
      label = "Last Day's Spend";
    } else if (viewMode === 'week') {
      const prevAnchor = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), anchorDate.getDate() - 7);
      const { start, end } = getWeekBounds(prevAnchor);
      const startKey = toDateKey(start);
      const endKey = toDateKey(end);
      matches = normalizedExpenses.filter((e) => e._dateKey >= startKey && e._dateKey <= endKey);
      label = "Last Week's Spend";
    } else {
      const [y, m] = selectedMonth.split('-').map(Number);
      const prevMonthDate = new Date(y, m - 2, 1);
      const prevMonthKey = `${prevMonthDate.getFullYear()}-${String(prevMonthDate.getMonth() + 1).padStart(2, '0')}`;
      matches = normalizedExpenses.filter((e) => {
        if (e._dateKey) {
          return e._dateKey.slice(0, 7) === prevMonthKey;
        }
        return e._monthKey === prevMonthKey;
      });
      label = "Last Month's Spend";
    }

    const total = matches.reduce((sum, e) => sum + Number(e.amount || 0), 0);
    return { label, total, count: matches.length };
  }, [normalizedExpenses, viewMode, anchorDate, selectedMonth]);

  const periodTotal = filteredExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);

  const handleDelete = (expense) => {
    setExpenseToDelete(expense);
  };

  const handleOpenCreate = () => {
    setEditingExpense(null);
    setIsModalOpen(true);
  };

  const handleEditExpense = (expense) => {
    setEditingExpense(expense);
    setIsModalOpen(true);
  };

  const clearLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    setPressingExpenseId(null);
  };

  const startLongPress = (expense, event) => {
    if (event.target.closest('button')) return;
    clearLongPress();
    setPressingExpenseId(expense.id);
    longPressTimerRef.current = setTimeout(() => {
      setPressingExpenseId(null);
      longPressTimerRef.current = null;
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(25);
        } catch {
          // ignore vibrate errors
        }
      }
      handleEditExpense(expense);
    }, 500);
  };

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  const emptyMessage =
    viewMode === 'day'
      ? `No expenses recorded on ${periodInfo.label}.`
      : viewMode === 'week'
      ? `No expenses recorded for ${periodInfo.label}.`
      : `No expenses recorded in ${periodInfo.label}.`;

  return (
    <div className="card dashboard-layout expenses-card" style={{ flexDirection: 'column', gap: '1.25rem' }}>
      {/* Header Row */}
      <div className="expenses-header-wrap">
        <div className="expenses-title-row">
          <h2 style={{ textTransform: 'uppercase', fontSize: '1.5rem', fontWeight: 800, margin: 0 }}>Expenses</h2>
          <button
            className="btn btn-primary expenses-record-btn"
            onClick={handleOpenCreate}
          >
            + Record Expense
          </button>
        </div>

        {/* Day / Week / Month Segmented Filter */}
        <div className="expenses-filter-bar">
          <div className="expenses-mode-toggle" role="tablist" aria-label="Expense time range">
            {(['day', 'week', 'month']).map((mode) => (
              <button
                key={mode}
                type="button"
                role="tab"
                aria-selected={viewMode === mode}
                className={`expenses-mode-btn ${viewMode === mode ? 'active' : ''}`}
                onClick={() => setViewMode(mode)}
              >
                {mode.toUpperCase()}
              </button>
            ))}
          </div>

          {/* Period Navigator — only shown for Day / Week (Month uses the Top Navbar picker) */}
          {viewMode !== 'month' && (
            <div className="expenses-period-nav" ref={periodDropdownRef}>
              <button
                type="button"
                className="expenses-nav-arrow"
                onClick={() => shiftPeriod(-1)}
                aria-label={`Previous ${viewMode}`}
              >
                ‹
              </button>
              <button
                type="button"
                className={`expenses-period-label ${isPeriodDropdownOpen ? 'open' : ''}`}
                onClick={() => setIsPeriodDropdownOpen(prev => !prev)}
                aria-haspopup="listbox"
                aria-expanded={isPeriodDropdownOpen}
                title={`Select ${viewMode} (shows previous ${viewMode}s)`}
              >
                <span>{periodInfo.label}</span>
                {periodInfo.badge && <span className="month-picker__badge">{periodInfo.badge}</span>}
                <span className="expenses-period-caret" aria-hidden="true">
                  {isPeriodDropdownOpen ? '▲' : '▼'}
                </span>
              </button>
              <button
                type="button"
                className="expenses-nav-arrow"
                onClick={() => shiftPeriod(1)}
                disabled={isAtCurrentPeriod}
                aria-label={`Next ${viewMode}`}
                style={{
                  opacity: isAtCurrentPeriod ? 0.35 : 1,
                  cursor: isAtCurrentPeriod ? 'not-allowed' : 'pointer'
                }}
              >
                ›
              </button>

              {isPeriodDropdownOpen && (
                <div
                  className="expenses-period-dropdown"
                  role="listbox"
                  aria-label={`Previous ${viewMode} options`}
                >
                  <div className="expenses-period-dropdown__header">
                    {viewMode === 'day' ? 'Select Day (Today & Earlier)' : 'Select Week (This Week & Earlier)'}
                  </div>
                  <ul className="expenses-period-dropdown__list">
                    {periodDropdownOptions.map((opt) => (
                      <li
                        key={opt.key}
                        role="option"
                        aria-selected={opt.isSelected}
                        className={`expenses-period-dropdown__item ${opt.isSelected ? 'active' : ''}`}
                        onClick={() => handleSelectPeriodOption(opt)}
                      >
                        <span>{opt.label}</span>
                        {opt.badge && (
                          <span className="month-picker__badge" style={{ transform: 'scale(0.85)' }}>
                            {opt.badge}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        {/* KPI Summary Row */}
        <div className="expenses-kpi-row">
          <div className="expenses-kpi-card is-month">
            <span className="expenses-kpi-label">
              {viewMode === 'day' ? 'Day Spent' : viewMode === 'week' ? 'Week Spent' : 'Month Spent'}
            </span>
            <span className="expenses-kpi-value">₹{periodTotal}</span>
            <span className="expenses-kpi-sub">
              {filteredExpenses.length} {filteredExpenses.length === 1 ? 'entry' : 'entries'}
            </span>
          </div>
          <div className="expenses-kpi-card">
            <span className="expenses-kpi-label">{previousPeriodStats.label}</span>
            <span className="expenses-kpi-value">₹{previousPeriodStats.total}</span>
            <span className="expenses-kpi-sub">{previousPeriodStats.count} recorded</span>
          </div>
        </div>
      </div>

      {/* Desktop Table */}
      <div className="table-wrapper desktop-table-only">
        {filteredExpenses.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', border: '3px solid var(--border)', background: 'var(--surface)' }}>
            <h3>{emptyMessage}</h3>
            <p style={{ marginTop: '0.5rem', color: 'var(--text-muted)' }}>
              Switch between Day, Week, or Month above, or tap + Record Expense to add one.
            </p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>Title (Spent On)</th>
                <th>Amount Spent</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredExpenses.map(expense => (
                <tr key={expense.id}>
                  <td style={{ textAlign: 'left', fontWeight: 700 }}>
                    <div className="expense-title-cell">
                      <button
                        type="button"
                        className="expense-edit-pen-btn"
                        onClick={() => handleEditExpense(expense)}
                        title={`Edit ${expense.description}`}
                        aria-label={`Edit ${expense.description}`}
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="15"
                          height="15"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.8"
                          strokeLinecap="square"
                          strokeLinejoin="miter"
                          aria-hidden="true"
                        >
                          <path d="M12 20h9" />
                          <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                        </svg>
                      </button>
                      <span>{expense.description}</span>
                    </div>
                  </td>
                  <td style={{ color: 'var(--danger)', fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>-₹{expense.amount}</td>
                  <td style={{ fontWeight: 600 }}>{formatDisplayDate(expense._rawDate)}</td>
                  <td>
                    <button
                      onClick={() => handleDelete(expense)}
                      className="btn btn-danger"
                      style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
                      title="Delete Expense"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Mobile Neo-Brutalist Expense Cards */}
      <div className="mobile-cards-only" style={{ padding: 0 }}>
        {filteredExpenses.length === 0 ? (
          <div style={{ padding: '2rem 1rem', textAlign: 'center', border: '3px solid var(--border)', background: 'var(--surface)', boxShadow: '3px 3px 0px var(--border)' }}>
            <h3 style={{ fontSize: '1rem', textTransform: 'uppercase' }}>{emptyMessage}</h3>
            <p style={{ marginTop: '0.4rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Switch Day / Week / Month above or tap + Record.
            </p>
          </div>
        ) : (
          filteredExpenses.map(expense => (
            <div
              key={expense.id}
              className={`mobile-entity-card expense-mobile-card ${pressingExpenseId === expense.id ? 'expense-card-pressing' : ''}`}
              onTouchStart={(e) => startLongPress(expense, e)}
              onTouchEnd={clearLongPress}
              onTouchMove={clearLongPress}
              onTouchCancel={clearLongPress}
              onMouseDown={(e) => startLongPress(expense, e)}
              onMouseUp={clearLongPress}
              onMouseLeave={clearLongPress}
              onContextMenu={(e) => {
                if (!e.target.closest('button')) e.preventDefault();
              }}
              title="Press and hold to edit"
            >
              <div className="mobile-entity-card__top">
                <div className="mobile-entity-card__title" style={{ flex: 1, minWidth: 0 }}>
                  {expense.description}
                </div>
                <div className="mobile-entity-card__amount">-₹{expense.amount}</div>
              </div>
              <div className="mobile-entity-card__meta">
                <span className="badge" style={{ fontSize: '0.72rem', padding: '0.2rem 0.45rem' }}>
                  {formatDisplayDate(expense._rawDate)}
                </span>
                <button
                  onClick={() => handleDelete(expense)}
                  className="btn btn-danger"
                  style={{ width: 'auto', padding: '0.35rem 0.65rem', fontSize: '0.72rem', boxShadow: '2px 2px 0px var(--border)' }}
                  title="Delete Expense"
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <ExpenseModal
        isOpen={isModalOpen}
        expense={editingExpense}
        onClose={() => {
          setIsModalOpen(false);
          setEditingExpense(null);
        }}
      />
      <ConfirmModal
        isOpen={!!expenseToDelete}
        title="Delete Expense"
        message="Are you sure you want to delete this expense? This action cannot be undone."
        onConfirm={() => {
          if (expenseToDelete) {
            deleteExpense(expenseToDelete.id);
            setExpenseToDelete(null);
          }
        }}
        onCancel={() => setExpenseToDelete(null)}
      />
    </div>
  );
}

export default ExpensesPage;
