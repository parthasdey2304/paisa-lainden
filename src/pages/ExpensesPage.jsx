import React, { useContext, useState } from 'react';
import { StudentContext } from '../context/StudentContext';
import ExpenseModal from '../components/ExpenseModal';
import ConfirmModal from '../components/ConfirmModal';

function ExpensesPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState(null);
  const { expenses, deleteExpense, selectedMonth } = useContext(StudentContext);

  // Optionally filter by selectedMonth if we want this page to be monthly,
  // or just show all expenses and group them by month.
  // The user said "a list of all the expenses that I have made", so let's show all,
  // but maybe sort by date descending.
  const sortedExpenses = [...expenses].sort((a, b) => new Date(b.expense_date) - new Date(a.expense_date));

  const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const thisMonthExpenses = expenses
    .filter(e => e.month_key === selectedMonth)
    .reduce((sum, e) => sum + Number(e.amount), 0);

  const handleDelete = (expense) => {
    setExpenseToDelete(expense);
  };

  return (
    <div className="card dashboard-layout" style={{ flexDirection: 'column' }}>
      {/* Desktop Header (unchanged) */}
      <div className="desktop-table-only" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <h2 style={{ textTransform: 'uppercase', fontSize: '1.5rem', margin: 0 }}>All Expenses</h2>
          
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <button 
              className="btn btn-primary" 
              style={{ padding: '0.5rem 1rem', fontSize: '1rem' }}
              onClick={() => setIsModalOpen(true)}
            >
              + Record Expense
            </button>
            <div className="badge badge-warning" style={{ fontSize: '1rem', padding: '0.5rem 1rem' }}>
              This Month: ₹{thisMonthExpenses}
            </div>
            <div className="badge" style={{ fontSize: '1rem', padding: '0.5rem 1rem' }}>
              Total: ₹{totalExpenses}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Header & 2-col KPI Summary (<= 768px only) */}
      <div className="mobile-cards-only expenses-header" style={{ padding: 0 }}>
        <div className="expenses-title-row">
          <h2 style={{ textTransform: 'uppercase', fontSize: '1.5rem', margin: 0 }}>All Expenses</h2>
          <button 
            className="btn btn-primary"
            onClick={() => setIsModalOpen(true)}
          >
            + Record
          </button>
        </div>
        <div className="expenses-kpi-row">
          <div className="expenses-kpi-card is-month">
            <span className="expenses-kpi-label">This Month</span>
            <span className="expenses-kpi-value">₹{thisMonthExpenses}</span>
          </div>
          <div className="expenses-kpi-card">
            <span className="expenses-kpi-label">Total Expenses</span>
            <span className="expenses-kpi-value">₹{totalExpenses}</span>
          </div>
        </div>
      </div>

      {/* Desktop Table (unchanged) */}
      <div className="table-wrapper desktop-table-only">
        {sortedExpenses.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', border: '3px solid var(--border)', background: 'var(--surface)' }}>
            <h3>No expenses recorded yet.</h3>
            <p>Use the + button at the bottom right to add an expense.</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Description</th>
                <th>Amount (₹)</th>
                <th>Month Applied</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {sortedExpenses.map(expense => (
                <tr key={expense.id}>
                  <td>{expense.expense_date}</td>
                  <td style={{ textAlign: 'left', fontWeight: 'bold' }}>{expense.description}</td>
                  <td style={{ color: 'var(--danger)', fontWeight: 'bold' }}>₹{expense.amount}</td>
                  <td>{expense.month_key}</td>
                  <td>
                    <button 
                      onClick={() => handleDelete(expense)}
                      className="btn btn-danger"
                      style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }}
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

      {/* Mobile Neo-Brutalist Expense Cards (<= 768px only) */}
      <div className="mobile-cards-only" style={{ padding: 0 }}>
        {sortedExpenses.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', border: '3px solid var(--border)', background: 'var(--surface)' }}>
            <h3>No expenses recorded yet.</h3>
            <p>Use the + button at the bottom right to add an expense.</p>
          </div>
        ) : (
          sortedExpenses.map(expense => (
            <div key={expense.id} className="mobile-entity-card">
              <div className="mobile-entity-card__top">
                <div className="mobile-entity-card__title" style={{ flex: 1, minWidth: 0 }}>
                  {expense.description}
                </div>
                <div className="mobile-entity-card__amount">-₹{expense.amount}</div>
              </div>
              <div className="mobile-entity-card__meta">
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  <span className="badge" style={{ fontSize: '0.68rem', padding: '0.15rem 0.4rem' }}>{expense.expense_date}</span>
                  <span className="badge badge-warning" style={{ fontSize: '0.68rem', padding: '0.15rem 0.4rem', color: '#000000' }}>{expense.month_key}</span>
                </div>
                <button
                  onClick={() => handleDelete(expense)}
                  className="btn btn-danger"
                  style={{ width: 'auto', padding: '0.35rem 0.65rem', fontSize: '0.72rem', boxShadow: '2px 2px 0px var(--border)' }}
                  title="Delete Expense"
                >
                  🗑️ Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <ExpenseModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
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
