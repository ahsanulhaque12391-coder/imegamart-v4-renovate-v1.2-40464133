import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Save, Eye, EyeOff, BarChart3, Globe, Palette, Image, CreditCard, MessageCircle, RefreshCw, Loader2, Shield, UserPlus, Pencil, Trash2, Sheet, Copy, Check, ExternalLink, ShoppingBag, Facebook, Instagram, Youtube, Share2 } from 'lucide-react';
import { getTrackingConfig, saveTrackingConfig, persistTrackingConfig, loadTrackingConfigForAdmin, adminDefaults, type TrackingConfigAdmin } from '@/lib/trackingConfig';
import { getSiteSettings, saveSiteSettings, persistSiteSettings, loadSiteSettingsFromApi, applyFavicon, type SiteSettings } from '@/lib/siteSettings';
import { useToast } from '@/hooks/use-toast';
import ImageUpload from '@/components/ui/image-upload';
import { getAdminSession, hasAdminRole } from '@/lib/adminAuth';
import { createAdminUser, getAdminUsers, updateAdminUser, deleteAdminUser, type AdminUser, type AdminRole, changePassword } from '@/services/api';

export default function AdminSettings() {
  const [showPassword, setShowPassword] = useState(false);
  const [activeTab, setActiveTab] = useState<'general' | 'branding' | 'payment' | 'tracking' | 'sync'>('general');
  const [tracking, setTracking] = useState<TrackingConfigAdmin>(adminDefaults);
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
    loadTrackingConfigForAdmin().then(setTracking).catch(() => {});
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

  /**
   * Merge the branding tab's current form state with the LATEST store state
   * (which may include newer edits done from the home page section editor,
   * theme engine, etc.) so saving Branding never clobbers homeSections /
   * paginationStyle / headerLogo / heroOverlay etc.
   */
  const mergedBrandingForSave = (): SiteSettings => {
    const latest = getSiteSettings();
    return {
      ...latest,
      ...branding,
      homeSections: latest.homeSections,
      paginationStyle: latest.paginationStyle,
    };
  };

  const handleSaveBranding = async () => {
    setSaving(true);
    try {
      const merged = mergedBrandingForSave();
      await persistSiteSettings(merged);
      applyFavicon(merged.faviconUrl);
      toast({ title: 'Branding settings saved', description: 'Changes saved to server.' });
    } catch (err: any) {
      const merged = mergedBrandingForSave();
      saveSiteSettings(merged);
      applyFavicon(merged.faviconUrl);
      toast({ title: 'Saved locally only', description: err.message, variant: 'destructive' });
    }
    setSaving(false);
  };

  const handleSavePayment = async () => {
    setSaving(true);
    try {
      const merged = mergedBrandingForSave();
      await persistSiteSettings(merged);
      toast({ title: 'Payment settings saved', description: 'Changes will apply to new orders immediately.' });
    } catch (err: any) {
      const merged = mergedBrandingForSave();
      saveSiteSettings(merged);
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
                optimizeOptions={{ maxWidth: 640, maxHeight: 160, maxSizeMB: 0.12, quality: 0.95, fitMode: 'contain' }}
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
              optimizeOptions={{ maxWidth: 640, maxHeight: 160, maxSizeMB: 0.12, quality: 0.95, fitMode: 'contain' }}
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
              optimizeOptions={{ maxWidth: 64, maxHeight: 64, maxSizeMB: 0.05, quality: 1, fitMode: 'contain', useWebP: false }}
              label="ফেভিকন আপলোড করুন"
              compact
            />
          </div>

          {/* Header Logo Sizing */}
          <div className="bg-background border rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Image className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-heading font-bold">Header Logo Size & Padding</h3>
            </div>
            <p className="text-xs text-muted-foreground">হেডারে লোগোর height, padding ও max-width নিয়ন্ত্রণ করুন। পরিবর্তন সাথে সাথে দেখা যাবে।</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium mb-1 block">Mobile Height: {branding.headerLogo.heightMobile}px</label>
                <input type="range" min={24} max={80} value={branding.headerLogo.heightMobile}
                  onChange={e => setBranding({ ...branding, headerLogo: { ...branding.headerLogo, heightMobile: Number(e.target.value) } })}
                  className="w-full" />
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block">Desktop Height: {branding.headerLogo.heightDesktop}px</label>
                <input type="range" min={24} max={96} value={branding.headerLogo.heightDesktop}
                  onChange={e => setBranding({ ...branding, headerLogo: { ...branding.headerLogo, heightDesktop: Number(e.target.value) } })}
                  className="w-full" />
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block">Mobile Max Width: {branding.headerLogo.maxWidthMobile}px</label>
                <input type="range" min={80} max={320} value={branding.headerLogo.maxWidthMobile}
                  onChange={e => setBranding({ ...branding, headerLogo: { ...branding.headerLogo, maxWidthMobile: Number(e.target.value) } })}
                  className="w-full" />
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block">Desktop Max Width: {branding.headerLogo.maxWidthDesktop}px</label>
                <input type="range" min={80} max={400} value={branding.headerLogo.maxWidthDesktop}
                  onChange={e => setBranding({ ...branding, headerLogo: { ...branding.headerLogo, maxWidthDesktop: Number(e.target.value) } })}
                  className="w-full" />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-medium mb-1 block">Vertical Padding: {branding.headerLogo.paddingY}px</label>
                <input type="range" min={0} max={24} value={branding.headerLogo.paddingY}
                  onChange={e => setBranding({ ...branding, headerLogo: { ...branding.headerLogo, paddingY: Number(e.target.value) } })}
                  className="w-full" />
              </div>
            </div>
            <Button size="sm" variant="outline" onClick={() => setBranding({ ...branding, headerLogo: { heightMobile: 44, heightDesktop: 48, paddingY: 0, maxWidthMobile: 180, maxWidthDesktop: 220 } })}>
              <RefreshCw className="w-3 h-3 mr-1" /> Reset to defaults
            </Button>
          </div>
          <div className="bg-background border rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-2">
              <MessageCircle className="w-5 h-5 text-success" />
              <h3 className="text-sm font-heading font-bold">WhatsApp Live Button</h3>
            </div>
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <span className="text-sm font-medium">Floating WhatsApp button দেখান</span>
              <div className="relative inline-flex items-center">
                <input
                  type="checkbox"
                  checked={branding.whatsappEnabled !== false}
                  onChange={e => setBranding({ ...branding, whatsappEnabled: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-secondary rounded-full peer peer-checked:bg-primary transition-colors after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-background after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-full" />
              </div>
            </label>
            <div>
              <label htmlFor="whatsapp-url" className="text-sm font-medium mb-1 block">WhatsApp URL</label>
              <input
                id="whatsapp-url"
                value={branding.whatsappUrl}
                onChange={e => setBranding({ ...branding, whatsappUrl: e.target.value })}
                className="w-full px-3 py-2 text-sm border rounded-lg font-mono bg-background"
                placeholder="https://wa.me/8801XXXXXXXXX"
                disabled={branding.whatsappEnabled === false}
              />
            </div>
          </div>

          {/* Social Media Links */}
          <div className="bg-background border rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Share2 className="w-5 h-5 text-primary" />
              <h3 className="text-sm font-heading font-bold">Social Media Links (Footer)</h3>
            </div>
            <p className="text-xs text-muted-foreground">প্রতিটি প্ল্যাটফর্মের জন্য URL দিন। On থাকলে footer-এ আইকন দেখাবে। Delete দিয়ে সম্পূর্ণ মুছে ফেলুন।</p>
            <div className="space-y-2">
              {(branding.socialLinks || []).map((s, idx) => {
                const Icon = s.platform === 'facebook' ? Facebook : s.platform === 'instagram' ? Instagram : Youtube;
                const label = s.platform.charAt(0).toUpperCase() + s.platform.slice(1);
                const placeholder = s.platform === 'facebook'
                  ? 'https://facebook.com/yourpage'
                  : s.platform === 'instagram'
                    ? 'https://instagram.com/yourhandle'
                    : 'https://youtube.com/@yourchannel';
                return (
                  <div key={`${s.platform}-${idx}`} className="flex items-center gap-2 p-2 border rounded-lg bg-secondary/20">
                    <div className="w-9 h-9 rounded-full bg-background flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium mb-1">{label}</div>
                      <input
                        value={s.url}
                        onChange={e => {
                          const next = [...(branding.socialLinks || [])];
                          next[idx] = { ...next[idx], url: e.target.value };
                          setBranding({ ...branding, socialLinks: next });
                        }}
                        className="w-full px-2 py-1 text-xs border rounded font-mono bg-background"
                        placeholder={placeholder}
                      />
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer shrink-0" title={s.enabled ? 'Enabled' : 'Disabled'}>
                      <input
                        type="checkbox"
                        checked={s.enabled}
                        onChange={e => {
                          const next = [...(branding.socialLinks || [])];
                          next[idx] = { ...next[idx], enabled: e.target.checked };
                          setBranding({ ...branding, socialLinks: next });
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-secondary rounded-full peer peer-checked:bg-primary transition-colors after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-background after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-full" />
                    </label>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive hover:text-destructive shrink-0"
                      onClick={() => {
                        const next = (branding.socialLinks || []).filter((_, i) => i !== idx);
                        setBranding({ ...branding, socialLinks: next });
                      }}
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              {(['facebook', 'instagram', 'youtube'] as const).map(platform => {
                const exists = (branding.socialLinks || []).some(s => s.platform === platform);
                if (exists) return null;
                const Icon = platform === 'facebook' ? Facebook : platform === 'instagram' ? Instagram : Youtube;
                return (
                  <Button
                    key={platform}
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const next = [...(branding.socialLinks || []), { platform, url: '', enabled: true }];
                      setBranding({ ...branding, socialLinks: next });
                    }}
                  >
                    <Icon className="w-3 h-3 mr-1" />
                    Add {platform.charAt(0).toUpperCase() + platform.slice(1)}
                  </Button>
                );
              })}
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

          {/* Pagination Style Selector */}
          <div className="bg-background border rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Sheet className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-heading font-bold">Pagination Style</h3>
            </div>
            <p className="text-xs text-muted-foreground">প্রোডাক্ট গ্রিডের নিচে কোন ধরনের pagination দেখাবে সেটি বেছে নিন।</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {([
                { value: 'numbered', label: 'Numbered', desc: '< 1 [2] 3 4 >' },
                { value: 'rounded', label: 'Rounded', desc: 'Prev ① ② Next' },
                { value: 'minimal', label: 'Minimal', desc: '← 2/5 →' },
                { value: 'dots', label: 'Dots', desc: '← ● ● ● →' },
                { value: 'arrow', label: 'Arrow', desc: '▶ Floating' },
                { value: 'loadmore', label: 'Load More', desc: 'আরো দেখুন' },
              ] as const).map(opt => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setBranding({ ...branding, paginationStyle: opt.value })}
                  className={`p-3 rounded-lg border text-left transition-all ${
                    (branding.paginationStyle || 'numbered') === opt.value
                      ? 'border-primary bg-primary/5 ring-1 ring-primary/20'
                      : 'border-border/40 hover:border-border'
                  }`}
                >
                  <span className="text-sm font-medium block">{opt.label}</span>
                  <span className="text-[11px] text-muted-foreground">{opt.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Live Purchase Notification Toggle */}
          <div className="bg-background border rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-heading font-bold">Live Purchase Notification</h3>
            </div>
            <p className="text-xs text-muted-foreground">সাইটে "কেউ একটি পণ্য কিনেছেন" নোটিফিকেশন দেখাবে। বন্ধ করলে নোটিফিকেশন আর আসবে না।</p>
            <label className="flex items-center gap-2 cursor-pointer">
              <div className="relative inline-flex items-center">
                <input type="checkbox" checked={branding.livePurchaseNotification !== false}
                  onChange={e => setBranding({ ...branding, livePurchaseNotification: e.target.checked })}
                  className="sr-only peer" />
                <div className="w-9 h-5 bg-secondary rounded-full peer peer-checked:bg-primary transition-colors after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-background after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-full" />
              </div>
              <span className="text-sm font-medium">{branding.livePurchaseNotification !== false ? 'চালু আছে' : 'বন্ধ আছে'}</span>
            </label>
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
          {/* Facebook Pixel + CAPI */}
          <div className="bg-background border rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-heading font-bold">Facebook Pixel + CAPI</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Client-side pixel + server-side Conversion API for maximum event match quality</p>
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
            <div>
              <label htmlFor="fb-access-token" className="text-sm font-medium mb-1 block">Conversion API Access Token <span className="text-xs text-muted-foreground">(for server-side events)</span></label>
              <input id="fb-access-token" type="password" value={tracking.fbAccessToken} onChange={e => setTracking({ ...tracking, fbAccessToken: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg font-mono bg-background" placeholder="EAAxxxxxxxx..." />
            </div>
            <div>
              <label htmlFor="fb-domain-verify" className="text-sm font-medium mb-1 block">Domain Verification Code <span className="text-xs text-muted-foreground">(Facebook Business Manager থেকে)</span></label>
              <input id="fb-domain-verify" value={tracking.fbDomainVerification || ''} onChange={e => setTracking({ ...tracking, fbDomainVerification: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg font-mono bg-background" placeholder="e.g. abcdef123456..." />
            </div>
            <div>
              <label htmlFor="fb-test-event" className="text-sm font-medium mb-1 block">Test Event Code <span className="text-xs text-muted-foreground">(Events Manager → Test Events থেকে কোড)</span></label>
              <input id="fb-test-event" value={tracking.fbTestEventCode || ''} onChange={e => setTracking({ ...tracking, fbTestEventCode: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg font-mono bg-background" placeholder="e.g. TEST12345" />
              <p className="text-[10px] text-muted-foreground mt-1">⚠️ শুধুমাত্র টেস্টিং এর জন্য। লাইভে যাওয়ার আগে এটি মুছে ফেলুন।</p>
            </div>
          </div>

          {/* TikTok Pixel + Events API */}
          <div className="bg-background border rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-heading font-bold">TikTok Pixel + Events API</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Track TikTok ad conversions with client + server events</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" checked={tracking.tiktokPixelEnabled} onChange={e => setTracking({ ...tracking, tiktokPixelEnabled: e.target.checked })} className="sr-only peer" />
                <div className="w-9 h-5 bg-secondary rounded-full peer peer-checked:bg-primary transition-colors after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-background after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-full" />
              </label>
            </div>
            <div>
              <label htmlFor="tt-pixel" className="text-sm font-medium mb-1 block">Pixel ID</label>
              <input id="tt-pixel" value={tracking.tiktokPixelId} onChange={e => setTracking({ ...tracking, tiktokPixelId: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg font-mono bg-background" placeholder="e.g. CXXXXXXXXX" />
            </div>
            <div>
              <label htmlFor="tt-access-token" className="text-sm font-medium mb-1 block">Events API Access Token <span className="text-xs text-muted-foreground">(for server-side events)</span></label>
              <input id="tt-access-token" type="password" value={tracking.tiktokAccessToken} onChange={e => setTracking({ ...tracking, tiktokAccessToken: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg font-mono bg-background" placeholder="Server-side access token" />
            </div>
          </div>

          {/* GTM */}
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
            <div>
              <label htmlFor="gtm-server" className="text-sm font-medium mb-1 block">Server-Side GTM URL <span className="text-xs text-muted-foreground">(optional — for sGTM container)</span></label>
              <input id="gtm-server" value={tracking.gtmServerUrl || ''} onChange={e => setTracking({ ...tracking, gtmServerUrl: e.target.value })} className="w-full px-3 py-2 text-sm border rounded-lg font-mono bg-background" placeholder="e.g. https://gtm.yourdomain.com" />
              <p className="text-[10px] text-muted-foreground mt-1">Leave empty to use default Google servers. Set this if you have a server-side GTM container.</p>
            </div>
          </div>

          {/* GA4 */}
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

          <div className="bg-primary/5 border border-primary/20 rounded-lg p-3">
            <p className="text-xs text-foreground/80">
              <strong>Note:</strong> After saving, reload the storefront for tracking scripts to activate. Server-side events (CAPI) require access tokens to be configured.
            </p>
          </div>
        </>
      )}

      {/* ─── Google Sheets Sync ─── */}
      {activeTab === 'sync' && (
        <>
          <div className="bg-background border rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Sheet className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-heading font-bold">Google Sheets Sync</h3>
            </div>
            <p className="text-xs text-muted-foreground">
              অর্ডার ডাটা স্বয়ংক্রিয়ভাবে Google Sheets এ sync করুন। নিচের স্টেপ ফলো করুন।
            </p>

            <div>
              <label htmlFor="sheet-webhook" className="text-sm font-medium mb-1 block">Google Apps Script Webhook URL</label>
              <input
                id="sheet-webhook"
                value={branding.googleSheetWebhookUrl || ''}
                onChange={e => setBranding({ ...branding, googleSheetWebhookUrl: e.target.value })}
                className="w-full px-3 py-2 text-sm border rounded-lg font-mono bg-background"
                placeholder="https://script.google.com/macros/s/XXXXXX/exec"
              />
              <p className="text-[11px] text-muted-foreground mt-1">নিচের গাইড ফলো করে URL তৈরি করুন।</p>
            </div>

            <div className="flex gap-2">
              <Button size="sm" onClick={async () => {
                setSaving(true);
                try {
                  await persistSiteSettings(branding);
                  toast({ title: '✅ সেভ হয়েছে', description: 'Google Sheets webhook URL সেভ হয়েছে।' });
                } catch (err: any) {
                  saveSiteSettings(branding);
                  toast({ title: 'Saved locally', description: err.message, variant: 'destructive' });
                }
                setSaving(false);
              }} disabled={saving}>
                <Save className="w-3.5 h-3.5 mr-1" /> URL সেভ করুন
              </Button>

              <Button size="sm" variant="outline" onClick={async () => {
                const webhookUrl = branding.googleSheetWebhookUrl?.trim();
                if (!webhookUrl) {
                  toast({ title: '❌ ত্রুটি', description: 'আগে Webhook URL সেট করুন।', variant: 'destructive' });
                  return;
                }
                setSyncingSheets(true);
                try {
                  const { getOrders } = await import('@/services/api');
                  const orders = await getOrders();
                  const payload = orders.map((o: any) => ({
                    order_id: o.order_id,
                    customer_name: o.customer_name,
                    customer_phone: o.customer_phone,
                    district: o.district,
                    address: o.address,
                    products: o.items?.map((i: any) => `${i.product_name} (x${i.quantity})`).join(', ') || '',
                    subtotal: o.subtotal,
                    delivery: o.delivery,
                    discount: o.discount || 0,
                    total: o.total,
                    payment: o.payment,
                    payment_phone: o.payment_phone || '',
                    payment_txn_id: o.payment_txn_id || '',
                    status: o.status,
                    courier_name: o.courier_name || '',
                    tracking_number: o.tracking_number || '',
                    date: o.created_at,
                  }));
                  await fetch(webhookUrl, {
                    method: 'POST',
                    mode: 'no-cors',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ orders: payload }),
                  });
                  toast({ title: '✅ Sync হয়েছে!', description: `${orders.length}টি অর্ডার Google Sheets এ পাঠানো হয়েছে। Sheet চেক করুন।` });
                } catch (err: any) {
                  toast({ title: '❌ Sync ব্যর্থ', description: err.message, variant: 'destructive' });
                }
                setSyncingSheets(false);
              }} disabled={syncingSheets || !branding.googleSheetWebhookUrl?.trim()}>
                {syncingSheets ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5 mr-1" />}
                {syncingSheets ? 'Syncing...' : 'এখনই Sync করুন'}
              </Button>
            </div>
          </div>

          {/* Step-by-step Guide */}
          <div className="bg-background border rounded-lg p-4 space-y-4">
            <h3 className="text-sm font-heading font-bold flex items-center gap-2">
              📋 Step-by-Step গাইড — Google Sheets Webhook তৈরি করুন
            </h3>

            <div className="space-y-3">
              <div className="flex gap-3">
                <span className="shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center">1</span>
                <div>
                  <p className="text-sm font-medium">Google Sheets তৈরি করুন</p>
                  <p className="text-xs text-muted-foreground">
                    <a href="https://sheets.google.com" target="_blank" rel="noopener noreferrer" className="text-primary underline">sheets.google.com</a> এ গিয়ে একটি নতুন Spreadsheet তৈরি করুন। নাম দিন "Orders Data"।
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <span className="shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center">2</span>
                <div>
                  <p className="text-sm font-medium">Apps Script ওপেন করুন</p>
                  <p className="text-xs text-muted-foreground">
                    Sheet এ গিয়ে মেনু থেকে <strong>Extensions → Apps Script</strong> ক্লিক করুন।
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <span className="shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center">3</span>
                <div>
                  <p className="text-sm font-medium">নিচের কোড পেস্ট করুন</p>
                  <p className="text-xs text-muted-foreground mb-2">
                    Apps Script এডিটরে সব কোড মুছে নিচের কোডটি পেস্ট করুন:
                  </p>
                  <div className="relative">
                    <pre className="bg-secondary/50 border rounded-lg p-3 text-[11px] font-mono overflow-x-auto whitespace-pre leading-relaxed max-h-64 overflow-y-auto">
{`function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var data = JSON.parse(e.postData.contents);
  var orders = data.orders;

  // Clear old data and set headers
  sheet.clear();
  var headers = [
    "Order ID", "Customer", "Phone", "District",
    "Address", "Products", "Subtotal", "Delivery",
    "Discount", "Total", "Payment", "Payment Phone",
    "TxnID", "Status", "Courier", "Tracking", "Date"
  ];
  sheet.getRange(1, 1, 1, headers.length)
    .setValues([headers])
    .setFontWeight("bold")
    .setBackground("#4285f4")
    .setFontColor("white");

  // Add order data
  if (orders && orders.length > 0) {
    var rows = orders.map(function(o) {
      return [
        o.order_id, o.customer_name, o.customer_phone,
        o.district, o.address, o.products,
        o.subtotal, o.delivery, o.discount, o.total,
        o.payment, o.payment_phone, o.payment_txn_id,
        o.status, o.courier_name, o.tracking_number,
        o.date
      ];
    });
    sheet.getRange(2, 1, rows.length, headers.length)
      .setValues(rows);
  }

  // Auto-resize columns
  for (var i = 1; i <= headers.length; i++) {
    sheet.autoResizeColumn(i);
  }

  return ContentService
    .createTextOutput(JSON.stringify({
      success: true,
      count: orders ? orders.length : 0
    }))
    .setMimeType(ContentService.MimeType.JSON);
}`}
                    </pre>
                    <button
                      onClick={() => {
                        const code = `function doPost(e) {\n  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();\n  var data = JSON.parse(e.postData.contents);\n  var orders = data.orders;\n\n  sheet.clear();\n  var headers = [\n    "Order ID", "Customer", "Phone", "District",\n    "Address", "Products", "Subtotal", "Delivery",\n    "Discount", "Total", "Payment", "Payment Phone",\n    "TxnID", "Status", "Courier", "Tracking", "Date"\n  ];\n  sheet.getRange(1, 1, 1, headers.length)\n    .setValues([headers])\n    .setFontWeight("bold")\n    .setBackground("#4285f4")\n    .setFontColor("white");\n\n  if (orders && orders.length > 0) {\n    var rows = orders.map(function(o) {\n      return [\n        o.order_id, o.customer_name, o.customer_phone,\n        o.district, o.address, o.products,\n        o.subtotal, o.delivery, o.discount, o.total,\n        o.payment, o.payment_phone, o.payment_txn_id,\n        o.status, o.courier_name, o.tracking_number,\n        o.date\n      ];\n    });\n    sheet.getRange(2, 1, rows.length, headers.length)\n      .setValues(rows);\n  }\n\n  for (var i = 1; i <= headers.length; i++) {\n    sheet.autoResizeColumn(i);\n  }\n\n  return ContentService\n    .createTextOutput(JSON.stringify({\n      success: true,\n      count: orders ? orders.length : 0\n    }))\n    .setMimeType(ContentService.MimeType.JSON);\n}`;
                        navigator.clipboard.writeText(code);
                        setCopiedScript(true);
                        setTimeout(() => setCopiedScript(false), 2000);
                      }}
                      className="absolute top-2 right-2 p-1.5 rounded-md bg-background border hover:bg-secondary transition-colors"
                      title="কোড কপি করুন"
                    >
                      {copiedScript ? <Check className="w-3.5 h-3.5 text-primary" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <span className="shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center">4</span>
                <div>
                  <p className="text-sm font-medium">Deploy করুন</p>
                  <p className="text-xs text-muted-foreground">
                    Apps Script এ <strong>Deploy → New deployment</strong> ক্লিক করুন।<br />
                    Type: <strong>"Web app"</strong> সিলেক্ট করুন।<br />
                    Execute as: <strong>"Me"</strong> রাখুন।<br />
                    Who has access: <strong>"Anyone"</strong> সিলেক্ট করুন।<br />
                    <strong>Deploy</strong> বাটনে ক্লিক করুন।
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <span className="shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center">5</span>
                <div>
                  <p className="text-sm font-medium">URL কপি করুন</p>
                  <p className="text-xs text-muted-foreground">
                    Deploy হলে একটি URL পাবেন (যেমন: <code className="bg-secondary px-1 rounded text-[10px]">https://script.google.com/macros/s/XXXXXX/exec</code>)।<br />
                    সেটি কপি করে উপরের <strong>"Webhook URL"</strong> ফিল্ডে পেস্ট করুন এবং সেভ করুন।
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <span className="shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center">6</span>
                <div>
                  <p className="text-sm font-medium">Sync টেস্ট করুন</p>
                  <p className="text-xs text-muted-foreground">
                    <strong>"এখনই Sync করুন"</strong> বাটনে ক্লিক করুন। Google Sheet ওপেন করে দেখুন অর্ডার ডাটা এসেছে কিনা।
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-warning/10 border border-warning/30 rounded-lg p-3">
            <p className="text-xs text-foreground/80 flex items-start gap-1.5">
              <Shield className="w-3.5 h-3.5 shrink-0 mt-0.5 text-warning" />
              <span><strong>নোট:</strong> Sync করলে Sheet এর পুরানো ডাটা replace হবে নতুন ডাটা দিয়ে। প্রতিবার সব অর্ডার fresh sync হয়।</span>
            </p>
          </div>
        </>
      )}
    </div>
  );
}
