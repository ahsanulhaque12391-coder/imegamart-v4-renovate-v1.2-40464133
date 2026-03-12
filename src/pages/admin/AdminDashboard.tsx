import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Package, ShoppingCart, DollarSign, Clock, AlertTriangle, Plus, Eye } from 'lucide-react';
import { products, categories } from '@/data/mockData';
import { adminRoutes } from '@/lib/adminPath';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const mockOrders = [
  { id: 'IM10001', customer: 'রাহুল আহমেদ', phone: '01712345678', total: 1799, status: 'pending', date: '2026-03-11' },
  { id: 'IM10002', customer: 'সাবরিনা খান', phone: '01812345678', total: 899, status: 'confirmed', date: '2026-03-11' },
  { id: 'IM10003', customer: 'তানভীর হাসান', phone: '01612345678', total: 2598, status: 'shipped', date: '2026-03-10' },
  { id: 'IM10004', customer: 'ফারহানা ইসলাম', phone: '01912345678', total: 450, status: 'delivered', date: '2026-03-10' },
  { id: 'IM10005', customer: 'আমিনুল হক', phone: '01512345678', total: 1299, status: 'pending', date: '2026-03-09' },
];

const revenueData = [
  { day: '৫ মার্চ', revenue: 4500 }, { day: '৬ মার্চ', revenue: 6200 },
  { day: '৭ মার্চ', revenue: 3800 }, { day: '৮ মার্চ', revenue: 7100 },
  { day: '৯ মার্চ', revenue: 5400 }, { day: '১০ মার্চ', revenue: 8900 },
  { day: '১১ মার্চ', revenue: 6700 },
];

const statusColors: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-blue-100 text-blue-800',
  processing: 'bg-purple-100 text-purple-800',
  shipped: 'bg-indigo-100 text-indigo-800',
  delivered: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-red-100 text-red-800',
};

const statusLabels: Record<string, string> = {
  pending: 'Pending', confirmed: 'Confirmed', processing: 'Processing',
  shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled',
};

export default function AdminDashboard() {
  const lowStock = products.filter(p => p.stock > 0 && p.stock < 5);
  const totalRevenue = mockOrders.reduce((s, o) => s + o.total, 0);
  const pendingOrders = mockOrders.filter(o => o.status === 'pending').length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="!mb-0">Dashboard</h2>
        <div className="flex gap-2">
          <Link to={adminRoutes.products} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors">
            <Plus className="w-3.5 h-3.5 shrink-0" /> Add Product
          </Link>
          <Link to={adminRoutes.orders} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border rounded-lg hover:bg-secondary transition-colors">
            <Eye className="w-3.5 h-3.5 shrink-0" /> View Orders
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Orders', value: mockOrders.length.toString(), icon: ShoppingCart, color: 'text-blue-600 bg-blue-50' },
          { label: 'Revenue', value: `৳${totalRevenue.toLocaleString()}`, icon: DollarSign, color: 'text-emerald-600 bg-emerald-50' },
          { label: 'Products', value: products.length.toString(), icon: Package, color: 'text-purple-600 bg-purple-50' },
          { label: 'Pending', value: pendingOrders.toString(), icon: Clock, color: 'text-amber-600 bg-amber-50' },
        ].map(stat => (
          <div key={stat.label} className="bg-card border rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-muted-foreground font-medium">{stat.label}</span>
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${stat.color}`}>
                <stat.icon className="w-4 h-4" />
              </div>
            </div>
            <p className="text-xl font-heading font-bold">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Chart + Low Stock */}
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-card border rounded-xl p-4 md:p-5">
          <h3 className="text-sm font-heading font-semibold mb-4">Revenue (Last 7 Days)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={revenueData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => [`৳${v.toLocaleString()}`, 'Revenue']} />
              <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-card border rounded-xl p-4 md:p-5">
          <h3 className="text-sm font-heading font-semibold mb-4 inline-flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" /> Low Stock
          </h3>
          {lowStock.length > 0 ? (
            <div className="space-y-2">
              {lowStock.map(p => (
                <div key={p.id} className="flex items-center justify-between text-sm p-2.5 rounded-lg bg-amber-50">
                  <span className="truncate pr-2">{p.name}</span>
                  <span className="text-xs font-bold text-amber-700 shrink-0">{p.stock} left</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No low stock items</p>
          )}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="bg-card border rounded-xl overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-sm font-heading font-semibold !mb-0">Recent Orders</h3>
          <Link to={adminRoutes.orders} className="text-xs text-primary hover:underline font-medium">View All →</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-secondary/30">
                <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs">Order</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs">Customer</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs">Phone</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs">Total</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs">Status</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs">Date</th>
              </tr>
            </thead>
            <tbody>
              {mockOrders.map(order => (
                <tr key={order.id} className="border-b last:border-0 hover:bg-secondary/20 transition-colors">
                  <td className="px-4 py-3 font-mono font-medium text-xs">{order.id}</td>
                  <td className="px-4 py-3">{order.customer}</td>
                  <td className="px-4 py-3 text-muted-foreground">{order.phone}</td>
                  <td className="px-4 py-3 font-medium">৳{order.total.toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium ${statusColors[order.status]}`}>
                      {statusLabels[order.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{order.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}