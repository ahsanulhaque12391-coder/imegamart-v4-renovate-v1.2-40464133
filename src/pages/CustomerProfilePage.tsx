import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useCustomerAuth } from '@/contexts/CustomerAuthContext';
import { toast } from 'sonner';
import { Loader2, User, Save, LogOut, Package, Truck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getOrders, type ApiOrder } from '@/services/api';

export default function CustomerProfilePage() {
  const { customer, loading: authLoading, updateProfile, logout } = useCustomerAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [saving, setSaving] = useState(false);
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  useEffect(() => {
    if (!authLoading && !customer) navigate('/login');
  }, [authLoading, customer, navigate]);

  useEffect(() => {
    if (customer) {
      setName(customer.name || '');
      setPhone(customer.phone || '');
      setAddress(customer.address || '');
      // Load orders by phone
      if (customer.phone) {
        setOrdersLoading(true);
        getOrders().then(all => {
          const mine = all.filter(o => o.customer_phone === customer.phone || (o as any).customer_email === customer.email);
          setOrders(mine);
        }).catch(() => {}).finally(() => setOrdersLoading(false));
      }
    }
  }, [customer]);

  if (authLoading || !customer) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ name, phone, address });
      toast.success('প্রোফাইল আপডেট হয়েছে');
    } catch (err: any) {
      toast.error(err.message);
    }
    setSaving(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
    toast.success('লগআউট সফল');
  };

  const statusLabels: Record<string, string> = {
    pending: 'পেন্ডিং', confirmed: 'কনফার্মড', processing: 'প্রসেসিং',
    shipped: 'শিপড', delivered: 'ডেলিভারড', cancelled: 'বাতিল',
  };

  const statusColors: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-800', confirmed: 'bg-blue-100 text-blue-800',
    processing: 'bg-purple-100 text-purple-800', shipped: 'bg-indigo-100 text-indigo-800',
    delivered: 'bg-emerald-100 text-emerald-800', cancelled: 'bg-red-100 text-red-800',
  };

  return (
    <div className="container max-w-2xl py-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-heading font-bold flex items-center gap-2">
          <User className="w-5 h-5" /> আমার প্রোফাইল
        </h1>
        <Button variant="outline" size="sm" onClick={handleLogout}>
          <LogOut className="w-4 h-4 mr-1" /> লগআউট
        </Button>
      </div>

      <div className="bg-card border rounded-2xl p-5 md:p-6">
        <h2 className="text-sm font-heading font-semibold mb-4">ব্যক্তিগত তথ্য</h2>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-1 block">নাম</label>
            <input type="text" value={name} onChange={e => setName(e.target.value)}
              className="w-full px-4 py-2.5 text-sm border rounded-xl bg-background focus:outline-none focus:ring-2 focus:ring-primary/20" />
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">ইমেইল</label>
            <input type="email" value={customer.email} disabled
              className="w-full px-4 py-2.5 text-sm border rounded-xl bg-secondary/50 text-muted-foreground" />
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">ফোন</label>
            <input type="tel" value={phone} onChange={e => setPhone(e.target.value)}
              className="w-full px-4 py-2.5 text-sm border rounded-xl bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="01XXXXXXXXX" />
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">ঠিকানা</label>
            <textarea value={address} onChange={e => setAddress(e.target.value)} rows={3}
              className="w-full px-4 py-2.5 text-sm border rounded-xl bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
              placeholder="আপনার ডেলিভারি ঠিকানা" />
          </div>
          <Button type="submit" disabled={saving}>
            {saving ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Save className="w-4 h-4 mr-1" />}
            সেভ করুন
          </Button>
        </form>
      </div>

      {/* Orders */}
      <div className="bg-card border rounded-2xl p-5 md:p-6">
        <h2 className="text-sm font-heading font-semibold mb-4 flex items-center gap-2">
          <Package className="w-4 h-4" /> আমার অর্ডার
        </h2>
        {ordersLoading ? (
          <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
        ) : orders.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">কোনো অর্ডার পাওয়া যায়নি</p>
        ) : (
          <div className="space-y-3">
            {orders.map(o => (
              <div key={o.order_id} className="border rounded-xl p-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-mono font-medium">{o.order_id}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {new Date(o.created_at).toLocaleDateString('bn-BD')} — ৳{Number(o.total).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${statusColors[o.status] || 'bg-secondary'}`}>
                    {statusLabels[o.status] || o.status}
                  </span>
                  <Link to={`/track-order?oid=${o.order_id}`} className="p-1.5 rounded-lg hover:bg-secondary transition-colors" title="ট্র্যাক করুন">
                    <Truck className="w-4 h-4 text-primary" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
