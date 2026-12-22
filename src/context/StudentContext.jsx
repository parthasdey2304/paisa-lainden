import { createContext, useState, useEffect } from 'react';
import {
  fetchStudents as getFirebaseStudents,
  fetchDeletedStudents as getFirebaseDeletedStudents,
  fetchExpenses as getFirebaseExpenses,
  addStudent as createFirebaseStudent,
  editStudent as updateFirebaseStudent,
  deleteStudent as removeFirebaseStudent,
  restoreStudent as restoreFirebaseStudent,
  permanentlyDeleteStudent as purgeFirebaseStudent,
  addPayment as recordFirebasePayment,
  deletePayment as removeFirebasePayment,
  addExpense as createFirebaseExpense,
  deleteExpense as removeFirebaseExpense,
  normalizePayment
} from '../services/firebaseService.js';

export const StudentContext = createContext();

export const StudentProvider = ({ children }) => {
  const [students, setStudents] = useState([]);
  const [deletedStudents, setDeletedStudents] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);

  const todayDate = new Date();
  const currentMonthKey = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, '0')}`;
  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey);

  const loadData = async (isInitial = false) => {
    try {
      if (!isInitial) {
        setLoading(true);
      }
      const [studentsData, expensesData, deletedData] = await Promise.all([
        getFirebaseStudents().catch(err => {
          console.warn('Firebase: Could not load students from Firestore. Checking local cache:', err);
          const saved = localStorage.getItem('student-manager-data');
          return saved ? JSON.parse(saved) : [];
        }),
        getFirebaseExpenses().catch(err => {
          console.warn('Firebase: Could not load expenses from Firestore. Checking local cache:', err);
          const saved = localStorage.getItem('student-manager-expenses');
          return saved ? JSON.parse(saved) : [];
        }),
        getFirebaseDeletedStudents().catch(err => {
          console.warn('Firebase: Could not load deleted students from Firestore:', err);
          const saved = localStorage.getItem('student-manager-deleted');
          return saved ? JSON.parse(saved) : [];
        })
      ]);

      setStudents(studentsData || []);
      setExpenses(expensesData || []);
      setDeletedStudents(deletedData || []);
      
      // Cache locally for offline reliability
      if (studentsData && studentsData.length > 0) {
        localStorage.setItem('student-manager-data', JSON.stringify(studentsData));
      }
      if (expensesData && expensesData.length > 0) {
        localStorage.setItem('student-manager-expenses', JSON.stringify(expensesData));
      }
      if (deletedData && deletedData.length > 0) {
        localStorage.setItem('student-manager-deleted', JSON.stringify(deletedData));
      }
    } catch (error) {
      console.error('Error fetching data from Firebase:', error);
      const savedStudents = localStorage.getItem('student-manager-data');
      if (savedStudents) setStudents(JSON.parse(savedStudents));
      const savedExpenses = localStorage.getItem('student-manager-expenses');
      if (savedExpenses) setExpenses(JSON.parse(savedExpenses));
      const savedDeleted = localStorage.getItem('student-manager-deleted');
      if (savedDeleted) setDeletedStudents(JSON.parse(savedDeleted));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(true);
  }, []);

  const addStudent = async (studentData) => {
    try {
      const createdStudent = await createFirebaseStudent(studentData);
      setStudents(prev => {
        const next = [...prev, createdStudent];
        localStorage.setItem('student-manager-data', JSON.stringify(next));
        return next;
      });
    } catch (error) {
      console.error('Error adding student to Firestore:', error);
      const localId = Date.now().toString();
      const fallback = {
        ...studentData,
        id: localId,
        monthlyFee: Number(studentData.monthlyFee || 0),
        classYear: studentData.classYear || '',
        payments: []
      };
      setStudents(prev => {
        const next = [...prev, fallback];
        localStorage.setItem('student-manager-data', JSON.stringify(next));
        return next;
      });
    }
  };

  const editStudent = async (id, updatedData) => {
    try {
      await updateFirebaseStudent(id, updatedData);
    } catch (error) {
      console.error('Error updating student in Firestore:', error);
    }

    setStudents(prev => {
      const next = prev.map(s =>
        s.id === id
          ? {
              ...s,
              ...updatedData,
              monthlyFee: Number(updatedData.monthlyFee ?? s.monthlyFee),
              classYear: updatedData.classYear ?? s.classYear
            }
          : s
      );
      localStorage.setItem('student-manager-data', JSON.stringify(next));
      return next;
    });
  };

  // Soft delete: moves to deleted_students collection
  const deleteStudent = async (id) => {
    const targetStudent = students.find(s => s.id === id);
    if (!targetStudent) return;

    // Optimistic UI update
    setStudents(prev => {
      const next = prev.filter(s => s.id !== id);
      localStorage.setItem('student-manager-data', JSON.stringify(next));
      return next;
    });

    setDeletedStudents(prev => {
      const next = [...prev, { ...targetStudent, deleted_at: new Date().toISOString() }];
      localStorage.setItem('student-manager-deleted', JSON.stringify(next));
      return next;
    });

    try {
      await removeFirebaseStudent(id);
    } catch (error) {
      console.error('Error archiving student in Firestore:', error);
    }
  };

  // Restore / Bring Back student from deleted_students
  const restoreStudent = async (id) => {
    const targetDeleted = deletedStudents.find(s => s.id === id);
    if (!targetDeleted) return;

    // Optimistic UI update
    setDeletedStudents(prev => {
      const next = prev.filter(s => s.id !== id);
      localStorage.setItem('student-manager-deleted', JSON.stringify(next));
      return next;
    });

    setStudents(prev => {
      const next = [...prev, targetDeleted];
      localStorage.setItem('student-manager-data', JSON.stringify(next));
      return next;
    });

    try {
      await restoreFirebaseStudent(id);
    } catch (error) {
      console.error('Error restoring student in Firestore:', error);
    }
  };

  // Permanent purge
  const permanentlyDeleteStudent = async (id) => {
    setDeletedStudents(prev => {
      const next = prev.filter(s => s.id !== id);
      localStorage.setItem('student-manager-deleted', JSON.stringify(next));
      return next;
    });

    try {
      await purgeFirebaseStudent(id);
    } catch (error) {
      console.error('Error permanently deleting student from Firestore:', error);
    }
  };

  const addPayment = async (studentId, amount, date, paymentMethod = 'online', customMonthKey = null) => {
    let monthKey = customMonthKey;
    if (!monthKey && date) {
      const [year, month] = date.split('-');
      monthKey = `${year}-${month}`;
    }

    let newPayment;
    try {
      newPayment = await recordFirebasePayment(studentId, amount, date, paymentMethod, monthKey);
    } catch (error) {
      console.error('Error adding payment to Firestore:', error);
      newPayment = normalizePayment({
        id: Date.now().toString(),
        student_id: studentId,
        amount: Number(amount),
        payment_date: date,
        month_key: monthKey,
        payment_method: paymentMethod
      });
    }

    setStudents(prev => {
      const next = prev.map(s => {
        if (s.id === studentId) {
          return {
            ...s,
            payments: [...(s.payments || []), newPayment]
          };
        }
        return s;
      });
      localStorage.setItem('student-manager-data', JSON.stringify(next));
      return next;
    });
  };

  const deletePayment = async (studentId, paymentId) => {
    try {
      await removeFirebasePayment(paymentId);
    } catch (error) {
      console.error('Error deleting payment from Firestore:', error);
    }

    setStudents(prev => {
      const next = prev.map(s => {
        if (s.id === studentId) {
          return {
            ...s,
            payments: (s.payments || []).filter(p => p.id !== paymentId)
          };
        }
        return s;
      });
      localStorage.setItem('student-manager-data', JSON.stringify(next));
      return next;
    });
  };

  const addExpense = async (amount, description, date, monthKey) => {
    let createdExpense;
    try {
      createdExpense = await createFirebaseExpense(amount, description, date, monthKey);
    } catch (error) {
      console.error('Error adding expense to Firestore:', error);
      alert('Failed to save expense to the cloud database. Please check your internet connection and try again.');
      return false;
    }

    setExpenses(prev => {
      const updated = [...prev, createdExpense];
      localStorage.setItem('student-manager-expenses', JSON.stringify(updated));
      return updated;
    });
    return true;
  };

  const deleteExpense = async (expenseId) => {
    try {
      await removeFirebaseExpense(expenseId);
    } catch (error) {
      console.error('Error deleting expense from Firestore:', error);
      alert('Failed to delete expense from the cloud database. Please check your internet connection and try again.');
      return false;
    }

    setExpenses(prev => {
      const updated = prev.filter(e => e.id !== expenseId);
      localStorage.setItem('student-manager-expenses', JSON.stringify(updated));
      return updated;
    });
    return true;
  };

  // Helper metrics for dashboard & reporting
  const totalStudents = students.length;

  const totalExpectedFees = students.reduce((sum, s) => sum + Number(s.monthlyFee || 0), 0);

  const collectedThisMonth = students.reduce((sum, s) => {
    const selectedMonthPayments = (s.payments || []).filter(p => p.monthKey === selectedMonth);
    return sum + selectedMonthPayments.reduce((pSum, p) => pSum + Number(p.amount), 0);
  }, 0);

  const pendingFees = Math.max(0, totalExpectedFees - collectedThisMonth);

  const totalRevenue = students.reduce((sum, s) => {
    const allPayments = s.payments || [];
    return sum + allPayments.reduce((pSum, p) => pSum + Number(p.amount), 0);
  }, 0);

  const pendingStudents = students.filter(s => {
    const paidThisMonth = (s.payments || [])
      .filter(p => p.monthKey === selectedMonth)
      .reduce((sum, p) => sum + Number(p.amount), 0);
    return paidThisMonth < Number(s.monthlyFee || 0);
  });

  const showFeeNotification = todayDate.getDate() >= 5 && selectedMonth === currentMonthKey && pendingStudents.length > 0;

  return (
    <StudentContext.Provider value={{
      students,
      deletedStudents,
      expenses,
      loading,
      addStudent,
      editStudent,
      deleteStudent,
      restoreStudent,
      permanentlyDeleteStudent,
      addPayment,
      deletePayment,
      addExpense,
      deleteExpense,
      totalStudents,
      totalExpectedFees,
      collectedThisMonth,
      pendingFees,
      pendingStudents,
      showFeeNotification,
      currentMonthKey,
      selectedMonth,
      setSelectedMonth,
      totalRevenue,
      refreshData: loadData
    }}>
      {children}
    </StudentContext.Provider>
  );
};
