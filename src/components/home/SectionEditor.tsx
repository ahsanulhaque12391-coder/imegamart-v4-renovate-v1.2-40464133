import { useState } from 'react';
import { Pencil, Plus, Trash2, Eye, EyeOff, GripVertical, Check, X } from 'lucide-react';
import { isAdminLoggedIn } from '@/lib/adminAuth';
import { useSiteSettings, persistSiteSettings, type HomeSectionConfig, type SectionFilterType, defaultHomeSections } from '@/lib/siteSettings';
import { toast } from 'sonner';

const FILTER_OPTIONS: { value: SectionFilterType; label: string }[] = [
  { value: 'featured', label: 'ফিচার্ড' },
  { value: 'trending', label: 'ট্রেন্ডিং' },
  { value: 'bestSeller', label: 'বেস্ট সেলার' },
  { value: 'newArrival', label: 'নতুন পণ্য' },
  { value: 'flashSale', label: 'ফ্ল্যাশ সেল' },
  { value: 'all', label: 'সকল পণ্য' },
];

interface SectionHeaderEditorProps {
  section: HomeSectionConfig;
  onUpdate: (updated: HomeSectionConfig) => void;
  onDelete: (id: string) => void;
}

function SectionHeaderEditor({ section, onUpdate, onDelete }: SectionHeaderEditorProps) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(section.title);
  const [filter, setFilter] = useState(section.filter);
  const [productCount, setProductCount] = useState(section.productCount || (section.scrollable ? 20 : 12));
  const [scrollable, setScrollable] = useState(section.scrollable);

  const save = () => {
    onUpdate({ ...section, title, filter, productCount, scrollable });
    setEditing(false);
    toast.success('সেকশন আপডেট হয়েছে');
  };

  const cancel = () => {
    setTitle(section.title);
    setFilter(section.filter);
    setProductCount(section.productCount || (section.scrollable ? 20 : 12));
    setScrollable(section.scrollable);
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="flex flex-wrap items-center gap-2 mb-4 p-2 bg-primary/5 border border-primary/20 rounded-lg">
        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          className="px-2 py-1 text-sm border rounded-md focus:outline-none focus:ring-1 focus:ring-primary flex-1 min-w-[120px]"
          placeholder="সেকশন টাইটেল"
        />
        <select
          value={filter}
          onChange={e => setFilter(e.target.value as SectionFilterType)}
          className="px-2 py-1 text-xs border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-primary"
        >
          {FILTER_OPTIONS.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <div className="flex items-center gap-1">
          <label className="text-[10px] text-muted-foreground whitespace-nowrap">পণ্য সংখ্যা:</label>
          <input
            type="number"
            min={1}
            max={100}
            value={productCount}
            onChange={e => setProductCount(Math.max(1, parseInt(e.target.value) || 1))}
            className="w-14 px-1.5 py-1 text-xs border rounded-md text-center focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
        <label className="flex items-center gap-1 text-[10px] text-muted-foreground cursor-pointer">
          <input type="checkbox" checked={scrollable} onChange={e => setScrollable(e.target.checked)} className="rounded accent-primary w-3 h-3" />
          স্ক্রল
        </label>
        <button onClick={save} className="p-1 text-primary hover:bg-primary/10 rounded"><Check className="w-4 h-4" /></button>
        <button onClick={cancel} className="p-1 text-muted-foreground hover:bg-secondary rounded"><X className="w-4 h-4" /></button>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5 ml-2 opacity-0 group-hover:opacity-100 transition-opacity">
      <button onClick={() => setEditing(true)} className="p-1 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded" title="Edit">
        <Pencil className="w-3.5 h-3.5" />
      </button>
      <button
        onClick={() => onUpdate({ ...section, visible: !section.visible })}
        className="p-1 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded"
        title={section.visible ? 'লুকান' : 'দেখান'}
      >
        {section.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
      </button>
      <button onClick={() => onDelete(section.id)} className="p-1 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded" title="ডিলিট">
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export function useSectionManager() {
  const settings = useSiteSettings();
  const sections = settings.homeSections?.length ? settings.homeSections : defaultHomeSections;
  const isAdmin = isAdminLoggedIn();

  const updateSection = async (updated: HomeSectionConfig) => {
    const newSections = sections.map(s => s.id === updated.id ? updated : s);
    await persistSiteSettings({ ...settings, homeSections: newSections });
  };

  const deleteSection = async (id: string) => {
    const newSections = sections.filter(s => s.id !== id);
    await persistSiteSettings({ ...settings, homeSections: newSections });
    toast.success('সেকশন ডিলিট হয়েছে');
  };

  const addSection = async () => {
    const newId = 'section_' + Date.now();
    const newSection: HomeSectionConfig = {
      id: newId,
      title: '🆕 নতুন সেকশন',
      icon: 'Package',
      filter: 'all',
      visible: true,
      scrollable: true,
      sortOrder: sections.length + 1,
    };
    await persistSiteSettings({ ...settings, homeSections: [...sections, newSection] });
    toast.success('নতুন সেকশন যোগ হয়েছে');
  };

  return { sections, isAdmin, updateSection, deleteSection, addSection };
}

export function InlineSectionControls({ section, onUpdate, onDelete }: SectionHeaderEditorProps) {
  return <SectionHeaderEditor section={section} onUpdate={onUpdate} onDelete={onDelete} />;
}

export function AddSectionButton({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="container py-6">
      <button
        onClick={onAdd}
        className="w-full py-3 border-2 border-dashed border-primary/30 rounded-xl text-sm font-medium text-primary hover:bg-primary/5 hover:border-primary/50 transition-all flex items-center justify-center gap-2"
      >
        <Plus className="w-4 h-4" />
        নতুন সেকশন যোগ করুন
      </button>
    </div>
  );
}
