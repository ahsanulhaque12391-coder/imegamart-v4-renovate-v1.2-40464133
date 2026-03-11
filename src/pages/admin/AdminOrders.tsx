import { useState } from 'react';
import { Search, Eye, X, Truck, Loader2, CheckCircle, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getCourierConfig } from '@/lib/courierConfig';
import { pathaoCreateOrder } from '@/lib/pathaoApi';
import { steadfastCreateOrder } from '@/lib/steadfastApi';
import { toast } from 'sonner';
import type { Order } from '@/types';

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

interface MockOrder {
  id: string;
  orderNumber: string;
  customer: { name: string; phone: string; email: string; district: string; area: string; address: string };
  items: any[];
  paymentMethod: 'cod' | 'bkash' | 'nagad';
  paymentStatus: 'pending' | 'paid' | 'failed';
  subtotal: number;
  deliveryCharge: number;
  discount: number;
  couponCode?: string;
  total: number;
  status: string;
  trackingNumber?: string;
  courierName?: string;
  createdAt: string;
  updatedAt: string;
}

const initialOrders: MockOrder[] = [
  { id: '1', orderNumber: 'IM10001', customer: { name: 'রাহুল আহমেদ', phone: '01712345678', email: '', district: 'ঢাকা', area: 'মিরপুর', address: 'মিরপুর ১০, ঢাকা' }, items: [], paymentMethod: 'cod', paymentStatus: 'pending', subtotal: 1799, deliveryCharge: 60, discount: 0, total: 1859, status: 'pending', createdAt: '2026-03-11T10:30:00', updatedAt: '2026-03-11T10:30:00' },
  { id: '2', orderNumber: 'IM10002', customer: { name: 'সাবরিনা খান', phone: '01812345678', email: 'sabrina@email.com', district: 'চট্টগ্রাম', area: 'আগ্রাবাদ', address: 'আগ্রাবাদ, চট্টগ্রাম' }, items: [], paymentMethod: 'bkash', paymentStatus: 'paid', subtotal: 899, deliveryCharge: 120, discount: 0, total: 1019, status: 'confirmed', createdAt: '2026-03-11T09:15:00', updatedAt: '2026-03-11T11:00:00' },
  { id: '3', orderNumber: 'IM10003', customer: { name: 'তানভীর হাসান', phone: '01612345678', email: '', district: 'ঢাকা', area: 'গুলশান', address: 'গুলশান ২, ঢাকা' }, items: [], paymentMethod: 'cod', paymentStatus: 'pending', subtotal: 2598, deliveryCharge: 0, discount: 200, total: 2398, status: 'shipped', trackingNumber: 'PTH123456', courierName: 'Pathao', createdAt: '2026-03-10T14:20:00', updatedAt: '2026-03-11T08:00:00' },
  { id: '4', orderNumber: 'IM10004', customer: { name: 'ফারহানা ইসলাম', phone: '01912345678', email: 'farhana@email.com', district: 'রাজশাহী', area: 'বোয়ালিয়া', address: 'বোয়ালিয়া, রাজশাহী' }, items: [], paymentMethod: 'nagad', paymentStatus: 'paid', subtotal: 450, deliveryCharge: 120, discount: 0, total: 570, status: 'delivered', createdAt: '2026-03-10T11:45:00', updatedAt: '2026-03-11T16:00:00' },
  { id: '5', orderNumber: 'IM10005', customer: { name: 'আমিনুল হক', phone: '01512345678', email: '', district: 'ঢাকা', area: 'ধানমন্ডি', address: 'ধানমন্ডি ২৭, ঢাকা' }, items: [], paymentMethod: 'cod', paymentStatus: 'pending', subtotal: 1299, deliveryCharge: 60, discount: 50, couponCode: 'SAVE50', total: 1309, status: 'pending', createdAt: '2026-03-09T16:30:00', updatedAt: '2026-03-09T16:30:00' },
  { id: '6', orderNumber: 'IM10006', customer: { name: 'নাফিসা বেগম', phone: '01412345678', email: '', district: 'সিলেট', area: 'জিন্দাবাজার', address: 'জিন্দাবাজার, সিলেট' }, items: [], paymentMethod: 'bkash', paymentStatus: 'failed', subtotal: 799, deliveryCharge: 120, discount: 0, total: 919, status: 'cancelled', createdAt: '2026-03-08T09:00:00', updatedAt: '2026-03-09T10:00:00' },
];

export default function AdminOrders() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState<MockOrder | null>(null);
  const [orders, setOrders] = useState<MockOrder[]>(initialOrders);
  const [sendingCourier, setSendingCourier] = useState(false);
  const [courierChoice, setCourierChoice] = useState<'pathao' | 'steadfast' | null>(null);

  const filtered = orders.filter(o => {
    const matchSearch = o.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
      o.customer.name.toLowerCase().includes(search.toLowerCase()) ||
      o.customer.phone.includes(search);
    const matchStatus = statusFilter === 'all' || o.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const courierConfig = getCourierConfig();
  const hasPathao = courierConfig.pathao.enabled;
  const hasSteadfast = courierConfig.steadfast.enabled;
  const hasCourier = hasPathao || hasSteadfast;

  const canSendToCourier = (order: OrderType) => {
    return !order.trackingNumber && !['cancelled', 'delivered', 'returned'].includes(order.status);
  };

  const handleSendToCourier = async (order: OrderType, courier: 'pathao' | 'steadfast') => {
    setSendingCourier(true);
    try {
      const codAmount = order.paymentMethod === 'cod' ? order.total : 0;
      const fullAddress = `${order.customer.address}, ${order.customer.area}, ${order.customer.district}`;

      if (courier === 'pathao') {
        const result = await pathaoCreateOrder({
          store_id: 1,
          merchant_order_id: order.orderNumber,
          recipient_name: order.customer.name,
          recipient_phone: order.customer.phone,
          recipient_address: fullAddress,
          recipient_city: 1,
          recipient_zone: 1,
          delivery_type: 48,
          item_type: 2,
          item_quantity: 1,
          item_weight: 0.5,
          amount_to_collect: codAmount,
          special_instruction: `Order ${order.orderNumber}`,
        });
        const trackingId = result?.data?.consignment_id || result?.consignment_id || `PTH${Date.now().toString().slice(-8)}`;
        updateOrderTracking(order.id, trackingId, 'Pathao');
        toast.success(`Pathao parcel created! Tracking: ${trackingId}`);
      } else {
        const result = await steadfastCreateOrder({
          invoice: order.orderNumber,
          recipient_name: order.customer.name,
          recipient_phone: order.customer.phone,
          recipient_address: fullAddress,
          cod_amount: codAmount,
          note: `Order ${order.orderNumber}`,
        });
        const trackingId = result?.consignment?.consignment_id || `SF${Date.now().toString().slice(-8)}`;
        updateOrderTracking(order.id, trackingId, 'Steadfast');
        toast.success(`Steadfast parcel created! Tracking: ${trackingId}`);
      }
    } catch (err: any) {
      toast.error(`Courier error: ${err.message}`);
    } finally {
      setSendingCourier(false);
      setCourierChoice(null);
    }
  };

  const updateOrderTracking = (orderId: string, trackingNumber: string, courierName: string) => {
    setOrders(prev => prev.map(o =>
      o.id === orderId
        ? { ...o, trackingNumber, courierName, status: 'shipped' as const, updatedAt: new Date().toISOString() }
        : o
    ));
    if (selectedOrder?.id === orderId) {
      setSelectedOrder(prev => prev ? { ...prev, trackingNumber, courierName, status: 'shipped' as const, updatedAt: new Date().toISOString() } : null);
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-heading font-bold">Orders ({orders.length})</h2>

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
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Total</th>
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Payment</th>
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Status</th>
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Courier</th>
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Date</th>
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(order => (
              <tr key={order.id} className="border-b last:border-0 hover:bg-secondary/20">
                <td className="px-4 py-2.5 font-mono font-medium">{order.orderNumber}</td>
                <td className="px-4 py-2.5">{order.customer.name}</td>
                <td className="px-4 py-2.5 text-muted-foreground">{order.customer.phone}</td>
                <td className="px-4 py-2.5 font-medium">৳{order.total.toLocaleString()}</td>
                <td className="px-4 py-2.5">
                  <span className="text-xs uppercase font-medium">{order.paymentMethod}</span>
                </td>
                <td className="px-4 py-2.5">
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${statusColors[order.status]}`}>
                    {statusLabels[order.status]}
                  </span>
                </td>
                <td className="px-4 py-2.5">
                  {order.trackingNumber ? (
                    <span className="text-xs text-muted-foreground font-mono">{order.courierName}</span>
                  ) : canSendToCourier(order) && hasCourier ? (
                    <span className="text-xs text-amber-600">Not sent</span>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </td>
                <td className="px-4 py-2.5 text-muted-foreground text-xs">{new Date(order.createdAt).toLocaleDateString('bn-BD')}</td>
                <td className="px-4 py-2.5 flex items-center gap-1">
                  <button onClick={() => setSelectedOrder(order)} className="p-1.5 rounded hover:bg-secondary" title="View"><Eye className="w-3.5 h-3.5" /></button>
                  {canSendToCourier(order) && hasCourier && !order.trackingNumber && (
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

      {/* Order Detail Slide-over */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-foreground/50" onClick={() => { setSelectedOrder(null); setCourierChoice(null); }} />
          <div className="absolute right-0 top-0 bottom-0 w-full max-w-md bg-background shadow-xl overflow-y-auto">
            <div className="p-4 border-b flex items-center justify-between sticky top-0 bg-background z-10">
              <h3 className="font-heading font-bold">Order {selectedOrder.orderNumber}</h3>
              <button onClick={() => { setSelectedOrder(null); setCourierChoice(null); }}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-4 space-y-4">
              {/* Status */}
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1">Update Status</label>
                <select defaultValue={selectedOrder.status} className="w-full px-3 py-2 text-sm border rounded-lg bg-background">
                  {Object.entries(statusLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>

              {/* Customer */}
              <div className="border rounded-lg p-3 space-y-1.5">
                <h4 className="text-xs font-medium text-muted-foreground uppercase">Customer Info</h4>
                <p className="text-sm font-medium">{selectedOrder.customer.name}</p>
                <p className="text-sm text-muted-foreground">{selectedOrder.customer.phone}</p>
                {selectedOrder.customer.email && <p className="text-sm text-muted-foreground">{selectedOrder.customer.email}</p>}
                <p className="text-sm text-muted-foreground">{selectedOrder.customer.address}, {selectedOrder.customer.area}, {selectedOrder.customer.district}</p>
              </div>

              {/* Payment */}
              <div className="border rounded-lg p-3 space-y-1.5">
                <h4 className="text-xs font-medium text-muted-foreground uppercase">Payment</h4>
                <p className="text-sm">Method: <span className="font-medium uppercase">{selectedOrder.paymentMethod}</span></p>
                <p className="text-sm">Status: <span className={`font-medium ${selectedOrder.paymentStatus === 'paid' ? 'text-emerald-600' : selectedOrder.paymentStatus === 'failed' ? 'text-destructive' : 'text-amber-600'}`}>{selectedOrder.paymentStatus}</span></p>
              </div>

              {/* Summary */}
              <div className="border rounded-lg p-3 space-y-1.5">
                <h4 className="text-xs font-medium text-muted-foreground uppercase">Order Summary</h4>
                <div className="flex justify-between text-sm"><span>Subtotal</span><span>৳{selectedOrder.subtotal.toLocaleString()}</span></div>
                <div className="flex justify-between text-sm"><span>Delivery</span><span>{selectedOrder.deliveryCharge === 0 ? 'Free' : `৳${selectedOrder.deliveryCharge}`}</span></div>
                {selectedOrder.discount > 0 && (
                  <div className="flex justify-between text-sm text-emerald-600"><span>Discount {selectedOrder.couponCode && `(${selectedOrder.couponCode})`}</span><span>-৳{selectedOrder.discount}</span></div>
                )}
                <div className="flex justify-between text-sm font-bold border-t pt-1.5"><span>Total</span><span>৳{selectedOrder.total.toLocaleString()}</span></div>
              </div>

              {/* Tracking */}
              {selectedOrder.trackingNumber && (
                <div className="border rounded-lg p-3 space-y-1.5">
                  <h4 className="text-xs font-medium text-muted-foreground uppercase flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> Tracking
                  </h4>
                  <p className="text-sm">Courier: <span className="font-medium">{selectedOrder.courierName}</span></p>
                  <p className="text-sm font-mono bg-secondary/50 px-2 py-1 rounded">{selectedOrder.trackingNumber}</p>
                </div>
              )}

              {/* Send to Courier */}
              {canSendToCourier(selectedOrder) && hasCourier && !selectedOrder.trackingNumber && (
                <div className="border-2 border-dashed border-primary/30 rounded-lg p-3 space-y-3">
                  <h4 className="text-xs font-medium text-muted-foreground uppercase flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-primary" /> Send to Courier
                  </h4>

                  {!hasCourier && (
                    <div className="flex items-start gap-2 text-sm text-muted-foreground">
                      <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <p>No courier configured. Go to <span className="font-medium">Courier</span> settings to set up Pathao or Steadfast.</p>
                    </div>
                  )}

                  <div className="flex gap-2">
                    {hasPathao && (
                      <Button
                        size="sm"
                        variant={courierChoice === 'pathao' ? 'default' : 'outline'}
                        onClick={() => setCourierChoice('pathao')}
                        disabled={sendingCourier}
                        className="flex-1"
                      >
                        🚚 Pathao
                      </Button>
                    )}
                    {hasSteadfast && (
                      <Button
                        size="sm"
                        variant={courierChoice === 'steadfast' ? 'default' : 'outline'}
                        onClick={() => setCourierChoice('steadfast')}
                        disabled={sendingCourier}
                        className="flex-1"
                      >
                        📦 Steadfast
                      </Button>
                    )}
                  </div>

                  {courierChoice && (
                    <div className="space-y-2">
                      <div className="bg-secondary/50 rounded-lg p-2.5 text-xs space-y-1">
                        <p><span className="text-muted-foreground">Recipient:</span> {selectedOrder.customer.name}</p>
                        <p><span className="text-muted-foreground">Phone:</span> {selectedOrder.customer.phone}</p>
                        <p><span className="text-muted-foreground">Address:</span> {selectedOrder.customer.address}, {selectedOrder.customer.area}, {selectedOrder.customer.district}</p>
                        <p><span className="text-muted-foreground">COD Amount:</span> {selectedOrder.paymentMethod === 'cod' ? `৳${selectedOrder.total.toLocaleString()}` : '৳0 (Prepaid)'}</p>
                      </div>
                      <Button
                        size="sm"
                        className="w-full"
                        onClick={() => handleSendToCourier(selectedOrder, courierChoice)}
                        disabled={sendingCourier}
                      >
                        {sendingCourier ? (
                          <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Sending...</>
                        ) : (
                          <><Truck className="w-3.5 h-3.5 mr-1.5" /> Send via {courierChoice === 'pathao' ? 'Pathao' : 'Steadfast'}</>
                        )}
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {/* No courier warning */}
              {canSendToCourier(selectedOrder) && !hasCourier && !selectedOrder.trackingNumber && (
                <div className="border rounded-lg p-3 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <p className="text-xs text-muted-foreground">No courier configured. Go to <span className="font-medium">Courier</span> settings to set up Pathao or Steadfast.</p>
                </div>
              )}

              {/* Notes */}
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1">Notes</label>
                <textarea rows={2} className="w-full px-3 py-2 text-sm border rounded-lg resize-none" placeholder="Add a note..." />
              </div>

              <div className="flex gap-2">
                <Button className="flex-1" size="sm">Save Changes</Button>
                <Button variant="outline" size="sm">Print Invoice</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
