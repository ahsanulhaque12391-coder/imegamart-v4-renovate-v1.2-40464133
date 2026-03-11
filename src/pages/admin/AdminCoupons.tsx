import { useState } from 'react';
import { coupons } from '@/data/mockData';
import { Plus, Edit2, Trash2, X, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function AdminCoupons() {
  const [showForm, setShowForm] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyCode = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-heading font-bold">Coupons ({coupons.length})</h2>
        <Button size="sm" onClick={() => setShowForm(true)}><Plus className="w-4 h-4 mr-1" /> Add Coupon</Button>
      </div>

      <div className="bg-background border rounded-lg overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-secondary/30">
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Code</th>
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Type</th>
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Value</th>
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Usage</th>
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Valid Until</th>
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Status</th>
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Actions</th>
            </tr>
          </thead>
          <tbody>
            {coupons.map(c => (
              <tr key={c.id} className="border-b last:border-0 hover:bg-secondary/20">
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-bold">{c.code}</span>
                    <button onClick={() => copyCode(c.code, c.id)} className="p-1 rounded hover:bg-secondary">
                      {copiedId === c.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3 text-muted-foreground" />}
                    </button>
                  </div>
                </td>
                <td className="px-4 py-2.5 capitalize">{c.type}</td>
                <td className="px-4 py-2.5 font-medium">{c.type === 'percentage' ? `${c.value}%` : `৳${c.value}`}</td>
                <td className="px-4 py-2.5">{c.usedCount}/{c.usageLimit || '∞'}</td>
                <td className="px-4 py-2.5 text-muted-foreground">{c.validTo}</td>
                <td className="px-4 py-2.5">
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${c.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'}`}>
                    {c.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-4 py-2.5">
                  <div className="flex gap-1">
                    <button className="p-1.5 rounded hover:bg-secondary"><Edit2 className="w-3.5 h-3.5" /></button>
                    <button className="p-1.5 rounded hover:bg-destructive/10 text-destructive"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-foreground/50" onClick={() => setShowForm(false)} />
          <div className="relative bg-background rounded-xl w-full max-w-md m-4 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading font-bold">Add Coupon</h3>
              <button onClick={() => setShowForm(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-3">
              <div><label className="text-sm font-medium mb-1 block">Code</label><input className="w-full px-3 py-2 text-sm border rounded-lg font-mono uppercase" placeholder="SAVE20" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-sm font-medium mb-1 block">Type</label>
                  <select className="w-full px-3 py-2 text-sm border rounded-lg bg-background"><option value="percentage">Percentage</option><option value="fixed">Fixed Amount</option></select>
                </div>
                <div><label className="text-sm font-medium mb-1 block">Value</label><input type="number" className="w-full px-3 py-2 text-sm border rounded-lg" placeholder="10" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-sm font-medium mb-1 block">Min Order (৳)</label><input type="number" className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
                <div><label className="text-sm font-medium mb-1 block">Usage Limit</label><input type="number" className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-sm font-medium mb-1 block">Valid From</label><input type="date" className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
                <div><label className="text-sm font-medium mb-1 block">Valid To</label><input type="date" className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
              </div>
              <div className="flex gap-2 pt-2"><Button className="flex-1">Add Coupon</Button><Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
