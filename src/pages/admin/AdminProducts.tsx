import { useState, useEffect, useCallback, useRef } from 'react';
import { Search, Plus, Edit2, Trash2, X, Video, Youtube, Film, Link, Play, Loader2, Upload, CheckSquare, Square, Palette, Ruler, Tag, Package, Bug, ChevronDown, ChevronUp, ImagePlus, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ImageUpload from '@/components/ui/image-upload';
import { getProducts, createProduct, updateProduct, deleteProduct, getCategories, uploadImage, getApiDebugLog, clearApiDebugLog, onDebugLogChange } from '@/services/api';
import type { ApiDebugEntry } from '@/services/api';
import { toast } from 'sonner';
import type { Product, ProductMedia, ProductVariant, ProductAttribute } from '@/types';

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

async function serverUploadImage(blob: Blob, fileName: string): Promise<string> {
  try {
    const uploaded = await uploadImage(new File([blob], fileName, { type: blob.type || 'image/webp' }));
    return uploaded.url;
  } catch (err) {
    if (import.meta.env.DEV) console.warn('[serverUploadImage] Failed:', err);
    throw err;
  }
}

function VariantEditor({
  variants,
  onChange,
}: {
  variants: ProductVariant[];
  onChange: (v: ProductVariant[]) => void;
}) {
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);

  const addVariant = () => {
    onChange([...variants, { id: crypto.randomUUID(), size: '', color: '', colorHex: '#000000', stock: 0, price: undefined, sku: '', image: '', images: [] }]);
  };
  const updateVariant = (idx: number, field: keyof ProductVariant, value: any) => {
    const updated = variants.map((v, i) => i === idx ? { ...v, [field]: value } : v);
    onChange(updated);
  };
  const removeVariant = (idx: number) => onChange(variants.filter((_, i) => i !== idx));

  return (
    <div className="border rounded-xl p-4 space-y-3 bg-secondary/20">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium">Variants (Size / Color)</span>
        </div>
        <Button type="button" size="sm" variant="outline" onClick={addVariant} className="h-7 text-xs gap-1">
          <Plus className="w-3 h-3" /> Add Variant
        </Button>
      </div>
      {variants.length === 0 && (
        <p className="text-xs text-muted-foreground py-2">No variants added. Add size/color combinations.</p>
      )}
      {variants.map((v, i) => (
        <div key={v.id} className="bg-card border rounded-lg p-3 space-y-2">
          <div className="grid grid-cols-6 gap-2 items-end">
            <div>
              <label className="text-[10px] text-muted-foreground mb-1 block">Size</label>
              <input value={v.size || ''} onChange={e => updateVariant(i, 'size', e.target.value)} placeholder="XL, L, M..."
                className="w-full px-2.5 py-1.5 text-xs border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary" />
            </div>
            <div>
              <label className="text-[10px] text-muted-foreground mb-1 block">Color</label>
              <input value={v.color || ''} onChange={e => updateVariant(i, 'color', e.target.value)} placeholder="Red, Blue..."
                className="w-full px-2.5 py-1.5 text-xs border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary" />
            </div>
            <div>
              <label className="text-[10px] text-muted-foreground mb-1 block">Hex</label>
              <div className="flex items-center gap-1.5">
                <input type="color" value={v.colorHex || '#000000'} onChange={e => updateVariant(i, 'colorHex', e.target.value)}
                  className="w-7 h-7 rounded border cursor-pointer p-0" />
                <span className="text-[10px] text-muted-foreground">{v.colorHex}</span>
              </div>
            </div>
            <div>
              <label className="text-[10px] text-muted-foreground mb-1 block">Price (৳)</label>
              <input type="number" value={v.price ?? ''} onChange={e => updateVariant(i, 'price', e.target.value ? Number(e.target.value) : undefined)} placeholder="Optional"
                className="w-full px-2.5 py-1.5 text-xs border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary" />
            </div>
            <div>
              <label className="text-[10px] text-muted-foreground mb-1 block">Stock</label>
              <input type="number" value={v.stock} onChange={e => updateVariant(i, 'stock', Number(e.target.value) || 0)}
                className="w-full px-2.5 py-1.5 text-xs border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary" />
            </div>
            <div className="flex justify-end">
              <button onClick={() => removeVariant(i)} className="p-1.5 rounded-lg hover:bg-destructive/10 text-destructive transition-colors">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="space-y-2 pt-1 border-t border-border/50">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-muted-foreground font-medium">Variant Images ({(v.images || []).length})</span>
              {uploadingIdx === i && <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />}
            </div>

            {(v.images && v.images.length > 0) && (
              <div className="flex flex-wrap gap-1.5">
                {v.images.map((img, imgIdx) => (
                  <div key={imgIdx} className="relative group w-12 h-14 rounded-lg overflow-hidden border bg-secondary">
                    <img src={img} alt="" className="w-full h-full object-cover" />
                    {imgIdx === 0 && (
                      <span className="absolute top-0 left-0 bg-primary text-primary-foreground text-[6px] font-bold px-0.5 rounded-br">1st</span>
                    )}
                    <button onClick={() => {
                      const newImages = (v.images || []).filter((_, ii) => ii !== imgIdx);
                      updateVariant(i, 'images', newImages);
                      updateVariant(i, 'image', newImages[0] || '');
                    }}
                      className="absolute top-0 right-0 w-4 h-4 bg-destructive text-destructive-foreground rounded-bl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <ImageUpload
              compact
              value=""
              label={`${(v.images || []).length === 0 ? 'ছবি যোগ করুন' : 'আরও ছবি'}`}
              onUpload={async (result) => {
                setUploadingIdx(i);
                try {
                  const url = await serverUploadImage(result.blob, result.fileName);
                  const currentImages = v.images || [];
                  const newImages = [...currentImages, url];
                  updateVariant(i, 'images', newImages);
                  updateVariant(i, 'image', newImages[0]);
                } catch {
                  toast.error('Variant ছবি আপলোড ব্যর্থ');
                }
                setUploadingIdx(null);
              }}
              onClear={() => {}}
              optimizeOptions={{ maxWidth: 800, maxHeight: 1000, targetRatioW: 4, targetRatioH: 5, maxSizeMB: 0.5, quality: 0.85 }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function AttributeEditor({ attributes, onChange }: { attributes: ProductAttribute[]; onChange: (a: ProductAttribute[]) => void }) {
  const addAttribute = () => {
    onChange([...attributes, { name: '', value: '' }]);
  };
  const updateAttr = (idx: number, field: 'name' | 'value', value: string) => {
    const updated = attributes.map((a, i) => i === idx ? { ...a, [field]: value } : a);
    onChange(updated);
  };
  const removeAttr = (idx: number) => onChange(attributes.filter((_, i) => i !== idx));

  const commonNames = ['Brand', 'Material', 'Weight', 'Dimensions', 'Color', 'Warranty', 'Origin', 'Model'];

  return (
    <div className="border rounded-xl p-4 space-y-3 bg-secondary/20">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Tag className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium">Attributes</span>
        </div>
        <Button type="button" size="sm" variant="outline" onClick={addAttribute} className="h-7 text-xs gap-1">
          <Plus className="w-3 h-3" /> Add Attribute
        </Button>
      </div>
      {attributes.length === 0 && (
        <p className="text-xs text-muted-foreground py-2">No attributes. Add brand, material, weight etc.</p>
      )}
      {attributes.length === 0 && (
        <div className="flex flex-wrap gap-1.5">
          {commonNames.map(n => (
            <button key={n} type="button" onClick={() => onChange([...attributes, { name: n, value: '' }])}
              className="px-2.5 py-1 text-[10px] font-medium border rounded-lg hover:bg-secondary transition-colors">
              + {n}
            </button>
          ))}
        </div>
      )}
      {attributes.map((a, i) => (
        <div key={i} className="flex items-center gap-2">
          <input value={a.name} onChange={e => updateAttr(i, 'name', e.target.value)} placeholder="Attribute name"
            list="common-attrs"
            className="flex-1 px-2.5 py-2 text-xs border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary" />
          <input value={a.value} onChange={e => updateAttr(i, 'value', e.target.value)} placeholder="Value"
            className="flex-1 px-2.5 py-2 text-xs border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary" />
          <button onClick={() => removeAttr(i)} className="p-1.5 rounded-lg hover:bg-destructive/10 text-destructive transition-colors shrink-0">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
      <datalist id="common-attrs">
        {commonNames.map(n => <option key={n} value={n} />)}
      </datalist>
    </div>
  );
}

function SpecEditor({ specs, onChange }: { specs: { key: string; value: string }[]; onChange: (s: { key: string; value: string }[]) => void }) {
  const addSpec = () => onChange([...specs, { key: '', value: '' }]);
  const updateSpec = (idx: number, field: 'key' | 'value', value: string) => {
    const updated = specs.map((s, i) => i === idx ? { ...s, [field]: value } : s);
    onChange(updated);
  };
  const removeSpec = (idx: number) => onChange(specs.filter((_, i) => i !== idx));

  return (
    <div className="border rounded-xl p-4 space-y-3 bg-secondary/20">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Ruler className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium">Specifications</span>
        </div>
        <Button type="button" size="sm" variant="outline" onClick={addSpec} className="h-7 text-xs gap-1">
          <Plus className="w-3 h-3" /> Add Spec
        </Button>
      </div>
      {specs.map((s, i) => (
        <div key={i} className="flex items-center gap-2">
          <input value={s.key} onChange={e => updateSpec(i, 'key', e.target.value)} placeholder="Spec name"
            className="flex-1 px-2.5 py-2 text-xs border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary" />
          <input value={s.value} onChange={e => updateSpec(i, 'value', e.target.value)} placeholder="Value"
            className="flex-1 px-2.5 py-2 text-xs border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary" />
          <button onClick={() => removeSpec(i)} className="p-1.5 rounded-lg hover:bg-destructive/10 text-destructive transition-colors shrink-0">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

function mapApiProduct(p: any): Product {
  return {
    id: String(p.id),
    name: p.name,
    slug: p.slug,
    description: p.description || '',
    shortDescription: p.short_description || undefined,
    price: Number(p.price),
    originalPrice: p.original_price ? Number(p.original_price) : undefined,
    images: p.images || [],
    media: p.media || [],
    category: p.category || '',
    categorySlug: p.category_slug || '',
    stock: Number(p.stock),
    sku: p.sku || undefined,
    weight: p.weight || undefined,
    brand: p.brand || undefined,
    isFeatured: Number(p.is_featured ?? 0) === 1,
    isTrending: Number(p.is_trending ?? 0) === 1,
    isBestSeller: Number(p.is_best_seller ?? 0) === 1,
    isNewArrival: Number(p.is_new_arrival ?? 0) === 1,
    isFlashSale: Number(p.is_flash_sale ?? 0) === 1,
    flashSaleEndDate: p.flash_sale_end_date || undefined,
    rating: Number(p.rating || 0),
    reviewCount: Number(p.review_count || 0),
    tags: p.tags || [],
    variants: p.variants || undefined,
    attributes: p.attributes || undefined,
    specifications: p.specifications || undefined,
    createdAt: p.created_at || '',
    updatedAt: p.updated_at || '',
  };
}

function ApiDebugPanel() {
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<ApiDebugEntry[]>(getApiDebugLog());
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    return onDebugLogChange(() => setEntries([...getApiDebugLog()]));
  }, []);

  const productEntries = entries.filter(e => e.url.includes('products.php'));

  if (productEntries.length === 0 && !open) return null;

  return (
    <div className="border border-border rounded-xl overflow-hidden bg-card">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-2.5 text-sm font-medium bg-muted/50 hover:bg-muted transition-colors"
      >
        <div className="flex items-center gap-2">
          <Bug className="w-4 h-4 text-primary" />
          <span>API Debug Log</span>
        </div>
        <div className="flex items-center gap-2 text-muted-foreground text-xs">
          <span>{productEntries.length} requests</span>
          {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </div>
      </button>
      {open && (
        <div className="p-3 space-y-2 max-h-[400px] overflow-y-auto">
          <div className="flex justify-end">
            <Button variant="ghost" size="sm" onClick={() => { clearApiDebugLog(); setEntries([]); }} className="h-6 text-xs">
              Clear Log
            </Button>
          </div>
          {productEntries.map(entry => (
            <div
              key={entry.id}
              className={`border rounded-lg overflow-hidden text-xs ${
                entry.error ? 'border-destructive/30 bg-destructive/5' :
                entry.status && entry.status >= 200 && entry.status < 300 ? 'border-green-200 bg-green-50/50 dark:border-green-800 dark:bg-green-950/20' : 'border-border'
              }`}
            >
              <button
                onClick={() => setExpandedId(expandedId === entry.id ? null : entry.id)}
                className="w-full flex items-center gap-2 px-3 py-2 text-left"
              >
                <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                  !entry.status ? 'bg-muted text-muted-foreground' :
                  entry.status >= 200 && entry.status < 300 ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                  entry.status >= 400 ? 'bg-destructive/20 text-destructive' : 'bg-muted text-muted-foreground'
                }`}>
                  {entry.status || 'ERR'}
                </span>
                <span className="text-muted-foreground truncate flex-1">{entry.url.replace('/api/', '')}</span>
                <span className="text-muted-foreground">{entry.duration}ms</span>
                <span className="text-muted-foreground">{new Date(entry.timestamp).toLocaleTimeString()}</span>
              </button>

              {expandedId === entry.id && (
                <div className="px-3 pb-3 space-y-2 border-t border-border">
                  {entry.error && (
                    <div className="mt-2 p-2 rounded bg-destructive/10 text-destructive font-medium break-all">
                      ❌ {entry.error}
                    </div>
                  )}
                  {entry.requestBody && (
                    <div>
                      <p className="font-semibold text-muted-foreground mt-2 mb-1">Request Body:</p>
                      <pre className="bg-muted p-2 rounded overflow-x-auto max-h-40 text-[11px]">
                        {JSON.stringify(entry.requestBody, null, 2)}
                      </pre>
                    </div>
                  )}
                  <div>
                    <p className="font-semibold text-muted-foreground mt-2 mb-1">Response:</p>
                    <pre className="bg-muted p-2 rounded overflow-x-auto max-h-40 text-[11px]">
                      {typeof entry.responseBody === 'string' ? entry.responseBody : JSON.stringify(entry.responseBody, null, 2)}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminProducts() {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'price-asc' | 'price-desc'>('newest');
  const [productList, setProductList] = useState<Product[]>([]);
  const [categoryList, setCategoryList] = useState<{ id?: string; name: string; slug: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [productImages, setProductImages] = useState<string[]>([]);
  const [mediaList, setMediaList] = useState<ProductMedia[]>([]);
  const [newVideoUrl, setNewVideoUrl] = useState('');
  const [videoError, setVideoError] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [csvUploading, setCsvUploading] = useState(false);
  const [jsonImporting, setJsonImporting] = useState(false);
  const csvInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const mp4InputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    name: '', slug: '', description: '', shortDescription: '',
    price: '', originalPrice: '', stock: '', sku: '', categorySlug: '',
    weight: '', brand: '',
    isFeatured: false, isTrending: false, isBestSeller: false,
    isNewArrival: false, isFlashSale: false,
  });
  const [variantList, setVariantList] = useState<ProductVariant[]>([]);
  const [attributeList, setAttributeList] = useState<ProductAttribute[]>([]);
  const [specList, setSpecList] = useState<{ key: string; value: string }[]>([]);
  const [activeFormTab, setActiveFormTab] = useState<'basic' | 'media' | 'variants' | 'attributes'>('basic');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [prods, cats] = await Promise.all([getProducts(), getCategories()]);
      setProductList(prods.map(mapApiProduct));
      setCategoryList(cats.map(c => ({ id: c.id, name: c.name, slug: c.slug })));
    } catch (err) {
      if (import.meta.env.DEV) console.error('Failed to load products:', err);
      setProductList([]);
      setCategoryList([]);
    }
    setLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const filtered = productList.filter(p => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) || p.sku?.toLowerCase().includes(search.toLowerCase());
    const matchCat = !catFilter || p.categorySlug === catFilter;
    return matchSearch && matchCat;
  }).sort((a, b) => {
    if (sortOrder === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    if (sortOrder === 'oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    if (sortOrder === 'price-asc') return a.price - b.price;
    return b.price - a.price;
  });

  const openForm = (product: Product | null) => {
    setEditProduct(product);
    setMediaList(product?.media ?? []);
    setProductImages(product?.images?.length ? [...product.images] : []);
    setNewVideoUrl('');
    setVideoError('');
    setImageUploading(false);
    setVariantList(product?.variants ?? []);
    setAttributeList(product?.attributes ?? []);
    setSpecList(product?.specifications ?? []);
    setActiveFormTab('basic');
    setFormData({
      name: product?.name || '', slug: product?.slug || '',
      description: product?.description || '', shortDescription: product?.shortDescription || '',
      price: product?.price?.toString() || '', originalPrice: product?.originalPrice?.toString() || '',
      stock: product?.stock?.toString() || '', sku: product?.sku || '',
      categorySlug: product?.categorySlug || categoryList[0]?.slug || '',
      weight: product?.weight || '', brand: product?.brand || '',
      isFeatured: product?.isFeatured || false, isTrending: product?.isTrending || false,
      isBestSeller: product?.isBestSeller || false, isNewArrival: product?.isNewArrival || false,
      isFlashSale: product?.isFlashSale || false,
    });
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!formData.name.trim() || !formData.price) {
      toast.error('নাম এবং দাম আবশ্যক');
      return;
    }
    if (imageUploading) {
      toast.error('ছবি আপলোড শেষ হলে আবার সেভ করুন');
      return;
    }
    if (productImages.length === 0) {
      toast.warning('কোনো ছবি যোগ করা হয়নি — placeholder ব্যবহার হবে', { duration: 3000 });
    }
    setSaving(true);

    const safeImages = productImages.filter(img => !img.startsWith('data:'));
    if (safeImages.length < productImages.length) {
      toast.warning('কিছু ছবি সার্ভারে আপলোড হয়নি — বাদ দেওয়া হয়েছে', { duration: 3000 });
    }

    const finalImages = safeImages.length > 0 ? safeImages : ['/placeholder.svg'];

    const cat = categoryList.find(c => c.slug === formData.categorySlug);
    const payload = {
      name: formData.name.trim(),
      slug: formData.slug.trim() || formData.name.trim().toLowerCase().replace(/[^a-z0-9\u0980-\u09FF]+/g, '-').replace(/-+$/, ''),
      description: formData.description,
      shortDescription: formData.shortDescription || null,
      price: parseFloat(formData.price),
      originalPrice: formData.originalPrice ? parseFloat(formData.originalPrice) : null,
      images: finalImages,
      media: mediaList,
      category: cat?.name || '',
      categorySlug: formData.categorySlug,
      categoryId: cat?.id ? Number(cat.id) : null,
      stock: parseInt(formData.stock) || 0,
      sku: formData.sku || null,
      weight: formData.weight || null,
      brand: formData.brand || null,
      isFeatured: formData.isFeatured ? 1 : 0,
      isTrending: formData.isTrending ? 1 : 0,
      isBestSeller: formData.isBestSeller ? 1 : 0,
      isNewArrival: formData.isNewArrival ? 1 : 0,
      isFlashSale: formData.isFlashSale ? 1 : 0,
      variants: variantList.length > 0 ? variantList : null,
      attributes: attributeList.filter(a => a.name && a.value),
      specifications: specList.filter(s => s.key && s.value),
    };

    try {
      if (editProduct) {
        await updateProduct(Number(editProduct.id), payload);
        toast.success('প্রোডাক্ট আপডেট হয়েছে');
      } else {
        await createProduct(payload);
        toast.success('প্রোডাক্ট যোগ হয়েছে');
      }
      setShowForm(false);
      loadData();
    } catch (err: any) {
      if (import.meta.env.DEV) console.error('Product save error:', err);
      const msg = err.message || 'সেভ করতে সমস্যা হয়েছে';
      toast.error(msg, { duration: 8000 });
    }
    setSaving(false);
  };

  const handleDelete = async (product: Product) => {
    if (!confirm(`"${product.name}" মুছে ফেলতে চান?`)) return;
    try {
      await deleteProduct(Number(product.id));
      toast.success('প্রোডাক্ট মুছে ফেলা হয়েছে');
      loadData();
    } catch (err: any) {
      toast.error(err.message || 'মুছতে সমস্যা হয়েছে');
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filtered.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map(p => p.id)));
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    if (!confirm(`${selectedIds.size} টি প্রোডাক্ট মুছে ফেলতে চান?`)) return;
    setBulkDeleting(true);
    try {
      const ids = Array.from(selectedIds).join(',');
      const token = localStorage.getItem('admin_token') || '';
      await fetch(`/api/products.php?id=${ids}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success(`${selectedIds.size} টি প্রোডাক্ট মুছে ফেলা হয়েছে`);
      setSelectedIds(new Set());
      loadData();
    } catch (err: any) {
      toast.error(err.message || 'মুছতে সমস্যা হয়েছে');
    }
    setBulkDeleting(false);
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvUploading(true);
    try {
      const text = await file.text();
      const lines = text.split('\n').filter(l => l.trim());
      if (lines.length < 2) { toast.error('CSV ফাইলে কমপক্ষে ১টি প্রোডাক্ট থাকা দরকার'); setCsvUploading(false); return; }
      
      const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
      const nameIdx = headers.findIndex(h => h === 'name' || h === 'নাম');
      const priceIdx = headers.findIndex(h => h === 'price' || h === 'দাম');
      const stockIdx = headers.findIndex(h => h === 'stock' || h === 'স্টক');
      const catIdx = headers.findIndex(h => h === 'category' || h === 'ক্যাটাগরি');
      const descIdx = headers.findIndex(h => h === 'description' || h === 'বিবরণ');
      const skuIdx = headers.findIndex(h => h === 'sku');
      const origPriceIdx = headers.findIndex(h => h === 'original_price' || h === 'originalprice');
      const imageIdx = headers.findIndex(h => h === 'image' || h === 'ছবি');

      if (nameIdx === -1 || priceIdx === -1) {
        toast.error('CSV এ "name" ও "price" কলাম আবশ্যক');
        setCsvUploading(false);
        return;
      }

      let success = 0, failed = 0;
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',').map(c => c.trim().replace(/^"|"$/g, ''));
        const name = cols[nameIdx];
        const price = parseFloat(cols[priceIdx]);
        if (!name || isNaN(price)) { failed++; continue; }

        const catName = catIdx >= 0 ? cols[catIdx] : '';
        const cat = categoryList.find(c => c.name === catName || c.slug === catName);

        try {
          await createProduct({
            name,
            slug: name.toLowerCase().replace(/[^a-z0-9\u0980-\u09FF]+/g, '-').replace(/-+$/, ''),
            price,
            originalPrice: origPriceIdx >= 0 ? (parseFloat(cols[origPriceIdx]) || null) : null,
            stock: stockIdx >= 0 ? (parseInt(cols[stockIdx]) || 0) : 0,
            category: cat?.name || catName,
            categorySlug: cat?.slug || catName.toLowerCase().replace(/\s+/g, '-'),
            description: descIdx >= 0 ? cols[descIdx] : '',
            sku: skuIdx >= 0 ? cols[skuIdx] : null,
            images: imageIdx >= 0 && cols[imageIdx] ? [cols[imageIdx]] : [],
          });
          success++;
        } catch { failed++; }
      }
      toast.success(`${success} টি প্রোডাক্ট আপলোড হয়েছে${failed > 0 ? `, ${failed} টি ব্যর্থ` : ''}`);
      loadData();
    } catch (err: any) {
      toast.error('CSV পড়তে সমস্যা: ' + (err.message || ''));
    }
    setCsvUploading(false);
    if (csvInputRef.current) csvInputRef.current.value = '';
  };
  // ─── JSON Export (selected or all) ───
  const handleExportProducts = () => {
    const productsToExport = selectedIds.size > 0
      ? productList.filter(p => selectedIds.has(p.id))
      : productList;
    
    if (productsToExport.length === 0) {
      toast.error('এক্সপোর্ট করার মতো কোনো প্রোডাক্ট নেই');
      return;
    }

    const exportData = {
      exportDate: new Date().toISOString(),
      version: '1.0',
      totalProducts: productsToExport.length,
      products: productsToExport.map(p => ({
        name: p.name,
        slug: p.slug,
        description: p.description,
        shortDescription: p.shortDescription || '',
        price: p.price,
        originalPrice: p.originalPrice || null,
        images: p.images || [],
        media: p.media || [],
        category: p.category,
        categorySlug: p.categorySlug,
        variants: p.variants || [],
        attributes: p.attributes || [],
        stock: p.stock,
        sku: p.sku || '',
        weight: p.weight || '',
        brand: p.brand || '',
        isFeatured: p.isFeatured,
        isTrending: p.isTrending,
        isBestSeller: p.isBestSeller,
        isNewArrival: p.isNewArrival,
        isFlashSale: p.isFlashSale,
        flashSaleEndDate: p.flashSaleEndDate || null,
        tags: p.tags || [],
        specifications: p.specifications || [],
        rating: p.rating,
        reviewCount: p.reviewCount,
      })),
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `products-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`${productsToExport.length} টি প্রোডাক্ট এক্সপোর্ট হয়েছে`);
  };

  // ─── JSON Import ───
  const handleJsonImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setJsonImporting(true);
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const products = data.products || data;
      if (!Array.isArray(products) || products.length === 0) {
        toast.error('ভ্যালিড প্রোডাক্ট ডাটা পাওয়া যায়নি');
        setJsonImporting(false);
        return;
      }

      if (!confirm(`${products.length} টি প্রোডাক্ট ইম্পোর্ট করতে চান?`)) {
        setJsonImporting(false);
        if (jsonInputRef.current) jsonInputRef.current.value = '';
        return;
      }

      let success = 0, failed = 0;
      for (const p of products) {
        try {
          await createProduct({
            name: p.name,
            slug: p.slug || p.name.toLowerCase().replace(/[^a-z0-9\u0980-\u09FF]+/g, '-'),
            description: p.description || '',
            shortDescription: p.shortDescription || '',
            price: Number(p.price),
            originalPrice: p.originalPrice ? Number(p.originalPrice) : null,
            images: p.images || [],
            media: p.media || [],
            category: p.category || '',
            categorySlug: p.categorySlug || '',
            stock: Number(p.stock) || 0,
            sku: p.sku || null,
            weight: p.weight || null,
            brand: p.brand || null,
            isFeatured: p.isFeatured ? 1 : 0,
            isTrending: p.isTrending ? 1 : 0,
            isBestSeller: p.isBestSeller ? 1 : 0,
            isNewArrival: p.isNewArrival ? 1 : 0,
            isFlashSale: p.isFlashSale ? 1 : 0,
            variants: p.variants?.length > 0 ? p.variants : null,
            attributes: p.attributes?.filter((a: any) => a.name && a.value) || [],
            specifications: p.specifications?.filter((s: any) => s.key && s.value) || [],
          });
          success++;
        } catch {
          failed++;
        }
      }
      toast.success(`${success} টি প্রোডাক্ট ইম্পোর্ট হয়েছে${failed > 0 ? `, ${failed} টি ব্যর্থ` : ''}`);
      loadData();
    } catch (err: any) {
      toast.error('JSON ফাইল পড়তে সমস্যা: ' + (err.message || ''));
    }
    setJsonImporting(false);
    if (jsonInputRef.current) jsonInputRef.current.value = '';
  };

  const addVideo = () => {
    const url = newVideoUrl.trim();
    if (!url) return;
    const type = detectMediaType(url);
    if (type === 'image') { setVideoError('ভ্যালিড ভিডিও URL দিন — YouTube, Vimeo, বা .mp4 লিংক'); return; }
    if (type === 'youtube' && !getYouTubeId(url)) { setVideoError('Invalid YouTube URL.'); return; }
    if (type === 'vimeo' && !getVimeoId(url)) { setVideoError('Invalid Vimeo URL.'); return; }
    const thumbnail = type === 'youtube' ? `https://img.youtube.com/vi/${getYouTubeId(url)}/mqdefault.jpg` : undefined;
    setMediaList(prev => [...prev, { type, url, thumbnail }]);
    setNewVideoUrl('');
    setVideoError('');
  };

  const handleMp4FileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      setVideoError('শুধুমাত্র ভিডিও ফাইল আপলোড করুন (.mp4, .webm)');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setVideoError('ভিডিও ফাইল ৫০MB এর বেশি হতে পারবে না');
      return;
    }
    setVideoError('');
    setImageUploading(true);
    try {
      const uploaded = await uploadImage(file);
      setMediaList(prev => [...prev, { type: 'mp4', url: uploaded.url }]);
      toast.success('ভিডিও আপলোড হয়েছে');
    } catch (err: any) {
      setVideoError('ভিডিও আপলোড ব্যর্থ: ' + (err.message || ''));
    }
    setImageUploading(false);
    e.target.value = '';
  };

  const removeMedia = (index: number) => {
    setMediaList(prev => prev.filter((_, i) => i !== index));
  };

  const updateField = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const addProductImage = async (result: { blob: Blob; fileName: string; dataUrl: string }) => {
    setImageUploading(true);
    try {
      const url = await serverUploadImage(result.blob, result.fileName);
      setProductImages(prev => [...prev, url]);
      toast.success('ছবি আপলোড হয়েছে');
    } catch {
      toast.error('সার্ভারে ছবি আপলোড ব্যর্থ — সার্ভার কনফিগারেশন চেক করুন', { duration: 5000 });
    } finally {
      setImageUploading(false);
    }
  };

  const removeProductImage = (idx: number) => {
    setProductImages(prev => prev.filter((_, i) => i !== idx));
  };

  const moveImage = (idx: number, direction: -1 | 1) => {
    setProductImages(prev => {
      const next = [...prev];
      const targetIdx = idx + direction;
      if (targetIdx < 0 || targetIdx >= next.length) return prev;
      [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
      return next;
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  const formTabs = [
    { id: 'basic' as const, label: 'Basic Info', icon: Package },
    { id: 'media' as const, label: `Media (${productImages.length})`, icon: Video },
    { id: 'variants' as const, label: `Variants (${variantList.length})`, icon: Palette },
    { id: 'attributes' as const, label: `Attributes (${attributeList.length + specList.length})`, icon: Tag },
  ];

  return (
    <div className="space-y-5">
      <ApiDebugPanel />
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="!mb-0">Products ({productList.length})</h2>
        <div className="flex items-center gap-2 flex-wrap">
          <input ref={csvInputRef} type="file" accept=".csv" onChange={handleCsvUpload} className="hidden" />
          <input ref={jsonInputRef} type="file" accept=".json" onChange={handleJsonImport} className="hidden" />
          <Button size="sm" variant="outline" onClick={() => jsonInputRef.current?.click()} disabled={jsonImporting} className="inline-flex items-center gap-1.5">
            {jsonImporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />} Import
          </Button>
          <Button size="sm" variant="outline" onClick={handleExportProducts} className="inline-flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5" /> Export{selectedIds.size > 0 ? ` (${selectedIds.size})` : ''}
          </Button>
          <Button size="sm" variant="outline" onClick={() => csvInputRef.current?.click()} disabled={csvUploading} className="inline-flex items-center gap-1.5">
            {csvUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />} CSV
          </Button>
          <Button size="sm" onClick={() => openForm(null)} className="inline-flex items-center gap-1.5">
            <Plus className="w-3.5 h-3.5 shrink-0" /> Add Product
          </Button>
        </div>
      </div>

      {selectedIds.size > 0 && (
        <div className="flex items-center gap-3 bg-primary/5 border border-primary/20 rounded-xl px-4 py-2.5 flex-wrap">
          <span className="text-sm font-medium">{selectedIds.size} টি সিলেক্টেড</span>
          <Button size="sm" variant="outline" onClick={handleExportProducts} className="h-8 gap-1.5">
            <Download className="w-3.5 h-3.5" /> এক্সপোর্ট
          </Button>
          <Button size="sm" variant="destructive" onClick={handleBulkDelete} disabled={bulkDeleting} className="h-8 gap-1.5">
            {bulkDeleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />} সব মুছুন
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setSelectedIds(new Set())} className="h-8 text-xs">বাতিল</Button>
        </div>
      )}

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <label htmlFor="product-search" className="sr-only">Search products</label>
          <input id="product-search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search products..."
            className="w-full pl-9 pr-3 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
        </div>
        <select value={catFilter} onChange={e => setCatFilter(e.target.value)}
          aria-label="Filter by category"
          className="px-3 py-2.5 text-sm border rounded-lg bg-card">
          <option value="">All Categories</option>
          {categoryList.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
        <select value={sortOrder} onChange={e => setSortOrder(e.target.value as any)}
          aria-label="Sort order"
          className="px-3 py-2.5 text-sm border rounded-lg bg-card">
          <option value="newest">নতুন আগে</option>
          <option value="oldest">পুরাতন আগে</option>
          <option value="price-asc">দাম কম → বেশি</option>
          <option value="price-desc">দাম বেশি → কম</option>
        </select>
      </div>

      {/* Desktop table */}
      <div className="hidden md:block bg-card border rounded-xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-secondary/30">
              <th className="px-3 py-3 w-10">
                <button onClick={toggleSelectAll} className="p-0.5">
                  {selectedIds.size === filtered.length && filtered.length > 0
                    ? <CheckSquare className="w-4 h-4 text-primary" />
                    : <Square className="w-4 h-4 text-muted-foreground" />}
                </button>
              </th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs">Image</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs">Name</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs">Category</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs">Price</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs">Stock</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs">Variants</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs">Status</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground text-xs">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(p => {
              const variantCount = (p.variants ?? []).length;
              const attrCount = (p.attributes ?? []).length;
              const imgCount = (p.images ?? []).length;
              return (
                <tr key={p.id} className={`border-b last:border-0 hover:bg-secondary/20 transition-colors ${selectedIds.has(p.id) ? 'bg-primary/5' : ''}`}>
                  <td className="px-3 py-2">
                    <button onClick={() => toggleSelect(p.id)} className="p-0.5">
                      {selectedIds.has(p.id) ? <CheckSquare className="w-4 h-4 text-primary" /> : <Square className="w-4 h-4 text-muted-foreground" />}
                    </button>
                  </td>
                  <td className="px-4 py-2">
                    <div className="relative">
                      <img src={p.images[0] || '/placeholder.svg'} alt={p.name} className="w-10 h-10 rounded object-cover" />
                      {imgCount > 1 && (
                        <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-[8px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                          {imgCount}
                        </span>
                      )}
                    </div>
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
                    <div className="flex gap-1">
                      {variantCount > 0 && (
                        <span className="px-1.5 py-0.5 bg-violet-50 text-violet-700 text-[10px] rounded">{variantCount} var</span>
                      )}
                      {attrCount > 0 && (
                        <span className="px-1.5 py-0.5 bg-cyan-50 text-cyan-700 text-[10px] rounded">{attrCount} attr</span>
                      )}
                      {variantCount === 0 && attrCount === 0 && <span className="text-xs text-muted-foreground">—</span>}
                    </div>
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
                      <button onClick={() => handleDelete(p)} className="p-1.5 rounded hover:bg-destructive/10 text-destructive"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">No products found</p>}
      </div>

      {/* Mobile card layout */}
      <div className="md:hidden space-y-2.5">
        {filtered.map(p => (
          <div key={p.id} className={`bg-card border rounded-xl p-3 ${selectedIds.has(p.id) ? 'border-primary/40 bg-primary/5' : ''}`}>
            <div className="flex gap-3">
              <button onClick={() => toggleSelect(p.id)} className="self-start mt-1 shrink-0">
                {selectedIds.has(p.id) ? <CheckSquare className="w-4 h-4 text-primary" /> : <Square className="w-4 h-4 text-muted-foreground" />}
              </button>
              <img src={p.images[0] || '/placeholder.svg'} alt={p.name} className="w-14 h-14 rounded-lg object-cover shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{p.name}</p>
                <p className="text-xs text-muted-foreground">{p.category} {p.sku ? `• ${p.sku}` : ''}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="font-semibold text-sm">৳{p.price.toLocaleString()}</span>
                  {p.originalPrice && <span className="text-[11px] text-muted-foreground line-through">৳{p.originalPrice.toLocaleString()}</span>}
                  <span className={`text-[11px] font-medium ml-auto ${p.stock === 0 ? 'text-destructive' : p.stock < 5 ? 'text-amber-600' : 'text-emerald-600'}`}>
                    Stock: {p.stock}
                  </span>
                </div>
                <div className="flex gap-1 mt-1.5 flex-wrap">
                  {p.isFeatured && <span className="px-1.5 py-0.5 bg-blue-50 text-blue-700 text-[9px] rounded">Featured</span>}
                  {p.isTrending && <span className="px-1.5 py-0.5 bg-orange-50 text-orange-700 text-[9px] rounded">Trending</span>}
                  {p.isBestSeller && <span className="px-1.5 py-0.5 bg-amber-50 text-amber-700 text-[9px] rounded">Best Seller</span>}
                  {p.isNewArrival && <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 text-[9px] rounded">New</span>}
                  {p.isFlashSale && <span className="px-1.5 py-0.5 bg-red-50 text-red-700 text-[9px] rounded">Flash</span>}
                </div>
              </div>
            </div>
            <div className="flex gap-2 mt-2.5 pt-2.5 border-t">
              <Button size="sm" variant="outline" className="flex-1 h-9 text-xs gap-1.5" onClick={() => openForm(p)}>
                <Edit2 className="w-3.5 h-3.5" /> Edit
              </Button>
              <Button size="sm" variant="destructive" className="flex-1 h-9 text-xs gap-1.5" onClick={() => handleDelete(p)}>
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </Button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">No products found</p>}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
          <div className="absolute inset-0 bg-foreground/50 backdrop-blur-sm" onClick={() => setShowForm(false)} />
          <div className="relative bg-card rounded-t-2xl md:rounded-2xl w-full max-w-3xl max-h-[95dvh] md:max-h-[90vh] overflow-y-auto md:m-4 shadow-xl">
            <div className="sticky top-0 bg-card z-10 border-b px-6 pt-5 pb-0 rounded-t-2xl">
              <div className="flex items-center justify-between mb-4">
                <h3 className="!mb-0">{editProduct ? 'Edit Product' : 'Add Product'}</h3>
                <button onClick={() => setShowForm(false)} className="p-1.5 rounded-lg hover:bg-secondary transition-colors"><X className="w-4 h-4" /></button>
              </div>
              <div className="flex gap-0 overflow-x-auto">
                {formTabs.map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveFormTab(tab.id)}
                    className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors shrink-0 ${
                      activeFormTab === tab.id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <tab.icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-6 space-y-4">
              {activeFormTab === 'basic' && (
                <>
                  <div className="grid md:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="prod-name" className="text-xs font-medium mb-1.5 block text-muted-foreground">Name *</label>
                      <input id="prod-name" value={formData.name} onChange={e => updateField('name', e.target.value)} className="w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" placeholder="Product name" />
                    </div>
                    <div>
                      <label htmlFor="prod-slug" className="text-xs font-medium mb-1.5 block text-muted-foreground">Slug</label>
                      <input id="prod-slug" value={formData.slug} onChange={e => updateField('slug', e.target.value)} className="w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" placeholder="product-slug" />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="prod-short-desc" className="text-xs font-medium mb-1.5 block text-muted-foreground">Short Description</label>
                    <input id="prod-short-desc" value={formData.shortDescription} onChange={e => updateField('shortDescription', e.target.value)} className="w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" placeholder="One line summary" />
                  </div>
                  <div>
                    <label htmlFor="prod-desc" className="text-xs font-medium mb-1.5 block text-muted-foreground">Description</label>
                    <textarea id="prod-desc" value={formData.description} onChange={e => updateField('description', e.target.value)} rows={4} className="w-full px-3.5 py-2.5 text-sm border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div>
                      <label htmlFor="prod-price" className="text-xs font-medium mb-1.5 block text-muted-foreground">Price (৳) *</label>
                      <input id="prod-price" type="number" value={formData.price} onChange={e => updateField('price', e.target.value)} className="w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                    </div>
                    <div>
                      <label htmlFor="prod-orig-price" className="text-xs font-medium mb-1.5 block text-muted-foreground">Original Price</label>
                      <input id="prod-orig-price" type="number" value={formData.originalPrice} onChange={e => updateField('originalPrice', e.target.value)} className="w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                    </div>
                    <div>
                      <label htmlFor="prod-stock" className="text-xs font-medium mb-1.5 block text-muted-foreground">Stock</label>
                      <input id="prod-stock" type="number" value={formData.stock} onChange={e => updateField('stock', e.target.value)} className="w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" />
                    </div>
                    <div>
                      <label htmlFor="prod-sku" className="text-xs font-medium mb-1.5 block text-muted-foreground">SKU</label>
                      <input id="prod-sku" value={formData.sku} onChange={e => updateField('sku', e.target.value)} className="w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" placeholder="SKU-001" />
                    </div>
                  </div>
                  <div className="grid md:grid-cols-3 gap-3">
                    <div>
                      <label htmlFor="prod-category" className="text-xs font-medium mb-1.5 block text-muted-foreground">Category</label>
                      <select id="prod-category" value={formData.categorySlug} onChange={e => updateField('categorySlug', e.target.value)} className="w-full px-3.5 py-2.5 text-sm border rounded-lg bg-card focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all">
                        {categoryList.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="prod-brand" className="text-xs font-medium mb-1.5 block text-muted-foreground">Brand</label>
                      <input id="prod-brand" value={formData.brand} onChange={e => updateField('brand', e.target.value)} className="w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" placeholder="Brand name" />
                    </div>
                    <div>
                      <label htmlFor="prod-weight" className="text-xs font-medium mb-1.5 block text-muted-foreground">Weight</label>
                      <input id="prod-weight" value={formData.weight} onChange={e => updateField('weight', e.target.value)} className="w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all" placeholder="250g, 1kg..." />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-4 pt-3">
                    {([
                      ['isFeatured', 'Featured'],
                      ['isTrending', 'Trending'],
                      ['isBestSeller', 'Best Seller'],
                      ['isNewArrival', 'New Arrival'],
                      ['isFlashSale', 'Flash Sale'],
                    ] as const).map(([key, label]) => (
                      <label key={key} className="inline-flex items-center gap-2 text-sm cursor-pointer">
                        <input type="checkbox" checked={formData[key]} onChange={e => updateField(key, e.target.checked)} className="rounded accent-primary w-4 h-4" /> {label}
                      </label>
                    ))}
                  </div>
                </>
              )}

              {activeFormTab === 'media' && (
                <>
                  <div className="border rounded-xl p-4 space-y-3 bg-secondary/20">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <ImagePlus className="w-4 h-4 text-primary" />
                        <label className="text-sm font-medium">Product Images ({productImages.length})</label>
                      </div>
                      <span className="text-[10px] text-muted-foreground">প্রথম ছবিটি প্রধান ছবি হিসেবে দেখাবে</span>
                    </div>

                    {productImages.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {productImages.map((img, idx) => (
                          <div key={idx} className="relative group w-20 h-24 rounded-lg overflow-hidden border bg-secondary">
                            <img src={img} alt={`Product ${idx + 1}`} className="w-full h-full object-cover" />
                            {idx === 0 && (
                              <span className="absolute top-0.5 left-0.5 bg-primary text-primary-foreground text-[7px] font-bold px-1 rounded">MAIN</span>
                            )}
                            <div className="absolute inset-0 bg-foreground/0 group-hover:bg-foreground/30 transition-colors flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100">
                              {idx > 0 && (
                                <button onClick={() => moveImage(idx, -1)} className="w-5 h-5 bg-background/90 rounded flex items-center justify-center text-[10px]">←</button>
                              )}
                              {idx < productImages.length - 1 && (
                                <button onClick={() => moveImage(idx, 1)} className="w-5 h-5 bg-background/90 rounded flex items-center justify-center text-[10px]">→</button>
                              )}
                              <button onClick={() => removeProductImage(idx)} className="w-5 h-5 bg-destructive text-destructive-foreground rounded flex items-center justify-center">
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <ImageUpload
                      compact
                      value=""
                      onUpload={addProductImage}
                      onClear={() => {}}
                      optimizeOptions={{ maxWidth: 1200, maxHeight: 1500, targetRatioW: 4, targetRatioH: 5, maxSizeMB: 1, quality: 0.92 }}
                      label={productImages.length === 0 ? 'প্রথম ছবি আপলোড করুন' : 'আরও ছবি যোগ করুন'}
                    />

                    {imageUploading && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> আপলোড হচ্ছে...
                      </div>
                    )}
                  </div>

                  {variantList.some(v => v.color) && (
                    <div className="bg-primary/5 border border-primary/20 rounded-xl p-3">
                      <p className="text-xs text-muted-foreground">
                        💡 <strong>Variant Images:</strong> প্রতিটি কালার variant-এ আলাদা ছবি সেট করতে "Variants" ট্যাবে যান।
                        কাস্টমার color সিলেক্ট করলে সেই variant-এর ছবি দেখবে।
                      </p>
                    </div>
                  )}

                  <div className="border rounded-xl p-4 space-y-3 bg-secondary/20">
                    <div className="flex items-center gap-2">
                      <Video className="w-4 h-4 text-primary" />
                      <label className="text-sm font-medium">Videos / Media</label>
                    </div>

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

                    <div className="flex gap-2 flex-wrap">
                      <div className="relative flex-1 min-w-[180px]">
                        <Link className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                        <input
                          value={newVideoUrl}
                          onChange={e => { setNewVideoUrl(e.target.value); setVideoError(''); }}
                          placeholder="YouTube, Vimeo, or MP4 URL..."
                          aria-label="Video URL"
                          className="w-full pl-8 pr-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
                          onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addVideo())}
                        />
                      </div>
                      <Button type="button" size="sm" variant="outline" onClick={addVideo} className="shrink-0">
                        <Plus className="w-3.5 h-3.5 mr-1" /> Add URL
                      </Button>
                    </div>

                    <div className="flex items-center gap-3">
                      <input ref={mp4InputRef} type="file" accept="video/mp4,video/webm,video/*" onChange={handleMp4FileUpload} className="hidden" />
                      <Button type="button" size="sm" variant="outline" onClick={() => mp4InputRef.current?.click()} disabled={imageUploading} className="gap-1.5">
                        {imageUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                        MP4 ফাইল আপলোড
                      </Button>
                      <span className="text-[10px] text-muted-foreground">সর্বোচ্চ ৫০MB</span>
                    </div>

                    {videoError && <p className="text-xs text-destructive">{videoError}</p>}

                    <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1"><Youtube className="w-3 h-3 shrink-0" /> YouTube</span>
                      <span className="inline-flex items-center gap-1"><Film className="w-3 h-3 shrink-0" /> Vimeo</span>
                      <span className="inline-flex items-center gap-1"><Video className="w-3 h-3 shrink-0" /> MP4 Direct / Upload</span>
                    </div>
                  </div>
                </>
              )}

              {activeFormTab === 'variants' && (
                <VariantEditor variants={variantList} onChange={setVariantList} />
              )}

              {activeFormTab === 'attributes' && (
                <>
                  <AttributeEditor attributes={attributeList} onChange={setAttributeList} />
                  <SpecEditor specs={specList} onChange={setSpecList} />
                </>
              )}

              <div className="flex gap-2.5 pt-4 border-t">
                <Button className="flex-1 h-10" onClick={handleSave} disabled={saving || imageUploading}>
                  {(saving || imageUploading) && <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />}
                  {imageUploading ? 'Uploading Image...' : editProduct ? 'Update Product' : 'Add Product'}
                </Button>
                <Button variant="outline" className="h-10" onClick={() => setShowForm(false)}>Cancel</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
