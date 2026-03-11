import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Save, Truck, Package, CheckCircle2, AlertTriangle, Wifi } from 'lucide-react';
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
    toast({ title: 'Courier settings saved' });
  };

  const testPathao = async () => {
    setTestingPathao(true);
    try {
      const { getPathaoToken } = await import('@/lib/pathaoApi');
      await getPathaoToken();
      toast({ title: '✅ Pathao connected!', description: 'Token acquired successfully.' });
    } catch (err: any) {
      toast({ title: '❌ Pathao connection failed', description: err.message, variant: 'destructive' });
    }
    setTestingPathao(false);
  };

  const testSteadfast = async () => {
    setTestingSteadfast(true);
    try {
      const { steadfastGetBalance } = await import('@/lib/steadfastApi');
      const res = await steadfastGetBalance();
      toast({ title: '✅ Steadfast connected!', description: `Balance: ৳${res.current_balance || 'N/A'}` });
    } catch (err: any) {
      toast({ title: '❌ Steadfast connection failed', description: err.message, variant: 'destructive' });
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
            <p className="text-xs text-muted-foreground">Configure Pathao Merchant API credentials for automated parcel management.</p>

            <div className="space-y-2.5">
              <div>
                <label className="text-sm font-medium mb-1 block">Client ID</label>
                <input value={config.pathao.clientId} onChange={e => setConfig({ ...config, pathao: { ...config.pathao, clientId: e.target.value } })}
                  className="w-full px-3 py-2 text-sm border rounded-lg font-mono" placeholder="Your Pathao Client ID" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Client Secret</label>
                <input type="password" value={config.pathao.clientSecret} onChange={e => setConfig({ ...config, pathao: { ...config.pathao, clientSecret: e.target.value } })}
                  className="w-full px-3 py-2 text-sm border rounded-lg font-mono" placeholder="Your Pathao Client Secret" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Username (Email)</label>
                <input value={config.pathao.username} onChange={e => setConfig({ ...config, pathao: { ...config.pathao, username: e.target.value } })}
                  className="w-full px-3 py-2 text-sm border rounded-lg" placeholder="merchant@example.com" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Password</label>
                <input type="password" value={config.pathao.password} onChange={e => setConfig({ ...config, pathao: { ...config.pathao, password: e.target.value } })}
                  className="w-full px-3 py-2 text-sm border rounded-lg" placeholder="••••••••" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">API Base URL</label>
                <input value={config.pathao.baseUrl} onChange={e => setConfig({ ...config, pathao: { ...config.pathao, baseUrl: e.target.value } })}
                  className="w-full px-3 py-2 text-sm border rounded-lg font-mono text-xs" />
                <p className="text-[11px] text-muted-foreground mt-1">
                  Staging: https://hermes-api.p-stageenv.xyz/aladdin/api/v1 | Production: https://api-hermes.pathao.com/aladdin/api/v1
                </p>
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <Button size="sm" variant="outline" onClick={testPathao} disabled={testingPathao || !config.pathao.clientId}>
                <Wifi className="w-3.5 h-3.5 mr-1" /> {testingPathao ? 'Testing...' : 'Test Connection'}
              </Button>
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
            <p className="text-xs text-amber-800 flex items-start gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span><strong>Note:</strong> Get your Pathao Merchant API credentials from the <a href="https://merchant.pathao.com" target="_blank" rel="noopener noreferrer" className="underline">Pathao Merchant Panel</a>. Use staging URL for testing.</span>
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
            <p className="text-xs text-muted-foreground">Configure Steadfast API credentials for automated delivery management.</p>

            <div className="space-y-2.5">
              <div>
                <label className="text-sm font-medium mb-1 block">API Key</label>
                <input value={config.steadfast.apiKey} onChange={e => setConfig({ ...config, steadfast: { ...config.steadfast, apiKey: e.target.value } })}
                  className="w-full px-3 py-2 text-sm border rounded-lg font-mono" placeholder="Your Steadfast API Key" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Secret Key</label>
                <input type="password" value={config.steadfast.secretKey} onChange={e => setConfig({ ...config, steadfast: { ...config.steadfast, secretKey: e.target.value } })}
                  className="w-full px-3 py-2 text-sm border rounded-lg font-mono" placeholder="Your Steadfast Secret Key" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">API Base URL</label>
                <input value={config.steadfast.baseUrl} onChange={e => setConfig({ ...config, steadfast: { ...config.steadfast, baseUrl: e.target.value } })}
                  className="w-full px-3 py-2 text-sm border rounded-lg font-mono text-xs" />
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <Button size="sm" variant="outline" onClick={testSteadfast} disabled={testingSteadfast || !config.steadfast.apiKey}>
                <Wifi className="w-3.5 h-3.5 mr-1" /> {testingSteadfast ? 'Testing...' : 'Test Connection'}
              </Button>
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
            <p className="text-xs text-amber-800 flex items-start gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span><strong>Note:</strong> Get your API credentials from the <a href="https://portal.steadfast.com.bd" target="_blank" rel="noopener noreferrer" className="underline">Steadfast Portal</a> → Settings → API.</span>
            </p>
          </div>
        </>
      )}

      {activeTab === 'settings' && (
        <div className="bg-background border rounded-lg p-4 space-y-3">
          <h3 className="text-sm font-heading font-bold">Default Courier</h3>
          <p className="text-xs text-muted-foreground">Choose which courier service to use by default when creating orders.</p>
          <select value={config.defaultCourier}
            onChange={e => setConfig({ ...config, defaultCourier: e.target.value as CourierConfig['defaultCourier'] })}
            className="w-full px-3 py-2 text-sm border rounded-lg">
            <option value="none">No Default (Manual Selection)</option>
            <option value="pathao" disabled={!config.pathao.enabled}>Pathao</option>
            <option value="steadfast" disabled={!config.steadfast.enabled}>Steadfast</option>
          </select>
        </div>
      )}

      <Button onClick={handleSave} className="w-full sm:w-auto">
        <Save className="w-4 h-4 mr-1" /> Save Courier Settings
      </Button>
    </div>
  );
}
