import { useState, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Filter, X, ChevronRight } from 'lucide-react';
import { products, categories } from '@/data/mockData';
import ProductCard from '@/components/product/ProductCard';
import { Button } from '@/components/ui/button';

type SortOption = 'default' | 'price_asc' | 'price_desc' | 'newest' | 'popular';

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCat = searchParams.get('cat') || '';
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [filterOpen, setFilterOpen] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);

  const filtered = useMemo(() => {
    let result = [...products];
    if (selectedCat) result = result.filter(p => p.categorySlug === selectedCat);
    if (inStockOnly) result = result.filter(p => p.stock > 0);
    switch (sortBy) {
      case 'price_asc': result.sort((a, b) => a.price - b.price); break;
      case 'price_desc': result.sort((a, b) => b.price - a.price); break;
      case 'newest': result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); break;
      case 'popular': result.sort((a, b) => b.reviewCount - a.reviewCount); break;
    }
    return result;
  }, [selectedCat, sortBy, inStockOnly]);

  const catName = categories.find(c => c.slug === selectedCat)?.name;

  return (
    <>
      <Helmet>
        <title>{catName ? `${catName} | I Mega Mart` : `সব পণ্য | I Mega Mart`}</title>
      </Helmet>
      <main className="container py-4 md:py-6">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1 text-xs text-muted-foreground mb-4">
          <Link to="/" className="hover:text-primary">হোম</Link>
          <ChevronRight className="w-3 h-3" />
          <span className="text-foreground font-medium">{catName || 'সব পণ্য'}</span>
        </nav>

        {/* Category Pills */}
        <div className="flex gap-2 overflow-x-auto scrollbar-hide mb-4 pb-1">
          <button onClick={() => { searchParams.delete('cat'); setSearchParams(searchParams); }}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${!selectedCat ? 'bg-primary text-primary-foreground border-primary' : 'bg-background hover:bg-secondary border-border'}`}>
            সব
          </button>
          {categories.map(c => (
            <button key={c.slug} onClick={() => { searchParams.set('cat', c.slug); setSearchParams(searchParams); }}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${selectedCat === c.slug ? 'bg-primary text-primary-foreground border-primary' : 'bg-background hover:bg-secondary border-border'}`}>
              {c.name}
            </button>
          ))}
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-muted-foreground">{filtered.length} টি পণ্য পাওয়া গেছে</p>
          <div className="flex items-center gap-2">
            <select value={sortBy} onChange={e => setSortBy(e.target.value as SortOption)}
              className="text-xs border rounded-lg px-2 py-1.5 bg-background focus:outline-none">
              <option value="default">ডিফল্ট</option>
              <option value="price_asc">দাম: কম → বেশি</option>
              <option value="price_desc">দাম: বেশি → কম</option>
              <option value="newest">নতুন</option>
              <option value="popular">জনপ্রিয়</option>
            </select>
            <button onClick={() => setFilterOpen(true)} className="flex items-center gap-1 text-xs border rounded-lg px-2 py-1.5 hover:bg-secondary transition-colors md:hidden">
              <Filter className="w-3.5 h-3.5" /> ফিল্টার
            </button>
          </div>
        </div>

        {/* Grid */}
        {filtered.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
            {filtered.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        ) : (
          <div className="text-center py-16">
            <p className="text-lg font-heading font-bold mb-2">কোনো পণ্য পাওয়া যায়নি</p>
            <p className="text-sm text-muted-foreground">অন্য ক্যাটাগরি দেখুন</p>
          </div>
        )}

        {/* Mobile Filter Panel */}
        {filterOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <div className="absolute inset-0 bg-foreground/50" onClick={() => setFilterOpen(false)} />
            <div className="absolute bottom-0 left-0 right-0 bg-background rounded-t-2xl max-h-[80vh] overflow-y-auto p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-heading font-bold">ফিল্টার</h3>
                <button onClick={() => setFilterOpen(false)}><X className="w-5 h-5" /></button>
              </div>
              <label className="flex items-center gap-2 text-sm mb-4">
                <input type="checkbox" checked={inStockOnly} onChange={e => setInStockOnly(e.target.checked)} className="rounded" />
                শুধু স্টকে আছে
              </label>
              <Button className="w-full" onClick={() => setFilterOpen(false)}>প্রয়োগ করুন</Button>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
