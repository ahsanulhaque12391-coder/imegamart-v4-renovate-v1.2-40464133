import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Save, Eye, EyeOff, BarChart3, Globe, Palette, Image, CreditCard, MessageCircle, Sheet, RefreshCw, CheckCircle2, Clock, AlertTriangle, Loader2 } from 'lucide-react';
import { getTrackingConfig, saveTrackingConfig, type TrackingConfig } from '@/lib/trackingConfig';
import { getSiteSettings, saveSiteSettings, applyFavicon, type SiteSettings } from '@/lib/siteSettings';
import { useToast } from '@/hooks/use-toast';
import ImageUpload from '@/components/ui/image-upload';
import { syncToSheets, startAutoSync, getStoredOrders, getStoredSubscribers } from '@/lib/sheetsSync';

export default function AdminSettings() {
  const [showPassword, setShowPassword] = useState(false);
  const [activeTab, setActiveTab] = useState<'general' | 'branding' | 'payment' | 'integration' | 'tracking'>('general');
  const [tracking, setTracking] = useState<TrackingConfig>(getTrackingConfig);
  const [branding, setBranding] = useState<SiteSettings>(getSiteSettings);
  const [syncing, setSyncing] = useState(false);
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [changingPass, setChangingPass] = useState(false);
  const { toast } = useToast();

  // Start auto sync on mount if enabled
  useEffect(() => {
    startAutoSync();
  }, []);

  const handleSaveTracking = () => {
    saveTrackingConfig(tracking);
    toast({ title: 'Tracking settings saved', description: 'Reload the site for changes to take effect.' });
  };

  const handleSaveBranding = () => {
    saveSiteSettings(branding);
    applyFavicon(branding.faviconUrl);
    toast({ title: 'Branding settings saved', description: 'Reload the site to see changes across all pages.' });
  };

  const handleSavePayment = () => {
    saveSiteSettings(branding);
    toast({ title: 'Payment settings saved', description: 'Changes will apply to new orders immediately.' });
  };

  const handleSaveIntegration = () => {
    saveSiteSettings(branding);
    startAutoSync(); // Restart auto sync with new settings
    toast({ title: '✅ Integration সেটিংস সেভ হয়েছে' });
  };

  const handleManualSync = async () => {
    setSyncing(true);
    const result = await syncToSheets(true);
    toast({
      title: result.success ? '✅ সিঙ্ক সফল' : '❌ সিঙ্ক ব্যর্থ',
      description: result.message,
      variant: result.success ? 'default' : 'destructive',
    });
    // Refresh settings to get updated lastSyncAt
    setBranding(getSiteSettings());
    setSyncing(false);
  };

  const orderCount = getStoredOrders().length;
  const unsyncedOrders = getStoredOrders().filter(o => !o.synced).length;
  const subCount = getStoredSubscribers().length;
  const unsyncedSubs = getStoredSubscribers().filter(s => !s.synced).length;

  const tabs = [
    { key: 'general' as const, label: 'General', icon: Globe },
    { key: 'branding' as const, label: 'Branding', icon: Palette },
    { key: 'payment' as const, label: 'Payment', icon: CreditCard },
    { key: 'integration' as const, label: 'Integration', icon: Sheet },
    { key: 'tracking' as const, label: 'Tracking', icon: BarChart3 },
  ];

  return (
    <div className="space-y-6 max-w-2xl">
      <h2 className="text-xl font-heading font-bold">Settings</h2>

      <div className="flex gap-1 overflow-x-auto scrollbar-hide border-b">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setActiveTab(t.key)}
            className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium border-b-2 transition-colors shrink-0 ${activeTab === t.key ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
            <t.icon className="w-3.5 h-3.5" /> {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'general' && (
        <>
          <div className="bg-background border rounded-lg p-4 space-y-3">
            <h3 className="text-sm font-heading font-bold">Change Password</h3>
            <div>
              <label className="text-sm font-medium mb-1 block">Current Password</label>
              <div className="relative">
                <input type={showPassword ? 'text' : 'password'} value={currentPass} onChange={e => setCurrentPass(e.target.value)}
                  className="w-full px-3 py-2 text-sm border rounded-lg pr-10 bg-background" />
                <button onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">New Password</label>
              <input type="password" value={newPass} onChange={e => setNewPass(e.target.value)}
                className="w-full px-3 py-2 text-sm border rounded-lg bg-background" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Confirm New Password</label>
              <input type="password" value={confirmPass} onChange={e => setConfirmPass(e.target.value)}
                className="w-full px-3 py-2 text-sm border rounded-lg bg-background" />
            </div>
            <Button size="sm" disabled={changingPass} onClick={async () => {
              if (!currentPass || !newPass) { toast({ title: 'সব ফিল্ড পূরণ করুন', variant: 'destructive' }); return; }
              if (newPass !== confirmPass) { toast({ title: 'পাসওয়ার্ড মিলছে না', variant: 'destructive' }); return; }
              if (newPass.length < 6) { toast({ title: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষর হতে হবে', variant: 'destructive' }); return; }
              setChangingPass(true);
              try {
                const { changePassword } = await import('@/lib/api');
                await changePassword(currentPass, newPass);
                toast({ title: '✅ পাসওয়ার্ড আপডেট হয়েছে' });
                setCurrentPass(''); setNewPass(''); setConfirmPass('');
              } catch (err: any) {
                toast({ title: 'পাসওয়ার্ড পরিবর্তন ব্যর্থ', description: err.message, variant: 'destructive' });
              }
              setChangingPass(false);
            }}>
              {changingPass && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
              <Save className="w-4 h-4 mr-1" /> Update Password
            </Button>
          </div>

          <div className="bg-background border rounded-lg p-4 space-y-3">
            <h3 className="text-sm font-heading font-bold">Site Settings</h3>
            <div><label className="text-sm font-medium mb-1 block">Site Title</label><input defaultValue="I Mega Mart" className="w-full px-3 py-2 text-sm border rounded-lg bg-background" /></div>
            <div><label className="text-sm font-medium mb-1 block">Meta Description</label><textarea defaultValue="বাংলাদেশের বিশ্বস্ত অনলাইন শপ" rows={2} className="w-full px-3 py-2 text-sm border rounded-lg resize-none bg-background" /></div>
            <Button size="sm"><Save className="w-4 h-4 mr-1" /> Save</Button>
          </div>

          <div className="border border-destructive/20 rounded-lg p-4">
            <h3 className="text-sm font-heading font-bold text-destructive mb-2">Danger Zone</h3>
            <p className="text-xs text-muted-foreground mb-3">These actions are irreversible. Proceed with caution.</p>
            <Button variant="outline" size="sm" className="text-destructive border-destructive/30 hover:bg-destructive/5">Clear All Orders</Button>
          </div>
        </>
      )}

      {activeTab === 'branding' && (
        <>
          <div className="bg-background border rounded-lg p-4 space-y-3">
            <h3 className="text-sm font-heading font-bold">সাইটের নাম ও ট্যাগলাইন</h3>
            <p className="text-xs text-muted-foreground">এই নাম হেডার, অ্যাডমিন প্যানেল ও লগইন পেজে দেখাবে।</p>
            <div>
              <label className="text-sm font-medium mb-1 block">সাইটের নাম</label>
              <input value={branding.siteName} onChange={e => setBranding({ ...branding, siteName: e.target.value })}
                className="w-full px-3 py-2 text-sm border rounded-lg bg-background" placeholder="যেমন: Desi Haat" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">ট্যাগলাইন / সাবটাইটেল</label>
              <input value={branding.siteTagline} onChange={e => setBranding({ ...branding, siteTagline: e.target.value })}
                className="w-full px-3 py-2 text-sm border rounded-lg bg-background" placeholder="যেমন: Desi Haat Administration" />
            </div>
          </div>

          <div className="bg-background border rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Image className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-heading font-bold">Site Logo</h3>
            </div>
            <p className="text-xs text-muted-foreground">লোগো আপলোড করুন। হেডার ও ফুটারে দেখাবে। JPG/PNG আপলোড করলে অটো WebP এ কনভার্ট হবে।</p>
            <ImageUpload
              value={branding.logoUrl}
              onUpload={({ url }) => setBranding({ ...branding, logoUrl: url })}
              onClear={() => setBranding({ ...branding, logoUrl: '' })}
              optimizeOptions={{ maxWidth: 400, maxSizeMB: 0.1 }}
              label="লোগো আপলোড করুন"
            />
          </div>

          <div className="bg-background border rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-heading font-bold">Favicon</h3>
            </div>
            <p className="text-xs text-muted-foreground">ব্রাউজার ট্যাবে ছোট আইকন। আপলোড করলে অটো অপ্টিমাইজ হবে।</p>
            <ImageUpload
              value={branding.faviconUrl}
              onUpload={({ url }) => setBranding({ ...branding, faviconUrl: url })}
              onClear={() => setBranding({ ...branding, faviconUrl: '' })}
              optimizeOptions={{ maxWidth: 64, maxSizeMB: 0.05 }}
              label="ফেভিকন আপলোড করুন"
              compact
            />
          </div>

          <Button onClick={handleSaveBranding} className="w-full sm:w-auto">
            <Save className="w-4 h-4 mr-1" /> Save Branding Settings
          </Button>
        </>
      )}

      {activeTab === 'payment' && (
        <>
          <div className="bg-background border rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-heading font-bold">পেমেন্ট নম্বর</h3>
            </div>
            <p className="text-xs text-muted-foreground">bKash/Nagad Send Money এর জন্য যে নম্বরটি কাস্টমারদের দেখানো হবে।</p>
            <div>
              <label className="text-sm font-medium mb-1 block">পেমেন্ট নম্বর</label>
              <input
                value={branding.payment.paymentNumber}
                onChange={e => setBranding({ ...branding, payment: { ...branding.payment, paymentNumber: e.target.value } })}
                className="w-full px-3 py-2 text-sm border rounded-lg font-mono bg-background"
                placeholder="01XXXXXXXXX"
              />
            </div>
          </div>

          <div className="bg-background border rounded-lg p-4 space-y-3">
            <h3 className="text-sm font-heading font-bold">📱 bKash চার্জ</h3>
            <p className="text-xs text-muted-foreground">bKash Send Money তে যে পার্সেন্টেজ চার্জ কাটে, সেটি অর্ডার টোটালের সাথে যোগ করে কাস্টমারকে দেখানো হবে।</p>
            <div>
              <label className="text-sm font-medium mb-1 block">চার্জ (%)</label>
              <input
                type="number"
                step="0.01"
                value={branding.payment.bkashChargePercent}
                onChange={e => setBranding({ ...branding, payment: { ...branding.payment, bkashChargePercent: parseFloat(e.target.value) || 0 } })}
                className="w-full px-3 py-2 text-sm border rounded-lg font-mono bg-background"
                placeholder="1.49"
              />
              <p className="text-[11px] text-muted-foreground mt-1">যেমন: ১.৪৯% মানে ৳১০০০ এর অর্ডারে ৳{Math.ceil(1000 * branding.payment.bkashChargePercent / 100)} চার্জ</p>
            </div>
          </div>

          <div className="bg-background border rounded-lg p-4 space-y-3">
            <h3 className="text-sm font-heading font-bold">📱 Nagad চার্জ</h3>
            <p className="text-xs text-muted-foreground">Nagad Send Money তে ফ্ল্যাট চার্জ (টাকায়)।</p>
            <div>
              <label className="text-sm font-medium mb-1 block">চার্জ (৳)</label>
              <input
                type="number"
                step="0.01"
                value={branding.payment.nagadChargeFlat}
                onChange={e => setBranding({ ...branding, payment: { ...branding.payment, nagadChargeFlat: parseFloat(e.target.value) || 0 } })}
                className="w-full px-3 py-2 text-sm border rounded-lg font-mono bg-background"
                placeholder="11.49"
              />
            </div>
          </div>

          <Button onClick={handleSavePayment} className="w-full sm:w-auto">
            <Save className="w-4 h-4 mr-1" /> Save Payment Settings
          </Button>
        </>
      )}

      {activeTab === 'integration' && (
        <>
          {/* WhatsApp */}
          <div className="bg-background border rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-2">
              <MessageCircle className="w-5 h-5 text-success" />
              <h3 className="text-sm font-heading font-bold">WhatsApp Live Button</h3>
            </div>
            <p className="text-xs text-muted-foreground">ওয়েবসাইটে WhatsApp বাটনে ক্লিক করলে কোথায় যাবে তার URL দিন।</p>
            <div>
              <label className="text-sm font-medium mb-1 block">WhatsApp URL</label>
              <input
                value={branding.whatsappUrl}
                onChange={e => setBranding({ ...branding, whatsappUrl: e.target.value })}
                className="w-full px-3 py-2 text-sm border rounded-lg font-mono bg-background"
                placeholder="https://wa.me/8801XXXXXXXXX"
              />
              <p className="text-[11px] text-muted-foreground mt-1">
                ফরম্যাট: <code className="bg-secondary px-1 rounded">https://wa.me/880XXXXXXXXXX</code> অথবা WhatsApp Business link
              </p>
            </div>
          </div>

          {/* Google Sheets Sync */}
          <div className="bg-background border rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sheet className="w-5 h-5 text-primary" />
                <h3 className="text-sm font-heading font-bold">Google Sheets সিঙ্ক</h3>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" checked={branding.sheetsSync.enabled}
                  onChange={e => setBranding({ ...branding, sheetsSync: { ...branding.sheetsSync, enabled: e.target.checked } })}
                  className="sr-only peer" />
                <div className="w-9 h-5 bg-secondary rounded-full peer peer-checked:bg-primary transition-colors after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-background after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-full" />
              </label>
            </div>
            <p className="text-xs text-muted-foreground">
              অর্ডার, সাবস্ক্রাইবার ও Profit/Loss ডেটা অটো Google Sheets-এ সিঙ্ক হবে।
            </p>

            <div>
              <label className="text-sm font-medium mb-1 block">Apps Script Web App URL</label>
              <input
                value={branding.sheetsSync.appScriptUrl}
                onChange={e => setBranding({ ...branding, sheetsSync: { ...branding.sheetsSync, appScriptUrl: e.target.value } })}
                className="w-full px-3 py-2 text-sm border rounded-lg font-mono text-xs bg-background"
                placeholder="https://script.google.com/macros/s/XXXX/exec"
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">অটো সিঙ্ক ইন্টারভাল (ঘণ্টা)</label>
              <input
                type="number"
                min="1"
                max="24"
                value={branding.sheetsSync.autoSyncIntervalHours}
                onChange={e => setBranding({ ...branding, sheetsSync: { ...branding.sheetsSync, autoSyncIntervalHours: parseInt(e.target.value) || 5 } })}
                className="w-full px-3 py-2 text-sm border rounded-lg font-mono bg-background"
              />
            </div>

            {/* Sync Status */}
            <div className="bg-secondary/50 rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">মোট অর্ডার:</span>
                <span className="font-medium">{orderCount}টি ({unsyncedOrders}টি আনসিঙ্কড)</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">মোট সাবস্ক্রাইবার:</span>
                <span className="font-medium">{subCount}টি ({unsyncedSubs}টি আনসিঙ্কড)</span>
              </div>
              {branding.sheetsSync.lastSyncAt && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground flex items-center gap-1"><Clock className="w-3 h-3" /> শেষ সিঙ্ক:</span>
                  <span className="font-medium">{new Date(branding.sheetsSync.lastSyncAt).toLocaleString('bn-BD')}</span>
                </div>
              )}
            </div>

            {/* Manual Sync Button */}
            <Button
              size="sm"
              variant="outline"
              onClick={handleManualSync}
              disabled={syncing || !branding.sheetsSync.appScriptUrl}
              className="w-full"
            >
              {syncing ? <RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5 mr-1.5" />}
              {syncing ? 'সিঙ্ক হচ্ছে...' : 'এখনই সিঙ্ক করুন (Manual)'}
            </Button>
          </div>

          {/* Apps Script Setup Guide */}
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-2">
            <p className="text-xs text-amber-800 flex items-start gap-1.5 font-semibold">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              Google Sheets সেটআপ গাইড:
            </p>
            <ol className="text-[11px] text-amber-700 space-y-1 ml-5 list-decimal">
              <li>Google Sheets এ নতুন Sheet খুলুন — ৩টি ট্যাব বানান: <strong>Orders</strong>, <strong>Subscribers</strong>, <strong>Profit</strong></li>
              <li>Extensions → Apps Script ক্লিক করুন</li>
              <li>নিচের কোড পেস্ট করুন:</li>
            </ol>
            <div className="bg-background rounded p-2 overflow-x-auto">
              <pre className="text-[10px] font-mono text-foreground whitespace-pre">{`function doPost(e) {
  var data = JSON.parse(e.postData.contents);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  
  if (data.action === 'sync_orders') {
    var sheet = ss.getSheetByName('Orders');
    if (!sheet.getLastRow()) {
      sheet.appendRow(['Order ID','Name','Phone','District',
        'Address','Product','Qty','Subtotal','Delivery',
        'Total','Payment','Status','Date']);
    }
    data.data.forEach(function(o) {
      sheet.appendRow([o.orderId, o.customerName,
        o.customerPhone, o.district, o.address,
        o.productName, o.quantity, o.subtotal,
        o.delivery, o.total, o.payment,
        o.status, o.createdAt]);
    });
  }
  
  if (data.action === 'sync_subscribers') {
    var sheet = ss.getSheetByName('Subscribers');
    if (!sheet.getLastRow()) {
      sheet.appendRow(['Email','Subscribed At']);
    }
    data.data.forEach(function(s) {
      sheet.appendRow([s.email, s.subscribedAt]);
    });
  }
  
  if (data.action === 'sync_profit') {
    var sheet = ss.getSheetByName('Profit');
    sheet.clear();
    sheet.appendRow(['Date','Orders','Revenue',
      'Delivery Cost','Net Revenue']);
    data.data.forEach(function(p) {
      sheet.appendRow([p.date, p.totalOrders,
        p.totalRevenue, p.totalDelivery,
        p.netRevenue]);
    });
  }
  
  return ContentService
    .createTextOutput('OK')
    .setMimeType(ContentService.MimeType.TEXT);
}`}</pre>
            </div>
            <ol start={4} className="text-[11px] text-amber-700 space-y-1 ml-5 list-decimal">
              <li>Deploy → New Deployment → Web App → <strong>Anyone</strong> → Deploy</li>
              <li>URL কপি করে উপরে পেস্ট করুন → Save → Sync!</li>
            </ol>
          </div>

          <Button onClick={handleSaveIntegration} className="w-full sm:w-auto">
            <Save className="w-4 h-4 mr-1" /> সেটিংস সেভ করুন
          </Button>
        </>
      )}

      {activeTab === 'tracking' && (
        <>
          <div className="bg-background border rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-heading font-bold">Facebook Pixel</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Track conversions, optimize ads, and build audiences</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" checked={tracking.fbPixelEnabled} onChange={e => setTracking({ ...tracking, fbPixelEnabled: e.target.checked })} className="sr-only peer" />
                <div className="w-9 h-5 bg-secondary rounded-full peer peer-checked:bg-primary transition-colors after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-background after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-full" />
              </label>
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Pixel ID</label>
              <input value={tracking.fbPixelId} onChange={e => setTracking({ ...tracking, fbPixelId: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg font-mono bg-background" placeholder="e.g. 123456789012345" />
              <p className="text-[11px] text-muted-foreground mt-1">Find your Pixel ID in <a href="https://business.facebook.com/events_manager" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Meta Events Manager</a></p>
            </div>
          </div>

          <div className="bg-background border rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-heading font-bold">Google Tag Manager</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Manage all your tracking tags in one place</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" checked={tracking.gtmEnabled} onChange={e => setTracking({ ...tracking, gtmEnabled: e.target.checked })} className="sr-only peer" />
                <div className="w-9 h-5 bg-secondary rounded-full peer peer-checked:bg-primary transition-colors after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-background after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-full" />
              </label>
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Container ID</label>
              <input value={tracking.gtmId} onChange={e => setTracking({ ...tracking, gtmId: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg font-mono bg-background" placeholder="e.g. GTM-XXXXXXX" />
              <p className="text-[11px] text-muted-foreground mt-1">Find your Container ID in <a href="https://tagmanager.google.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Google Tag Manager</a></p>
            </div>
          </div>

          <div className="bg-background border rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-heading font-bold">Google Analytics 4</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Track user behavior, conversions, and e-commerce events</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" checked={tracking.ga4Enabled} onChange={e => setTracking({ ...tracking, ga4Enabled: e.target.checked })} className="sr-only peer" />
                <div className="w-9 h-5 bg-secondary rounded-full peer peer-checked:bg-primary transition-colors after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-background after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-full" />
              </label>
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Measurement ID</label>
              <input value={tracking.ga4Id} onChange={e => setTracking({ ...tracking, ga4Id: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg font-mono bg-background" placeholder="e.g. G-XXXXXXXXXX" />
              <p className="text-[11px] text-muted-foreground mt-1">Find your Measurement ID in <a href="https://analytics.google.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Google Analytics</a> → Admin → Data Streams</p>
            </div>
          </div>

          <Button onClick={handleSaveTracking} className="w-full sm:w-auto">
            <Save className="w-4 h-4 mr-1" /> Save Tracking Settings
          </Button>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-xs text-blue-800">
              <strong>Note:</strong> After saving, reload the storefront for tracking scripts to activate. Scripts are only loaded on public pages, not in the admin panel.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
