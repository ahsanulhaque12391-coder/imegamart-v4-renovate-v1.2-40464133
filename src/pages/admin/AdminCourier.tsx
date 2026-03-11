import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Save, Truck, Package, CheckCircle2, AlertTriangle, Wifi, RefreshCw } from 'lucide-react';
import { getCourierConfig, saveCourierConfig, type CourierConfig } from '@/lib/courierConfig';
import { useToast } from '@/hooks/use-toast';

export default function AdminCourier() {
  const [config, setConfig] = useState<CourierConfig>(getCourierConfig);
  const [activeTab, setActiveTab] = useState<'pathao' | 'steadfast' | 'settings'>('pathao');
  const [testingPathao, setTestingPathao] = useState(false);
  const [testingSteadfast, setTestingSteadfast] = useState(false);
  const { toast } = useToast();

  const handleSave = () => {
    saveCourierConfig(config);
    toast({ title: '✅ সেটিংস সেভ হয়েছে', description: 'কুরিয়ার কনফিগারেশন আপডেট হয়েছে।' });
  };

  const testPathao = async () => {
    // Save first so the API module picks up latest config
    saveCourierConfig(config);
    setTestingPathao(true);
    try {
      const { clearPathaoToken, getPathaoToken } = await import('@/lib/pathaoApi');
      // Clear old token to force fresh auth
      clearPathaoToken();
      await getPathaoToken();
      toast({ title: '✅ Pathao সংযুক্ত!', description: 'টোকেন সফলভাবে পাওয়া গেছে।' });
    } catch (err: any) {
      toast({
        title: '❌ Pathao সংযোগ ব্যর্থ',
        description: err.message || 'অজানা ত্রুটি',
        variant: 'destructive',
      });
    }
    setTestingPathao(false);
  };

  const testSteadfast = async () => {
    // Save first so the API module picks up latest config
    saveCourierConfig(config);
    setTestingSteadfast(true);
    try {
      const { steadfastGetBalance } = await import('@/lib/steadfastApi');
      const res = await steadfastGetBalance();
      const balance = res?.data?.current_balance ?? res?.current_balance ?? 'N/A';
      toast({ title: '✅ Steadfast সংযুক্ত!', description: `ব্যালেন্স: ৳${balance}` });
    } catch (err: any) {
      toast({
        title: '❌ Steadfast সংযোগ ব্যর্থ',
        description: err.message || 'অজানা ত্রুটি',
        variant: 'destructive',
      });
    }
    setTestingSteadfast(false);
  };

  const tabs = [
    { key: 'pathao' as const, label: 'Pathao', icon: Truck },
    { key: 'steadfast' as const, label: 'Steadfast', icon: Package },
    { key: 'settings' as const, label: 'General', icon: CheckCircle2 },
  ];

  return (
    <div className="space-y-6 max-w-2xl">
      <h2 className="text-xl font-heading font-bold">Courier Integration</h2>

      <div className="flex gap-1 overflow-x-auto scrollbar-hide border-b">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setActiveTab(t.key)}
            className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium border-b-2 transition-colors shrink-0 ${activeTab === t.key ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
            <t.icon className="w-3.5 h-3.5" /> {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'pathao' && (
        <>
          <div className="bg-background border rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-primary" />
                <h3 className="text-sm font-heading font-bold">Pathao Courier</h3>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" checked={config.pathao.enabled}
                  onChange={e => setConfig({ ...config, pathao: { ...config.pathao, enabled: e.target.checked } })}
                  className="sr-only peer" />
                <div className="w-9 h-5 bg-secondary rounded-full peer peer-checked:bg-primary transition-colors after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-background after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-full" />
              </label>
            </div>
            <p className="text-xs text-muted-foreground">Pathao Merchant API (OAuth2 Password Grant) — অটো টোকেন রিফ্রেশ সাপোর্ট সহ।</p>

            <div className="space-y-2.5">
              <div>
                <label className="text-sm font-medium mb-1 block">Client ID</label>
                <input value={config.pathao.clientId} onChange={e => setConfig({ ...config, pathao: { ...config.pathao, clientId: e.target.value } })}
                  className="w-full px-3 py-2 text-sm border rounded-lg font-mono bg-background" placeholder="Pathao Merchant Panel থেকে পাবেন" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Client Secret</label>
                <input type="password" value={config.pathao.clientSecret} onChange={e => setConfig({ ...config, pathao: { ...config.pathao, clientSecret: e.target.value } })}
                  className="w-full px-3 py-2 text-sm border rounded-lg font-mono bg-background" placeholder="••••••••" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Username (Email)</label>
                <input value={config.pathao.username} onChange={e => setConfig({ ...config, pathao: { ...config.pathao, username: e.target.value } })}
                  className="w-full px-3 py-2 text-sm border rounded-lg bg-background" placeholder="merchant@example.com" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Password</label>
                <input type="password" value={config.pathao.password} onChange={e => setConfig({ ...config, pathao: { ...config.pathao, password: e.target.value } })}
                  className="w-full px-3 py-2 text-sm border rounded-lg bg-background" placeholder="••••••••" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">API Base URL</label>
                <input value={config.pathao.baseUrl} onChange={e => setConfig({ ...config, pathao: { ...config.pathao, baseUrl: e.target.value } })}
                  className="w-full px-3 py-2 text-sm border rounded-lg font-mono text-xs bg-background" />
                <p className="text-[11px] text-muted-foreground mt-1">
                  Production: <code className="bg-secondary px-1 rounded">https://api-hermes.pathao.com/aladdin/api/v1</code>
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Staging: <code className="bg-secondary px-1 rounded">https://hermes-api.p-stageenv.xyz/aladdin/api/v1</code>
                </p>
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <Button size="sm" variant="outline" onClick={testPathao} disabled={testingPathao || !config.pathao.clientId}>
                {testingPathao ? <RefreshCw className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Wifi className="w-3.5 h-3.5 mr-1" />}
                {testingPathao ? 'টেস্ট হচ্ছে...' : 'কানেকশন টেস্ট'}
              </Button>
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1.5">
            <p className="text-xs text-amber-800 flex items-start gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span><strong>Credentials কোথায় পাবেন:</strong> <a href="https://merchant.pathao.com" target="_blank" rel="noopener noreferrer" className="underline font-medium">Pathao Merchant Panel</a> → Developer API → Merchant API Credentials</span>
            </p>
            <p className="text-[11px] text-amber-700 ml-5">
              • টোকেন অটো রিফ্রেশ হয় — ম্যানুয়ালি করতে হবে না<br />
              • Cancel Order API Pathao তে সরাসরি নেই — Merchant Panel থেকে করতে হবে
            </p>
          </div>
        </>
      )}

      {activeTab === 'steadfast' && (
        <>
          <div className="bg-background border rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-primary" />
                <h3 className="text-sm font-heading font-bold">Steadfast Courier</h3>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" checked={config.steadfast.enabled}
                  onChange={e => setConfig({ ...config, steadfast: { ...config.steadfast, enabled: e.target.checked } })}
                  className="sr-only peer" />
                <div className="w-9 h-5 bg-secondary rounded-full peer peer-checked:bg-primary transition-colors after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-background after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-full" />
              </label>
            </div>
            <p className="text-xs text-muted-foreground">Steadfast API (Api-Key + Secret-Key auth) — Fraud Check সাপোর্ট সহ।</p>

            <div className="space-y-2.5">
              <div>
                <label className="text-sm font-medium mb-1 block">API Key</label>
                <input value={config.steadfast.apiKey} onChange={e => setConfig({ ...config, steadfast: { ...config.steadfast, apiKey: e.target.value } })}
                  className="w-full px-3 py-2 text-sm border rounded-lg font-mono bg-background" placeholder="Steadfast Portal থেকে পাবেন" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Secret Key</label>
                <input type="password" value={config.steadfast.secretKey} onChange={e => setConfig({ ...config, steadfast: { ...config.steadfast, secretKey: e.target.value } })}
                  className="w-full px-3 py-2 text-sm border rounded-lg font-mono bg-background" placeholder="••••••••" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">API Base URL</label>
                <input value={config.steadfast.baseUrl} onChange={e => setConfig({ ...config, steadfast: { ...config.steadfast, baseUrl: e.target.value } })}
                  className="w-full px-3 py-2 text-sm border rounded-lg font-mono text-xs bg-background" />
                <p className="text-[11px] text-muted-foreground mt-1">
                  Default: <code className="bg-secondary px-1 rounded">https://portal.packzy.com/api/v1</code>
                </p>
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <Button size="sm" variant="outline" onClick={testSteadfast} disabled={testingSteadfast || !config.steadfast.apiKey}>
                {testingSteadfast ? <RefreshCw className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Wifi className="w-3.5 h-3.5 mr-1" />}
                {testingSteadfast ? 'টেস্ট হচ্ছে...' : 'কানেকশন টেস্ট'}
              </Button>
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1.5">
            <p className="text-xs text-amber-800 flex items-start gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span><strong>Credentials কোথায় পাবেন:</strong> <a href="https://portal.packzy.com" target="_blank" rel="noopener noreferrer" className="underline font-medium">Steadfast Portal</a> → Settings → API</span>
            </p>
            <p className="text-[11px] text-amber-700 ml-5">
              • সর্বোচ্চ ৫০০টি অর্ডার একবারে (Bulk Create)<br />
              • ফোন নম্বর ভ্যালিডেশন অটো হয় (01XXXXXXXXX)<br />
              • Fraud Check API সাপোর্টেড
            </p>
          </div>
        </>
      )}

      {activeTab === 'settings' && (
        <div className="bg-background border rounded-lg p-4 space-y-3">
          <h3 className="text-sm font-heading font-bold">ডিফল্ট কুরিয়ার</h3>
          <p className="text-xs text-muted-foreground">অর্ডার তৈরির সময় কোন কুরিয়ার সার্ভিস ব্যবহার হবে।</p>
          <select value={config.defaultCourier}
            onChange={e => setConfig({ ...config, defaultCourier: e.target.value as CourierConfig['defaultCourier'] })}
            className="w-full px-3 py-2 text-sm border rounded-lg bg-background">
            <option value="none">ম্যানুয়াল সিলেকশন</option>
            <option value="pathao" disabled={!config.pathao.enabled}>Pathao</option>
            <option value="steadfast" disabled={!config.steadfast.enabled}>Steadfast</option>
          </select>
        </div>
      )}

      <Button onClick={handleSave} className="w-full sm:w-auto">
        <Save className="w-4 h-4 mr-1" /> সেটিংস সেভ করুন
      </Button>
    </div>
  );
}
