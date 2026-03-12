import { useState, useEffect } from 'react';
import { siteContent, reviews as mockReviews } from '@/data/mockData';
import { Button } from '@/components/ui/button';
import { Save, Plus, Trash2, Star, X, Loader2 } from 'lucide-react';
import ImageUpload from '@/components/ui/image-upload';
import { fetchSettings, saveSetting } from '@/lib/api';
import { toast } from 'sonner';
import type { Review, HeroSlide, SiteContent } from '@/types';

export default function AdminContent() {
  const [activeTab, setActiveTab] = useState<'hero' | 'trust' | 'contact' | 'delivery' | 'flash' | 'reviews'>('hero');

  const tabs = [
    { key: 'hero' as const, label: 'Hero Slides' },
    { key: 'trust' as const, label: 'Trust Bar' },
    { key: 'contact' as const, label: 'Contact Info' },
    { key: 'delivery' as const, label: 'Delivery Charges' },
    { key: 'flash' as const, label: 'Flash Sale' },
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
        {activeTab === 'trust' && <TrustBarManager />}
        {activeTab === 'contact' && <ContactManager />}
        {activeTab === 'delivery' && <DeliveryManager />}
        {activeTab === 'flash' && <FlashSaleManager />}
        {activeTab === 'reviews' && <ReviewsManager />}
      </div>
    </div>
  );
}

// ─── Hero Manager ───

function HeroManager() {
  const [slides, setSlides] = useState(siteContent.heroSlides);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const s = await fetchSettings();
        if (s.hero_slides) {
          const parsed = typeof s.hero_slides === 'string' ? JSON.parse(s.hero_slides) : s.hero_slides;
          if (Array.isArray(parsed) && parsed.length) setSlides(parsed);
        }
      } catch {}
    })();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try { await saveSetting('hero_slides', JSON.stringify(slides)); } catch {}
    localStorage.setItem('imegamart_hero_slides', JSON.stringify(slides));
    setSaving(false);
    toast.success('হিরো স্লাইড সেভ হয়েছে');
  };

  const updateSlide = (i: number, field: string, value: any) => {
    setSlides(prev => prev.map((s, idx) => idx === i ? { ...s, [field]: value } : s));
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">Manage hero carousel slides on the homepage.</p>
      {slides.map((slide, i) => (
        <div key={slide.id} className="border rounded-lg p-3 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground">Slide {i + 1}</p>
            <label className="inline-flex items-center gap-1.5 text-xs">
              <input type="checkbox" checked={slide.isActive} onChange={e => updateSlide(i, 'isActive', e.target.checked)} className="rounded" />
              Active
            </label>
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
            onUpload={({ url }) => updateSlide(i, 'image', url)}
            optimizeOptions={{ maxWidth: 1280, maxSizeMB: 0.5 }}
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

// ─── Trust Bar Manager ───

function TrustBarManager() {
  const [items, setItems] = useState(siteContent.trustBarItems);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const s = await fetchSettings();
        if (s.trust_bar) {
          const parsed = typeof s.trust_bar === 'string' ? JSON.parse(s.trust_bar) : s.trust_bar;
          if (Array.isArray(parsed) && parsed.length) setItems(parsed);
        }
      } catch {}
    })();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try { await saveSetting('trust_bar', JSON.stringify(items)); } catch {}
    localStorage.setItem('imegamart_trust_bar', JSON.stringify(items));
    setSaving(false);
    toast.success('ট্রাস্ট বার সেভ হয়েছে');
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Edit trust bar items shown below the hero.</p>
      {items.map((item, i) => (
        <div key={i} className="grid grid-cols-3 gap-2">
          <input value={item.icon} onChange={e => setItems(prev => prev.map((it, idx) => idx === i ? { ...it, icon: e.target.value } : it))}
            className="px-3 py-2 text-sm border rounded-lg" placeholder="Icon name" />
          <input value={item.text} onChange={e => setItems(prev => prev.map((it, idx) => idx === i ? { ...it, text: e.target.value } : it))}
            className="col-span-2 px-3 py-2 text-sm border rounded-lg" placeholder="Text" />
        </div>
      ))}
      <Button size="sm" onClick={handleSave} disabled={saving}>
        {saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
        <Save className="w-4 h-4 mr-1" /> Save
      </Button>
    </div>
  );
}

// ─── Contact Manager ───

function ContactManager() {
  const [info, setInfo] = useState(siteContent.contactInfo);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const s = await fetchSettings();
        if (s.contact_info) {
          const parsed = typeof s.contact_info === 'string' ? JSON.parse(s.contact_info) : s.contact_info;
          if (parsed && parsed.phone) setInfo(parsed);
        }
      } catch {}
    })();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try { await saveSetting('contact_info', JSON.stringify(info)); } catch {}
    localStorage.setItem('imegamart_contact_info', JSON.stringify(info));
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
  const [charges, setCharges] = useState(siteContent.deliveryCharges);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const s = await fetchSettings();
        if (s.delivery_charges) {
          const parsed = typeof s.delivery_charges === 'string' ? JSON.parse(s.delivery_charges) : s.delivery_charges;
          if (parsed && parsed.insideDhaka !== undefined) setCharges(parsed);
        }
      } catch {}
    })();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try { await saveSetting('delivery_charges', JSON.stringify(charges)); } catch {}
    localStorage.setItem('imegamart_delivery_charges', JSON.stringify(charges));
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
  const [flash, setFlash] = useState(siteContent.flashSale || { title: '', endDate: '', isActive: false });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const s = await fetchSettings();
        if (s.flash_sale) {
          const parsed = typeof s.flash_sale === 'string' ? JSON.parse(s.flash_sale) : s.flash_sale;
          if (parsed && parsed.title) setFlash(parsed);
        }
      } catch {}
    })();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try { await saveSetting('flash_sale', JSON.stringify(flash)); } catch {}
    localStorage.setItem('imegamart_flash_sale', JSON.stringify(flash));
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
      const settings = await fetchSettings();
      if (settings.customer_reviews) {
        const parsed = typeof settings.customer_reviews === 'string'
          ? JSON.parse(settings.customer_reviews) : settings.customer_reviews;
        if (Array.isArray(parsed) && parsed.length > 0) { setReviewsList(parsed); setLoading(false); return; }
      }
    } catch {}
    try {
      const local = JSON.parse(localStorage.getItem('imegamart_reviews') || 'null');
      if (Array.isArray(local) && local.length > 0) { setReviewsList(local); setLoading(false); return; }
    } catch {}
    setReviewsList(mockReviews);
    setLoading(false);
  };

  const saveReviews = async (updated: Review[]) => {
    setSaving(true);
    try { await saveSetting('customer_reviews', JSON.stringify(updated)); } catch {}
    localStorage.setItem('imegamart_reviews', JSON.stringify(updated));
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
                {r.isVerified && <span className="text-[10px] text-emerald-600 font-medium">✓ Verified</span>}
              </div>
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">"{r.comment}"</p>
            </div>
            <div className="flex gap-1 shrink-0">
              <button onClick={() => openEdit(i)} className="p-1.5 rounded hover:bg-secondary text-muted-foreground hover:text-foreground"><Save className="w-3.5 h-3.5" /></button>
              <button onClick={() => handleDelete(i)} className="p-1.5 rounded hover:bg-destructive/10 text-destructive"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
          </div>
        ))}
        {reviewsList.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">কোনো রিভিউ নেই</p>}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-foreground/50 backdrop-blur-sm" onClick={() => setShowForm(false)} />
          <div className="relative bg-card rounded-2xl w-full max-w-md m-4 p-5 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-heading font-bold !mb-0">{editIdx !== null ? 'রিভিউ এডিট' : 'নতুন রিভিউ'}</h3>
              <button onClick={() => setShowForm(false)} className="p-1 rounded hover:bg-secondary"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium mb-1 block text-muted-foreground">কাস্টমারের নাম</label>
                <input value={form.customerName} onChange={e => setForm(p => ({ ...p, customerName: e.target.value }))}
                  className="w-full px-3 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20" placeholder="নাম লিখুন" />
              </div>
              <div>
                <label className="text-xs font-medium mb-1.5 block text-muted-foreground">রেটিং</label>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map(s => (
                    <button key={s} type="button" onClick={() => setForm(p => ({ ...p, rating: s }))} className="p-0.5 hover:scale-110 transition-transform">
                      <Star className={`w-6 h-6 ${s <= form.rating ? 'fill-accent text-accent' : 'text-border'}`} />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block text-muted-foreground">কমেন্ট</label>
                <textarea value={form.comment} onChange={e => setForm(p => ({ ...p, comment: e.target.value }))} rows={3}
                  className="w-full px-3 py-2.5 text-sm border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary/20" placeholder="কাস্টমারের রিভিউ লিখুন..." />
              </div>
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={form.isVerified} onChange={e => setForm(p => ({ ...p, isVerified: e.target.checked }))} className="rounded accent-primary w-4 h-4" />
                ভেরিফাইড কাস্টমার
              </label>
              <div className="flex gap-2 pt-3 border-t">
                <Button className="flex-1" onClick={handleSave} disabled={saving}>
                  {saving && <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />}
                  {editIdx !== null ? 'আপডেট' : 'যোগ করুন'}
                </Button>
                <Button variant="outline" onClick={() => setShowForm(false)}>বাতিল</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
