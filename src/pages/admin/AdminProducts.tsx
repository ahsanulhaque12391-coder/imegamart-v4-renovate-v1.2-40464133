import { useState } from 'react';
import { products, categories } from '@/data/mockData';
import { Search, Plus, Edit2, Trash2, X, Video, Youtube, Film, Link, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ImageUpload from '@/components/ui/image-upload';
import type { Product, ProductMedia } from '@/types';

function detectMediaType(url: string): ProductMedia['type'] {
  if (/youtube\.com|youtu\.be/i.test(url)) return 'youtube';
  if (/vimeo\.com/i.test(url)) return 'vimeo';
  if (/\.mp4(\?|$)/i.test(url)) return 'mp4';
  return 'image';
}

function getYouTubeId(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  return m?.[1] ?? null;
}

function getVimeoId(url: string): string | null {
  const m = url.match(/vimeo\.com\/(\d+)/);
  return m?.[1] ?? null;
}

function MediaThumbnail({ media }: { media: ProductMedia }) {
  if (media.type === 'youtube') {
    const id = getYouTubeId(media.url);
    return (
      <div className="relative w-full h-full bg-secondary rounded overflow-hidden">
        {id && <img src={`https://img.youtube.com/vi/${id}/mqdefault.jpg`} alt="YouTube" className="w-full h-full object-cover" />}
        <div className="absolute inset-0 flex items-center justify-center bg-foreground/20">
          <Play className="w-4 h-4 text-background fill-background" />
        </div>
        <span className="absolute top-0.5 left-0.5 bg-destructive text-destructive-foreground text-[8px] px-1 rounded">YT</span>
      </div>
    );
  }
  if (media.type === 'vimeo') {
    return (
      <div className="relative w-full h-full bg-secondary rounded flex items-center justify-center">
        <Film className="w-4 h-4 text-muted-foreground" />
        <span className="absolute top-0.5 left-0.5 bg-blue-600 text-background text-[8px] px-1 rounded">VM</span>
      </div>
    );
  }
  if (media.type === 'mp4') {
    return (
      <div className="relative w-full h-full bg-secondary rounded overflow-hidden">
        {media.thumbnail ? (
          <img src={media.thumbnail} alt="MP4" className="w-full h-full object-cover" />
        ) : (
          <div className="flex items-center justify-center h-full"><Video className="w-4 h-4 text-muted-foreground" /></div>
        )}
        <span className="absolute top-0.5 left-0.5 bg-emerald-600 text-background text-[8px] px-1 rounded">MP4</span>
      </div>
    );
  }
  return <img src={media.url} alt={media.alt || ''} className="w-full h-full object-cover rounded" />;
}

export default function AdminProducts() {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [productImage, setProductImage] = useState<string>('');
  const [mediaList, setMediaList] = useState<ProductMedia[]>([]);
  const [newVideoUrl, setNewVideoUrl] = useState('');
  const [videoError, setVideoError] = useState('');

  const filtered = products.filter(p => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) || p.sku?.toLowerCase().includes(search.toLowerCase());
    const matchCat = !catFilter || p.categorySlug === catFilter;
    return matchSearch && matchCat;
  });

  const openForm = (product: Product | null) => {
    setEditProduct(product);
    setMediaList(product?.media ?? []);
    setProductImage('');
    setNewVideoUrl('');
    setVideoError('');
    setShowForm(true);
  };

  const addVideo = () => {
    const url = newVideoUrl.trim();
    if (!url) return;
    
    const type = detectMediaType(url);
    if (type === 'image') {
      setVideoError('Invalid video URL. Use YouTube, Vimeo, or .mp4 link.');
      return;
    }
    if (type === 'youtube' && !getYouTubeId(url)) {
      setVideoError('Invalid YouTube URL.');
      return;
    }
    if (type === 'vimeo' && !getVimeoId(url)) {
      setVideoError('Invalid Vimeo URL.');
      return;
    }

    const thumbnail = type === 'youtube' 
      ? `https://img.youtube.com/vi/${getYouTubeId(url)}/mqdefault.jpg` 
      : undefined;

    setMediaList(prev => [...prev, { type, url, thumbnail }]);
    setNewVideoUrl('');
    setVideoError('');
  };

  const removeMedia = (index: number) => {
    setMediaList(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="!mb-0">Products ({products.length})</h2>
        <Button size="sm" onClick={() => openForm(null)} className="inline-flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5 shrink-0" /> Add Product
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search products..."
            className="w-full pl-9 pr-3 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
        </div>
        <select value={catFilter} onChange={e => setCatFilter(e.target.value)}
          className="px-3 py-2.5 text-sm border rounded-lg bg-card">
          <option value="">All Categories</option>
          {categories.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-card border rounded-xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-secondary/30">
              <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs">Image</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs">Name</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs">Category</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs">Price</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs">Stock</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs">Media</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs">Status</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(p => {
              const videoCount = (p.media ?? []).filter(m => m.type !== 'image').length;
              return (
                <tr key={p.id} className="border-b last:border-0 hover:bg-secondary/20 transition-colors">
                  <td className="px-4 py-2">
                    <img src={p.images[0]} alt={p.name} className="w-10 h-10 rounded object-cover" />
                  </td>
                  <td className="px-4 py-2">
                    <p className="font-medium truncate max-w-[200px]">{p.name}</p>
                    <p className="text-[11px] text-muted-foreground">{p.sku || '-'}</p>
                  </td>
                  <td className="px-4 py-2 text-muted-foreground">{p.category}</td>
                  <td className="px-4 py-2">
                    <span className="font-medium">৳{p.price.toLocaleString()}</span>
                    {p.originalPrice && <span className="text-xs text-muted-foreground line-through ml-1">৳{p.originalPrice.toLocaleString()}</span>}
                  </td>
                  <td className="px-4 py-2">
                    <span className={`text-xs font-medium ${p.stock === 0 ? 'text-destructive' : p.stock < 5 ? 'text-amber-600' : 'text-emerald-600'}`}>
                      {p.stock}
                    </span>
                  </td>
                  <td className="px-4 py-2">
                    {videoCount > 0 ? (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Video className="w-3 h-3" /> {videoCount} video{videoCount > 1 ? 's' : ''}
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="px-4 py-2">
                    <div className="flex gap-1 flex-wrap">
                      {p.isFeatured && <span className="px-1.5 py-0.5 bg-blue-50 text-blue-700 text-[10px] rounded">Featured</span>}
                      {p.isFlashSale && <span className="px-1.5 py-0.5 bg-red-50 text-red-700 text-[10px] rounded">Flash</span>}
                      {p.isNewArrival && <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] rounded">New</span>}
                    </div>
                  </td>
                  <td className="px-4 py-2">
                    <div className="flex gap-1">
                      <button onClick={() => openForm(p)} className="p-1.5 rounded hover:bg-secondary"><Edit2 className="w-3.5 h-3.5" /></button>
                      <button className="p-1.5 rounded hover:bg-destructive/10 text-destructive"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">No products found</p>}
      </div>

      {/* Product Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-foreground/50 backdrop-blur-sm" onClick={() => setShowForm(false)} />
          <div className="relative bg-card rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto m-4 p-6 shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="!mb-0">{editProduct ? 'Edit Product' : 'Add Product'}</h3>
              <button onClick={() => setShowForm(false)} className="p-1.5 rounded-lg hover:bg-secondary transition-colors"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-4">
              <div className="grid md:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium mb-1.5 block text-muted-foreground">Name</label>
                  <input defaultValue={editProduct?.name} className="w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" placeholder="Product name" />
                </div>
                <div>
                  <label className="text-xs font-medium mb-1.5 block text-muted-foreground">Slug</label>
                  <input defaultValue={editProduct?.slug} className="w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" placeholder="product-slug" />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium mb-1.5 block text-muted-foreground">Description</label>
                <textarea defaultValue={editProduct?.description} rows={3} className="w-full px-3.5 py-2.5 text-sm border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-medium mb-1.5 block text-muted-foreground">Price (৳)</label>
                  <input type="number" defaultValue={editProduct?.price} className="w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                </div>
                <div>
                  <label className="text-xs font-medium mb-1.5 block text-muted-foreground">Original Price</label>
                  <input type="number" defaultValue={editProduct?.originalPrice} className="w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                </div>
                <div>
                  <label className="text-xs font-medium mb-1.5 block text-muted-foreground">Stock</label>
                  <input type="number" defaultValue={editProduct?.stock} className="w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium mb-1.5 block text-muted-foreground">Product Image</label>
                <ImageUpload
                  value={productImage || editProduct?.images[0]}
                  onUpload={({ url }) => setProductImage(url)}
                  onClear={() => setProductImage('')}
                  optimizeOptions={{ maxWidth: 800, maxSizeMB: 0.3 }}
                  label="প্রোডাক্ট ছবি আপলোড"
                />
              </div>

              {/* Video / Media Section */}
              <div className="border rounded-xl p-4 space-y-3 bg-secondary/20">
                <div className="flex items-center gap-2">
                  <Video className="w-4 h-4 text-primary" />
                  <label className="text-sm font-medium">Videos / Media</label>
                </div>

                {/* Existing media list */}
                {mediaList.filter(m => m.type !== 'image').length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {mediaList.filter(m => m.type !== 'image').map((m, i) => (
                      <div key={i} className="relative group w-20 h-16 border rounded-lg overflow-hidden bg-secondary">
                        <MediaThumbnail media={m} />
                        <button
                          onClick={() => removeMedia(mediaList.indexOf(m))}
                          className="absolute top-0.5 right-0.5 w-4 h-4 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add video URL */}
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Link className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                    <input
                      value={newVideoUrl}
                      onChange={e => { setNewVideoUrl(e.target.value); setVideoError(''); }}
                      placeholder="YouTube, Vimeo, or MP4 URL..."
                      className="w-full pl-8 pr-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
                      onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addVideo())}
                    />
                  </div>
                  <Button type="button" size="sm" variant="outline" onClick={addVideo} className="shrink-0">
                    <Plus className="w-3.5 h-3.5 mr-1" /> Add
                  </Button>
                </div>
                {videoError && <p className="text-xs text-destructive">{videoError}</p>}

                <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><Youtube className="w-3 h-3 shrink-0" /> YouTube</span>
                  <span className="inline-flex items-center gap-1"><Film className="w-3 h-3 shrink-0" /> Vimeo</span>
                  <span className="inline-flex items-center gap-1"><Video className="w-3 h-3 shrink-0" /> MP4 Direct</span>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium mb-1.5 block text-muted-foreground">Category</label>
                  <select defaultValue={editProduct?.categorySlug} className="w-full px-3.5 py-2.5 text-sm border rounded-lg bg-card focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all">
                    {categories.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium mb-1.5 block text-muted-foreground">SKU</label>
                  <input defaultValue={editProduct?.sku} className="w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" placeholder="SKU-001" />
                </div>
              </div>
              <div className="flex flex-wrap gap-4 pt-3">
                {['Featured', 'Trending', 'Best Seller', 'New Arrival', 'Flash Sale'].map(flag => (
                  <label key={flag} className="inline-flex items-center gap-2 text-sm cursor-pointer">
                    <input type="checkbox" className="rounded accent-primary w-4 h-4" /> {flag}
                  </label>
                ))}
              </div>
              <div className="flex gap-2.5 pt-4 border-t">
                <Button className="flex-1 h-10">{editProduct ? 'Update Product' : 'Add Product'}</Button>
                <Button variant="outline" className="h-10" onClick={() => setShowForm(false)}>Cancel</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
