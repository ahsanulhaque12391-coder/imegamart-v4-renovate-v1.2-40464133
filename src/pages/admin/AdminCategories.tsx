import { useState, useEffect } from 'react';
import { categories } from '@/data/mockData';
import { Plus, Edit2, Trash2, X, GripVertical, Image } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getSiteSettings, saveSiteSettings } from '@/lib/siteSettings';
import { useToast } from '@/hooks/use-toast';
import ImageUpload from '@/components/ui/image-upload';

export default function AdminCategories() {
  const [showForm, setShowForm] = useState(false);
  const [editCat, setEditCat] = useState<typeof categories[0] | null>(null);
  const [catImages, setCatImages] = useState<Record<string, string>>({});
  const { toast } = useToast();

  useEffect(() => {
    setCatImages(getSiteSettings().categoryImages);
  }, []);

  const handleImageChange = (catId: string, url: string) => {
    setCatImages(prev => ({ ...prev, [catId]: url }));
  };

  const handleSaveImages = () => {
    const settings = getSiteSettings();
    settings.categoryImages = catImages;
    saveSiteSettings(settings);
    toast({ title: 'Category images saved', description: 'Reload the storefront to see changes.' });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-heading font-bold">Categories ({categories.length})</h2>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={handleSaveImages}><Image className="w-4 h-4 mr-1" /> Save Images</Button>
          <Button size="sm" onClick={() => { setEditCat(null); setShowForm(true); }}><Plus className="w-4 h-4 mr-1" /> Add Category</Button>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {categories.map(c => (
          <div key={c.id} className="bg-background border rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-3">
              <GripVertical className="w-4 h-4 text-muted-foreground/40 cursor-grab shrink-0" />
              <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center shrink-0 overflow-hidden">
                {catImages[c.id] ? (
                  <img src={catImages[c.id]} alt={c.name} className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                ) : (
                  <span className="text-sm">📦</span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{c.name}</p>
                <p className="text-xs text-muted-foreground">{c.productCount} products</p>
              </div>
              <div className="flex gap-1 shrink-0">
                <button onClick={() => { setEditCat(c); setShowForm(true); }} className="p-1.5 rounded hover:bg-secondary"><Edit2 className="w-3.5 h-3.5" /></button>
                <button className="p-1.5 rounded hover:bg-destructive/10 text-destructive"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
            {/* Category Image Upload */}
            <ImageUpload
              compact
              value={catImages[c.id] || ''}
              onUpload={({ url }) => handleImageChange(c.id, url)}
              onClear={() => handleImageChange(c.id, '')}
              optimizeOptions={{ maxWidth: 200, maxSizeMB: 0.1 }}
              label="ছবি আপলোড"
            />
          </div>
        ))}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-foreground/50" onClick={() => setShowForm(false)} />
          <div className="relative bg-background rounded-xl w-full max-w-md m-4 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading font-bold">{editCat ? 'Edit Category' : 'Add Category'}</h3>
              <button onClick={() => setShowForm(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-3">
              <div><label className="text-sm font-medium mb-1 block">Name</label><input defaultValue={editCat?.name} className="w-full px-3 py-2 text-sm border rounded-lg" placeholder="Category name" /></div>
              <div><label className="text-sm font-medium mb-1 block">Slug</label><input defaultValue={editCat?.slug} className="w-full px-3 py-2 text-sm border rounded-lg" placeholder="category-slug" /></div>
              <div><label className="text-sm font-medium mb-1 block">Sort Order</label><input type="number" defaultValue={editCat?.sortOrder || categories.length + 1} className="w-full px-3 py-2 text-sm border rounded-lg" /></div>
              <div className="flex gap-2 pt-2">
                <Button className="flex-1">{editCat ? 'Update' : 'Add'}</Button>
                <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
