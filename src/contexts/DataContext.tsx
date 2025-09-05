import React, { createContext, useContext, useState, useEffect } from 'react';
import { Note, Goal, PlanItem, Drawing, Subscription, BudgetSettings, Transaction } from '../types/planner';
import { useAuth } from './AuthContext';
import { supabase } from '../lib/supabase';

interface StoredNote {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  tags?: string[];
  linkedPlans?: string[];
}

interface StoredGoal {
  id: string;
  title: string;
  description: string;
  targetDate: string;
  createdAt: string;
  progress: number;
  status: 'not-started' | 'in-progress' | 'completed' | 'paused';
}

interface StoredPlan {
  id: string;
  title: string;
  description?: string;
  date: string;
  startTime?: string;
  endTime?: string;
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
  linkedNotes?: string[];
}

interface StoredDrawing {
  id: string;
  title: string;
  data: string;
  createdAt: string;
}

interface StoredSubscription {
  id: string;
  name: string;
  description?: string;
  cost: number;
  currency: string;
  billingCycle: 'monthly' | 'yearly' | 'weekly' | 'daily' | 'one-time';
  nextPayment: string;
  isActive: boolean;
  category: string;
  createdAt: string;
}

interface StoredTransaction {
  id: string;
  amount: number;
  description: string;
  date: string;
  type: 'income' | 'expense' | 'subscription';
  category: string;
  subscriptionId?: string;
  createdAt: string;
}

interface DataContextType {
  notes: Note[];
  goals: Goal[];
  plans: PlanItem[];
  drawings: Drawing[];
  subscriptions: Subscription[];
  budgetSettings: BudgetSettings;
  transactions: Transaction[];
  addNote: (note: Omit<Note, 'id' | 'createdAt'>) => void;
  updateNote: (id: string, updates: Partial<Note>) => void;
  deleteNote: (id: string) => void;
  addGoal: (goal: Omit<Goal, 'id' | 'createdAt'>) => void;
  updateGoal: (id: string, updates: Partial<Goal>) => void;
  deleteGoal: (id: string) => void;
  addPlan: (plan: Omit<PlanItem, 'id'>) => void;
  updatePlan: (id: string, updates: Partial<PlanItem>) => void;
  deletePlan: (id: string) => void;
  addDrawing: (drawing: Omit<Drawing, 'id' | 'createdAt'>) => void;
  deleteDrawing: (id: string) => void;
  addSubscription: (subscription: Omit<Subscription, 'id' | 'createdAt'>) => void;
  updateSubscription: (id: string, updates: Partial<Subscription>) => void;
  deleteSubscription: (id: string) => void;
  updateBudgetSettings: (settings: Partial<BudgetSettings>) => void;
  addTransaction: (transaction: Omit<Transaction, 'id'>) => void;
  clearAllData: () => void;
  syncToCloud: () => Promise<void>;
  syncFromCloud: () => Promise<void>;
  lastSyncTime: Date | null;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, syncMode, isOnline } = useAuth();
  const [notes, setNotes] = useState<Note[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [drawings, setDrawings] = useState<Drawing[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgetSettings, setBudgetSettings] = useState<BudgetSettings>({
    monthlyBudget: 0,
    currency: 'USD',
    notifications: true,
    warningThreshold: 80,
  });
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);

  // Load data from localStorage on mount
  useEffect(() => {
    const loadData = () => {
      try {
        const savedNotes = localStorage.getItem('planner-notes');
        const savedGoals = localStorage.getItem('planner-goals');
        const savedPlans = localStorage.getItem('planner-plans');
        const savedDrawings = localStorage.getItem('planner-drawings');
        const savedSubscriptions = localStorage.getItem('planner-subscriptions');
        const savedTransactions = localStorage.getItem('planner-transactions');
        const savedBudgetSettings = localStorage.getItem('planner-budget-settings');

        if (savedNotes) {
          const parsedNotes: StoredNote[] = JSON.parse(savedNotes);
          setNotes(parsedNotes.map((note) => ({
            ...note,
            createdAt: new Date(note.createdAt)
          })));
        }
        
        if (savedGoals) {
          const parsedGoals: StoredGoal[] = JSON.parse(savedGoals);
          setGoals(parsedGoals.map((goal) => ({
            ...goal,
            targetDate: new Date(goal.targetDate),
            createdAt: new Date(goal.createdAt)
          })));
        }
        
        if (savedPlans) {
          const parsedPlans: StoredPlan[] = JSON.parse(savedPlans);
          setPlans(parsedPlans.map((plan) => ({
            ...plan,
            date: new Date(plan.date),
            startTime: plan.startTime ? new Date(plan.startTime) : undefined,
            endTime: plan.endTime ? new Date(plan.endTime) : undefined
          })));
        }
        
        if (savedDrawings) {
          const parsedDrawings: StoredDrawing[] = JSON.parse(savedDrawings);
          setDrawings(parsedDrawings.map((drawing) => ({
            ...drawing,
            createdAt: new Date(drawing.createdAt)
          })));
        }
        
        if (savedSubscriptions) {
          const parsedSubscriptions: StoredSubscription[] = JSON.parse(savedSubscriptions);
          setSubscriptions(parsedSubscriptions.map((sub) => ({
            ...sub,
            nextPayment: new Date(sub.nextPayment),
            createdAt: new Date(sub.createdAt)
          })));
        }
        
        if (savedTransactions) {
          const parsedTransactions: StoredTransaction[] = JSON.parse(savedTransactions);
          setTransactions(parsedTransactions.map((transaction) => ({
            ...transaction,
            date: new Date(transaction.date)
          })));
        }
        
        if (savedBudgetSettings) {
          setBudgetSettings(JSON.parse(savedBudgetSettings));
        }
        
        const savedSyncTime = localStorage.getItem('planner-last-sync');
        if (savedSyncTime) {
          setLastSyncTime(new Date(savedSyncTime));
        }
      } catch (error) {
        console.error('Error loading data from localStorage:', error);
      }
    };

    loadData();
  }, []);

  // Save data to localStorage whenever state changes
  useEffect(() => {
    localStorage.setItem('planner-notes', JSON.stringify(notes));
  }, [notes]);

  useEffect(() => {
    localStorage.setItem('planner-goals', JSON.stringify(goals));
  }, [goals]);

  useEffect(() => {
    localStorage.setItem('planner-plans', JSON.stringify(plans));
  }, [plans]);

  useEffect(() => {
    localStorage.setItem('planner-drawings', JSON.stringify(drawings));
  }, [drawings]);

  useEffect(() => {
    localStorage.setItem('planner-subscriptions', JSON.stringify(subscriptions));
  }, [subscriptions]);

  useEffect(() => {
    localStorage.setItem('planner-transactions', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('planner-budget-settings', JSON.stringify(budgetSettings));
  }, [budgetSettings]);

  // Auto-sync when user changes and sync mode is cloud
  useEffect(() => {
    if (user && syncMode === 'cloud' && isOnline) {
      syncFromCloud();
    }
  }, [user, syncMode, isOnline, syncFromCloud]);

  // Auto-sync changes to cloud when in cloud mode
  useEffect(() => {
    if (user && syncMode === 'cloud' && isOnline) {
      const timeoutId = setTimeout(() => {
        syncToCloud();
      }, 2000); // Debounce sync by 2 seconds
      
      return () => clearTimeout(timeoutId);
    }
  }, [notes, goals, plans, drawings, subscriptions, transactions, budgetSettings, user, syncMode, isOnline, syncToCloud]);
  
  const generateId = () => crypto.randomUUID();

  const addNote = (noteData: Omit<Note, 'id' | 'createdAt'>) => {
    const newNote: Note = {
      ...noteData,
      id: generateId(),
      createdAt: new Date(),
    };
    setNotes(prev => [...prev, newNote]);
  };

  const updateNote = (id: string, updates: Partial<Note>) => {
    setNotes(prev => prev.map(note => 
      note.id === id ? { ...note, ...updates } : note
    ));
  };

  const deleteNote = (id: string) => {
    setNotes(prev => prev.filter(note => note.id !== id));
  };

  const addGoal = (goalData: Omit<Goal, 'id' | 'createdAt'>) => {
    const newGoal: Goal = {
      ...goalData,
      id: generateId(),
      createdAt: new Date(),
    };
    setGoals(prev => [...prev, newGoal]);
  };

  const updateGoal = (id: string, updates: Partial<Goal>) => {
    setGoals(prev => prev.map(goal => 
      goal.id === id ? { ...goal, ...updates } : goal
    ));
  };

  const deleteGoal = (id: string) => {
    setGoals(prev => prev.filter(goal => goal.id !== id));
  };

  const addPlan = (planData: Omit<PlanItem, 'id'>) => {
    const newPlan: PlanItem = {
      ...planData,
      id: generateId(),
    };
    setPlans(prev => [...prev, newPlan]);
  };

  const updatePlan = (id: string, updates: Partial<PlanItem>) => {
    setPlans(prev => prev.map(plan => 
      plan.id === id ? { ...plan, ...updates } : plan
    ));
  };

  const deletePlan = (id: string) => {
    setPlans(prev => prev.filter(plan => plan.id !== id));
  };

  const addDrawing = (drawingData: Omit<Drawing, 'id' | 'createdAt'>) => {
    const newDrawing: Drawing = {
      ...drawingData,
      id: generateId(),
      createdAt: new Date(),
    };
    setDrawings(prev => [...prev, newDrawing]);
  };

  const deleteDrawing = (id: string) => {
    setDrawings(prev => prev.filter(drawing => drawing.id !== id));
  };

  const addSubscription = (subscriptionData: Omit<Subscription, 'id' | 'createdAt'>) => {
    const newSubscription: Subscription = {
      ...subscriptionData,
      id: generateId(),
      createdAt: new Date(),
    };
    setSubscriptions(prev => [...prev, newSubscription]);
  };

  const updateSubscription = (id: string, updates: Partial<Subscription>) => {
    setSubscriptions(prev => prev.map(sub => 
      sub.id === id ? { ...sub, ...updates } : sub
    ));
  };

  const deleteSubscription = (id: string) => {
    setSubscriptions(prev => prev.filter(sub => sub.id !== id));
  };

  const updateBudgetSettings = (settings: Partial<BudgetSettings>) => {
    setBudgetSettings(prev => ({ ...prev, ...settings }));
  };

  const addTransaction = (transactionData: Omit<Transaction, 'id'>) => {
    const newTransaction: Transaction = {
      ...transactionData,
      id: generateId(),
    };
    setTransactions(prev => [...prev, newTransaction]);
  };

  const clearAllData = () => {
    setNotes([]);
    setGoals([]);
    setPlans([]);
    setDrawings([]);
    setSubscriptions([]);
    setTransactions([]);
    setBudgetSettings({
      monthlyBudget: 0,
      currency: 'USD',
      notifications: true,
      warningThreshold: 80,
    });
    localStorage.removeItem('planner-notes');
    localStorage.removeItem('planner-goals');
    localStorage.removeItem('planner-plans');
    localStorage.removeItem('planner-drawings');
    localStorage.removeItem('planner-subscriptions');
    localStorage.removeItem('planner-transactions');
    localStorage.removeItem('planner-budget-settings');
  };

  const syncToCloud = async () => {
    if (!user || syncMode !== 'cloud' || !isOnline) return;

    try {
      if (import.meta.env.DEV) {
        console.log('Starting sync to cloud for user:', user.id);
      }
      
      const dataToSync = [
        { type: 'notes', data: notes },
        { type: 'goals', data: goals },
        { type: 'plans', data: plans },
        { type: 'drawings', data: drawings },
        { type: 'subscriptions', data: subscriptions },
        { type: 'transactions', data: transactions },
        { type: 'budget_settings', data: budgetSettings },
      ];
      
      const syncPromises = dataToSync.map(async (item) => {
        if (import.meta.env.DEV) {
          console.log(`Syncing ${item.type}:`, Array.isArray(item.data) ? item.data.length : 'object', 'items');
        }
        
        const { error } = await supabase
          .from('user_data')
          .upsert({
            user_id: user.id,
            data_type: item.type as 'notes' | 'goals' | 'plans' | 'drawings' | 'subscriptions' | 'transactions' | 'budget_settings',
            data: item.data,
            updated_at: new Date().toISOString(),
          }, {
            onConflict: 'user_id,data_type'
          });
        
        if (error) {
          console.error(`Error syncing ${item.type}:`, error);
          throw new Error(`Failed to sync ${item.type}: ${error.message}`);
        }
      });
      
      await Promise.all(syncPromises);
      
      const now = new Date();
      setLastSyncTime(now);
      localStorage.setItem('planner-last-sync', now.toISOString());
      
      if (import.meta.env.DEV) {
        console.log('Sync to cloud completed successfully');
      }
    } catch (error) {
      console.error('Error syncing to cloud:', error);
      throw error;
    }
  };

  const syncFromCloud = async () => {
    if (!user || syncMode !== 'cloud' || !isOnline) return;

    try {
      if (import.meta.env.DEV) {
        console.log('Starting sync from cloud for user:', user.id);
      }
      
      const { data, error } = await supabase
        .from('user_data')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false });

      if (error) {
        console.error('Supabase query error:', error);
        throw new Error(`Failed to fetch user data: ${error.message}`);
      }

      if (data && data.length > 0) {
        if (import.meta.env.DEV) {
          console.log('Received data from cloud:', data.length, 'records');
        }
        
        data.forEach((item) => {
          if (import.meta.env.DEV) {
            console.log(`Processing ${item.data_type}:`, Array.isArray(item.data) ? item.data.length : 'object', 'items');
          }
          
          try {
            switch (item.data_type) {
            case 'notes': {
              const notesData = Array.isArray(item.data) ? item.data : [];
              setNotes(notesData.map((note: StoredNote) => ({
                ...note,
                createdAt: note.createdAt ? new Date(note.createdAt) : new Date(),
                linkedPlans: Array.isArray(note.linkedPlans) ? note.linkedPlans : [],
                tags: Array.isArray(note.tags) ? note.tags : []
              })));
              break;
            }
            case 'goals': {
              const goalsData = Array.isArray(item.data) ? item.data : [];
              setGoals(goalsData.map((goal: StoredGoal) => ({
                ...goal,
                targetDate: goal.targetDate ? new Date(goal.targetDate) : new Date(),
                createdAt: goal.createdAt ? new Date(goal.createdAt) : new Date(),
                progress: typeof goal.progress === 'number' ? goal.progress : 0,
                status: ['not-started', 'in-progress', 'completed', 'paused'].includes(goal.status) ? goal.status : 'not-started'
              })));
              break;
            }
            case 'plans': {
              const plansData = Array.isArray(item.data) ? item.data : [];
              setPlans(plansData.map((plan: StoredPlan) => ({
                ...plan,
                date: plan.date ? new Date(plan.date) : new Date(),
                startTime: plan.startTime ? new Date(plan.startTime) : undefined,
                endTime: plan.endTime ? new Date(plan.endTime) : undefined,
                completed: Boolean(plan.completed),
                priority: ['low', 'medium', 'high'].includes(plan.priority) ? plan.priority : 'medium',
                linkedNotes: Array.isArray(plan.linkedNotes) ? plan.linkedNotes : []
              })));
              break;
            }
            case 'drawings': {
              const drawingsData = Array.isArray(item.data) ? item.data : [];
              setDrawings(drawingsData.map((drawing: StoredDrawing) => ({
                ...drawing,
                createdAt: drawing.createdAt ? new Date(drawing.createdAt) : new Date(),
                data: typeof drawing.data === 'string' ? drawing.data : ''
              })));
              break;
            }
            case 'subscriptions': {
              const subscriptionsData = Array.isArray(item.data) ? item.data : [];
              setSubscriptions(subscriptionsData.map((sub: StoredSubscription) => ({
                ...sub,
                nextPayment: sub.nextPayment ? new Date(sub.nextPayment) : new Date(),
                createdAt: sub.createdAt ? new Date(sub.createdAt) : new Date(),
                cost: typeof sub.cost === 'number' ? sub.cost : 0,
                isActive: Boolean(sub.isActive),
                billingCycle: ['monthly', 'yearly', 'weekly', 'daily', 'one-time'].includes(sub.billingCycle) ? sub.billingCycle : 'monthly'
              })));
              break;
            }
            case 'transactions': {
              const transactionsData = Array.isArray(item.data) ? item.data : [];
              setTransactions(transactionsData.map((transaction: StoredTransaction) => ({
                ...transaction,
                date: transaction.date ? new Date(transaction.date) : new Date(),
                amount: typeof transaction.amount === 'number' ? transaction.amount : 0,
                type: ['income', 'expense', 'subscription'].includes(transaction.type) ? transaction.type : 'expense'
              })));
              break;
            }
            case 'budget_settings':
              if (item.data && typeof item.data === 'object') {
                setBudgetSettings({
                  monthlyBudget: typeof item.data.monthlyBudget === 'number' ? item.data.monthlyBudget : 0,
                  currency: typeof item.data.currency === 'string' ? item.data.currency : 'USD',
                  notifications: Boolean(item.data.notifications),
                  warningThreshold: typeof item.data.warningThreshold === 'number' ? item.data.warningThreshold : 80
                });
              }
              break;
          }
          } catch (itemError) {
            console.error(`Error processing ${item.data_type}:`, itemError);
          }
        });
        
        const now = new Date();
        setLastSyncTime(now);
        localStorage.setItem('planner-last-sync', now.toISOString());
        
        if (import.meta.env.DEV) {
          console.log('Sync from cloud completed successfully');
        }
      } else {
        if (import.meta.env.DEV) {
          console.log('No data found in cloud for user');
        }
      }
    } catch (error) {
      console.error('Error syncing from cloud:', error);
      throw error;
    }
  };

  return (
    <DataContext.Provider value={{
      notes,
      goals,
      plans,
      drawings,
      subscriptions,
      budgetSettings,
      transactions,
      addNote,
      updateNote,
      deleteNote,
      addGoal,
      updateGoal,
      deleteGoal,
      addPlan,
      updatePlan,
      deletePlan,
      addDrawing,
      deleteDrawing,
      addSubscription,
      updateSubscription,
      deleteSubscription,
      updateBudgetSettings,
      addTransaction,
      clearAllData,
      syncToCloud,
      syncFromCloud,
      lastSyncTime,
    }}>
      {children}
    </DataContext.Provider>
  );
};