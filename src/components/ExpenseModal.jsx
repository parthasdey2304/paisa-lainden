import React, { useState, useContext, useEffect, useRef } from 'react';
import { StudentContext } from '../context/StudentContext';

const getLocalDateString = () => {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().split('T')[0];
};

function ExpenseModal({ isOpen, onClose, expense = null }) {
  const { addExpense, editExpense, selectedMonth } = useContext(StudentContext);
  const dateInputRef = useRef(null);

  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(getLocalDateString);

  useEffect(() => {
    if (!isOpen) return;
    if (expense) {
      setAmount(expense.amount !== undefined && expense.amount !== null ? String(expense.amount) : '');
      setDescription(expense.description || '');
      const rawDate = expense.expense_date || expense.date || '';
      setDate(typeof rawDate === 'string' && rawDate.length >= 10 ? rawDate.slice(0, 10) : getLocalDateString());
    } else {
      setAmount('');
      setDescription('');
      setDate(getLocalDateString());
    }
  }, [expense, isOpen]);

  if (!isOpen) return null;

  const isEditing = Boolean(expense && expense.id);

  const openDatePicker = () => {
    const input = dateInputRef.current;
    if (!input) return;
    if (typeof input.showPicker === 'function') {
      try {
        input.showPicker();
        return;
      } catch {
        // Fallback to focus for browsers that block showPicker
      }
    }
    input.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!amount || !description) return;

    const expenseMonthKey = date ? date.slice(0, 7) : selectedMonth;
    const saved = isEditing
      ? await editExpense(expense.id, amount, description, date, expenseMonthKey)
      : await addExpense(amount, description, date, expenseMonthKey);

    if (!saved) return;

    setAmount('');
    setDescription('');
    setDate(getLocalDateString());
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 style={{ paddingRight: '0.5rem', lineHeight: 1.2 }}>
            {isEditing ? 'Edit Expense' : 'Record Expense'}
          </h2>
          <button className="close-btn" style={{ flexShrink: 0 }} onClick={onClose}>×</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>How much money I have used? (Amount)</label>
            <input
              type="number"
              className="form-control"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 500"
              required
              min="1"
            />
          </div>

          <div className="form-group">
            <label>For what thing have I used it? (Description)</label>
            <input
              type="text"
              className="form-control"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Zoom Subscription, Books..."
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="expense-date-input">Date</label>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'stretch' }}>
              <input
                ref={dateInputRef}
                id="expense-date-input"
                type="date"
                className="form-control"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                onClick={openDatePicker}
                required
                style={{ flex: 1, minWidth: 0, cursor: 'pointer' }}
              />
              <button
                type="button"
                className="btn"
                onClick={openDatePicker}
                title="Pick a date"
                aria-label="Open calendar date picker"
                style={{
                  width: 'auto',
                  padding: '0.5rem 0.9rem',
                  background: 'var(--warning)',
                  color: '#000000',
                  boxShadow: '3px 3px 0px 0px var(--border)',
                  flexShrink: 0
                }}
              >
                📅
              </button>
            </div>
          </div>

          <div style={{ marginTop: '2rem', display: 'flex', gap: '0.75rem' }}>
            {isEditing && (
              <button type="button" className="btn btn-secondary" onClick={onClose} style={{ flex: 1 }}>
                Cancel
              </button>
            )}
            <button type="submit" className="btn btn-primary" style={{ flex: 1, width: '100%' }}>
              {isEditing ? 'Save Changes' : 'Save Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ExpenseModal;
