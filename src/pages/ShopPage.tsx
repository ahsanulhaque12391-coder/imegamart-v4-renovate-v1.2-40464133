import { useState, useMemo, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Filter, X, ChevronRight, SlidersHorizontal, ChevronDown, Package } from 'lucide-react';
import { products, categories } from '@/data/mockData';
import ProductCard from '@/components/product/ProductCard';
import { Button } from '@/components/ui/button';
import { dlViewItemList, toGA4Item } from '@/lib/pixelEvents';

type SortOption = 'default' | 'price_asc' | 'price_desc' | 'newest' | 'popular';

const sortLabels: Record<SortOption, string> = {
  default: 'ডিফল্ট',
  price_asc: 'দাম: কম → বেশি',
  price_desc: 'দাম: বেশি → কম',
  newest: 'নতুন আগে',
  popular: 'জনপ্রিয়',
};

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCat = searchParams.get('cat') || '';
  const searchQuery = searchParams.get('search') || '';
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 10000]);

  const filtered = useMemo(() => {
    let result = [...products];
    if (selectedCat) result = result.filter(p => p.categorySlug === selectedCat);
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(p => p.name.toLowerCase().includes(q) || p.tags.some(t => t.toLowerCase().includes(q)) || p.category.toLowerCase().includes(q));
    }
    if (inStockOnly) result = result.filter(p => p.stock > 0);
    if (priceRange[0] > 0 || priceRange[1] < 10000) {
      result = result.filter(p => p.price >= priceRange[0] && p.price <= priceRange[1]);
    }
    switch (sortBy) {
      case 'price_asc': result.sort((a, b) => a.price - b.price); break;
      case 'price_desc': result.sort((a, b) => b.price - a.price); break;
      case 'newest': result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); break;
      case 'popular': result.sort((a, b) => b.reviewCount - a.reviewCount); break;
    }
    return result;
  }, [selectedCat, searchQuery, sortBy, inStockOnly, priceRange]);

  const catName = categories.find(c => c.slug === selectedCat)?.name;
  const listId = selectedCat || 'all_products';
  const listName = catName || 'সব পণ্য';
  const activeFilterCount = (inStockOnly ? 1 : 0) + (priceRange[0] > 0 || priceRange[1] < 10000 ? 1 : 0);

  // Track view_item_list when filtered products change
  useEffect(() => {
    if (filtered.length > 0) {
      const ga4Items = filtered.slice(0, 20).map((p, idx) => toGA4Item(p, 1, { index: idx }));
      dlViewItemList(listId, listName, ga4Items);
    }
  }, [listId, filtered.length]);

  const setCat = (slug: string) => {
    if (slug) {
      searchParams.set('cat', slug);
    } else {
      searchParams.delete('cat');
    }
    setSearchParams(searchParams);
  };

  return (
    <>
      <Helmet>
        <title>{catName ? `${catName} | I Mega Mart` : `সব পণ্য | I Mega Mart`}</title>
      </Helmet>

      <main className="pb-20 md:pb-6">
        {/* Breadcrumb */}
        <div className="container py-3">
          <nav className="flex items-center gap-1 text-xs text-muted-foreground">
            <Link to="/" className="hover:text-primary">হোম</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-foreground font-medium">{catName || 'সব পণ্য'}</span>
          </nav>
        </div>

        {/* Category Pills - horizontal scroll */}
        <div className="border-b bg-background sticky top-14 z-20">
          <div className="container">
            <div className="flex gap-2 overflow-x-auto scrollbar-hide py-2.5 -mx-1 px-1">
              <button
                onClick={() => setCat('')}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all ${
                  !selectedCat
                    ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                    : 'bg-background hover:bg-secondary border-border'
                }`}
              >
                সব ({products.length})
              </button>
              {categories.map(c => {
                const count = products.filter(p => p.categorySlug === c.slug).length;
                return (
                  <button
                    key={c.slug}
                    onClick={() => setCat(c.slug)}
                    className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all ${
                      selectedCat === c.slug
                        ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                        : 'bg-background hover:bg-secondary border-border'
                    }`}
                  >
                    {c.name} ({count})
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Controls bar */}
        <div className="container">
          <div className="flex items-center justify-between py-3">
            <p className="text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">{filtered.length}</span> টি পণ্য
            </p>
            <div className="flex items-center gap-2">
              {/* Sort - desktop dropdown */}
              <div className="hidden md:block">
                <select
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value as SortOption)}
                  className="text-xs border rounded-lg px-3 py-2 bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  {Object.entries(sortLabels).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>

              {/* Mobile sort button */}
              <button
                onClick={() => setSortOpen(true)}
                className="md:hidden flex items-center gap-1.5 text-xs border rounded-lg px-3 py-2 hover:bg-secondary transition-colors"
              >
                <ChevronDown className="w-3.5 h-3.5" />
                {sortLabels[sortBy]}
              </button>

              {/* Filter button */}
              <button
                onClick={() => setFilterOpen(true)}
                className="flex items-center gap-1.5 text-xs border rounded-lg px-3 py-2 hover:bg-secondary transition-colors relative md:hidden"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                ফিল্টার
                {activeFilterCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-primary text-primary-foreground text-[9px] font-bold rounded-full flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Product Grid */}
        <div className="container">
          {filtered.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 md:gap-4">
              {filtered.map((p, idx) => <ProductCard key={p.id} product={p} listId={listId} listName={listName} index={idx} />)}
            </div>
          ) : (
            <div className="text-center py-20">
              <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mx-auto mb-4">
                <Package className="w-7 h-7 text-muted-foreground" />
              </div>
              <p className="text-base font-heading font-bold mb-1">কোনো পণ্য পাওয়া যায়নি</p>
              <p className="text-sm text-muted-foreground mb-4">ফিল্টার পরিবর্তন করে আবার চেষ্টা করুন</p>
              <Button variant="outline" size="sm" onClick={() => { setCat(''); setInStockOnly(false); setPriceRange([0, 10000]); }}>
                সব ফিল্টার মুছুন
              </Button>
            </div>
          )}
        </div>

        {/* Mobile Sort Bottom Sheet */}
        {sortOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <div className="absolute inset-0 bg-foreground/40 backdrop-blur-sm" onClick={() => setSortOpen(false)} />
            <div className="absolute bottom-0 left-0 right-0 bg-background rounded-t-2xl animate-in slide-in-from-bottom duration-300">
              {/* Handle */}
              <div className="flex justify-center pt-3 pb-1">
                <div className="w-10 h-1 rounded-full bg-border" />
              </div>
              <div className="px-5 pb-2 pt-1">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-heading font-bold text-base">সর্ট করুন</h3>
                  <button onClick={() => setSortOpen(false)} className="p-1.5 rounded-full hover:bg-secondary">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-0.5 pb-4">
                  {Object.entries(sortLabels).map(([key, label]) => (
                    <button
                      key={key}
                      onClick={() => { setSortBy(key as SortOption); setSortOpen(false); }}
                      className={`w-full text-left px-3.5 py-3 rounded-xl text-sm font-medium transition-colors ${
                        sortBy === key ? 'bg-primary/10 text-primary' : 'hover:bg-secondary'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Mobile Filter Bottom Sheet */}
        {filterOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <div className="absolute inset-0 bg-foreground/40 backdrop-blur-sm" onClick={() => setFilterOpen(false)} />
            <div className="absolute bottom-0 left-0 right-0 bg-background rounded-t-2xl max-h-[80vh] overflow-y-auto animate-in slide-in-from-bottom duration-300">
              {/* Handle */}
              <div className="flex justify-center pt-3 pb-1">
                <div className="w-10 h-1 rounded-full bg-border" />
              </div>
              <div className="px-5 pb-5 pt-1">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-heading font-bold text-base">ফিল্টার</h3>
                  <button onClick={() => setFilterOpen(false)} className="p-1.5 rounded-full hover:bg-secondary">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Stock filter */}
                <div className="mb-5">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2.5">স্টক</p>
                  <label className="flex items-center gap-3 px-3 py-3 rounded-xl border cursor-pointer hover:bg-secondary/50 transition-colors">
                    <input
                      type="checkbox"
                      checked={inStockOnly}
                      onChange={e => setInStockOnly(e.target.checked)}
                      className="w-4 h-4 rounded accent-primary"
                    />
                    <span className="text-sm font-medium">শুধু স্টকে আছে এমন পণ্য</span>
                  </label>
                </div>

                {/* Price range */}
                <div className="mb-6">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2.5">মূল্য সীমা</p>
                  <div className="flex items-center gap-3">
                    <div className="flex-1">
                      <label className="text-[10px] text-muted-foreground mb-1 block">সর্বনিম্ন</label>
                      <input
                        type="number"
                        value={priceRange[0]}
                        onChange={e => setPriceRange([Number(e.target.value), priceRange[1]])}
                        className="w-full border rounded-lg px-3 py-2 text-sm bg-secondary/30 focus:outline-none focus:ring-2 focus:ring-primary/20"
                        placeholder="৳০"
                      />
                    </div>
                    <span className="text-muted-foreground mt-4">—</span>
                    <div className="flex-1">
                      <label className="text-[10px] text-muted-foreground mb-1 block">সর্বোচ্চ</label>
                      <input
                        type="number"
                        value={priceRange[1]}
                        onChange={e => setPriceRange([priceRange[0], Number(e.target.value)])}
                        className="w-full border rounded-lg px-3 py-2 text-sm bg-secondary/30 focus:outline-none focus:ring-2 focus:ring-primary/20"
                        placeholder="৳১০,০০০"
                      />
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2.5">
                  <Button
                    variant="outline"
                    className="flex-1 h-11 rounded-xl"
                    onClick={() => { setInStockOnly(false); setPriceRange([0, 10000]); }}
                  >
                    রিসেট
                  </Button>
                  <Button
                    className="flex-1 h-11 rounded-xl"
                    onClick={() => setFilterOpen(false)}
                  >
                    {filtered.length} টি পণ্য দেখুন
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
