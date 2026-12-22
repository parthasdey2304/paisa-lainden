import React, { useState, useContext, useRef } from 'react';
import { StudentContext } from '../context/StudentContext';
import ConfirmModal from './ConfirmModal';

const PaymentModal = ({ isOpen, onClose, student }) => {
  const { addPayment, deletePayment, currentMonthKey } = useContext(StudentContext);
  const dateInputRef = useRef(null);
  const [selectedMonthKey, setSelectedMonthKey] = useState(currentMonthKey);
  const [amount, setAmount] = useState('');
  const getLocalDateString = () => {
    const now = new Date();
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
    return local.toISOString().split('T')[0];
  };
  const [date, setDate] = useState(getLocalDateString);
  const [paymentMethod, setPaymentMethod] = useState('online');
  const [paymentToDelete, setPaymentToDelete] = useState(null);

  const openDatePicker = () => {
    const input = dateInputRef.current;
    if (!input) return;
    if (typeof input.showPicker === 'function') {
      try {
        input.showPicker();
        return;
      } catch {
        // Fallback to focus
      }
    }
    input.focus();
  };

  const formatMonthKey = (key) => {
    if (!key) return '';
    const [year, month] = key.split('-');
    const date = new Date(year, month - 1, 1);
    return `${date.toLocaleString('default', { month: 'long' })} ${year}`;
  };

  if (!isOpen || !student) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!amount || amount <= 0) return;
    addPayment(student.id, amount, date, paymentMethod, selectedMonthKey);
    setAmount('');
    setPaymentMethod('online');
    setSelectedMonthKey(currentMonthKey);
    onClose();
  };

  const getPaidThisMonth = () => {
    return student.payments
      .filter(p => p.monthKey === selectedMonthKey)
      .reduce((sum, p) => sum + p.amount, 0);
  };

  const pendingAmount = Math.max(0, Number(student.monthlyFee) - getPaidThisMonth());

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2 style={{ paddingRight: '0.5rem', lineHeight: 1.2 }}>Record Payment for {student.name}</h2>
          <button className="close-btn" style={{ flexShrink: 0 }} onClick={onClose}>&times;</button>
        </div>

        <div className="payment-summary-box mb-4">
          <div className="flex justify-between" style={{ marginBottom: '0.45rem' }}>
            <span className="text-muted">Monthly Fee:</span>
            <strong style={{ fontVariantNumeric: 'tabular-nums' }}>₹{student.monthlyFee}</strong>
          </div>
          <div className="flex justify-between" style={{ marginBottom: '0.45rem' }}>
            <span className="text-muted">Paid for Selected Month:</span>
            <strong style={{ color: 'var(--success)', fontVariantNumeric: 'tabular-nums' }}>₹{getPaidThisMonth()}</strong>
          </div>
          <div className="flex justify-between" style={{ paddingTop: '0.55rem', borderTop: '2px solid var(--border)' }}>
            <span className="text-muted">Pending Balance:</span>
            <strong style={{ color: 'var(--danger)', fontVariantNumeric: 'tabular-nums' }}>₹{pendingAmount}</strong>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Payment For Month</label>
            <select 
              className="form-control" 
              value={selectedMonthKey} 
              onChange={(e) => setSelectedMonthKey(e.target.value)}
            >
              {Array.from({ length: 12 }).map((_, i) => {
                const d = new Date();
                d.setMonth(d.getMonth() - i);
                const year = d.getFullYear();
                const monthNum = String(d.getMonth() + 1).padStart(2, '0');
                const monthName = d.toLocaleString('default', { month: 'long' });
                const monthKey = `${year}-${monthNum}`;
                return <option key={monthKey} value={monthKey}>{monthName} {year}</option>;
              })}
            </select>
          </div>
          <div className="form-group">
            <label>Payment Amount (₹)</label>
            <input 
              type="number" 
              className="form-control" 
              value={amount} 
              onChange={(e) => setAmount(e.target.value)} 
              required 
              min="1" 
              placeholder={`Suggest: ${pendingAmount}`}
            />
          </div>
          <div className="form-group">
            <label htmlFor="payment-date-input">Payment Date</label>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'stretch' }}>
              <input 
                ref={dateInputRef}
                id="payment-date-input"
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
          <div className="form-group">
            <label>Payment Method</label>
            <select 
              className="form-control" 
              value={paymentMethod} 
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              <option value="online">Online / UPI</option>
            </select>
          </div>
          <div className="flex gap-4 mt-4" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Record Payment</button>
          </div>
        </form>

        {student.payments.length > 0 && (
          <div className="mt-4" style={{ paddingTop: '1rem', borderTop: '2px solid var(--border)' }}>
            <h3 style={{ fontSize: '1rem', textTransform: 'uppercase', marginBottom: '0.75rem' }}>Payment History</h3>
            <ul className="payment-history-list">
              {[...student.payments].reverse().map(p => (
                <li key={p.id} className="payment-history-item">
                  <div className="payment-history-info">
                    <div className="payment-history-top">
                      <span>{new Date(p.date).toLocaleDateString()}</span>
                      <strong>₹{p.amount}</strong>
                    </div>
                    <div className="payment-history-meta">
                      For: {formatMonthKey(p.monthKey)} • {p.paymentMethod || p.payment_method || 'online'}
                    </div>
                  </div>
                  <button 
                    type="button" 
                    className="btn btn-danger payment-history-delete-btn"
                    onClick={() => setPaymentToDelete(p.id)}
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <ConfirmModal 
        isOpen={!!paymentToDelete}
        title="Delete Payment"
        message="Are you sure you want to delete this payment? This action cannot be undone."
        onConfirm={() => {
          deletePayment(student.id, paymentToDelete);
          setPaymentToDelete(null);
        }}
        onCancel={() => setPaymentToDelete(null)}
      />
    </div>
  );
};

export default PaymentModal;
