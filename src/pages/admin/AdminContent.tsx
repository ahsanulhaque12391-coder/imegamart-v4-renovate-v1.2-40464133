import { useState } from 'react';
import { siteContent } from '@/data/mockData';
import { Button } from '@/components/ui/button';
import { Save } from 'lucide-react';
import ImageUpload from '@/components/ui/image-upload';

export default function AdminContent() {
  const [activeTab, setActiveTab] = useState<'hero' | 'trust' | 'contact' | 'delivery' | 'flash'>('hero');

  const tabs = [
    { key: 'hero' as const, label: 'Hero Slides' },
    { key: 'trust' as const, label: 'Trust Bar' },
    { key: 'contact' as const, label: 'Contact Info' },
    { key: 'delivery' as const, label: 'Delivery Charges' },
    { key: 'flash' as const, label: 'Flash Sale' },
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
      </div>
    </div>
  );
}
