import { useState, useEffect } from 'react';
import { Search, Eye, X, Truck, Loader2, CheckCircle, AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getCourierConfig } from '@/lib/courierConfig';
import { pathaoCreateOrder } from '@/lib/pathaoApi';
import { steadfastCreateOrder } from '@/lib/steadfastApi';
import { toast } from 'sonner';
import { getAllOrders, updateOrderStatusInStore } from '@/lib/dataStore';
import type { StoredOrder } from '@/lib/sheetsSync';

const statusColors: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-blue-100 text-blue-800',
  processing: 'bg-purple-100 text-purple-800',
  shipped: 'bg-indigo-100 text-indigo-800',
  delivered: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-red-100 text-red-800',
  returned: 'bg-gray-100 text-gray-800',
};

const statusLabels: Record<string, string> = {
  pending: 'Pending', confirmed: 'Confirmed', processing: 'Processing',
  shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled', returned: 'Returned',
};

const allStatuses = ['all', 'pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];

export default function AdminOrders() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState<StoredOrder | null>(null);
  const [orders, setOrders] = useState<StoredOrder[]>([]);
  const [sendingCourier, setSendingCourier] = useState(false);
  const [courierChoice, setCourierChoice] = useState<'pathao' | 'steadfast' | null>(null);

  // Load orders from localStorage
  const loadOrders = () => {
    setOrders(getAllOrders());
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const filtered = orders.filter(o => {
    const matchSearch = o.orderId.toLowerCase().includes(search.toLowerCase()) ||
      o.customerName.toLowerCase().includes(search.toLowerCase()) ||
      o.customerPhone.includes(search);
    const matchStatus = statusFilter === 'all' || o.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const courierConfig = getCourierConfig();
  const hasPathao = courierConfig.pathao.enabled;
  const hasSteadfast = courierConfig.steadfast.enabled;
  const hasCourier = hasPathao || hasSteadfast;

  const canSendToCourier = (order: StoredOrder) => {
    return !['cancelled', 'delivered', 'returned', 'shipped'].includes(order.status);
  };

  const handleStatusChange = (orderId: string, status: string) => {
    updateOrderStatusInStore(orderId, status);
    loadOrders();
    if (selectedOrder?.orderId === orderId) {
      setSelectedOrder(prev => prev ? { ...prev, status } : null);
    }
    toast.success(`Order status updated to ${statusLabels[status]}`);
  };

  const handleSendToCourier = async (order: StoredOrder, courier: 'pathao' | 'steadfast') => {
    setSendingCourier(true);
    try {
      const codAmount = order.payment === 'cod' ? order.total : 0;
      const fullAddress = `${order.address}, ${order.district}`;

      if (courier === 'pathao') {
        const result = await pathaoCreateOrder({
          store_id: 1,
          merchant_order_id: order.orderId,
          recipient_name: order.customerName,
          recipient_phone: order.customerPhone,
          recipient_address: fullAddress,
          recipient_city: 1,
          recipient_zone: 1,
          delivery_type: 48,
          item_type: 2,
          item_quantity: 1,
          item_weight: 0.5,
          amount_to_collect: codAmount,
          special_instruction: `Order ${order.orderId}`,
        });
        const trackingId = result?.data?.consignment_id || result?.consignment_id || `PTH${Date.now().toString().slice(-8)}`;
        handleStatusChange(order.orderId, 'shipped');
        toast.success(`Pathao parcel created! Tracking: ${trackingId}`);
      } else {
        const result = await steadfastCreateOrder({
          invoice: order.orderId,
          recipient_name: order.customerName,
          recipient_phone: order.customerPhone,
          recipient_address: fullAddress,
          cod_amount: codAmount,
          note: `Order ${order.orderId}`,
        });
        const trackingId = result?.consignment?.consignment_id || `SF${Date.now().toString().slice(-8)}`;
        handleStatusChange(order.orderId, 'shipped');
        toast.success(`Steadfast parcel created! Tracking: ${trackingId}`);
      }
    } catch (err: any) {
      toast.error(`Courier error: ${err.message}`);
    } finally {
      setSendingCourier(false);
      setCourierChoice(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-heading font-bold">Orders ({orders.length})</h2>
        <Button size="sm" variant="outline" onClick={loadOrders}>
          <RefreshCw className="w-4 h-4 mr-1" /> Refresh
        </Button>
      </div>

      {orders.length === 0 && (
        <div className="text-center py-12 border rounded-lg bg-secondary/20">
          <p className="text-muted-foreground text-sm">কোনো অর্ডার পাওয়া যায়নি।</p>
          <p className="text-xs text-muted-foreground mt-1">কাস্টমার অর্ডার করলে এখানে দেখা যাবে।</p>
        </div>
      )}

      {orders.length > 0 && (
        <>
          {/* Status Tabs */}
          <div className="flex gap-1 overflow-x-auto scrollbar-hide">
            {allStatuses.map(s => (
              <button key={s} onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md shrink-0 transition-colors ${statusFilter === s ? 'bg-primary text-primary-foreground' : 'bg-secondary hover:bg-secondary/80'}`}>
                {s === 'all' ? 'All' : statusLabels[s]} {s !== 'all' && `(${orders.filter(o => o.status === s).length})`}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by order #, name, phone..."
              className="w-full pl-9 pr-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary" />
          </div>

          {/* Table */}
          <div className="bg-background border rounded-lg overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-secondary/30">
                  <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Order #</th>
                  <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Customer</th>
                  <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Phone</th>
                  <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Product</th>
                  <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Total</th>
                  <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Payment</th>
                  <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Status</th>
                  <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Date</th>
                  <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(order => (
                  <tr key={order.orderId} className="border-b last:border-0 hover:bg-secondary/20">
                    <td className="px-4 py-2.5 font-mono font-medium">{order.orderId}</td>
                    <td className="px-4 py-2.5">{order.customerName}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">{order.customerPhone}</td>
                    <td className="px-4 py-2.5 text-muted-foreground max-w-[200px] truncate">{order.productName}</td>
                    <td className="px-4 py-2.5 font-medium">৳{order.total.toLocaleString()}</td>
                    <td className="px-4 py-2.5">
                      <span className="text-xs uppercase font-medium">{order.payment}</span>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${statusColors[order.status] || 'bg-gray-100 text-gray-800'}`}>
                        {statusLabels[order.status] || order.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground text-xs">{new Date(order.createdAt).toLocaleDateString('bn-BD')}</td>
                    <td className="px-4 py-2.5 flex items-center gap-1">
                      <button onClick={() => setSelectedOrder(order)} className="p-1.5 rounded hover:bg-secondary" title="View"><Eye className="w-3.5 h-3.5" /></button>
                      {canSendToCourier(order) && hasCourier && (
                        <button
                          onClick={() => { setSelectedOrder(order); setCourierChoice(courierConfig.defaultCourier !== 'none' ? courierConfig.defaultCourier : null); }}
                          className="p-1.5 rounded hover:bg-primary/10 text-primary" title="Send to Courier">
                          <Truck className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">No orders found</p>}
          </div>
        </>
      )}

      {/* Order Detail Slide-over */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-foreground/50" onClick={() => { setSelectedOrder(null); setCourierChoice(null); }} />
          <div className="absolute right-0 top-0 bottom-0 w-full max-w-md bg-background shadow-xl overflow-y-auto">
            <div className="p-4 border-b flex items-center justify-between sticky top-0 bg-background z-10">
              <h3 className="font-heading font-bold">Order {selectedOrder.orderId}</h3>
              <button onClick={() => { setSelectedOrder(null); setCourierChoice(null); }}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-4 space-y-4">
              {/* Status Update */}
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1">Update Status</label>
                <select
                  value={selectedOrder.status}
                  onChange={e => handleStatusChange(selectedOrder.orderId, e.target.value)}
                  className="w-full px-3 py-2 text-sm border rounded-lg bg-background"
                >
                  {Object.entries(statusLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>

              {/* Customer */}
              <div className="border rounded-lg p-3 space-y-1.5">
                <h4 className="text-xs font-medium text-muted-foreground uppercase">Customer Info</h4>
                <p className="text-sm font-medium">{selectedOrder.customerName}</p>
                <p className="text-sm text-muted-foreground">{selectedOrder.customerPhone}</p>
                <p className="text-sm text-muted-foreground">{selectedOrder.address}, {selectedOrder.district}</p>
              </div>

              {/* Product */}
              <div className="border rounded-lg p-3 space-y-1.5">
                <h4 className="text-xs font-medium text-muted-foreground uppercase">Product</h4>
                <p className="text-sm">{selectedOrder.productName}</p>
                <p className="text-sm text-muted-foreground">Qty: {selectedOrder.quantity}</p>
                {selectedOrder.variant && <p className="text-sm text-muted-foreground">Variant: {selectedOrder.variant}</p>}
              </div>

              {/* Payment */}
              <div className="border rounded-lg p-3 space-y-1.5">
                <h4 className="text-xs font-medium text-muted-foreground uppercase">Payment</h4>
                <p className="text-sm">Method: <span className="font-medium uppercase">{selectedOrder.payment}</span></p>
                {selectedOrder.paymentPhone && <p className="text-sm">Phone: {selectedOrder.paymentPhone}</p>}
                {selectedOrder.paymentTxnId && <p className="text-sm">TxnID: {selectedOrder.paymentTxnId}</p>}
              </div>

              {/* Summary */}
              <div className="border rounded-lg p-3 space-y-1.5">
                <h4 className="text-xs font-medium text-muted-foreground uppercase">Order Summary</h4>
                <div className="flex justify-between text-sm"><span>Subtotal</span><span>৳{selectedOrder.subtotal.toLocaleString()}</span></div>
                <div className="flex justify-between text-sm"><span>Delivery</span><span>{selectedOrder.delivery === 0 ? 'Free' : `৳${selectedOrder.delivery}`}</span></div>
                <div className="flex justify-between text-sm font-bold border-t pt-1.5"><span>Total</span><span>৳{selectedOrder.total.toLocaleString()}</span></div>
              </div>

              {/* Send to Courier */}
              {canSendToCourier(selectedOrder) && hasCourier && (
                <div className="border-2 border-dashed border-primary/30 rounded-lg p-3 space-y-3">
                  <h4 className="text-xs font-medium text-muted-foreground uppercase flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-primary" /> Send to Courier
                  </h4>
                  <div className="flex gap-2">
                    {hasPathao && (
                      <Button size="sm" variant={courierChoice === 'pathao' ? 'default' : 'outline'}
                        onClick={() => setCourierChoice('pathao')} disabled={sendingCourier} className="flex-1">
                        🚚 Pathao
                      </Button>
                    )}
                    {hasSteadfast && (
                      <Button size="sm" variant={courierChoice === 'steadfast' ? 'default' : 'outline'}
                        onClick={() => setCourierChoice('steadfast')} disabled={sendingCourier} className="flex-1">
                        📦 Steadfast
                      </Button>
                    )}
                  </div>
                  {courierChoice && (
                    <Button size="sm" className="w-full" disabled={sendingCourier}
                      onClick={() => handleSendToCourier(selectedOrder, courierChoice)}>
                      {sendingCourier ? <><Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> Sending...</> : `Send via ${courierChoice}`}
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
