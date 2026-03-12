import { useState, useEffect } from 'react';
import { siteContent, reviews as mockReviews } from '@/data/mockData';
import { Button } from '@/components/ui/button';
import { Save, Plus, Trash2, Star, X, Loader2 } from 'lucide-react';
import ImageUpload from '@/components/ui/image-upload';
import { fetchSettings, saveSetting } from '@/lib/api';
import { toast } from 'sonner';
import type { Review } from '@/types';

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
        {activeTab === 'hero' && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Manage hero carousel slides on the homepage.</p>
            {siteContent.heroSlides.map((slide, i) => (
              <div key={slide.id} className="border rounded-lg p-3 space-y-2">
                <p className="text-xs font-medium text-muted-foreground">Slide {i + 1}</p>
                <input defaultValue={slide.title} className="w-full px-3 py-2 text-sm border rounded-lg" placeholder="Title" />
                <input defaultValue={slide.subtitle} className="w-full px-3 py-2 text-sm border rounded-lg" placeholder="Subtitle" />
                <div className="grid grid-cols-2 gap-2">
                  <input defaultValue={slide.ctaText} className="w-full px-3 py-2 text-sm border rounded-lg" placeholder="CTA Text" />
                  <input defaultValue={slide.ctaLink} className="w-full px-3 py-2 text-sm border rounded-lg" placeholder="CTA Link" />
                </div>
                <ImageUpload
                  compact
                  value={slide.image}
                  onUpload={({ url }) => console.log('Hero slide image:', url)}
                  optimizeOptions={{ maxWidth: 1280, maxSizeMB: 0.5 }}
                  label="হিরো ছবি আপলোড"
                />
              </div>
            ))}
            <Button size="sm"><Save className="w-4 h-4 mr-1" /> Save Changes</Button>
          </div>
        )}

        {activeTab === 'trust' && (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Edit trust bar items shown below the hero.</p>
            {siteContent.trustBarItems.map((item, i) => (
              <div key={i} className="grid grid-cols-3 gap-2">
                <input defaultValue={item.icon} className="px-3 py-2 text-sm border rounded-lg" placeholder="Icon name" />
                <input defaultValue={item.text} className="col-span-2 px-3 py-2 text-sm border rounded-lg" placeholder="Text" />
              </div>
            ))}
            <Button size="sm"><Save className="w-4 h-4 mr-1" /> Save</Button>
          </div>
        )}

        {activeTab === 'contact' && (
          <div className="space-y-3">
            <div><label className="text-sm font-medium mb-1 block">Phone</label><input defaultValue={siteContent.contactInfo.phone} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
            <div><label className="text-sm font-medium mb-1 block">Email</label><input defaultValue={siteContent.contactInfo.email} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
            <div><label className="text-sm font-medium mb-1 block">Address</label><input defaultValue={siteContent.contactInfo.address} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
            <div><label className="text-sm font-medium mb-1 block">WhatsApp</label><input defaultValue={siteContent.contactInfo.whatsapp} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
            <div><label className="text-sm font-medium mb-1 block">Facebook</label><input defaultValue={siteContent.contactInfo.facebook} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
            <div><label className="text-sm font-medium mb-1 block">Instagram</label><input defaultValue={siteContent.contactInfo.instagram} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
            <Button size="sm"><Save className="w-4 h-4 mr-1" /> Save</Button>
          </div>
        )}

        {activeTab === 'delivery' && (
          <div className="space-y-3">
            <div><label className="text-sm font-medium mb-1 block">Inside Dhaka (৳)</label><input type="number" defaultValue={siteContent.deliveryCharges.insideDhaka} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
            <div><label className="text-sm font-medium mb-1 block">Outside Dhaka (৳)</label><input type="number" defaultValue={siteContent.deliveryCharges.outsideDhaka} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
            <div><label className="text-sm font-medium mb-1 block">Free Delivery Min Amount (৳)</label><input type="number" defaultValue={siteContent.deliveryCharges.freeDeliveryMinAmount} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
            <Button size="sm"><Save className="w-4 h-4 mr-1" /> Save</Button>
          </div>
        )}

        {activeTab === 'flash' && (
          <div className="space-y-3">
            <div><label className="text-sm font-medium mb-1 block">Title</label><input defaultValue={siteContent.flashSale?.title} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
            <div><label className="text-sm font-medium mb-1 block">End Date</label><input type="datetime-local" defaultValue={siteContent.flashSale?.endDate?.slice(0, 16)} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" defaultChecked={siteContent.flashSale?.isActive} className="rounded" /> Active</label>
            <Button size="sm"><Save className="w-4 h-4 mr-1" /> Save</Button>
          </div>
        )}

        {activeTab === 'reviews' && <ReviewsManager />}
      </div>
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

  useEffect(() => {
    loadReviews();
  }, []);

  const loadReviews = async () => {
    setLoading(true);
    try {
      // Try loading from API settings
      const settings = await fetchSettings();
      if (settings.customer_reviews) {
        const parsed = typeof settings.customer_reviews === 'string'
          ? JSON.parse(settings.customer_reviews) : settings.customer_reviews;
        if (Array.isArray(parsed) && parsed.length > 0) {
          setReviewsList(parsed);
          setLoading(false);
          return;
        }
      }
    } catch {}
    // Try localStorage
    try {
      const local = JSON.parse(localStorage.getItem('imegamart_reviews') || 'null');
      if (Array.isArray(local) && local.length > 0) {
        setReviewsList(local);
        setLoading(false);
        return;
      }
    } catch {}
    // Fallback to mock
    setReviewsList(mockReviews);
    setLoading(false);
  };

  const saveReviews = async (updated: Review[]) => {
    setSaving(true);
    try {
      await saveSetting('customer_reviews', JSON.stringify(updated));
    } catch {}
    // Always save to localStorage as fallback
    localStorage.setItem('imegamart_reviews', JSON.stringify(updated));
    setReviewsList(updated);
    setSaving(false);
    toast.success('রিভিউ সেভ হয়েছে');
  };

  const openAdd = () => {
    setEditIdx(null);
    setForm({ customerName: '', rating: 5, comment: '', isVerified: true });
    setShowForm(true);
  };

  const openEdit = (idx: number) => {
    const r = reviewsList[idx];
    setEditIdx(idx);
    setForm({ customerName: r.customerName, rating: r.rating, comment: r.comment, isVerified: r.isVerified });
    setShowForm(true);
  };

  const handleSave = () => {
    if (!form.customerName.trim() || !form.comment.trim()) {
      toast.error('নাম এবং কমেন্ট আবশ্যক');
      return;
    }
    const review: Review = {
      id: editIdx !== null ? reviewsList[editIdx].id : `rev_${Date.now()}`,
      productId: editIdx !== null ? reviewsList[editIdx].productId : '',
      customerName: form.customerName.trim(),
      rating: form.rating,
      comment: form.comment.trim(),
      isVerified: form.isVerified,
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

  if (loading) {
    return <div className="flex justify-center py-10"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium">কাস্টমার রিভিউ ম্যানেজ করুন</p>
          <p className="text-xs text-muted-foreground mt-0.5">হোমপেজে দেখানো রিভিউগুলো এখান থেকে এডিট করুন</p>
        </div>
        <Button size="sm" onClick={openAdd}>
          <Plus className="w-3.5 h-3.5 mr-1" /> নতুন রিভিউ
        </Button>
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
              <button onClick={() => openEdit(i)} className="p-1.5 rounded hover:bg-secondary text-muted-foreground hover:text-foreground">
                <Save className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => handleDelete(i)} className="p-1.5 rounded hover:bg-destructive/10 text-destructive">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
        {reviewsList.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-6">কোনো রিভিউ নেই</p>
        )}
      </div>

      {/* Add/Edit Review Modal */}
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
                    <button key={s} type="button" onClick={() => setForm(p => ({ ...p, rating: s }))}
                      className="p-0.5 hover:scale-110 transition-transform">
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
