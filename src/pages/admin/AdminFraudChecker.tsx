import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Save, Search, Shield, ShieldAlert, ShieldCheck, ShieldX, Plus, X, Trash2, StickyNote } from 'lucide-react';
import {
  getFraudData, saveFraudData, checkPhone, blacklistPhone, unblacklistPhone, addNote,
  getRiskLevel, type FraudData, type FraudSettings, type FraudRecord,
} from '@/lib/fraudChecker';
import { useToast } from '@/hooks/use-toast';

export default function AdminFraudChecker() {
  const [data, setData] = useState<FraudData>(getFraudData);
  const [activeTab, setActiveTab] = useState<'check' | 'blacklist' | 'settings'>('check');
  const [searchPhone, setSearchPhone] = useState('');
  const [checkedRecord, setCheckedRecord] = useState<FraudRecord | null>(null);
  const [newBlacklistPhone, setNewBlacklistPhone] = useState('');
  const [newBlacklistReason, setNewBlacklistReason] = useState('');
  const [newNote, setNewNote] = useState('');
  const { toast } = useToast();

  const blacklistedRecords = useMemo(() =>
    Object.values(data.records).filter(r => r.isBlacklisted),
    [data.records]
  );

  const allRecords = useMemo(() =>
    Object.values(data.records).sort((a, b) => b.riskScore - a.riskScore),
    [data.records]
  );

  const handleCheck = () => {
    if (!searchPhone.trim()) return;
    const record = checkPhone(searchPhone);
    setCheckedRecord(record);
  };

  const handleBlacklist = (phone: string, reason: string) => {
    blacklistPhone(phone, reason);
    setData(getFraudData());
    const record = checkPhone(phone);
    setCheckedRecord(record);
    toast({ title: 'Phone blacklisted', description: phone });
  };

  const handleUnblacklist = (phone: string) => {
    unblacklistPhone(phone);
    setData(getFraudData());
    if (checkedRecord?.phone === phone) {
      setCheckedRecord(checkPhone(phone));
    }
    toast({ title: 'Phone removed from blacklist' });
  };

  const handleAddNote = (phone: string) => {
    if (!newNote.trim()) return;
    addNote(phone, newNote);
    setNewNote('');
    setData(getFraudData());
    setCheckedRecord(checkPhone(phone));
    toast({ title: 'Note added' });
  };

  const handleAddToBlacklist = () => {
    if (!newBlacklistPhone.trim()) return;
    handleBlacklist(newBlacklistPhone, newBlacklistReason || 'Manually blacklisted');
    setNewBlacklistPhone('');
    setNewBlacklistReason('');
  };

  const handleSaveSettings = () => {
    saveFraudData(data);
    toast({ title: 'Fraud checker settings saved' });
  };

  const updateSettings = (updates: Partial<FraudSettings>) => {
    setData(prev => ({ ...prev, settings: { ...prev.settings, ...updates } }));
  };

  const riskBadge = (score: number) => {
    const level = getRiskLevel(score);
    if (level === 'high') return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-destructive/10 text-destructive">High Risk ({score})</span>;
    if (level === 'medium') return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700">Medium ({score})</span>;
    return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-700">Low ({score})</span>;
  };

  const tabs = [
    { key: 'check' as const, label: 'Phone Check', icon: Search },
    { key: 'blacklist' as const, label: 'Blacklist', icon: ShieldX },
    { key: 'settings' as const, label: 'Settings', icon: Shield },
  ];

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-2">
        <ShieldAlert className="w-6 h-6 text-primary" />
        <h2 className="text-xl font-heading font-bold">Fraud Checker</h2>
      </div>

      <div className="flex gap-1 overflow-x-auto scrollbar-hide border-b">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setActiveTab(t.key)}
            className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium border-b-2 transition-colors shrink-0 ${activeTab === t.key ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
            <t.icon className="w-3.5 h-3.5" /> {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'check' && (
        <>
          {/* Phone Search */}
          <div className="bg-background border rounded-lg p-4 space-y-3">
            <h3 className="text-sm font-heading font-bold">Check Customer Phone</h3>
            <div className="flex gap-2">
              <input value={searchPhone} onChange={e => setSearchPhone(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleCheck()}
                className="flex-1 px-3 py-2 text-sm border rounded-lg" placeholder="01XXXXXXXXX" />
              <Button size="sm" onClick={handleCheck}><Search className="w-4 h-4 mr-1" /> Check</Button>
            </div>
          </div>

          {/* Result */}
          {checkedRecord && (
            <div className="bg-background border rounded-lg p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-heading font-bold">{checkedRecord.phone}</h3>
                  <div className="mt-1">{riskBadge(checkedRecord.riskScore)}</div>
                </div>
                {checkedRecord.isBlacklisted ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-destructive font-bold flex items-center gap-1"><ShieldX className="w-3.5 h-3.5" /> BLACKLISTED</span>
                    <Button size="sm" variant="outline" onClick={() => handleUnblacklist(checkedRecord.phone)}>Remove</Button>
                  </div>
                ) : (
                  <Button size="sm" variant="destructive" onClick={() => handleBlacklist(checkedRecord.phone, 'Manually blacklisted')}>
                    <ShieldX className="w-3.5 h-3.5 mr-1" /> Blacklist
                  </Button>
                )}
              </div>

              {checkedRecord.blacklistReason && (
                <p className="text-xs text-destructive bg-destructive/5 px-3 py-1.5 rounded">Reason: {checkedRecord.blacklistReason}</p>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="border rounded-lg p-3 text-center">
                  <p className="text-lg font-bold">{checkedRecord.totalOrders}</p>
                  <p className="text-[10px] text-muted-foreground">Total Orders</p>
                </div>
                <div className="border rounded-lg p-3 text-center">
                  <p className="text-lg font-bold text-green-600">{checkedRecord.completedOrders}</p>
                  <p className="text-[10px] text-muted-foreground">Completed</p>
                </div>
                <div className="border rounded-lg p-3 text-center">
                  <p className="text-lg font-bold text-amber-600">{checkedRecord.cancelledOrders}</p>
                  <p className="text-[10px] text-muted-foreground">Cancelled</p>
                </div>
                <div className="border rounded-lg p-3 text-center">
                  <p className="text-lg font-bold text-destructive">{checkedRecord.returnedOrders}</p>
                  <p className="text-[10px] text-muted-foreground">Returned</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-muted-foreground">Total Spent:</span> <strong>৳{checkedRecord.totalSpent.toLocaleString()}</strong></div>
                <div><span className="text-muted-foreground">Last Order:</span> <strong>{checkedRecord.lastOrderDate || 'Never'}</strong></div>
              </div>

              {/* Notes */}
              <div className="border-t pt-3 space-y-2">
                <h4 className="text-xs font-bold flex items-center gap-1"><StickyNote className="w-3 h-3" /> Notes</h4>
                {checkedRecord.notes.length > 0 ? (
                  <ul className="space-y-1">
                    {checkedRecord.notes.map((n, i) => <li key={i} className="text-xs text-muted-foreground bg-secondary/50 px-2 py-1 rounded">{n}</li>)}
                  </ul>
                ) : <p className="text-xs text-muted-foreground">No notes yet.</p>}
                <div className="flex gap-2">
                  <input value={newNote} onChange={e => setNewNote(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleAddNote(checkedRecord.phone)}
                    className="flex-1 px-2.5 py-1.5 text-xs border rounded-md" placeholder="Add a note..." />
                  <Button size="sm" variant="outline" onClick={() => handleAddNote(checkedRecord.phone)}>Add</Button>
                </div>
              </div>
            </div>
          )}

          {/* All Records */}
          {allRecords.length > 0 && (
            <div className="bg-background border rounded-lg p-4">
              <h3 className="text-sm font-heading font-bold mb-3">All Records ({allRecords.length})</h3>
              <div className="space-y-1 max-h-64 overflow-y-auto">
                {allRecords.map(r => (
                  <button key={r.phone} onClick={() => { setSearchPhone(r.phone); setCheckedRecord(checkPhone(r.phone)); }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-md hover:bg-secondary/50 text-left transition-colors">
                    <div className="flex items-center gap-2">
                      {r.isBlacklisted ? <ShieldX className="w-3.5 h-3.5 text-destructive" /> : <ShieldCheck className="w-3.5 h-3.5 text-green-600" />}
                      <span className="text-sm font-mono">{r.phone}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-muted-foreground">{r.totalOrders} orders</span>
                      {riskBadge(r.riskScore)}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {activeTab === 'blacklist' && (
        <>
          {/* Add to blacklist */}
          <div className="bg-background border rounded-lg p-4 space-y-3">
            <h3 className="text-sm font-heading font-bold">Add to Blacklist</h3>
            <div className="grid sm:grid-cols-2 gap-2">
              <input value={newBlacklistPhone} onChange={e => setNewBlacklistPhone(e.target.value)}
                className="px-3 py-2 text-sm border rounded-lg" placeholder="Phone number" />
              <input value={newBlacklistReason} onChange={e => setNewBlacklistReason(e.target.value)}
                className="px-3 py-2 text-sm border rounded-lg" placeholder="Reason (optional)" />
            </div>
            <Button size="sm" onClick={handleAddToBlacklist} disabled={!newBlacklistPhone.trim()}>
              <Plus className="w-4 h-4 mr-1" /> Add to Blacklist
            </Button>
          </div>

          {/* Blacklist */}
          <div className="bg-background border rounded-lg p-4">
            <h3 className="text-sm font-heading font-bold mb-3">Blacklisted Numbers ({blacklistedRecords.length})</h3>
            {blacklistedRecords.length === 0 ? (
              <p className="text-sm text-muted-foreground">No blacklisted numbers yet.</p>
            ) : (
              <div className="space-y-2">
                {blacklistedRecords.map(r => (
                  <div key={r.phone} className="flex items-center justify-between px-3 py-2.5 border rounded-lg">
                    <div>
                      <p className="text-sm font-mono font-medium">{r.phone}</p>
                      <p className="text-[10px] text-muted-foreground">{r.blacklistReason} • {r.cancelledOrders} cancels, {r.returnedOrders} returns</p>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => handleUnblacklist(r.phone)}>
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === 'settings' && (
        <>
          <div className="bg-background border rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-heading font-bold">Fraud Checker</h3>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" checked={data.settings.enabled}
                  onChange={e => updateSettings({ enabled: e.target.checked })}
                  className="sr-only peer" />
                <div className="w-9 h-5 bg-secondary rounded-full peer peer-checked:bg-primary transition-colors after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-background after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-full" />
              </label>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium mb-1 block">Auto-block after cancellations</label>
                <input type="number" value={data.settings.autoblockAfterCancels}
                  onChange={e => updateSettings({ autoblockAfterCancels: +e.target.value })}
                  className="w-full px-3 py-2 text-sm border rounded-lg" min={1} />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Auto-block after returns</label>
                <input type="number" value={data.settings.autoblockAfterReturns}
                  onChange={e => updateSettings({ autoblockAfterReturns: +e.target.value })}
                  className="w-full px-3 py-2 text-sm border rounded-lg" min={1} />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">High risk threshold (0-100)</label>
                <input type="number" value={data.settings.highRiskThreshold}
                  onChange={e => updateSettings({ highRiskThreshold: +e.target.value })}
                  className="w-full px-3 py-2 text-sm border rounded-lg" min={0} max={100} />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Medium risk threshold (0-100)</label>
                <input type="number" value={data.settings.mediumRiskThreshold}
                  onChange={e => updateSettings({ mediumRiskThreshold: +e.target.value })}
                  className="w-full px-3 py-2 text-sm border rounded-lg" min={0} max={100} />
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={data.settings.codBlockForHighRisk}
                onChange={e => updateSettings({ codBlockForHighRisk: e.target.checked })}
                className="rounded" />
              Block COD for high-risk customers
            </label>
          </div>

          <Button onClick={handleSaveSettings} className="w-full sm:w-auto">
            <Save className="w-4 h-4 mr-1" /> Save Settings
          </Button>
        </>
      )}
    </div>
  );
}
