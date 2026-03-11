import { useState } from 'react';
import { products, categories } from '@/data/mockData';
import { Search, Plus, Edit2, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ImageUpload from '@/components/ui/image-upload';
import type { Product } from '@/types';

export default function AdminProducts() {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [productImage, setProductImage] = useState<string>('');

  const filtered = products.filter(p => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) || p.sku?.toLowerCase().includes(search.toLowerCase());
    const matchCat = !catFilter || p.categorySlug === catFilter;
    return matchSearch && matchCat;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-heading font-bold">Products ({products.length})</h2>
        <Button size="sm" onClick={() => { setEditProduct(null); setShowForm(true); }}>
          <Plus className="w-4 h-4 mr-1" /> Add Product
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search products..."
            className="w-full pl-9 pr-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary" />
        </div>
        <select value={catFilter} onChange={e => setCatFilter(e.target.value)}
          className="px-3 py-2 text-sm border rounded-lg bg-background">
          <option value="">All Categories</option>
          {categories.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-background border rounded-lg overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-secondary/30">
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Image</th>
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Name</th>
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Category</th>
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Price</th>
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Stock</th>
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Status</th>
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(p => (
              <tr key={p.id} className="border-b last:border-0 hover:bg-secondary/20">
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
                  <div className="flex gap-1 flex-wrap">
                    {p.isFeatured && <span className="px-1.5 py-0.5 bg-blue-50 text-blue-700 text-[10px] rounded">Featured</span>}
                    {p.isFlashSale && <span className="px-1.5 py-0.5 bg-red-50 text-red-700 text-[10px] rounded">Flash</span>}
                    {p.isNewArrival && <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] rounded">New</span>}
                  </div>
                </td>
                <td className="px-4 py-2">
                  <div className="flex gap-1">
                    <button onClick={() => { setEditProduct(p); setShowForm(true); }} className="p-1.5 rounded hover:bg-secondary"><Edit2 className="w-3.5 h-3.5" /></button>
                    <button className="p-1.5 rounded hover:bg-destructive/10 text-destructive"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">No products found</p>}
      </div>

      {/* Product Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-foreground/50" onClick={() => setShowForm(false)} />
          <div className="relative bg-background rounded-xl w-full max-w-2xl max-h-[85vh] overflow-y-auto m-4 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading font-bold">{editProduct ? 'Edit Product' : 'Add Product'}</h3>
              <button onClick={() => setShowForm(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-3">
              <div className="grid md:grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">Name</label>
                  <input defaultValue={editProduct?.name} className="w-full px-3 py-2 text-sm border rounded-lg" placeholder="Product name" />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Slug</label>
                  <input defaultValue={editProduct?.slug} className="w-full px-3 py-2 text-sm border rounded-lg" placeholder="product-slug" />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Description</label>
                <textarea defaultValue={editProduct?.description} rows={3} className="w-full px-3 py-2 text-sm border rounded-lg resize-none" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">Price (৳)</label>
                  <input type="number" defaultValue={editProduct?.price} className="w-full px-3 py-2 text-sm border rounded-lg" />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Original Price</label>
                  <input type="number" defaultValue={editProduct?.originalPrice} className="w-full px-3 py-2 text-sm border rounded-lg" />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Stock</label>
                  <input type="number" defaultValue={editProduct?.stock} className="w-full px-3 py-2 text-sm border rounded-lg" />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Product Image</label>
                <ImageUpload
                  value={productImage || editProduct?.images[0]}
                  onUpload={({ url }) => setProductImage(url)}
                  onClear={() => setProductImage('')}
                  optimizeOptions={{ maxWidth: 800, maxSizeMB: 0.3 }}
                  label="প্রোডাক্ট ছবি আপলোড"
              />
              </div>
              <div className="grid md:grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">Category</label>
                  <select defaultValue={editProduct?.categorySlug} className="w-full px-3 py-2 text-sm border rounded-lg bg-background">
                    {categories.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">SKU</label>
                  <input defaultValue={editProduct?.sku} className="w-full px-3 py-2 text-sm border rounded-lg" placeholder="SKU-001" />
                </div>
              </div>
              <div className="flex flex-wrap gap-4 pt-2">
                {['Featured', 'Trending', 'Best Seller', 'New Arrival', 'Flash Sale'].map(flag => (
                  <label key={flag} className="flex items-center gap-1.5 text-sm">
                    <input type="checkbox" className="rounded" /> {flag}
                  </label>
                ))}
              </div>
              <div className="flex gap-2 pt-3 border-t">
                <Button className="flex-1">{editProduct ? 'Update Product' : 'Add Product'}</Button>
                <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
