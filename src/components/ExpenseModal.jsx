import React, { useState, useContext, useRef } from 'react';
import { StudentContext } from '../context/StudentContext';

const getLocalDateString = () => {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().split('T')[0];
};

function ExpenseModal({ isOpen, onClose }) {
  const { addExpense, selectedMonth } = useContext(StudentContext);
  const dateInputRef = useRef(null);

  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(getLocalDateString);

  if (!isOpen) return null;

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

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!amount || !description) return;

    const expenseMonthKey = date ? date.slice(0, 7) : selectedMonth;
    addExpense(amount, description, date, expenseMonthKey);

    setAmount('');
    setDescription('');
    setDate(getLocalDateString());
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Record Expense</h2>
          <button className="close-btn" onClick={onClose}>×</button>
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

          <div style={{ marginTop: '2rem' }}>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              Save Expense
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ExpenseModal;
