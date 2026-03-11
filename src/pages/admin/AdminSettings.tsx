import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Save, Eye, EyeOff, BarChart3, Globe, Palette, Image, Upload, CreditCard } from 'lucide-react';
import { getTrackingConfig, saveTrackingConfig, type TrackingConfig } from '@/lib/trackingConfig';
import { getSiteSettings, saveSiteSettings, applyFavicon, type SiteSettings } from '@/lib/siteSettings';
import { useToast } from '@/hooks/use-toast';
import ImageUpload from '@/components/ui/image-upload';

export default function AdminSettings() {
  const [showPassword, setShowPassword] = useState(false);
  const [activeTab, setActiveTab] = useState<'general' | 'branding' | 'payment' | 'tracking'>('general');
  const [tracking, setTracking] = useState<TrackingConfig>(getTrackingConfig);
  const [branding, setBranding] = useState<SiteSettings>(getSiteSettings);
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
          {/* Change Password */}
          <div className="bg-background border rounded-lg p-4 space-y-3">
            <h3 className="text-sm font-heading font-bold">Change Password</h3>
            <div>
              <label className="text-sm font-medium mb-1 block">Current Password</label>
              <div className="relative">
                <input type={showPassword ? 'text' : 'password'} className="w-full px-3 py-2 text-sm border rounded-lg pr-10" />
                <button onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">New Password</label>
              <input type="password" className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Confirm New Password</label>
              <input type="password" className="w-full px-3 py-2 text-sm border rounded-lg" />
            </div>
            <Button size="sm"><Save className="w-4 h-4 mr-1" /> Update Password</Button>
          </div>

          {/* Site Settings */}
          <div className="bg-background border rounded-lg p-4 space-y-3">
            <h3 className="text-sm font-heading font-bold">Site Settings</h3>
            <div><label className="text-sm font-medium mb-1 block">Site Title</label><input defaultValue="I Mega Mart" className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
            <div><label className="text-sm font-medium mb-1 block">Meta Description</label><textarea defaultValue="বাংলাদেশের বিশ্বস্ত অনলাইন শপ" rows={2} className="w-full px-3 py-2 text-sm border rounded-lg resize-none" /></div>
            <Button size="sm"><Save className="w-4 h-4 mr-1" /> Save</Button>
          </div>

          {/* Danger Zone */}
          <div className="border border-destructive/20 rounded-lg p-4">
            <h3 className="text-sm font-heading font-bold text-destructive mb-2">Danger Zone</h3>
            <p className="text-xs text-muted-foreground mb-3">These actions are irreversible. Proceed with caution.</p>
            <Button variant="outline" size="sm" className="text-destructive border-destructive/30 hover:bg-destructive/5">Clear All Orders</Button>
          </div>
        </>
      )}

      {activeTab === 'branding' && (
        <>
          {/* Logo */}
          <div className="bg-background border rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Image className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-heading font-bold">Site Logo</h3>
            </div>
            <p className="text-xs text-muted-foreground">Enter an image URL for your site logo. It will appear in the header and footer.</p>
            
            {branding.logoUrl && (
              <div className="border rounded-lg p-3 bg-secondary/30 flex items-center justify-center">
                <img src={branding.logoUrl} alt="Logo preview" className="max-h-16 max-w-[200px] object-contain" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
              </div>
            )}
            
            <div>
              <label className="text-sm font-medium mb-1 block">Logo Image URL</label>
              <input
                value={branding.logoUrl}
                onChange={e => setBranding({ ...branding, logoUrl: e.target.value })}
                className="w-full px-3 py-2 text-sm border rounded-lg"
                placeholder="https://example.com/logo.png"
              />
              <p className="text-[11px] text-muted-foreground mt-1">Recommended size: 200×50px. PNG with transparent background works best.</p>
            </div>
          </div>

          {/* Favicon */}
          <div className="bg-background border rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-heading font-bold">Favicon</h3>
            </div>
            <p className="text-xs text-muted-foreground">The small icon shown in browser tabs. Enter an image URL.</p>
            
            {branding.faviconUrl && (
              <div className="border rounded-lg p-3 bg-secondary/30 flex items-center gap-3">
                <img src={branding.faviconUrl} alt="Favicon preview" className="w-8 h-8 object-contain" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                <span className="text-xs text-muted-foreground">Preview (actual size may vary)</span>
              </div>
            )}
            
            <div>
              <label className="text-sm font-medium mb-1 block">Favicon URL</label>
              <input
                value={branding.faviconUrl}
                onChange={e => setBranding({ ...branding, faviconUrl: e.target.value })}
                className="w-full px-3 py-2 text-sm border rounded-lg"
                placeholder="https://example.com/favicon.ico"
              />
              <p className="text-[11px] text-muted-foreground mt-1">Recommended: 32×32px or 64×64px ICO/PNG file.</p>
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
              <label className="text-sm font-medium mb-1 block">পেমেন্ট নম্বর</label>
              <input
                value={branding.payment.paymentNumber}
                onChange={e => setBranding({ ...branding, payment: { ...branding.payment, paymentNumber: e.target.value } })}
                className="w-full px-3 py-2 text-sm border rounded-lg font-mono"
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
                className="w-full px-3 py-2 text-sm border rounded-lg font-mono"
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
                className="w-full px-3 py-2 text-sm border rounded-lg font-mono"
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
          {/* Facebook Pixel */}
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
              <input value={tracking.fbPixelId} onChange={e => setTracking({ ...tracking, fbPixelId: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg font-mono" placeholder="e.g. 123456789012345" />
              <p className="text-[11px] text-muted-foreground mt-1">Find your Pixel ID in <a href="https://business.facebook.com/events_manager" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Meta Events Manager</a></p>
            </div>
          </div>

          {/* Google Tag Manager */}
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
              <input value={tracking.gtmId} onChange={e => setTracking({ ...tracking, gtmId: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg font-mono" placeholder="e.g. GTM-XXXXXXX" />
              <p className="text-[11px] text-muted-foreground mt-1">Find your Container ID in <a href="https://tagmanager.google.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Google Tag Manager</a></p>
            </div>
          </div>

          {/* Google Analytics 4 */}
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
              <input value={tracking.ga4Id} onChange={e => setTracking({ ...tracking, ga4Id: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg font-mono" placeholder="e.g. G-XXXXXXXXXX" />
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
