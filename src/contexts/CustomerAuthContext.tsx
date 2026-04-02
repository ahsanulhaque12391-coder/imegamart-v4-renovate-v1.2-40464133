import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';

export interface Customer {
  id: number;
  name: string;
  email: string;
  phone?: string;
  address?: string;
}

interface CustomerAuthContextType {
  customer: Customer | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string, phone?: string) => Promise<void>;
  logout: () => void;
  updateProfile: (data: Partial<Customer>) => Promise<void>;
}

const CustomerAuthContext = createContext<CustomerAuthContextType | null>(null);

const API = '/api/customer-auth.php';

export function CustomerAuthProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);

  const getToken = () => localStorage.getItem('customer_token');
  const setToken = (t: string) => localStorage.setItem('customer_token', t);
  const clearToken = () => localStorage.removeItem('customer_token');

  const verify = useCallback(async () => {
    const token = getToken();
    if (!token) { setLoading(false); return; }
    try {
      const res = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify', token }),
      });
      const json = await res.json();
      if (json.valid && json.customer) {
        setCustomer(json.customer);
      } else {
        clearToken();
        setCustomer(null);
      }
    } catch {
      clearToken();
      setCustomer(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => { verify(); }, [verify]);

  const login = async (email: string, password: string) => {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'login', email, password }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Login failed');
    setToken(json.token);
    setCustomer(json.customer);
  };

  const signup = async (name: string, email: string, password: string, phone?: string) => {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'signup', name, email, password, phone }),
    });
    let json: any;
    try {
      json = await res.json();
    } catch {
      throw new Error('সার্ভার থেকে সঠিক রেসপন্স পাওয়া যায়নি');
    }
    if (!res.ok) throw new Error(json.error || 'Signup failed');
    setToken(json.token);
    setCustomer(json.customer);
  };

  const logout = () => {
    const token = getToken();
    if (token) {
      fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout', token }),
      }).catch(() => {});
    }
    clearToken();
    setCustomer(null);
  };

  const updateProfile = async (data: Partial<Customer>) => {
    const token = getToken();
    if (!token) throw new Error('Not logged in');
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update_profile', token, ...data }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Update failed');
    // Refresh customer data
    await verify();
  };

  return (
    <CustomerAuthContext.Provider value={{ customer, loading, login, signup, logout, updateProfile }}>
      {children}
    </CustomerAuthContext.Provider>
  );
}

export function useCustomerAuth() {
  const ctx = useContext(CustomerAuthContext);
  if (!ctx) throw new Error('useCustomerAuth must be used within CustomerAuthProvider');
  return ctx;
}
