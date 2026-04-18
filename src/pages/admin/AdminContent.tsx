import { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Save, Plus, Trash2, Star, X, Loader2, GripVertical, Eye, EyeOff, LayoutGrid, ScrollText, Hash } from 'lucide-react';
import ImageUpload from '@/components/ui/image-upload';
import { getSettings, saveSetting, invalidateSettingsCache, uploadImage } from '@/services/api';
import { toast } from 'sonner';
import type { Review, HeroSlide, PromoBanner } from '@/types';
import { defaultPromoBanners, mergePromoBanners } from '@/lib/promoBanners';
import { defaultHomeSections, type HomeSectionConfig, type SectionFilterType } from '@/lib/siteSettings';
import { useSiteSettings, persistSiteSettings } from '@/lib/siteSettings';

const defaultHeroSlides: HeroSlide[] = [
  { id: '1', title: '', subtitle: '', ctaText: 'Shop Now', ctaLink: '/shop', image: '', isActive: true },
];
const defaultTrustItems = [
  { icon: 'Truck', text: 'সারাদেশে ডেলিভারি' },
  { icon: 'Shield', text: '100% অরিজিনাল' },
  { icon: 'Clock', text: '24/7 সাপোর্ট' },
];
const defaultContact = { phone: '', email: '', address: '', whatsapp: '', facebook: '', instagram: '' };
const defaultDelivery = { insideDhaka: 80, outsideDhaka: 150, freeDeliveryMinAmount: undefined as number | undefined };
const defaultFlash = { title: '', endDate: '', isActive: false };

const ICON_SUGGESTIONS = ['Truck', 'Shield', 'Clock', 'Star', 'Heart', 'Award', 'Gift', 'Zap', 'Package', 'ShieldCheck', 'BadgeCheck', 'Headphones', 'CreditCard', 'RefreshCw', 'ThumbsUp', 'CheckCircle', 'Lock', 'Banknote'];

const FILTER_OPTIONS: { value: SectionFilterType; label: string }[] = [
  { value: 'featured', label: 'ফিচার্ড' },
  { value: 'trending', label: 'ট্রেন্ডিং' },
  { value: 'bestSeller', label: 'বেস্ট সেলার' },
  { value: 'newArrival', label: 'নতুন পণ্য' },
  { value: 'flashSale', label: 'ফ্ল্যাশ সেল' },
  { value: 'all', label: 'সকল পণ্য' },
];

async function loadSettings() {
  try { return await getSettings(); } catch { return {}; }
}

export default function AdminContent() {
  const [activeTab, setActiveTab] = useState<'hero' | 'promo' | 'trust' | 'sections' | 'contact' | 'delivery' | 'flash' | 'reviews'>('hero');

  const tabs = [
    { key: 'hero' as const, label: '🖼 Hero Slides' },
    { key: 'promo' as const, label: '📢 Promo Banners' },
    { key: 'trust' as const, label: '🛡 Trust Bar' },
    { key: 'sections' as const, label: '📋 Sections' },
    { key: 'contact' as const, label: '📞 Contact' },
    { key: 'delivery' as const, label: '🚚 Delivery' },
    { key: 'flash' as const, label: '⚡ Flash Sale' },
    { key: 'reviews' as const, label: '💬 Reviews' },
  ];

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-heading font-bold">Content Manager</h2>
      <div className="flex gap-1 overflow-x-auto scrollbar-hide border-b">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setActiveTab(t.key)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors shrink-0 ${activeTab === t.key ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
            {t.label}
          </button>
        ))}
      </div>
      <div className="bg-background border rounded-lg p-4">
        {activeTab === 'hero' && <HeroManager />}
        {activeTab === 'promo' && <PromoBannerManager />}
        {activeTab === 'trust' && <TrustBarManager />}
        {activeTab === 'sections' && <SectionsManager />}
        {activeTab === 'contact' && <ContactManager />}
        {activeTab === 'delivery' && <DeliveryManager />}
        {activeTab === 'flash' && <FlashSaleManager />}
        {activeTab === 'reviews' && <ReviewsManager />}
      </div>
    </div>
  );
}

// ─── Promo Banner Manager (Full CRUD) ───

function PromoBannerManager() {
  const [banners, setBanners] = useState<PromoBanner[]>(defaultPromoBanners);
  const [saving, setSaving] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    (async () => {
      try {
        const s = await loadSettings();
        setBanners(mergePromoBanners(s.promo_banners));
      } catch {
        setBanners(defaultPromoBanners);
      }
    })();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveSetting('promo_banners', JSON.stringify(banners));
    } catch (e) { import.meta.env.DEV && console.error('[Content] Save promo_banners failed:', e); toast.error('ব্যানার সেভ ব্যর্থ হয়েছে'); }
    invalidateSettingsCache();
    queryClient.invalidateQueries({ queryKey: ['promoBanners'] });
    queryClient.invalidateQueries({ queryKey: ['settings'] });
    setSaving(false);
    toast.success('প্রোমো ব্যানার সেভ হয়েছে');
  };

  const addBanner = () => {
    const newBanner: PromoBanner = {
      id: `promo-${Date.now()}`,
      image: '',
      alt: 'নতুন ব্যানার',
      eyebrow: '',
      title: 'নতুন ব্যানার',
      subtitle: 'বিবরণ লিখুন',
      ctaText: 'Shop Now',
      ctaLink: '/shop',
      isActive: true,
    };
    setBanners(prev => [...prev, newBanner]);
    setEditId(newBanner.id);
  };

  const removeBanner = (id: string) => {
    setBanners(prev => prev.filter(b => b.id !== id));
  };

  const updateBanner = (id: string, field: string, value: any) => {
    setBanners(prev => prev.map(b => b.id === id ? { ...b, [field]: value } : b));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">হোমপেজের promo banner ম্যানেজ করুন। নতুন যোগ করুন, মুছুন বা এডিট করুন।</p>
        <Button size="sm" onClick={addBanner}><Plus className="w-3.5 h-3.5 mr-1" /> নতুন ব্যানার</Button>
      </div>
      {banners.map((banner) => (
        <div key={banner.id} className="border rounded-lg p-3 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex-1">
              <p className="text-sm font-medium">{banner.title}</p>
              <p className="text-xs text-muted-foreground">{banner.subtitle}</p>
            </div>
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs">
                <input type="checkbox" checked={banner.isActive} onChange={e => updateBanner(banner.id, 'isActive', e.target.checked)} className="rounded" />
                Active
              </label>
              <button onClick={() => setEditId(editId === banner.id ? null : banner.id)} className="p-1 text-muted-foreground hover:text-primary rounded">
                <Save className="w-4 h-4" />
              </button>
              <button onClick={() => removeBanner(banner.id)} className="p-1 text-muted-foreground hover:text-destructive rounded">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
          {banner.image && (
            <div className="overflow-hidden rounded-lg border">
              <img src={banner.image} alt={banner.alt} className="h-28 w-full object-cover" loading="lazy" />
            </div>
          )}
          {editId === banner.id && (
            <div className="space-y-2 pt-2 border-t">
              <input value={banner.title} onChange={e => updateBanner(banner.id, 'title', e.target.value)}
                className="w-full px-3 py-2 text-sm border rounded-lg" placeholder="Title" />
              <input value={banner.subtitle} onChange={e => updateBanner(banner.id, 'subtitle', e.target.value)}
                className="w-full px-3 py-2 text-sm border rounded-lg" placeholder="Subtitle" />
              <input value={banner.eyebrow || ''} onChange={e => updateBanner(banner.id, 'eyebrow', e.target.value)}
                className="w-full px-3 py-2 text-sm border rounded-lg" placeholder="Eyebrow text (e.g. সীমিত সময়)" />
              <div className="grid grid-cols-2 gap-2">
                <input value={banner.ctaText} onChange={e => updateBanner(banner.id, 'ctaText', e.target.value)}
                  className="w-full px-3 py-2 text-sm border rounded-lg" placeholder="CTA Text" />
                <input value={banner.ctaLink} onChange={e => updateBanner(banner.id, 'ctaLink', e.target.value)}
                  className="w-full px-3 py-2 text-sm border rounded-lg" placeholder="CTA Link" />
              </div>
              <input value={banner.alt} onChange={e => updateBanner(banner.id, 'alt', e.target.value)}
                className="w-full px-3 py-2 text-sm border rounded-lg" placeholder="Alt text" />
              <ImageUpload
                compact
                value={banner.image}
                onUpload={({ url }) => updateBanner(banner.id, 'image', url)}
                optimizeOptions={{ maxWidth: 1920, maxSizeMB: 2, quality: 0.95 }}
                label="ব্যানার ছবি আপলোড"
              />
            </div>
          )}
        </div>
      ))}
      {banners.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">কোনো ব্যানার নেই। নতুন যোগ করুন।</p>}
      <Button size="sm" onClick={handleSave} disabled={saving}>
        {saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
        <Save className="w-4 h-4 mr-1" /> Save Changes
      </Button>
    </div>
  );
}

// ─── Hero Manager ───

function HeroManager() {
  const [slides, setSlides] = useState<HeroSlide[]>(defaultHeroSlides);
  const [saving, setSaving] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const queryClient = useQueryClient();

  // Detect any legacy base64 (data:) hero images that bloat settings payload.
  const base64Count = slides.filter((s) => typeof s.image === 'string' && s.image.startsWith('data:')).length;

  /** Upload all base64 hero images to file storage and persist the cleaned slides. */
  const migrateBase64 = async (input: HeroSlide[]): Promise<HeroSlide[]> => {
    const next = await Promise.all(
      input.map(async (s) => {
        if (typeof s.image !== 'string' || !s.image.startsWith('data:')) return s;
        try {
          const blob = await (await fetch(s.image)).blob();
          const file = new File([blob], `hero-${s.id}.webp`, { type: blob.type || 'image/webp' });
          const uploaded = await uploadImage(file);
          return { ...s, image: uploaded.url };
        } catch (err) {
          import.meta.env.DEV && console.warn('[Hero] migration failed for slide', s.id, err);
          return s;
        }
      })
    );
    const migratedCount = next.filter((s, i) => s.image !== input[i].image).length;
    if (migratedCount > 0) {
      try { await saveSetting('hero_slides', JSON.stringify(next)); } catch (e) { import.meta.env.DEV && console.error('[Hero] save after migration failed:', e); }
      localStorage.setItem('imegamart_hero_slides', JSON.stringify(next));
      invalidateSettingsCache();
      queryClient.invalidateQueries({ queryKey: ['heroSlides'] });
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      setSlides(next);
      toast.success(`${migratedCount}টি হিরো ছবি file storage এ migrate হয়েছে`);
    }
    return next;
  };

  const handleManualMigrate = async () => {
    setMigrating(true);
    try { await migrateBase64(slides); } finally { setMigrating(false); }
  };

  useEffect(() => {
    (async () => {
      try {
        const s = await loadSettings();
        if (s.hero_slides) {
          const parsed = typeof s.hero_slides === 'string' ? JSON.parse(s.hero_slides) : s.hero_slides;
          if (Array.isArray(parsed) && parsed.length) {
            setSlides(parsed);
            // Auto-migrate base64 → file storage in the background on first load
            const hasBase64 = parsed.some((s: HeroSlide) => typeof s.image === 'string' && s.image.startsWith('data:'));
            if (hasBase64) void migrateBase64(parsed);
          }
        }
      } catch (e) { import.meta.env.DEV && console.error('[Content] API save error:', e); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addSlide = () => {
    setSlides(prev => [...prev, { id: `slide-${Date.now()}`, title: '', subtitle: '', ctaText: 'Shop Now', ctaLink: '/shop', image: '', isActive: true }]);
  };

  const removeSlide = (id: string) => {
    setSlides(prev => prev.filter(s => s.id !== id));
  };

  const handleSave = async () => {
    setSaving(true);
    // Auto-migrate any legacy base64 (data:) hero images to file storage before saving.
    // This permanently removes large base64 blobs from settings, slashing payload size
    // and improving Lighthouse perf. Falls back silently to base64 if upload fails.
    let migrated = slides;
    try {
      const next = await Promise.all(
        slides.map(async (s) => {
          if (typeof s.image === 'string' && s.image.startsWith('data:')) {
            try {
              const blob = await (await fetch(s.image)).blob();
              const file = new File([blob], `hero-${s.id}.webp`, { type: blob.type || 'image/webp' });
              const uploaded = await uploadImage(file);
              return { ...s, image: uploaded.url };
            } catch (err) {
              import.meta.env.DEV && console.warn('[Hero] base64 migration failed, keeping inline:', err);
              return s;
            }
          }
          return s;
        })
      );
      migrated = next;
      setSlides(next);
    } catch (e) {
      import.meta.env.DEV && console.warn('[Hero] migration loop error:', e);
    }
    try {
      await saveSetting('hero_slides', JSON.stringify(migrated));
    } catch (e) { import.meta.env.DEV && console.error('[Content] API save error:', e); }
    localStorage.setItem('imegamart_hero_slides', JSON.stringify(migrated));
    invalidateSettingsCache();
    queryClient.invalidateQueries({ queryKey: ['heroSlides'] });
    queryClient.invalidateQueries({ queryKey: ['settings'] });
    setSaving(false);
    toast.success('হিরো স্লাইড সেভ হয়েছে');
  };

  const updateSlide = (i: number, field: string, value: any) => {
    setSlides(prev => prev.map((s, idx) => idx === i ? { ...s, [field]: value } : s));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">Manage hero carousel slides on the homepage.</p>
        <Button size="sm" onClick={addSlide}><Plus className="w-3.5 h-3.5 mr-1" /> Add Slide</Button>
      </div>
      {base64Count > 0 && (
        <div className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning/10 p-3">
          <div className="flex-1 text-xs text-foreground/80">
            <strong>{base64Count}টি হিরো ছবি</strong> এখনো base64 হিসেবে database এ আছে। এগুলো file storage এ migrate করলে settings payload অনেক ছোট হবে এবং Lighthouse score বাড়বে।
          </div>
          <Button size="sm" variant="outline" onClick={handleManualMigrate} disabled={migrating}>
            {migrating ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : null}
            এখনই Migrate করুন
          </Button>
        </div>
      )}
      {slides.map((slide, i) => (
        <div key={slide.id} className="border rounded-lg p-3 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground">Slide {i + 1}</p>
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs">
                <input type="checkbox" checked={slide.isActive} onChange={e => updateSlide(i, 'isActive', e.target.checked)} className="rounded" />
                Active
              </label>
              <button onClick={() => removeSlide(slide.id)} className="p-1 text-muted-foreground hover:text-destructive rounded">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <input value={slide.title || ''} onChange={e => updateSlide(i, 'title', e.target.value)} className="w-full px-3 py-2 text-sm border rounded-lg" placeholder="Title" />
          <input value={slide.subtitle || ''} onChange={e => updateSlide(i, 'subtitle', e.target.value)} className="w-full px-3 py-2 text-sm border rounded-lg" placeholder="Subtitle" />
          <div className="grid grid-cols-2 gap-2">
            <input value={slide.ctaText || ''} onChange={e => updateSlide(i, 'ctaText', e.target.value)} className="w-full px-3 py-2 text-sm border rounded-lg" placeholder="CTA Text" />
            <input value={slide.ctaLink || ''} onChange={e => updateSlide(i, 'ctaLink', e.target.value)} className="w-full px-3 py-2 text-sm border rounded-lg" placeholder="CTA Link" />
          </div>
          <ImageUpload
            compact
            value={slide.image}
            onUpload={async ({ url, blob, fileName }) => {
              // Try server upload first (returns a real file URL — much smaller payload).
              // If it fails (server down, permission issues), fall back to the optimized
              // base64 data URL so the existing behavior is preserved.
              try {
                const uploaded = await uploadImage(
                  new File([blob], fileName, { type: blob.type || 'image/webp' })
                );
                updateSlide(i, 'image', uploaded.url);
              } catch (err) {
                import.meta.env.DEV && console.warn('[Hero] server upload failed, using base64 fallback:', err);
                updateSlide(i, 'image', url);
              }
            }}
            optimizeOptions={{ maxWidth: 1920, maxSizeMB: 2, quality: 0.95 }}
            label="হিরো ছবি আপলোড"
          />
        </div>
      ))}
      <Button size="sm" onClick={handleSave} disabled={saving}>
        {saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
        <Save className="w-4 h-4 mr-1" /> Save Changes
      </Button>
    </div>
  );
}

// ─── Trust Bar Manager (Full CRUD) ───

function TrustBarManager() {
  const [items, setItems] = useState(defaultTrustItems);
  const [saving, setSaving] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    (async () => {
      try {
        const s = await loadSettings();
        if (s.trust_bar) {
          const parsed = typeof s.trust_bar === 'string' ? JSON.parse(s.trust_bar) : s.trust_bar;
          if (Array.isArray(parsed) && parsed.length) setItems(parsed);
        }
      } catch (e) { import.meta.env.DEV && console.error('[Content] API save error:', e); }
    })();
  }, []);

  const addItem = () => {
    setItems(prev => [...prev, { icon: 'Star', text: '' }]);
  };

  const removeItem = (idx: number) => {
    setItems(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    setSaving(true);
    try { await saveSetting('trust_bar', JSON.stringify(items)); } catch (e) { import.meta.env.DEV && console.error('[Content] API save error:', e); }
    localStorage.setItem('imegamart_trust_bar', JSON.stringify(items));
    invalidateSettingsCache();
    queryClient.invalidateQueries({ queryKey: ['trustBar'] });
    queryClient.invalidateQueries({ queryKey: ['settings'] });
    setSaving(false);
    toast.success('ট্রাস্ট বার সেভ হয়েছে');
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">Trust bar items — হিরোর নিচে দেখায়। আইকন, টেক্সট এডিট, যোগ বা মুছুন।</p>
        <Button size="sm" onClick={addItem}><Plus className="w-3.5 h-3.5 mr-1" /> নতুন</Button>
      </div>
      {items.map((item, i) => (
        <div key={i} className="flex items-center gap-2">
          <GripVertical className="w-4 h-4 text-muted-foreground/50 shrink-0" />
          <div className="relative flex-shrink-0">
            <select
              value={item.icon}
              onChange={e => setItems(prev => prev.map((it, idx) => idx === i ? { ...it, icon: e.target.value } : it))}
              className="px-3 py-2 text-sm border rounded-lg bg-background w-[130px] focus:outline-none focus:ring-1 focus:ring-primary"
            >
              {ICON_SUGGESTIONS.map(ic => (
                <option key={ic} value={ic}>{ic}</option>
              ))}
            </select>
          </div>
          <input
            value={item.text}
            onChange={e => setItems(prev => prev.map((it, idx) => idx === i ? { ...it, text: e.target.value } : it))}
            className="flex-1 px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
            placeholder="Text"
          />
          <button onClick={() => removeItem(i)} className="p-1.5 text-muted-foreground hover:text-destructive rounded hover:bg-destructive/10">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ))}
      {items.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">কোনো আইটেম নেই। নতুন যোগ করুন।</p>}
      <Button size="sm" onClick={handleSave} disabled={saving}>
        {saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
        <Save className="w-4 h-4 mr-1" /> Save
      </Button>
    </div>
  );
}

// ─── Homepage Sections Manager (Full CMS) ───

function SectionsManager() {
  const settings = useSiteSettings();
  const sections = settings.homeSections?.length ? settings.homeSections : defaultHomeSections;
  const [items, setItems] = useState<HomeSectionConfig[]>(sections);
  const [saving, setSaving] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  useEffect(() => {
    setItems(settings.homeSections?.length ? settings.homeSections : defaultHomeSections);
  }, [settings.homeSections]);

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDragId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
  };

  const handleDragOver = (e: React.DragEvent, id: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (id !== dragOverId) setDragOverId(id);
  };

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!dragId || dragId === targetId) { setDragId(null); setDragOverId(null); return; }
    setItems(prev => {
      const next = [...prev];
      const fromIdx = next.findIndex(s => s.id === dragId);
      const toIdx = next.findIndex(s => s.id === targetId);
      if (fromIdx < 0 || toIdx < 0) return prev;
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next.map((s, i) => ({ ...s, sortOrder: i + 1 }));
    });
    setDragId(null);
    setDragOverId(null);
  };

  const handleDragEnd = () => { setDragId(null); setDragOverId(null); };

  const addSection = () => {
    const newSection: HomeSectionConfig = {
      id: `section_${Date.now()}`,
      title: '🆕 নতুন সেকশন',
      icon: 'Package',
      filter: 'all' as SectionFilterType,
      visible: true,
      scrollable: true,
      sortOrder: items.length + 1,
      productCount: 12,
    };
    setItems(prev => [...prev, newSection]);
    setExpandedId(newSection.id);
  };

  const removeSection = (id: string) => {
    if (!confirm('এই সেকশন ডিলিট করতে চান?')) return;
    setItems(prev => prev.filter(s => s.id !== id));
    if (expandedId === id) setExpandedId(null);
  };

  const updateSection = (id: string, field: string, value: any) => {
    setItems(prev => prev.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const handleSave = async () => {
    setSaving(true);
    const sorted = items.map((s, i) => ({ ...s, sortOrder: i + 1 }));
    await persistSiteSettings({ ...settings, homeSections: sorted });
    setSaving(false);
    toast.success('সেকশন সেটিংস সেভ হয়েছে');
  };

  const duplicateSection = (section: HomeSectionConfig) => {
    const dup: HomeSectionConfig = {
      ...section,
      id: `section_${Date.now()}`,
      title: section.title + ' (কপি)',
      sortOrder: items.length + 1,
    };
    setItems(prev => [...prev, dup]);
    setExpandedId(dup.id);
    toast.success('সেকশন কপি হয়েছে');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h3 className="text-sm font-heading font-bold">হোমপেজ সেকশন ম্যানেজার</h3>
          <p className="text-xs text-muted-foreground mt-0.5">সেকশন যোগ/মুছুন, অর্ডার পরিবর্তন করুন, কতটি পণ্য দেখাবে সেট করুন।</p>
        </div>
        <Button size="sm" onClick={addSection}><Plus className="w-3.5 h-3.5 mr-1" /> নতুন সেকশন</Button>
      </div>

      {/* Stats bar */}
      <div className="flex gap-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1"><LayoutGrid className="w-3 h-3" /> মোট: {items.length}</span>
        <span className="inline-flex items-center gap-1"><Eye className="w-3 h-3" /> দৃশ্যমান: {items.filter(s => s.visible).length}</span>
        <span className="inline-flex items-center gap-1"><EyeOff className="w-3 h-3" /> লুকানো: {items.filter(s => !s.visible).length}</span>
      </div>

      {/* Section list */}
      <div className="space-y-2">
        {items.map((section, idx) => {
          const isExpanded = expandedId === section.id;
          return (
            <div
              key={section.id}
              draggable
              onDragStart={e => handleDragStart(e, section.id)}
              onDragOver={e => handleDragOver(e, section.id)}
              onDrop={e => handleDrop(e, section.id)}
              onDragEnd={handleDragEnd}
              className={`border rounded-xl transition-all ${!section.visible ? 'opacity-60 border-dashed' : ''} ${isExpanded ? 'ring-1 ring-primary/20 border-primary/30' : ''} ${dragId === section.id ? 'opacity-40 scale-[0.98]' : ''} ${dragOverId === section.id && dragId !== section.id ? 'border-primary border-2 bg-primary/5' : ''}`}
            >
              {/* Collapsed row */}
              <div className="flex items-center gap-2 p-3">
                {/* Drag handle */}
                <div className="shrink-0 cursor-grab active:cursor-grabbing p-1 text-muted-foreground hover:text-foreground rounded transition-colors">
                  <GripVertical className="w-4 h-4" />
                </div>

                {/* Order number */}
                <span className="w-6 h-6 rounded-md bg-secondary flex items-center justify-center text-[10px] font-bold text-muted-foreground shrink-0">
                  {idx + 1}
                </span>

                {/* Title & meta */}
                <button onClick={() => setExpandedId(isExpanded ? null : section.id)} className="flex-1 text-left min-w-0">
                  <p className="text-sm font-medium truncate">{section.title}</p>
                  <div className="flex items-center gap-2 mt-0.5 text-[10px] text-muted-foreground">
                    <span className="inline-flex items-center gap-0.5">
                      {section.scrollable ? <ScrollText className="w-2.5 h-2.5" /> : <LayoutGrid className="w-2.5 h-2.5" />}
                      {section.scrollable ? 'স্ক্রল' : 'গ্রিড'}
                    </span>
                    <span>•</span>
                    <span>{FILTER_OPTIONS.find(f => f.value === section.filter)?.label || section.filter}</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-0.5">
                      <Hash className="w-2.5 h-2.5" />
                      {section.productCount || (section.scrollable ? 20 : 12)} পণ্য
                    </span>
                  </div>
                </button>

                {/* Quick actions */}
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => updateSection(section.id, 'visible', !section.visible)}
                    className={`p-1.5 rounded-md transition-colors ${section.visible ? 'text-primary hover:bg-primary/10' : 'text-muted-foreground hover:bg-secondary'}`}
                    title={section.visible ? 'লুকান' : 'দেখান'}
                  >
                    {section.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                  <button onClick={() => removeSection(section.id)} className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Expanded editor */}
              {isExpanded && (
                <div className="border-t p-3 space-y-3 bg-secondary/5">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">সেকশন টাইটেল</label>
                    <input
                      value={section.title}
                      onChange={e => updateSection(section.id, 'title', e.target.value)}
                      className="w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary bg-card"
                      placeholder="যেমন: ⭐ ফিচার্ড প্রোডাক্ট"
                    />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-xs font-medium text-muted-foreground mb-1 block">ফিল্টার</label>
                      <select
                        value={section.filter}
                        onChange={e => updateSection(section.id, 'filter', e.target.value)}
                        className="w-full px-3 py-2 text-sm border rounded-lg bg-card focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        {FILTER_OPTIONS.map(o => (
                          <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-medium text-muted-foreground mb-1 block">পণ্য সংখ্যা</label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={section.productCount || (section.scrollable ? 20 : 12)}
                        onChange={e => updateSection(section.id, 'productCount', Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-full px-3 py-2 text-sm border rounded-lg bg-card focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-medium text-muted-foreground mb-1 block">লেআউট</label>
                      <div className="flex gap-1">
                        <button
                          onClick={() => updateSection(section.id, 'scrollable', false)}
                          className={`flex-1 px-3 py-2 text-xs rounded-lg border transition-all ${!section.scrollable ? 'bg-primary text-primary-foreground border-primary' : 'bg-card text-muted-foreground border-border hover:border-foreground/20'}`}
                        >
                          <LayoutGrid className="w-3 h-3 mx-auto mb-0.5" /> গ্রিড
                        </button>
                        <button
                          onClick={() => updateSection(section.id, 'scrollable', true)}
                          className={`flex-1 px-3 py-2 text-xs rounded-lg border transition-all ${section.scrollable ? 'bg-primary text-primary-foreground border-primary' : 'bg-card text-muted-foreground border-border hover:border-foreground/20'}`}
                        >
                          <ScrollText className="w-3 h-3 mx-auto mb-0.5" /> স্ক্রল
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-border/30">
                    <label className="flex items-center gap-2 text-xs cursor-pointer">
                      <div className="relative inline-flex items-center">
                        <input type="checkbox" checked={section.visible}
                          onChange={e => updateSection(section.id, 'visible', e.target.checked)}
                          className="sr-only peer" />
                        <div className="w-8 h-4 bg-secondary rounded-full peer peer-checked:bg-primary transition-colors after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-background after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:after:translate-x-full" />
                      </div>
                      <span className="font-medium">{section.visible ? 'দৃশ্যমান' : 'লুকানো'}</span>
                    </label>
                    <button onClick={() => duplicateSection(section)} className="text-xs text-primary hover:underline font-medium">
                      ডুপ্লিকেট
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {items.length === 0 && (
        <div className="text-center py-8 border-2 border-dashed rounded-xl">
          <LayoutGrid className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">কোনো সেকশন নেই।</p>
          <Button size="sm" variant="outline" onClick={addSection} className="mt-3">
            <Plus className="w-3.5 h-3.5 mr-1" /> প্রথম সেকশন যোগ করুন
          </Button>
        </div>
      )}

      <Button onClick={handleSave} disabled={saving} className="w-full sm:w-auto">
        {saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
        <Save className="w-4 h-4 mr-1" /> সেকশন সেভ করুন
      </Button>
    </div>
  );
}

// ─── Contact Manager ───

function ContactManager() {
  const [info, setInfo] = useState(defaultContact);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const s = await loadSettings();
        if (s.contact_info) {
          const parsed = typeof s.contact_info === 'string' ? JSON.parse(s.contact_info) : s.contact_info;
          if (parsed && parsed.phone) setInfo(parsed);
        }
      } catch (e) { import.meta.env.DEV && console.error('[Content] API save error:', e); }
    })();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try { await saveSetting('contact_info', JSON.stringify(info)); } catch (e) { import.meta.env.DEV && console.error('[Content] API save error:', e); }
    localStorage.setItem('imegamart_contact_info', JSON.stringify(info));
    invalidateSettingsCache();
    setSaving(false);
    toast.success('যোগাযোগ তথ্য সেভ হয়েছে');
  };

  return (
    <div className="space-y-3">
      <div><label className="text-sm font-medium mb-1 block">Phone</label><input value={info.phone} onChange={e => setInfo(p => ({ ...p, phone: e.target.value }))} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
      <div><label className="text-sm font-medium mb-1 block">Email</label><input value={info.email} onChange={e => setInfo(p => ({ ...p, email: e.target.value }))} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
      <div><label className="text-sm font-medium mb-1 block">Address</label><input value={info.address} onChange={e => setInfo(p => ({ ...p, address: e.target.value }))} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
      <div><label className="text-sm font-medium mb-1 block">WhatsApp</label><input value={info.whatsapp} onChange={e => setInfo(p => ({ ...p, whatsapp: e.target.value }))} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
      <div><label className="text-sm font-medium mb-1 block">Facebook</label><input value={info.facebook || ''} onChange={e => setInfo(p => ({ ...p, facebook: e.target.value }))} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
      <div><label className="text-sm font-medium mb-1 block">Instagram</label><input value={info.instagram || ''} onChange={e => setInfo(p => ({ ...p, instagram: e.target.value }))} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
      <Button size="sm" onClick={handleSave} disabled={saving}>
        {saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
        <Save className="w-4 h-4 mr-1" /> Save
      </Button>
    </div>
  );
}

// ─── Delivery Charges Manager ───

function DeliveryManager() {
  const [charges, setCharges] = useState(defaultDelivery);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const s = await loadSettings();
        if (s.delivery_charges) {
          const parsed = typeof s.delivery_charges === 'string' ? JSON.parse(s.delivery_charges) : s.delivery_charges;
          if (parsed && parsed.insideDhaka !== undefined) setCharges(parsed);
        }
      } catch (e) { import.meta.env.DEV && console.error('[Content] API save error:', e); }
    })();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try { await saveSetting('delivery_charges', JSON.stringify(charges)); } catch (e) { import.meta.env.DEV && console.error('[Content] API save error:', e); }
    localStorage.setItem('imegamart_delivery_charges', JSON.stringify(charges));
    invalidateSettingsCache();
    setSaving(false);
    toast.success('ডেলিভারি চার্জ সেভ হয়েছে');
  };

  return (
    <div className="space-y-3">
      <div><label className="text-sm font-medium mb-1 block">Inside Dhaka (৳)</label><input type="number" value={charges.insideDhaka} onChange={e => setCharges(p => ({ ...p, insideDhaka: parseInt(e.target.value) || 0 }))} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
      <div><label className="text-sm font-medium mb-1 block">Outside Dhaka (৳)</label><input type="number" value={charges.outsideDhaka} onChange={e => setCharges(p => ({ ...p, outsideDhaka: parseInt(e.target.value) || 0 }))} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
      <div><label className="text-sm font-medium mb-1 block">Free Delivery Min Amount (৳)</label><input type="number" value={charges.freeDeliveryMinAmount || ''} onChange={e => setCharges(p => ({ ...p, freeDeliveryMinAmount: parseInt(e.target.value) || undefined }))} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
      <Button size="sm" onClick={handleSave} disabled={saving}>
        {saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
        <Save className="w-4 h-4 mr-1" /> Save
      </Button>
    </div>
  );
}

// ─── Flash Sale Manager ───

function FlashSaleManager() {
  const [flash, setFlash] = useState(defaultFlash);
  const [saving, setSaving] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    (async () => {
      try {
        const s = await loadSettings();
        if (s.flash_sale) {
          const parsed = typeof s.flash_sale === 'string' ? JSON.parse(s.flash_sale) : s.flash_sale;
          if (parsed && parsed.title) setFlash(parsed);
        }
      } catch (e) { import.meta.env.DEV && console.error('[Content] API save error:', e); }
    })();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try { await saveSetting('flash_sale', JSON.stringify(flash)); } catch (e) { import.meta.env.DEV && console.error('[Content] API save error:', e); }
    localStorage.setItem('imegamart_flash_sale', JSON.stringify(flash));
    invalidateSettingsCache();
    queryClient.invalidateQueries({ queryKey: ['flashSale'] });
    queryClient.invalidateQueries({ queryKey: ['settings'] });
    setSaving(false);
    toast.success('ফ্ল্যাশ সেল সেভ হয়েছে');
  };

  return (
    <div className="space-y-3">
      <div><label className="text-sm font-medium mb-1 block">Title</label><input value={flash.title} onChange={e => setFlash(p => ({ ...p, title: e.target.value }))} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
      <div><label className="text-sm font-medium mb-1 block">End Date</label><input type="datetime-local" value={flash.endDate?.slice(0, 16) || ''} onChange={e => setFlash(p => ({ ...p, endDate: e.target.value }))} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={flash.isActive} onChange={e => setFlash(p => ({ ...p, isActive: e.target.checked }))} className="rounded" /> Active
      </label>
      <Button size="sm" onClick={handleSave} disabled={saving}>
        {saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
        <Save className="w-4 h-4 mr-1" /> Save
      </Button>
    </div>
  );
}

// ─── Reviews Manager ───

function ReviewsManager() {
  const [reviewsList, setReviewsList] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editIdx, setEditIdx] = useState<number | null>(null);
  const [form, setForm] = useState({ customerName: '', rating: 5, comment: '', isVerified: true });

  useEffect(() => { loadReviews(); }, []);

  const loadReviews = async () => {
    setLoading(true);
    try {
      const settings = await loadSettings();
      if (settings.customer_reviews) {
        const parsed = typeof settings.customer_reviews === 'string'
          ? JSON.parse(settings.customer_reviews) : settings.customer_reviews;
        if (Array.isArray(parsed) && parsed.length > 0) { setReviewsList(parsed); setLoading(false); return; }
      }
    } catch (e) { import.meta.env.DEV && console.error('[Content] API save error:', e); }
    try {
      const local = JSON.parse(localStorage.getItem('imegamart_reviews') || 'null');
      if (Array.isArray(local) && local.length > 0) { setReviewsList(local); setLoading(false); return; }
    } catch (e) { import.meta.env.DEV && console.error('[Content] API save error:', e); }
    setReviewsList([]);
    setLoading(false);
  };

  const saveReviews = async (updated: Review[]) => {
    setSaving(true);
    try { await saveSetting('customer_reviews', JSON.stringify(updated)); } catch (e) { import.meta.env.DEV && console.error('[Content] API save error:', e); }
    localStorage.setItem('imegamart_reviews', JSON.stringify(updated));
    invalidateSettingsCache();
    setReviewsList(updated);
    setSaving(false);
    toast.success('রিভিউ সেভ হয়েছে');
  };

  const openAdd = () => { setEditIdx(null); setForm({ customerName: '', rating: 5, comment: '', isVerified: true }); setShowForm(true); };
  const openEdit = (idx: number) => {
    const r = reviewsList[idx];
    setEditIdx(idx);
    setForm({ customerName: r.customerName, rating: r.rating, comment: r.comment, isVerified: r.isVerified });
    setShowForm(true);
  };

  const handleSave = () => {
    if (!form.customerName.trim() || !form.comment.trim()) { toast.error('নাম এবং কমেন্ট আবশ্যক'); return; }
    const review: Review = {
      id: editIdx !== null ? reviewsList[editIdx].id : `rev_${Date.now()}`,
      productId: editIdx !== null ? reviewsList[editIdx].productId : '',
      customerName: form.customerName.trim(), rating: form.rating,
      comment: form.comment.trim(), isVerified: form.isVerified,
      createdAt: editIdx !== null ? reviewsList[editIdx].createdAt : new Date().toISOString().slice(0, 10),
    };
    const updated = editIdx !== null
      ? reviewsList.map((r, i) => i === editIdx ? review : r)
      : [...reviewsList, review];
    saveReviews(updated);
    setShowForm(false);
  };

  const handleDelete = (idx: number) => {
    if (!confirm('এই রিভিউ মুছে ফেলতে চান?')) return;
    saveReviews(reviewsList.filter((_, i) => i !== idx));
  };

  if (loading) return <div className="flex justify-center py-10"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium">কাস্টমার রিভিউ ম্যানেজ করুন</p>
          <p className="text-xs text-muted-foreground mt-0.5">হোমপেজে দেখানো রিভিউগুলো এখান থেকে এডিট করুন</p>
        </div>
        <Button size="sm" onClick={openAdd}><Plus className="w-3.5 h-3.5 mr-1" /> নতুন রিভিউ</Button>
      </div>

      <div className="space-y-2">
        {reviewsList.map((r, i) => (
          <div key={r.id} className="flex items-start gap-3 border rounded-lg p-3 hover:bg-secondary/20 transition-colors">
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
              <span className="text-xs font-bold text-primary">{r.customerName.charAt(0)}</span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{r.customerName}</span>
                <div className="flex gap-0.5">
                  {[1, 2, 3, 4, 5].map(s => (
                    <Star key={s} className={`w-3 h-3 ${s <= r.rating ? 'fill-accent text-accent' : 'text-border'}`} />
                  ))}
                </div>
                {r.isVerified && <span className="text-[10px] text-success font-medium">✓ Verified</span>}
              </div>
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">"{r.comment}"</p>
            </div>
            <div className="flex gap-1 shrink-0">
              <button onClick={() => openEdit(i)} className="p-1.5 rounded hover:bg-secondary"><Save className="w-3.5 h-3.5" /></button>
              <button onClick={() => handleDelete(i)} className="p-1.5 rounded hover:bg-destructive/10 text-destructive"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
          </div>
        ))}
        {reviewsList.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">কোনো রিভিউ নেই। নতুন যোগ করুন।</p>}
      </div>

      {showForm && (
        <div className="border rounded-lg p-4 space-y-3 bg-secondary/30">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">{editIdx !== null ? 'রিভিউ এডিট' : 'নতুন রিভিউ'}</p>
            <button onClick={() => setShowForm(false)}><X className="w-4 h-4" /></button>
          </div>
          <input value={form.customerName} onChange={e => setForm(p => ({ ...p, customerName: e.target.value }))} className="w-full px-3 py-2 text-sm border rounded-lg" placeholder="Customer Name" />
          <div className="flex items-center gap-2">
            <span className="text-sm">Rating:</span>
            {[1, 2, 3, 4, 5].map(s => (
              <button key={s} onClick={() => setForm(p => ({ ...p, rating: s }))}>
                <Star className={`w-5 h-5 ${s <= form.rating ? 'fill-accent text-accent' : 'text-border'}`} />
              </button>
            ))}
          </div>
          <textarea value={form.comment} onChange={e => setForm(p => ({ ...p, comment: e.target.value }))} rows={3} className="w-full px-3 py-2 text-sm border rounded-lg resize-none" placeholder="Review comment" />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isVerified} onChange={e => setForm(p => ({ ...p, isVerified: e.target.checked }))} className="rounded" /> Verified Purchase
          </label>
          <Button size="sm" onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
            <Save className="w-4 h-4 mr-1" /> {editIdx !== null ? 'Update' : 'Add'} Review
          </Button>
        </div>
      )}
    </div>
  );
}
