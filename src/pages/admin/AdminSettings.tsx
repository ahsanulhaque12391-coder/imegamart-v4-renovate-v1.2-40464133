import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Save, Eye, EyeOff, BarChart3, Globe, Palette, Image, CreditCard, MessageCircle, RefreshCw, Loader2, Shield, UserPlus, Pencil, Trash2, Sheet, Copy, Check, ExternalLink } from 'lucide-react';
import { getTrackingConfig, saveTrackingConfig, persistTrackingConfig, loadTrackingConfigFromApi, type TrackingConfig } from '@/lib/trackingConfig';
import { getSiteSettings, saveSiteSettings, persistSiteSettings, loadSiteSettingsFromApi, applyFavicon, type SiteSettings } from '@/lib/siteSettings';
import { useToast } from '@/hooks/use-toast';
import ImageUpload from '@/components/ui/image-upload';
import { getAdminSession, hasAdminRole } from '@/lib/adminAuth';
import { createAdminUser, getAdminUsers, updateAdminUser, deleteAdminUser, type AdminUser, type AdminRole, changePassword } from '@/services/api';

export default function AdminSettings() {
  const [showPassword, setShowPassword] = useState(false);
  const [activeTab, setActiveTab] = useState<'general' | 'branding' | 'payment' | 'tracking' | 'sync'>('general');
  const [tracking, setTracking] = useState<TrackingConfig>(getTrackingConfig);
  const [branding, setBranding] = useState<SiteSettings>(getSiteSettings);
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [changingPass, setChangingPass] = useState(false);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);
  const [savingAdmin, setSavingAdmin] = useState(false);
  const [editingAdminId, setEditingAdminId] = useState<number | null>(null);
  const [adminForm, setAdminForm] = useState({ name: '', email: '', role: 'viewer' as AdminRole, password: '', isActive: true });
  const { toast } = useToast();
  const session = getAdminSession();
  const isMainAdmin = hasAdminRole('admin');

  const loadAdminUsers = async () => {
    if (!isMainAdmin) return;
    setLoadingAdmins(true);
    try {
      setAdminUsers(await getAdminUsers());
    } catch (err: any) {
      toast({ title: 'Admin users load failed', description: err.message, variant: 'destructive' });
    } finally {
      setLoadingAdmins(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'general' && isMainAdmin) {
      void loadAdminUsers();
    }
  }, [activeTab, isMainAdmin]);

  const [saving, setSaving] = useState(false);

  // Load from API on mount
  useEffect(() => {
    loadSiteSettingsFromApi().then(setBranding).catch(() => {});
    loadTrackingConfigFromApi().then(setTracking).catch(() => {});
  }, []);

  const handleSaveTracking = async () => {
    setSaving(true);
    try {
      await persistTrackingConfig(tracking);
      toast({ title: 'Tracking settings saved', description: 'Reload the site for changes to take effect.' });
    } catch (err: any) {
      saveTrackingConfig(tracking); // fallback local
      toast({ title: 'Saved locally', description: err.message, variant: 'destructive' });
    }
    setSaving(false);
  };

  const handleSaveBranding = async () => {
    setSaving(true);
    try {
      await persistSiteSettings(branding);
      applyFavicon(branding.faviconUrl);
      toast({ title: 'Branding settings saved', description: 'Changes saved to server.' });
    } catch (err: any) {
      saveSiteSettings(branding);
      applyFavicon(branding.faviconUrl);
      toast({ title: 'Saved locally only', description: err.message, variant: 'destructive' });
    }
    setSaving(false);
  };

  const handleSavePayment = async () => {
    setSaving(true);
    try {
      await persistSiteSettings(branding);
      toast({ title: 'Payment settings saved', description: 'Changes will apply to new orders immediately.' });
    } catch (err: any) {
      saveSiteSettings(branding);
      toast({ title: 'Saved locally only', description: err.message, variant: 'destructive' });
    }
    setSaving(false);
  };

  const [copiedScript, setCopiedScript] = useState(false);
  const [syncingSheets, setSyncingSheets] = useState(false);

  const tabs = [
    { key: 'general' as const, label: 'General', icon: Globe },
    { key: 'branding' as const, label: 'Branding', icon: Palette },
    { key: 'payment' as const, label: 'Payment', icon: CreditCard },
    { key: 'tracking' as const, label: 'Tracking', icon: BarChart3 },
    { key: 'sync' as const, label: 'Google Sheets', icon: Sheet },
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

          {isMainAdmin && (
            <div className="bg-background border rounded-lg p-4 space-y-4">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-heading font-bold">Admin / Moderator / Viewer Access</h3>
              </div>
              <p className="text-xs text-muted-foreground">এখান থেকে যাকে email দিয়ে add করবেন, সে ওই email দিয়েই login ও forgot password ব্যবহার করতে পারবে।</p>

              <div className="grid md:grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">Name</label>
                  <input value={adminForm.name} onChange={e => setAdminForm(prev => ({ ...prev, name: e.target.value }))} className="w-full px-3 py-2 text-sm border rounded-lg bg-background" placeholder="যেমন: Hridoy" />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Email</label>
                  <input type="email" value={adminForm.email} onChange={e => setAdminForm(prev => ({ ...prev, email: e.target.value }))} className="w-full px-3 py-2 text-sm border rounded-lg bg-background" placeholder="user@domain.com" />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Role</label>
                  <select value={adminForm.role} onChange={e => setAdminForm(prev => ({ ...prev, role: e.target.value as AdminRole }))} className="w-full px-3 py-2 text-sm border rounded-lg bg-background">
                    <option value="admin">Admin</option>
                    <option value="moderator">Moderator</option>
                    <option value="viewer">Viewer</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Password {editingAdminId ? '(optional)' : '(optional)'}</label>
                  <input type="text" value={adminForm.password} onChange={e => setAdminForm(prev => ({ ...prev, password: e.target.value }))} className="w-full px-3 py-2 text-sm border rounded-lg bg-background" placeholder="Blank রাখলে temp password generate হবে" />
                </div>
              </div>

              {editingAdminId !== null && (
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={adminForm.isActive} onChange={e => setAdminForm(prev => ({ ...prev, isActive: e.target.checked }))} /> Active account
                </label>
              )}

              <div className="flex gap-2 flex-wrap">
                <Button disabled={savingAdmin} onClick={async () => {
                  if (!adminForm.name.trim() || !adminForm.email.trim()) {
                    toast({ title: 'Name and email দিন', variant: 'destructive' });
                    return;
                  }
                  setSavingAdmin(true);
                  try {
                    if (editingAdminId !== null) {
                      await updateAdminUser({ id: editingAdminId, name: adminForm.name.trim(), email: adminForm.email.trim(), role: adminForm.role, isActive: adminForm.isActive, password: adminForm.password || undefined });
                      toast({ title: '✅ Admin user updated' });
                    } else {
                      const res = await createAdminUser({ name: adminForm.name.trim(), email: adminForm.email.trim(), role: adminForm.role, password: adminForm.password || undefined });
                      toast({ title: '✅ Admin user created', description: res.temporaryPassword ? `Temp password: ${res.temporaryPassword}` : 'Forgot password দিয়েও reset করা যাবে।' });
                    }
                    setAdminForm({ name: '', email: '', role: 'viewer', password: '', isActive: true });
                    setEditingAdminId(null);
                    await loadAdminUsers();
                  } catch (err: any) {
                    toast({ title: 'Save failed', description: err.message, variant: 'destructive' });
                  }
                  setSavingAdmin(false);
                }}>
                  <UserPlus className="w-4 h-4 mr-1" /> {editingAdminId !== null ? 'Update Access' : 'Add Access'}
                </Button>
                {editingAdminId !== null && (
                  <Button variant="outline" onClick={() => { setEditingAdminId(null); setAdminForm({ name: '', email: '', role: 'viewer', password: '', isActive: true }); }}>
                    Reset Form
                  </Button>
                )}
              </div>

              <div className="space-y-2">
                {loadingAdmins ? (
                  <p className="text-sm text-muted-foreground">Loading admins...</p>
                ) : adminUsers.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No extra admin users yet.</p>
                ) : adminUsers.map(user => (
                  <div key={user.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border rounded-lg p-3">
                    <div>
                      <p className="text-sm font-medium">{user.name} {session?.id === user.id ? '(You)' : ''}</p>
                      <p className="text-xs text-muted-foreground">{user.email}</p>
                      <p className="text-[11px] uppercase tracking-[0.15em] text-primary mt-1">{user.role} • {Number(user.is_active) === 1 ? 'active' : 'inactive'}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => {
                        setEditingAdminId(user.id);
                        setAdminForm({ name: user.name, email: user.email, role: user.role, password: '', isActive: Number(user.is_active) === 1 });
                      }}>
                        <Pencil className="w-4 h-4 mr-1" /> Edit
                      </Button>
                      {session?.id !== user.id && (
                        <Button variant="outline" size="sm" className="text-destructive border-destructive/30 hover:bg-destructive/5" onClick={async () => {
                          if (!confirm(`"${user.name}" (${user.email}) কে ডিলিট করতে চান? এটি undo করা যাবে না।`)) return;
                          try {
                            await deleteAdminUser(user.id);
                            toast({ title: '✅ Admin user deleted' });
                            await loadAdminUsers();
                          } catch (err: any) {
                            toast({ title: 'Delete failed', description: err.message, variant: 'destructive' });
                          }
                        }}>
                          <Trash2 className="w-4 h-4 mr-1" /> Delete
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-background border rounded-lg p-4 space-y-3">
            <h3 className="text-sm font-heading font-bold">Site Settings</h3>
            <div>
              <label htmlFor="site-title" className="text-sm font-medium mb-1 block">Site Title</label>
              <input id="site-title" value={branding.siteName} onChange={e => setBranding({ ...branding, siteName: e.target.value })}
                className="w-full px-3 py-2 text-sm border rounded-lg bg-background" placeholder="I Mega Mart" />
            </div>
            <div>
              <label htmlFor="site-meta" className="text-sm font-medium mb-1 block">Meta Description / Tagline</label>
              <textarea id="site-meta" value={branding.siteTagline} onChange={e => setBranding({ ...branding, siteTagline: e.target.value })}
                rows={2} className="w-full px-3 py-2 text-sm border rounded-lg resize-none bg-background" placeholder="বাংলাদেশের বিশ্বস্ত অনলাইন শপ" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Site Logo</label>
              <ImageUpload
                value={branding.logoUrl}
                onUpload={({ url }) => setBranding({ ...branding, logoUrl: url })}
                onClear={() => setBranding({ ...branding, logoUrl: '' })}
                optimizeOptions={{ maxWidth: 400, maxSizeMB: 0.1 }}
                label="লোগো আপলোড / পরিবর্তন করুন"
                compact
              />
            </div>
            <div>
              <label htmlFor="admin-path" className="text-sm font-medium mb-1 block">Admin Login URL Path</label>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground shrink-0">domain.com</span>
                <input id="admin-path" value={(branding as any).adminPath || '/loginto@dmin'} onChange={e => {
                  let val = e.target.value;
                  if (!val.startsWith('/')) val = '/' + val;
                  setBranding({ ...branding, adminPath: val } as any);
                }}
                  className="w-full px-3 py-2 text-sm border rounded-lg bg-background font-mono" placeholder="/loginto@dmin" />
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">এই URL পাথ দিয়ে Admin Login পেজে যাওয়া যাবে। পরিবর্তন করলে নতুন URL দিয়ে লগইন করতে হবে।</p>
            </div>
            <Button size="sm" onClick={handleSaveBranding} disabled={saving}>
              {saving ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Save className="w-4 h-4 mr-1" />} Save
            </Button>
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

          {/* Hero Banner Overlay */}
          <div className="bg-background border rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-heading font-bold">Hero Banner Overlay</h3>
            </div>
            <p className="text-xs text-muted-foreground">ব্যানারে টেক্সট ওভারলে এর ব্লার ও অপাসিটি কন্ট্রোল করুন।</p>

            <label className="flex items-center gap-2 cursor-pointer">
              <div className="relative inline-flex items-center">
                <input type="checkbox" checked={branding.heroOverlay?.enabled ?? true}
                  onChange={e => setBranding({ ...branding, heroOverlay: { ...(branding.heroOverlay || { blurLevel: 'sm', bgOpacity: 20 }), enabled: e.target.checked } })}
                  className="sr-only peer" />
                <div className="w-9 h-5 bg-secondary rounded-full peer peer-checked:bg-primary transition-colors after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-background after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-full" />
              </div>
              <span className="text-sm font-medium">টেক্সট ওভারলে চালু</span>
            </label>

            {(branding.heroOverlay?.enabled ?? true) && (
              <div className="space-y-3">
                <div>
                  <label htmlFor="blur-level" className="text-sm font-medium mb-1 block">Blur Level</label>
                  <select id="blur-level" value={branding.heroOverlay?.blurLevel || 'sm'}
                    onChange={e => setBranding({ ...branding, heroOverlay: { ...branding.heroOverlay, enabled: branding.heroOverlay?.enabled ?? true, bgOpacity: branding.heroOverlay?.bgOpacity ?? 20, blurLevel: e.target.value as any } })}
                    className="w-full px-3 py-2 text-sm border rounded-lg bg-background">
                    <option value="none">None — কোন ব্লার নেই</option>
                    <option value="sm">Small — হালকা ব্লার</option>
                    <option value="md">Medium — মাঝারি ব্লার</option>
                    <option value="lg">Large — বেশি ব্লার</option>
                    <option value="xl">Extra Large — সর্বোচ্চ ব্লার</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="bg-opacity" className="text-sm font-medium mb-1 block">
                    Background Opacity: {branding.heroOverlay?.bgOpacity ?? 20}%
                  </label>
                  <input id="bg-opacity" type="range" min={0} max={50} step={5}
                    value={branding.heroOverlay?.bgOpacity ?? 20}
                    onChange={e => setBranding({ ...branding, heroOverlay: { ...branding.heroOverlay, enabled: branding.heroOverlay?.enabled ?? true, blurLevel: branding.heroOverlay?.blurLevel || 'sm', bgOpacity: Number(e.target.value) } })}
                    className="w-full accent-primary" />
                  <div className="flex justify-between text-[10px] text-muted-foreground mt-0.5">
                    <span>স্বচ্ছ</span>
                    <span>গাঢ়</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <Button onClick={handleSaveBranding} className="w-full sm:w-auto" disabled={saving}>
            {saving ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Save className="w-4 h-4 mr-1" />} Save Branding Settings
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

          <Button onClick={handleSavePayment} className="w-full sm:w-auto" disabled={saving}>
            {saving ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Save className="w-4 h-4 mr-1" />} Save Payment Settings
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

          <Button onClick={handleSaveTracking} className="w-full sm:w-auto" disabled={saving}>
            {saving ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Save className="w-4 h-4 mr-1" />} Save Tracking Settings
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
