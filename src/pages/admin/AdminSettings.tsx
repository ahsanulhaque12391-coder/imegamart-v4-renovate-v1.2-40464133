import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Save, Eye, EyeOff, BarChart3, Globe, Palette, Image, CreditCard, MessageCircle, RefreshCw, Loader2 } from 'lucide-react';
import { getTrackingConfig, saveTrackingConfig, type TrackingConfig } from '@/lib/trackingConfig';
import { getSiteSettings, saveSiteSettings, applyFavicon, type SiteSettings } from '@/lib/siteSettings';
import { useToast } from '@/hooks/use-toast';
import ImageUpload from '@/components/ui/image-upload';

export default function AdminSettings() {
  const [showPassword, setShowPassword] = useState(false);
  const [activeTab, setActiveTab] = useState<'general' | 'branding' | 'payment' | 'tracking'>('general');
  const [tracking, setTracking] = useState<TrackingConfig>(getTrackingConfig);
  const [branding, setBranding] = useState<SiteSettings>(getSiteSettings);
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [changingPass, setChangingPass] = useState(false);
  const { toast } = useToast();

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

  const tabs = [
    { key: 'general' as const, label: 'General', icon: Globe },
    { key: 'branding' as const, label: 'Branding', icon: Palette },
    { key: 'payment' as const, label: 'Payment', icon: CreditCard },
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
              <label htmlFor="settings-current-pass" className="text-sm font-medium mb-1 block">Current Password</label>
              <div className="relative">
                <input id="settings-current-pass" type={showPassword ? 'text' : 'password'} value={currentPass} onChange={e => setCurrentPass(e.target.value)}
                  className="w-full px-3 py-2 text-sm border rounded-lg pr-10 bg-background" />
                <button onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label htmlFor="settings-new-pass" className="text-sm font-medium mb-1 block">New Password</label>
              <input id="settings-new-pass" type="password" value={newPass} onChange={e => setNewPass(e.target.value)}
                className="w-full px-3 py-2 text-sm border rounded-lg bg-background" />
            </div>
            <div>
              <label htmlFor="settings-confirm-pass" className="text-sm font-medium mb-1 block">Confirm New Password</label>
              <input id="settings-confirm-pass" type="password" value={confirmPass} onChange={e => setConfirmPass(e.target.value)}
                className="w-full px-3 py-2 text-sm border rounded-lg bg-background" />
            </div>
            <Button size="sm" disabled={changingPass} onClick={async () => {
              if (!currentPass || !newPass) { toast({ title: 'সব ফিল্ড পূরণ করুন', variant: 'destructive' }); return; }
              if (newPass !== confirmPass) { toast({ title: 'পাসওয়ার্ড মিলছে না', variant: 'destructive' }); return; }
              if (newPass.length < 8) { toast({ title: 'পাসওয়ার্ড কমপক্ষে ৮ অক্ষর হতে হবে', variant: 'destructive' }); return; }
              if (!/[A-Za-z]/.test(newPass) || !/[0-9]/.test(newPass)) { toast({ title: 'পাসওয়ার্ডে অক্ষর ও সংখ্যা দুটোই থাকতে হবে', variant: 'destructive' }); return; }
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
            <div><label htmlFor="site-title" className="text-sm font-medium mb-1 block">Site Title</label><input id="site-title" defaultValue="I Mega Mart" className="w-full px-3 py-2 text-sm border rounded-lg bg-background" /></div>
            <div><label htmlFor="site-meta" className="text-sm font-medium mb-1 block">Meta Description</label><textarea id="site-meta" defaultValue="বাংলাদেশের বিশ্বস্ত অনলাইন শপ" rows={2} className="w-full px-3 py-2 text-sm border rounded-lg resize-none bg-background" /></div>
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
              <label htmlFor="brand-name" className="text-sm font-medium mb-1 block">সাইটের নাম</label>
              <input id="brand-name" value={branding.siteName} onChange={e => setBranding({ ...branding, siteName: e.target.value })}
                className="w-full px-3 py-2 text-sm border rounded-lg bg-background" placeholder="যেমন: Desi Haat" />
            </div>
            <div>
              <label htmlFor="brand-tagline" className="text-sm font-medium mb-1 block">ট্যাগলাইন / সাবটাইটেল</label>
              <input id="brand-tagline" value={branding.siteTagline} onChange={e => setBranding({ ...branding, siteTagline: e.target.value })}
                className="w-full px-3 py-2 text-sm border rounded-lg bg-background" placeholder="যেমন: Desi Haat Administration" />
            </div>
          </div>

          <div className="bg-background border rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Image className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-heading font-bold">Site Logo</h3>
            </div>
            <p className="text-xs text-muted-foreground">লোগো আপলোড করুন। হেডার ও ফুটারে দেখাবে।</p>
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
            <p className="text-xs text-muted-foreground">ব্রাউজার ট্যাবে ছোট আইকন।</p>
            <ImageUpload
              value={branding.faviconUrl}
              onUpload={({ url }) => setBranding({ ...branding, faviconUrl: url })}
              onClear={() => setBranding({ ...branding, faviconUrl: '' })}
              optimizeOptions={{ maxWidth: 64, maxSizeMB: 0.05 }}
              label="ফেভিকন আপলোড করুন"
              compact
            />
          </div>

          {/* WhatsApp */}
          <div className="bg-background border rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-2">
              <MessageCircle className="w-5 h-5 text-success" />
              <h3 className="text-sm font-heading font-bold">WhatsApp Live Button</h3>
            </div>
            <div>
              <label htmlFor="whatsapp-url" className="text-sm font-medium mb-1 block">WhatsApp URL</label>
              <input
                id="whatsapp-url"
                value={branding.whatsappUrl}
                onChange={e => setBranding({ ...branding, whatsappUrl: e.target.value })}
                className="w-full px-3 py-2 text-sm border rounded-lg font-mono bg-background"
                placeholder="https://wa.me/8801XXXXXXXXX"
              />
            </div>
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
              <label htmlFor="payment-number" className="text-sm font-medium mb-1 block">পেমেন্ট নম্বর</label>
              <input
                id="payment-number"
                value={branding.payment.paymentNumber}
                onChange={e => setBranding({ ...branding, payment: { ...branding.payment, paymentNumber: e.target.value } })}
                className="w-full px-3 py-2 text-sm border rounded-lg font-mono bg-background"
                placeholder="01XXXXXXXXX"
              />
            </div>
          </div>

          <div className="bg-background border rounded-lg p-4 space-y-3">
            <h3 className="text-sm font-heading font-bold">📱 bKash চার্জ</h3>
            <div>
              <label htmlFor="bkash-charge" className="text-sm font-medium mb-1 block">চার্জ (%)</label>
              <input
                id="bkash-charge"
                type="number" step="0.01"
                value={branding.payment.bkashChargePercent}
                onChange={e => setBranding({ ...branding, payment: { ...branding.payment, bkashChargePercent: parseFloat(e.target.value) || 0 } })}
                className="w-full px-3 py-2 text-sm border rounded-lg font-mono bg-background"
                placeholder="1.49"
              />
            </div>
          </div>

          <div className="bg-background border rounded-lg p-4 space-y-3">
            <h3 className="text-sm font-heading font-bold">📱 Nagad চার্জ</h3>
            <div>
              <label htmlFor="nagad-charge" className="text-sm font-medium mb-1 block">চার্জ (৳)</label>
              <input
                id="nagad-charge"
                type="number" step="0.01"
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
              <label htmlFor="fb-pixel" className="text-sm font-medium mb-1 block">Pixel ID</label>
              <input id="fb-pixel" value={tracking.fbPixelId} onChange={e => setTracking({ ...tracking, fbPixelId: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg font-mono bg-background" placeholder="e.g. 123456789012345" />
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
              <label htmlFor="gtm-id" className="text-sm font-medium mb-1 block">Container ID</label>
              <input id="gtm-id" value={tracking.gtmId} onChange={e => setTracking({ ...tracking, gtmId: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg font-mono bg-background" placeholder="e.g. GTM-XXXXXXX" />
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
              <label htmlFor="ga4-id" className="text-sm font-medium mb-1 block">Measurement ID</label>
              <input id="ga4-id" value={tracking.ga4Id} onChange={e => setTracking({ ...tracking, ga4Id: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg font-mono bg-background" placeholder="e.g. G-XXXXXXXXXX" />
            </div>
          </div>

          <Button onClick={handleSaveTracking} className="w-full sm:w-auto">
            <Save className="w-4 h-4 mr-1" /> Save Tracking Settings
          </Button>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-xs text-blue-800">
              <strong>Note:</strong> After saving, reload the storefront for tracking scripts to activate.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
