import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, session, money, uploadImage } from '@/lib/api';
import { categories as catalogueCategories, collections as catalogueCollections, loadCatalogue, products as catalogueProducts } from '@/data/products';
import { mergeSiteContent, SiteContent, useSiteContent } from '@/context/SiteContentContext';

const tabs = ['dashboard', 'content', 'orders', 'products', 'categories', 'inventory', 'coupons', 'reviews', 'contacts', 'customers', 'audit'];
const productKeys = ['id', 'sku', 'name', 'slug', 'category', 'collection', 'priceCents', 'stock', 'active', 'description', 'shortDescription', 'images', 'colors', 'sizes', 'specifications', 'whatsIncluded', 'featured', 'bestseller', 'newArrival', 'onSale', 'originalPrice', 'discount'];
const productSortOptions = ['name', 'price-low', 'price-high', 'newest', 'stock'];
const currencyFormatter = new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR' });

const newProduct = {
  id: '',
  sku: '',
  name: '',
  slug: '',
  category: '',
  collection: [],
  priceCents: 1000,
  stock: 0,
  active: true,
  description: '',
  shortDescription: '',
  images: [],
  colors: [],
  sizes: [],
  specifications: [],
  whatsIncluded: [],
  featured: false,
  bestseller: false,
  newArrival: false,
  onSale: false,
  originalPrice: null,
  discount: null,
};

function asNumber(value: unknown, fallback = 0) {
  return typeof value === 'number' && Number.isFinite(value) ? value : Number(value ?? fallback) || fallback;
}

function formatCurrencyCents(value: unknown) {
  return currencyFormatter.format(asNumber(value, 0) / 100);
}

function toDatetimeLocal(value: string) {
  const date = new Date(value);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

function uniqueCategoryId(name: string, requestedId: string, existing: any[]) {
  const source = requestedId && requestedId !== 'new-category' ? requestedId : name;
  const base = source.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'category';
  const used = new Set(existing.map((category) => category.id));
  let id = base;
  let suffix = 2;
  while (used.has(id)) id = `${base}-${suffix++}`;
  return id;
}

export default function Admin() {
  const [tab, setTab] = useState('dashboard');
  return <AdminSection key={tab} tab={tab} setTab={setTab} />;
}

function AdminSection({ tab, setTab }: { tab: string; setTab: (tab: string) => void }) {
  const { setContent } = useSiteContent();
  const [searchParams] = useSearchParams();
  const adminResetToken = searchParams.get('adminReset');
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('name');
  const [activeFilter, setActiveFilter] = useState('all');
  const [categoryChoices, setCategoryChoices] = useState<any[]>(catalogueCategories);
  const [editor, setEditor] = useState<any>(null);
  const [editId, setEditId] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');

  const requestId = useRef(0);

  useEffect(() => {
    if (adminResetToken) return;
    session()
      .then((s) => setAllowed(s.user?.role === 'ADMIN'))
      .catch((e) => {
        setAllowed(false);
        setError((e as Error).message);
      });
  }, [adminResetToken]);

  const load = async () => {
    const id = ++requestId.current;
    setError('');

    try {
      const params: Record<string, string> = { q: query, status };
      if (tab === 'products') {
        params.sort = sort;
        params.active = activeFilter;
      }
      if (tab === 'inventory' && query) params.variantId = query;

      const search = new URLSearchParams(params);
      const [result, categories] = await Promise.all([
        tab === 'content'
          ? api<Partial<SiteContent> | null>('/admin/site-content')
          : api(`/admin/${tab}?${search.toString()}`),
        tab === 'products' ? api('/admin/categories') : Promise.resolve(null),
      ]);

      if (id !== requestId.current) return;

      if (tab === 'dashboard') {
        if (!result || typeof result !== 'object' || Array.isArray(result)) {
          throw new Error('Unexpected dashboard response.');
        }
      } else if (tab === 'content') {
        setData(mergeSiteContent(result));
        return;
      } else if (!Array.isArray(result)) {
        throw new Error('Unexpected admin response.');
      }

      setData(result);
      if (tab === 'categories') setCategoryChoices(result);
      if (tab === 'products' && Array.isArray(categories)) setCategoryChoices(categories);
    } catch (e) {
      if (id === requestId.current) {
        setError((e as Error).message);
      }
    }
  };

  useEffect(() => {
    if (allowed && !adminResetToken) {
      void load();
    }
    return () => {
      requestId.current += 1;
    };
  }, [allowed, tab, query, status, sort, activeFilter, adminResetToken]);

  const run = async (fn: () => Promise<any>) => {
    setBusy(true);
    setError('');
    setMessage('');

    try {
      await fn();
      if (tab === 'categories' || tab === 'products') await loadCatalogue();
      setMessage('Saved');
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const uploadContentImage = async (path: (string | number)[], file: File) => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const url = await uploadImage(file);
      setData((current: any) => setNestedValue(current, path, url));
      setMessage('Image uploaded. Save website content to publish it.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const edit = (row: any) => {
    let value = row;
    if (tab === 'products') value = {
      ...Object.fromEntries(productKeys.map((key) => [key, row[key]])),
      priceCents: row.discount && row.originalPrice != null
        ? Math.round(row.originalPrice * 100)
        : row.priceCents,
      sku: row.sku || row.variants?.[0]?.sku || row.id,
      stock: row.stock ?? 0,
    };
    if (tab === 'coupons') {
      const { code, used, expiresAt, ...rest } = row;
      value = { ...rest, expiresAt: toDatetimeLocal(expiresAt) };
    }
    setEditId(row.id ?? row.code ?? '');
    setIsCreating(false);
    setEditor(value);
  };

  const add = () => {
    const singular = tab === 'categories' ? 'category' : tab.slice(0, -1);
    const value = tab === 'products'
      ? newProduct
      : tab === 'coupons'
        ? { percent: 10, minimum: 0, maxUses: 100, expiresAt: toDatetimeLocal(new Date(Date.now() + 30 * 86400000).toISOString()), active: true }
        : { id: `new-${singular}`, name: `New ${singular}`, description: '', image: '', images: [] };

    setEditId(tab === 'coupons' ? 'NEW10' : '');
    setIsCreating(true);
    setEditor(value);
  };

  if (adminResetToken) {
    return <AdminPasswordReset token={adminResetToken} />;
  }

  if (allowed === null) {
    return <div className="section-padding pt-32">Checking access…</div>;
  }

  if (!allowed) {
    return (
      <div className="section-padding pt-32 pb-20">
        <div className="panel mx-auto max-w-lg">
          <h1 className="text-2xl font-semibold">Administrator access required</h1>
          <p className="mt-2 text-sm text-nova-600">Sign in with an administrator account to continue.</p>
          <Link to="/account" className="btn-primary mt-5">Sign in</Link>

          <div className="mt-6 border-t border-nova-100 pt-5">
            {!showForgotPassword ? (
              <button
                type="button"
                className="text-sm font-medium underline underline-offset-4"
                onClick={() => { setShowForgotPassword(true); setError(''); setMessage(''); }}
              >
                Forgot Password
              </button>
            ) : (
              <>
                <h2 className="font-semibold">Reset administrator password</h2>
                <p className="mt-1 text-sm text-nova-500">Enter your administrator email address to request a secure reset link.</p>
                {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
                {message && <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">{message}</p>}
                <form
                  className="mt-4 space-y-4"
                  onSubmit={async (event) => {
                    event.preventDefault();
                    setBusy(true);
                    setError('');
                    setMessage('');
                    try {
                      const result = await api<{ message: string }>('/admin/auth/reset-request', {
                        method: 'POST',
                        body: { email: resetEmail },
                      });
                      setMessage(result.message);
                    } catch (cause) {
                      setError((cause as Error).message);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  <label className="block text-sm font-medium">
                    Email address
                    <input
                      className="field"
                      type="email"
                      autoComplete="email"
                      maxLength={254}
                      required
                      value={resetEmail}
                      onChange={(event) => setResetEmail(event.target.value)}
                    />
                  </label>
                  <button className="btn-primary w-full" disabled={busy}>
                    {busy ? 'Please wait…' : 'Send reset link'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="section-padding pt-28 pb-20">
      <div className="flex justify-between mb-7">
        <h1 className="text-3xl font-semibold">Nadeem Administration</h1>
        <Link to="/" className="btn-secondary">Storefront</Link>
      </div>

      <nav className="flex flex-wrap gap-2 mb-8">
        {tabs.map((item) => (
          <button
            key={item}
            className={`${item === tab ? 'btn-primary' : 'btn-secondary'} capitalize`}
            disabled={busy}
            aria-current={item === tab ? 'page' : undefined}
            onClick={() => setTab(item)}
          >
            {item}
          </button>
        ))}
      </nav>

      {error && (
        <p role="alert" className="p-4 bg-red-50 text-red-700 mb-5">
          {error}
          <button type="button" className="underline ml-4" onClick={() => void load()}>
            Retry
          </button>
        </p>
      )}

      {message && <p role="status" className="p-3 bg-green-50 mb-5">{message}</p>}

      {['orders', 'customers'].includes(tab) && (
        <form
          className="flex gap-4 mb-6"
          onSubmit={(event) => {
            event.preventDefault();
            setMessage('');
            void load();
          }}
        >
          <input
            className="field max-w-sm"
            placeholder={tab === 'orders' ? 'Order number' : 'Customer email'}
            aria-label="Search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />

          {tab === 'orders' && (
            <select className="field max-w-xs" value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All statuses</option>
              {['placed', 'confirmed', 'shipped', 'delivered', 'cancelled'].map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          )}

          {tab === 'inventory' && (
            <div className="mb-6">
              <label className="block max-w-lg">Filter movements by variant ID (optional)
                <input className="field mt-1" value={query} onChange={(event) => setQuery(event.target.value)} />
              </label>
            </div>
          )}

          <button type="submit" className="btn-secondary">Search</button>
        </form>
      )}

      {tab === 'products' && (
        <div className="flex flex-wrap gap-3 mb-6">
          <input
            className="field max-w-sm"
            placeholder="Search products"
            aria-label="Search products"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />

          <select className="field max-w-xs" value={sort} onChange={(event) => setSort(event.target.value)}>
            {productSortOptions.map((item) => (
              <option key={item} value={item}>{item.replace('-', ' ')}</option>
            ))}
          </select>

          <select className="field max-w-xs" value={activeFilter} onChange={(event) => setActiveFilter(event.target.value)}>
            <option value="all">All products</option>
            <option value="active">Active only</option>
            <option value="inactive">Inactive only</option>
          </select>

          <button type="button" className="btn-primary" onClick={add}>Add product</button>
        </div>
      )}

      {['categories', 'coupons'].includes(tab) && (
        <button type="button" className="btn-primary mb-6" onClick={add}>Add {tab === 'categories' ? 'category' : tab.slice(0, -1)}</button>
      )}

      {editor && (
        <AdminRecordEditor
          tab={tab}
          value={editor}
          editId={editId}
          isCreating={isCreating}
          categoryChoices={categoryChoices}
          busy={busy}
          onChange={setEditor}
          onEditIdChange={setEditId}
          onCancel={() => { setEditor(null); setIsCreating(false); }}
          onUpload={async (file, coverImage = false) => {
            setBusy(true);
            setError('');
            try {
              const url = await uploadImage(file);
              setEditor((current: any) => ({
                ...current,
                ...(tab === 'products'
                  ? { images: coverImage ? [url, ...(current.images ?? []).slice(1)] : [...(current.images ?? []), url] }
                  : coverImage
                    ? { image: url }
                    : { image: current.image || url, images: [...(current.images ?? []), url] }),
              }));
              setMessage('Image uploaded. Don\'t forget to save changes!');
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
          onSave={() => run(async () => {
            const body = { ...editor };
            if (tab === 'categories' && isCreating) body.id = uniqueCategoryId(body.name, body.id, categoryChoices);
            const id = tab === 'coupons' ? editId : body.id;
            if (tab === 'coupons') body.expiresAt = new Date(body.expiresAt).toISOString();
            const method = tab === 'products' && isCreating ? 'POST' : 'PUT';
            const path = method === 'POST'
              ? `/admin/${tab}`
              : `/admin/${tab}/${encodeURIComponent(String(id))}`;
            await api(path, { method, body });
            setEditor(null);
            setIsCreating(false);
          })}
        />
      )}

      {tab === 'inventory' && (
        <form
          className="panel mb-6 grid sm:grid-cols-4 gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            void run(() => api('/admin/inventory', {
              method: 'POST',
              body: {
                variantId: form.get('variantId'),
                delta: Number(form.get('delta')),
                reason: form.get('reason'),
              },
            }));
          }}
        >
          <input className="field" name="variantId" placeholder="Variant ID" required />
          <input className="field" type="number" name="delta" placeholder="Stock change" required />
          <input className="field" name="reason" placeholder="Reason" required minLength={5} />
          <button className="btn-primary" disabled={busy}>Adjust stock</button>
        </form>
      )}

      {!data ? (
        error ? null : <p role="status">Loading {tab}…</p>
      ) : tab === 'dashboard' ? (
        <DashboardView data={data} />
      ) : tab === 'content' ? (
        <SiteContentEditor
          value={data}
          busy={busy}
          onChange={setData}
          onUpload={uploadContentImage}
          onSave={() => void run(async () => {
            await api('/admin/site-content', { method: 'PUT', body: data });
            setContent(mergeSiteContent(data));
          })}
        />
      ) : (
        <RecordsList tab={tab} data={data} busy={busy} run={run} edit={edit} />
      )}
    </div>
  );
}

function setNestedValue(value: any, path: (string | number)[], nextValue: any): any {
  if (!path.length) return nextValue;
  const [key, ...rest] = path;
  const copy = Array.isArray(value) ? [...value] : { ...value };
  copy[key] = setNestedValue(value[key], rest, nextValue);
  return copy;
}

function ContentTextField({
  label,
  value,
  onChange,
  multiline = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
}) {
  return (
    <label className="block">
      {label}
      {multiline ? (
        <textarea className="field mt-1" rows={4} value={value ?? ''} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input className="field mt-1" value={value ?? ''} onChange={(event) => onChange(event.target.value)} />
      )}
    </label>
  );
}

function ContentImageField({
  label,
  value,
  onChange,
  onUpload,
  busy,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onUpload: (file: File, coverImage?: boolean) => void;
  busy: boolean;
}) {
  return (
    <div className="grid sm:grid-cols-[1fr_auto] gap-3 items-end">
      <ContentTextField label={`${label} URL`} value={value} onChange={onChange} />
      <label className="btn-secondary cursor-pointer text-center">
        Upload image
        <input
          className="sr-only"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          disabled={busy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) onUpload(file);
            event.currentTarget.value = '';
          }}
        />
      </label>
      {value && <img className="h-24 w-32 object-cover rounded" src={value} alt={`${label} preview`} />}
      {value && <button type="button" className="underline text-red-700 sm:col-span-2 justify-self-start" disabled={busy} onClick={() => onChange('')}>Remove image</button>}
    </div>
  );
}

function SiteContentEditor({
  value,
  busy,
  onChange,
  onUpload,
  onSave,
}: {
  value: SiteContent;
  busy: boolean;
  onChange: (value: any) => void;
  onUpload: (path: (string | number)[], file: File) => void;
  onSave: () => void;
}) {
  const set = (path: (string | number)[], nextValue: any) => onChange(setNestedValue(value, path, nextValue));
  const text = (label: string, path: (string | number)[], multiline = false) => (
    <ContentTextField label={label} value={path.reduce((current: any, key) => current?.[key], value) ?? ''} multiline={multiline} onChange={(next) => set(path, next)} />
  );
  const image = (label: string, path: (string | number)[]) => (
    <ContentImageField
      label={label}
      value={path.reduce((current: any, key) => current?.[key], value) ?? ''}
      busy={busy}
      onChange={(next) => set(path, next)}
      onUpload={(file) => onUpload(path, file)}
    />
  );

  return (
    <form className="space-y-5" onSubmit={(event) => { event.preventDefault(); onSave(); }}>
      <p className="text-sm text-nova-600">Edit live storefront text and images. Changes take effect after saving. Uploaded images can be removed from a section with its Remove button.</p>

      <details className="panel" open>
        <summary className="font-semibold cursor-pointer">Header and footer</summary>
        <div className="grid sm:grid-cols-2 gap-4 mt-4">
          {text('Brand name', ['brandName'])}
          {text('Shop link label', ['navigation', 'shop'])}
          {text('Offers link label', ['navigation', 'offers'])}
          {text('About link label', ['navigation', 'about'])}
          {text('Search label', ['navigation', 'search'])}
          {text('Cart label', ['navigation', 'cart'])}
          {text('Footer copyright text', ['footer', 'copyright'])}
          {text('Footer description', ['footer', 'tagline'])}
        </div>
      </details>

      <details className="panel" open>
        <summary className="font-semibold cursor-pointer">Homepage</summary>
        <div className="space-y-5 mt-4">
          <div className="space-y-4">
            <h3 className="font-medium">Hero slides</h3>
            {value.home.heroSlides.map((slide, index) => (
              <div className="border rounded-lg p-4 space-y-3" key={`hero-${index}`}>
                <div className="flex justify-between gap-3">
                  <h4 className="font-medium">Slide {index + 1}</h4>
                  <button type="button" className="underline text-red-700" disabled={busy || value.home.heroSlides.length <= 1} onClick={() => set(['home', 'heroSlides'], value.home.heroSlides.filter((_, i) => i !== index))}>Remove slide</button>
                </div>
                {image('Slide image', ['home', 'heroSlides', index, 'image'])}
                <div className="grid sm:grid-cols-2 gap-3">
                  {text('Eyebrow', ['home', 'heroSlides', index, 'eyebrow'])}
                  {text('Headline (new line creates a line break)', ['home', 'heroSlides', index, 'headline'], true)}
                  {text('Button label', ['home', 'heroSlides', index, 'action'])}
                  {text('Linked category name', ['home', 'heroSlides', index, 'category'])}
                </div>
              </div>
            ))}
            <button type="button" className="btn-secondary" disabled={busy || value.home.heroSlides.length >= 10} onClick={() => set(['home', 'heroSlides'], [...value.home.heroSlides, { image: '', eyebrow: '', headline: '', action: '', category: '' }])}>Add hero slide</button>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {text('Homepage marquee (one phrase per line)', ['home', 'marquee'], true)}
            {text('Categories eyebrow', ['home', 'categoriesEyebrow'])}
            {text('Categories heading', ['home', 'categoriesTitle'])}
            {text('Categories link label', ['home', 'categoriesAction'])}
            {text('New arrivals eyebrow', ['home', 'arrivalsEyebrow'])}
            {text('New arrivals heading', ['home', 'arrivalsTitle'])}
            {text('Products heading', ['home', 'productsTitle'])}
            {text('Sale eyebrow', ['home', 'saleEyebrow'])}
            {text('Sale heading', ['home', 'saleTitle'])}
            {text('Sale link label', ['home', 'saleAction'])}
            {text('Newsletter eyebrow', ['home', 'newsletterEyebrow'])}
            {text('Newsletter heading', ['home', 'newsletterTitle'])}
            {text('Newsletter description', ['home', 'newsletterDescription'], true)}
            {text('Newsletter disclaimer', ['home', 'newsletterDisclaimer'])}
          </div>

          <div className="space-y-4">
            <h3 className="font-medium">Featured product and collection slides</h3>
            <p className="text-sm text-nova-600">Enabled slides must link to an existing product or collection. Product slides use the product’s live price, options, stock, and cart record.</p>
            {value.home.topPicks.map((pick, index) => (
              <div className="border rounded-lg p-4 space-y-3" key={`pick-${index}`}>
                <div className="flex justify-between gap-3">
                  <h4 className="font-medium">Featured slide {index + 1}</h4>
                  <div className="flex gap-3">
                    <button type="button" className="underline" aria-label={`Move slide ${index + 1} up`} disabled={busy || index === 0} onClick={() => {
                      const slides = [...value.home.topPicks];
                      [slides[index - 1], slides[index]] = [slides[index], slides[index - 1]];
                      set(['home', 'topPicks'], slides);
                    }}>Move up</button>
                    <button type="button" className="underline" aria-label={`Move slide ${index + 1} down`} disabled={busy || index === value.home.topPicks.length - 1} onClick={() => {
                      const slides = [...value.home.topPicks];
                      [slides[index], slides[index + 1]] = [slides[index + 1], slides[index]];
                      set(['home', 'topPicks'], slides);
                    }}>Move down</button>
                    <button type="button" className="underline text-red-700" disabled={busy || value.home.topPicks.length <= 1} onClick={() => set(['home', 'topPicks'], value.home.topPicks.filter((_, i) => i !== index))}>Remove slide</button>
                  </div>
                </div>
                <label className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={pick.enabled}
                    onChange={(event) => set(['home', 'topPicks', index, 'enabled'], event.target.checked)}
                  />
                  Show this slide on the storefront
                </label>
                {image('Slide image', ['home', 'topPicks', index, 'image'])}
                <div className="grid sm:grid-cols-2 gap-3">
                  {text('Title', ['home', 'topPicks', index, 'title'])}
                  {text('Description', ['home', 'topPicks', index, 'description'], true)}
                  {text('Button label', ['home', 'topPicks', index, 'buttonLabel'])}
                  <label className="block">
                    Destination type
                    <select
                      className="field mt-1"
                      value={pick.destinationType}
                      onChange={(event) => {
                        const destinationType = event.target.value as 'product' | 'collection';
                        set(['home', 'topPicks', index], {
                          ...pick,
                          destinationType,
                          productId: destinationType === 'product' ? pick.productId : '',
                          collectionId: destinationType === 'collection' ? pick.collectionId : '',
                        });
                      }}
                    >
                      <option value="product">Product</option>
                      <option value="collection">Collection</option>
                    </select>
                  </label>
                  {pick.destinationType === 'product' ? (
                    <label className="block">
                      Destination product
                      <select
                        className="field mt-1"
                        value={pick.productId}
                        onChange={(event) => {
                          const product = catalogueProducts.find((item) => item.id === event.target.value);
                          set(['home', 'topPicks', index], {
                            ...pick,
                            destinationType: 'product',
                            productId: product?.id || '',
                            collectionId: '',
                            enabled: product ? true : pick.enabled,
                            title: pick.title || product?.name || '',
                          });
                        }}
                      >
                        <option value="">Choose an existing product</option>
                        {catalogueProducts.map((product) => (
                          <option key={product.id} value={product.id}>{product.name} — {product.slug}</option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    <label className="block">
                      Destination collection
                      <select
                        className="field mt-1"
                        value={pick.collectionId}
                        onChange={(event) => {
                          const collection = catalogueCollections.find((item) => item.id === event.target.value);
                          set(['home', 'topPicks', index], {
                            ...pick,
                            destinationType: 'collection',
                            productId: '',
                            collectionId: collection?.id || '',
                            enabled: collection ? true : pick.enabled,
                            title: pick.title || collection?.name || '',
                          });
                        }}
                      >
                        <option value="">Choose an existing collection</option>
                        {catalogueCollections.map((collection) => (
                          <option key={collection.id} value={collection.id}>{collection.name}</option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
              </div>
            ))}
            <button type="button" className="btn-secondary" disabled={busy || value.home.topPicks.length >= 10} onClick={() => set(['home', 'topPicks'], [...value.home.topPicks, { image: '', title: '', description: '', buttonLabel: 'Shop now', enabled: false, destinationType: 'product', productId: '', collectionId: '' }])}>Add slide</button>
          </div>
        </div>
      </details>

      <details className="panel">
        <summary className="font-semibold cursor-pointer">About page</summary>
        <div className="space-y-4 mt-4">
          {image('Hero image', ['about', 'heroImage'])}
          <div className="grid sm:grid-cols-2 gap-4">
            {text('Hero eyebrow', ['about', 'heroEyebrow'])}
            {text('Hero heading', ['about', 'heroTitle'])}
            {text('Philosophy heading', ['about', 'philosophyTitle'])}
            {text('Philosophy text', ['about', 'philosophyBody'], true)}
            {text('Values heading', ['about', 'valuesTitle'])}
            {text('Sustainability heading', ['about', 'sustainabilityTitle'])}
            {text('Sustainability text', ['about', 'sustainabilityBody'], true)}
            {text('Sustainability button label', ['about', 'sustainabilityAction'])}
          </div>
          <h3 className="font-medium">Values</h3>
          {value.about.values.map((entry, index) => (
            <div className="grid sm:grid-cols-[1fr_2fr_auto] gap-3 items-end" key={`value-${index}`}>
              {text('Value title', ['about', 'values', index, 'title'])}
              {text('Description', ['about', 'values', index, 'description'], true)}
              <button type="button" className="underline text-red-700" disabled={busy} onClick={() => set(['about', 'values'], value.about.values.filter((_, i) => i !== index))}>Remove</button>
            </div>
          ))}
          <button type="button" className="btn-secondary" disabled={busy || value.about.values.length >= 12} onClick={() => set(['about', 'values'], [...value.about.values, { title: '', description: '' }])}>Add value</button>
          <h3 className="font-medium">Statistics</h3>
          {value.about.stats.map((entry, index) => (
            <div className="grid sm:grid-cols-[1fr_2fr_auto] gap-3 items-end" key={`stat-${index}`}>
              {text('Value', ['about', 'stats', index, 'value'])}
              {text('Label', ['about', 'stats', index, 'label'])}
              <button type="button" className="underline text-red-700" disabled={busy} onClick={() => set(['about', 'stats'], value.about.stats.filter((_, i) => i !== index))}>Remove</button>
            </div>
          ))}
          <button type="button" className="btn-secondary" disabled={busy || value.about.stats.length >= 12} onClick={() => set(['about', 'stats'], [...value.about.stats, { value: '', label: '' }])}>Add statistic</button>
        </div>
      </details>

      <details className="panel">
        <summary className="font-semibold cursor-pointer">FAQ page</summary>
        <div className="space-y-4 mt-4">
          {text('Page title', ['faq', 'title'])}
          {text('Page subtitle', ['faq', 'subtitle'])}
          {value.faq.categories.map((category, categoryIndex) => (
            <div className="border rounded-lg p-4 space-y-3" key={`faq-category-${categoryIndex}`}>
              <div className="flex justify-between gap-3">
                {text('Category title', ['faq', 'categories', categoryIndex, 'title'])}
                <button type="button" className="underline text-red-700" disabled={busy} onClick={() => set(['faq', 'categories'], value.faq.categories.filter((_, i) => i !== categoryIndex))}>Remove category</button>
              </div>
              {category.questions.map((question, questionIndex) => (
                <div className="grid sm:grid-cols-[1fr_2fr_auto] gap-3 items-end" key={`faq-${categoryIndex}-${questionIndex}`}>
                  {text('Question', ['faq', 'categories', categoryIndex, 'questions', questionIndex, 'question'])}
                  {text('Answer', ['faq', 'categories', categoryIndex, 'questions', questionIndex, 'answer'], true)}
                  <button type="button" className="underline text-red-700" disabled={busy} onClick={() => set(['faq', 'categories', categoryIndex, 'questions'], category.questions.filter((_, i) => i !== questionIndex))}>Remove</button>
                </div>
              ))}
              <button type="button" className="btn-secondary" disabled={busy || category.questions.length >= 50} onClick={() => set(['faq', 'categories', categoryIndex, 'questions'], [...category.questions, { question: '', answer: '' }])}>Add question</button>
            </div>
          ))}
          <button type="button" className="btn-secondary" disabled={busy || value.faq.categories.length >= 30} onClick={() => set(['faq', 'categories'], [...value.faq.categories, { title: '', questions: [] }])}>Add FAQ category</button>
        </div>
      </details>

      <details className="panel">
        <summary className="font-semibold cursor-pointer">Offers page</summary>
        <div className="grid sm:grid-cols-2 gap-4 mt-4">
          {text('Banner eyebrow', ['offers', 'eyebrow'])}
          {text('Banner title', ['offers', 'title'])}
          {text('Banner description', ['offers', 'description'], true)}
          {text('Products heading', ['offers', 'productsTitle'])}
        </div>
      </details>

      <details className="panel">
        <summary className="font-semibold cursor-pointer">Contact page</summary>
        <div className="grid sm:grid-cols-2 gap-4 mt-4">
          {text('Page title', ['contact', 'title'])}
          {text('Page subtitle', ['contact', 'subtitle'])}
          {text('Primary email', ['contact', 'primaryEmail'])}
          {text('Support email', ['contact', 'supportEmail'])}
          {text('Phone', ['contact', 'phone'])}
          {text('Address', ['contact', 'address'], true)}
          {text('Business hours', ['contact', 'hours'], true)}
        </div>
      </details>

      <details className="panel">
        <summary className="font-semibold cursor-pointer">Shop and product pages</summary>
        <div className="grid sm:grid-cols-2 gap-4 mt-4">
          {text('Shop eyebrow', ['pages', 'shop', 'eyebrow'])}
          {text('Default shop heading', ['pages', 'shop', 'allProductsTitle'])}
          {text('Product search placeholder', ['pages', 'shop', 'searchPlaceholder'])}
          {text('No products heading', ['pages', 'shop', 'emptyTitle'])}
          {text('No products link label', ['pages', 'shop', 'emptyAction'])}
          {text('Product not found message', ['pages', 'product', 'notFound'])}
          {text('Back to shop link label', ['pages', 'product', 'backToShop'])}
          {text('Product details section', ['pages', 'product', 'detailsTitle'])}
          {text('Shipping section', ['pages', 'product', 'shippingTitle'])}
          {text('Specifications section', ['pages', 'product', 'specificationsTitle'])}
        </div>
      </details>

      <details className="panel">
        <summary className="font-semibold cursor-pointer">Cart, checkout, account, wishlist, and orders</summary>
        <div className="space-y-4 mt-4">
          <div className="grid sm:grid-cols-2 gap-4">
            {text('Cart heading', ['pages', 'cart', 'title'])}
            {text('Empty cart heading', ['pages', 'cart', 'emptyTitle'])}
            {text('Empty cart description', ['pages', 'cart', 'emptyDescription'], true)}
            {text('Cart recommendations heading', ['pages', 'cart', 'recommendedTitle'])}
            {text('Checkout empty-cart heading', ['pages', 'checkout', 'emptyTitle'])}
            {text('Checkout empty-cart description', ['pages', 'checkout', 'emptyDescription'])}
            {text('Checkout contact section', ['pages', 'checkout', 'contactTitle'])}
            {text('Checkout shipping section', ['pages', 'checkout', 'shippingTitle'])}
            {text('Checkout payment section', ['pages', 'checkout', 'paymentTitle'])}
            {text('Checkout review section', ['pages', 'checkout', 'reviewTitle'])}
            {text('Checkout summary section', ['pages', 'checkout', 'summaryTitle'])}
            {text('Account heading', ['pages', 'account', 'title'])}
            {text('Wishlist heading', ['pages', 'wishlist', 'title'])}
            {text('Empty wishlist heading', ['pages', 'wishlist', 'emptyTitle'])}
            {text('Empty wishlist description', ['pages', 'wishlist', 'emptyDescription'])}
            {text('Order confirmation heading', ['pages', 'order', 'title'])}
            {text('Continue shopping link label', ['pages', 'order', 'continueShopping'])}
            {text('Account link label', ['pages', 'order', 'account'])}
          </div>
          <ContentTextField label="Checkout progress labels (one per line)" value={value.pages.checkout.steps.join('\n')} multiline onChange={(next) => set(['pages', 'checkout', 'steps'], next.split('\n').filter(Boolean))} />
        </div>
      </details>

      <button className="btn-primary" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save website content'}</button>
    </form>
  );
}

function AdminRecordEditor({
  tab,
  value,
  editId,
  isCreating,
  categoryChoices,
  busy,
  onChange,
  onEditIdChange,
  onCancel,
  onUpload,
  onSave,
}: {
  tab: string;
  value: any;
  editId: string;
  isCreating: boolean;
  categoryChoices: any[];
  busy: boolean;
  onChange: (value: any) => void;
  onEditIdChange: (value: string) => void;
  onCancel: () => void;
  onUpload: (file: File, coverImage?: boolean) => void;
  onSave: () => void;
}) {
  const set = (key: string, next: any) => onChange({ ...value, [key]: next });

  const field = (label: string, key: string, type = 'text', readOnly = false, required = false) => (
    <label className="block">
      {label}
      <input className="field mt-1" type={type} value={value[key] ?? ''} readOnly={readOnly} required={required} onChange={(event) => {
        const next = type === 'number' ? Number(event.target.value) : event.target.value;
        set(key, next);
      }} />
    </label>
  );

  return (
    <form className="panel mb-8 space-y-4" onSubmit={(event) => { event.preventDefault(); onSave(); }}>
      <h2 className="text-xl font-semibold">{value.name || value.code || 'New record'}</h2>

      {tab === 'coupons' && (
        <>
          <label className="block">Coupon code
            <input className="field mt-1" value={editId} readOnly={!isCreating} onChange={(event) => onEditIdChange(event.target.value.toUpperCase())} required />
          </label>
          <div className="grid sm:grid-cols-2 gap-3">
            {field('Discount percent', 'percent', 'number', false, true)}
            {field('Minimum order (cents)', 'minimum', 'number', false, true)}
            {field('Maximum uses', 'maxUses', 'number', false, true)}
            {field('Expires at', 'expiresAt', 'datetime-local', false, true)}
          </div>
          <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(value.active)} onChange={(event) => set('active', event.target.checked)} /> Active</label>
        </>
      )}

      {tab === 'categories' && (
        <>
          <div className="grid sm:grid-cols-2 gap-3">
            {field('ID (lowercase, use hyphens)', 'id', 'text', Boolean(editId), true)}
            {field('Name', 'name', 'text', false, true)}
          </div>
          <label className="block">Description
            <textarea className="field mt-1" rows={3} value={value.description ?? ''} onChange={(event) => set('description', event.target.value)} />
          </label>
          <div>
            <label className="block">Category image URL
              <input className="field mt-1" type="text" value={value.image ?? ''} required={tab !== 'categories'} onChange={(event) => set('image', event.target.value)} />
            </label>
            {value.image && (
              <div className="mt-2">
                <img src={value.image} alt="Category image preview" className="w-full max-w-md h-48 object-cover rounded border" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-3 items-center">
            <ImageUpload onUpload={(file) => onUpload(file, true)} busy={busy} label="Upload Image" />
            {tab === 'categories' && (
              <button type="button" className="btn-secondary" disabled={busy || !value.image} onClick={() => onChange({
                ...value,
                image: '',
                images: (value.images ?? []).filter((image: string) => image !== value.image),
              })}>
                Remove category image
              </button>
            )}
          </div>
          {tab === 'categories' && <p className="text-xs text-nova-500">Save changes to remove the image from the website. Uploaded files are permanently deleted when no longer used elsewhere.</p>}
          <ImageList value={value.images ?? []} onChange={(images) => {
            const removedImages = (value.images ?? []).filter((image: string) => !images.includes(image));
            onChange({ ...value, images, ...(removedImages.includes(value.image) ? { image: '' } : {}) });
          }} />
          <ImageUpload onUpload={(file) => onUpload(file)} busy={busy} label="Upload gallery image" />
        </>
      )}

      {tab === 'products' && (
        <>
          <div className="grid sm:grid-cols-2 gap-3">
            {field('Product ID', 'id', 'text', Boolean(editId), true)}
            {field('Product SKU', 'sku', 'text', false, true)}
            {field('Slug', 'slug', 'text', false, true)}
            {field('Name', 'name', 'text', false, true)}
            {field('Regular price (cents)', 'priceCents', 'number', false, true)}
            {field('Stock quantity', 'stock', 'number', false, true)}
            {field('Discount percent (optional)', 'discount', 'number')}
          </div>
          <p className="text-sm text-nova-500">The website price is calculated from the regular price and discount percentage.</p>
          <label className="block">Category (optional)
            <select className="field mt-1" value={value.category ?? ''} onChange={(event) => set('category', event.target.value)}>
              <option value="">No category</option>
              {categoryChoices.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </label>
          <label className="block">Short description
            <textarea className="field mt-1" rows={2} value={value.shortDescription ?? ''} onChange={(event) => set('shortDescription', event.target.value)} />
          </label>
          <label className="block">Description
            <textarea className="field mt-1" rows={5} value={value.description ?? ''} onChange={(event) => set('description', event.target.value)} />
          </label>
          <label className="block">Colors (one per line: name | #hex)
            <textarea className="field mt-1 font-mono" rows={3} value={(value.colors ?? []).map((color: any) => `${color.name} | ${color.hex}`).join('\n')} onChange={(event) => {
              const colors = event.target.value.split('\n').filter(Boolean).map((line: string) => {
                const [name, hex] = line.split('|').map((part) => part.trim());
                return { name, hex };
              });
              set('colors', colors);
            }} />
          </label>
          <label className="block">Sizes (one per line)
            <textarea className="field mt-1" rows={3} value={(value.sizes ?? []).join('\n')} onChange={(event) => set('sizes', event.target.value.split('\n').filter(Boolean))} />
          </label>
          <label className="block">Specifications (one per line: label | value)
            <textarea className="field mt-1 font-mono" rows={3} value={(value.specifications ?? []).map((item: any) => `${item.label} | ${item.value}`).join('\n')} onChange={(event) => {
              set('specifications', event.target.value.split('\n').filter(Boolean).map((line: string) => {
                const [label, ...rest] = line.split('|').map((part) => part.trim());
                return { label, value: rest.join(' | ') };
              }));
            }} />
          </label>
          <label className="block">What's included (one per line)
            <textarea className="field mt-1" rows={3} value={(value.whatsIncluded ?? []).join('\n')} onChange={(event) => set('whatsIncluded', event.target.value.split('\n').filter(Boolean))} />
          </label>
          <ImageList value={value.images ?? []} onChange={(images) => set('images', images)} minItems={1} />
          <div className="grid sm:grid-cols-2 gap-3">
            <ImageUpload onUpload={(file) => onUpload(file, true)} busy={busy} label="Upload new main image" />
            <ImageUpload onUpload={(file) => onUpload(file, false)} busy={busy} label="Upload additional image" />
          </div>
          <p className="text-xs text-nova-500 mt-2">
            💡 <strong>Main image:</strong> Replaces the product cover and keeps the remaining gallery images.
            <strong> Additional:</strong> Adds to the end of gallery.
          </p>
          <div className="grid sm:grid-cols-2 gap-3">
            {(['active', 'featured', 'bestseller', 'newArrival', 'onSale'] as const).map((key) => (
              <label className="flex items-center gap-2" key={key}>
                <input type="checkbox" checked={Boolean(value[key])} onChange={(event) => set(key, event.target.checked)} />
                {key === 'newArrival' ? 'New arrival' : key === 'onSale' ? 'On sale' : key[0].toUpperCase() + key.slice(1)}
              </label>
            ))}
          </div>
          <p className="text-sm text-nova-500">Editing product details preserves existing inventory. Variants not included in the new options will be disabled, not deleted.</p>
        </>
      )}

      <div className="flex gap-3">
        <button className="btn-primary" type="submit" disabled={busy}>{isCreating && tab === 'products' ? 'Add product' : 'Save changes'}</button>
        <button className="btn-secondary" type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

function ImageList({ value, onChange, minItems = 0 }: { value: string[]; onChange: (images: string[]) => void; minItems?: number }) {
  return (
    <fieldset className="space-y-2">
      <legend className="font-medium">Gallery images (first image = main gallery image)</legend>
      <p className="text-xs text-nova-500">Save changes to remove images from the website. Uploaded files are permanently deleted when no longer used elsewhere.</p>
      {value.map((url, index) => (
        <div className="flex gap-2 items-center" key={`${url}-${index}`}>
          {url && (
            <div className="relative">
              <img className="h-14 w-12 object-cover rounded border-2" src={url} alt={`Preview ${index + 1}`} />
              {index === 0 && (
                <span className="absolute -top-1 -right-1 bg-blue-600 text-white text-xs px-1 rounded-full font-bold">
                  MAIN
                </span>
              )}
            </div>
          )}
          <span className="text-xs text-gray-500 font-mono w-8">#{index + 1}</span>
          <input className="field" aria-label={`Image ${index + 1} URL`} value={url} onChange={(event) => onChange(value.map((item, i) => i === index ? event.target.value : item))} />
          <button type="button" className="btn-secondary shrink-0" disabled={value.length <= minItems} onClick={() => onChange(value.filter((_, i) => i !== index))}>Remove</button>
        </div>
      ))}
      <button type="button" className="btn-secondary" onClick={() => onChange([...value, ''])}>Add image URL</button>
    </fieldset>
  );
}

function ImageUpload({ onUpload, busy, label = 'Upload image' }: { onUpload: (file: File) => void; busy: boolean; label?: string }) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div>
      <button type="button" className="btn-secondary" disabled={busy} onClick={() => inputRef.current?.click()}>{label}</button>
      <input
        ref={inputRef}
        className="hidden"
        type="file"
        aria-label={label}
        accept="image/png,image/jpeg,image/webp"
        disabled={busy}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onUpload(file);
          event.currentTarget.value = '';
        }}
      />
      <p className="text-xs text-nova-500 mt-1">PNG, JPEG or WebP; up to 5 MB</p>
    </div>
  );
}

function AdminPasswordReset({ token }: { token: string }) {
  const [busy, setBusy] = useState(false);
  const [complete, setComplete] = useState(false);
  const [error, setError] = useState('');

  return (
    <div className="section-padding mx-auto max-w-6xl pb-20 pt-32">
      <form
        className="panel mx-auto max-w-lg space-y-5"
        onSubmit={async (event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const values = new FormData(form);
          const password = String(values.get('password') || '');
          if (password !== String(values.get('confirmPassword') || '')) {
            setError('Passwords do not match.');
            return;
          }
          setBusy(true);
          setError('');
          try {
            await api('/admin/auth/reset', { method: 'POST', body: { token, password } });
            setComplete(true);
            form.reset();
          } catch (cause) {
            setError((cause as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-nova-500">Administrator account</p>
          <h1 className="mt-2 text-2xl font-semibold">Reset your password</h1>
          <p className="mt-2 text-sm text-nova-500">Choose a new password with at least 12 characters.</p>
        </div>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {complete ? (
          <div role="status" className="space-y-4">
            <p className="rounded-lg bg-green-50 p-4 text-green-800">Your administrator password has been reset. You can now sign in with your new password.</p>
            <Link to="/account" className="btn-primary">Go to sign in</Link>
          </div>
        ) : (
          <>
            <label className="block text-sm font-medium">
              New password
              <input className="field" name="password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required />
            </label>
            <label className="block text-sm font-medium">
              Confirm new password
              <input className="field" name="confirmPassword" type="password" autoComplete="new-password" minLength={12} maxLength={128} required />
            </label>
            <button className="btn-primary w-full" disabled={busy}>
              {busy ? 'Please wait…' : 'Update password'}
            </button>
          </>
        )}
      </form>
    </div>
  );
}

function DashboardView({ data }: { data: any }) {
  const totalRevenue = asNumber(data.totalRevenue ?? data.collectedRevenue ?? 0, 0);
  const totalOrders = asNumber(data.totalOrders ?? data.orders ?? 0, 0);
  const totalProducts = asNumber(data.totalProducts ?? 0, 0);
  const totalCustomers = asNumber(data.totalCustomers ?? data.customers ?? 0, 0);
  const pendingOrders = asNumber(data.pendingOrders ?? data.pending ?? 0, 0);
  const completedOrders = asNumber(data.completedOrders ?? 0, 0);
  const cancelledOrders = asNumber(data.cancelledOrders ?? 0, 0);
  const lowStockProducts = asNumber(data.lowStockProducts ?? 0, 0);
  const bestSellingProducts = Array.isArray(data.bestSellingProducts) ? data.bestSellingProducts : [];
  const recentOrders = Array.isArray(data.recentOrders) ? data.recentOrders : [];
  const recentCustomers = Array.isArray(data.recentCustomers) ? data.recentCustomers : [];
  const monthlySales = Array.isArray(data.monthlySales) ? data.monthlySales : [];

  const statCards = [
    { label: 'Total revenue', value: formatCurrencyCents(totalRevenue) },
    { label: 'Total orders', value: String(totalOrders) },
    { label: 'Total products', value: String(totalProducts) },
    { label: 'Total customers', value: String(totalCustomers) },
    { label: 'Pending orders', value: String(pendingOrders) },
  ];

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-2 xl:grid-cols-5 gap-4">
        {statCards.map((item) => (
          <div className="panel" key={item.label}>
            <p className="text-sm uppercase tracking-wide text-nova-500">{item.label}</p>
            <p className="mt-4 text-2xl font-semibold">{item.value}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="panel">
          <h2 className="text-xl mb-3">Order mix</h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between"><span>Completed</span><strong>{completedOrders}</strong></div>
            <div className="flex justify-between"><span>Cancelled</span><strong>{cancelledOrders}</strong></div>
            <div className="flex justify-between"><span>Low stock</span><strong>{lowStockProducts}</strong></div>
            <div className="flex justify-between"><span>Collected</span><strong>{formatCurrencyCents(data.collectedRevenue ?? totalRevenue)}</strong></div>
          </div>
        </div>

        <div className="panel lg:col-span-2">
          <h2 className="text-xl mb-3">Sales performance</h2>
          <div className="grid sm:grid-cols-3 gap-3 text-sm">
            <div>
              <p className="text-nova-500">Current month</p>
              <p className="text-2xl mt-2">{formatCurrencyCents(data.salesPerformance?.currentMonth ?? 0)}</p>
            </div>
            <div>
              <p className="text-nova-500">Previous month</p>
              <p className="text-2xl mt-2">{formatCurrencyCents(data.salesPerformance?.previousMonth ?? 0)}</p>
            </div>
            <div>
              <p className="text-nova-500">Delta</p>
              <p className="text-2xl mt-2">{String(data.salesPerformance?.deltaPercent ?? 0)}%</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="panel">
          <h2 className="text-xl mb-3">Best-selling products</h2>
          <div className="space-y-3">
            {bestSellingProducts.length ? (
              bestSellingProducts.map((item: any, index: number) => (
                <div className="flex justify-between border-b pb-2" key={item.productId ?? index}>
                  <span>{item.name}</span>
                  <strong>{item.quantity} sold</strong>
                </div>
              ))
            ) : (
              <p>No product sales recorded yet.</p>
            )}
          </div>
        </div>

        <div className="panel">
          <h2 className="text-xl mb-3">Recent customer registrations</h2>
          <div className="space-y-3">
            {recentCustomers.length ? (
              recentCustomers.map((customer: any) => (
                <div className="flex justify-between gap-3 border-b pb-2" key={customer.id}>
                  <span>{customer.name}</span>
                  <small>{new Date(customer.createdAt).toLocaleDateString()}</small>
                </div>
              ))
            ) : (
              <p>No recent customers.</p>
            )}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="panel">
          <h2 className="text-xl mb-3">Recent orders</h2>
          <div className="space-y-3">
            {recentOrders.length ? (
              recentOrders.map((order: any) => (
                <div key={order.id} className="border-b pb-2">
                  <div className="flex justify-between"><strong>{order.orderNumber}</strong><span>{formatCurrencyCents(order.total)}</span></div>
                  <p className="text-sm">{order.customer} · {order.status}</p>
                </div>
              ))
            ) : (
              <p>No recent orders.</p>
            )}
          </div>
        </div>

        <div className="panel">
          <h2 className="text-xl mb-3">Revenue analytics</h2>
          <div className="space-y-2">
            {monthlySales.length ? (
              monthlySales.map((entry: any) => (
                <div className="flex justify-between" key={entry.month ?? entry.label ?? entry.id}>
                  <span>{entry.month ?? entry.label}</span>
                  <strong>{formatCurrencyCents(entry.sales ?? entry.total ?? 0)}</strong>
                </div>
              ))
            ) : (
              <p>No revenue data.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function RecordsList({
  tab,
  data,
  busy,
  run,
  edit,
}: {
  tab: string;
  data: any[];
  busy: boolean;
  run: (fn: () => Promise<any>) => Promise<void>;
  edit: (row: any) => void;
}) {
  if (!data.length) {
    return <p>No records.</p>;
  }

  return (
    <div className="space-y-4">
      {data.map((row: any) => (
        <article className="panel" key={row.id ?? row.code ?? row.orderNumber ?? JSON.stringify(row)}>
          {tab === 'orders' && (
            <>
              <div className="flex flex-wrap justify-between gap-3">
                <h2 className="font-semibold break-all">{row.orderNumber}</h2>
                <strong>{money(row.total)}</strong>
              </div>

              <p className="my-3">{row.status} · {row.fulfillment ?? 'pending'} · {row.paymentStatus}</p>
              <p>{row.address?.fullName} — {row.address?.email}, {row.address?.phone}</p>
              <p>{row.address?.address}, {row.address?.city}, {row.address?.country}</p>

              {(row.items ?? []).map((item: any) => (
                <p className="text-sm mt-2" key={item.id ?? `${row.id}-${item.name}`}>
                  {item.name} · {item.color} {item.size} × {item.quantity}
                </p>
              ))}

              <div className="mt-4 flex flex-wrap gap-2">
                {(({
                  placed: ['confirmed', ...(row.paymentStatus === 'unpaid' ? ['cancelled'] : [])],
                  confirmed: ['shipped', ...(row.paymentStatus === 'unpaid' ? ['cancelled'] : [])],
                  shipped: ['delivered'],
                } as Record<string, string[]>)[row.status] ?? []).map((statusOption) => (
                    <button
                      key={statusOption}
                      type="button"
                      className="btn-secondary"
                      disabled={busy}
                      onClick={() => {
                        if (statusOption === 'cancelled' && !window.confirm('Cancel this unpaid order and return its items to stock?')) return;
                        void run(() => api(`/admin/orders/${row.id}`, { method: 'PATCH', body: { status: statusOption } }));
                      }}
                    >
                      Mark {statusOption}
                    </button>
                ))}
                {row.status === 'delivered' && row.paymentMethod === 'cod' && row.paymentStatus === 'unpaid' && (
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={busy}
                    onClick={() => {
                      if (window.confirm('Confirm that cash was actually collected for this delivered order?')) {
                        void run(() => api(`/admin/orders/${row.id}`, { method: 'PATCH', body: { collectPayment: true } }));
                      }
                    }}
                  >
                    Record COD received
                  </button>
                )}
              </div>
              <form className="flex flex-wrap gap-3 mt-4" onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                void run(() => api(`/admin/orders/${row.id}`, { method: 'PATCH', body: { tracking: form.get('tracking') } }));
              }}>
                <input className="field max-w-lg" name="tracking" aria-label="Tracking reference" defaultValue={row.tracking ?? ''} placeholder="Shipment tracking reference" />
                <button className="btn-secondary" disabled={busy}>Save tracking</button>
              </form>

              {row.paymentMethod === 'cod' && row.paymentStatus === 'paid' && (
                <details className="mt-4">
                  <summary>Cash refunds</summary>
                  <form className="flex flex-wrap gap-3 mt-3" onSubmit={(event) => {
                    event.preventDefault();
                    const form = new FormData(event.currentTarget);
                    void run(() => api(`/admin/orders/${row.id}/refunds`, { method: 'POST', body: { amount: Number(form.get('amount')) } }));
                  }}>
                    <input className="field max-w-xs" type="number" name="amount" min="1" max={row.total} placeholder="Amount in cents" required />
                    <button className="btn-secondary" disabled={busy}>Request refund</button>
                  </form>
                  {(row.refunds ?? []).map((refund: any) => (
                    <div className="border-b py-3" key={refund.id}>
                      {money(refund.amount)} · {refund.status}
                      {['requested', 'pending'].includes(refund.status) && (
                        <form className="flex flex-wrap gap-3 mt-2" onSubmit={(event) => {
                          event.preventDefault();
                          const form = new FormData(event.currentTarget);
                          const nextStatus = String(form.get('status'));
                          if (nextStatus === 'completed' && !window.confirm('Confirm this cash refund has actually been paid?')) return;
                          void run(() => api(`/admin/refunds/${refund.id}`, { method: 'PATCH', body: { status: nextStatus, reference: form.get('reference') } }));
                        }}>
                          <select className="field max-w-xs" name="status">
                            {(refund.status === 'requested' ? ['pending', 'failed'] : ['completed', 'failed']).map((item) => <option key={item}>{item}</option>)}
                          </select>
                          <input className="field max-w-xs" name="reference" minLength={5} placeholder="Receipt / case reference" required />
                          <button className="btn-secondary" disabled={busy}>Update refund</button>
                        </form>
                      )}
                    </div>
                  ))}
                </details>
              )}
              <details className="mt-4">
                <summary>Order history</summary>
                {(row.history ?? []).map((entry: any) => (
                  <p className="border-b py-2 text-sm" key={entry.id}>{new Date(entry.createdAt).toLocaleString()} — {entry.note}</p>
                ))}
              </details>
            </>
          )}

          {tab === 'products' && (
            <>
              <div className="flex gap-4">
                <img className="w-16 h-20 object-cover rounded" src={row.images?.[0] || '/images/categories/electronics.webp'} alt="" />
                <div>
                  <h2 className="font-semibold">{row.name}</h2>
                  <p>{money(row.priceCents)} · {row.active ? 'Active' : 'Inactive'} · {row.stock ?? 0} units</p>
                  <button type="button" className="underline" onClick={() => edit(row)}>Edit product</button>
                </div>
              </div>

              <details className="mt-4">
                  <summary>Variants & stock</summary>
                  <div className="mt-3 space-y-2">
                    {(row.variants ?? []).map((variant: any) => (
                      <div className="border-b py-3 text-sm" key={variant.id}>
                        <div className="flex flex-wrap justify-between gap-3">
                          <span>{variant.color || 'Default'} {variant.size} · Stock {variant.stock} · {variant.active ? 'Active' : 'Disabled'}</span>
                          <button
                            type="button"
                            className="underline"
                     
                           disabled={busy}
                            onClick={() => void run(() => api(`/admin/variants/${variant.id}`, { method: 'PATCH', body: { active: !variant.active } }))}
                          >
                            {variant.active ? 'Disable variant' : 'Enable variant'}
                          </button>
                  
                        </div>
                        <form className="flex flex-wrap gap-2 mt-2" onSubmit={(event) => {
                          event.preventDefault();
                          const form = new FormData(event.currentTarget);
                          void run(() => api('/admin/inventory', { method: 'POST', body: {
                            variantId: variant.id,
                            delta: Number(form.get('delta')),
                            reason: form.get('reason'),
                          } }));
                        }}>
                          <input className="field max-w-xs" type="number" name="delta" placeholder="Stock change (+/-)" required />
                          <input className="field max-w-xs" name="reason" minLength={5} placeholder="Reason" required />
                          <button className="btn-secondary" disabled={busy}>Adjust stock</button>
                        </form>
                      </div>
                    ))}
                  </div>
                  <form className="grid sm:grid-cols-4 gap-2 mt-4" onSubmit={(event) => {
                    event.preventDefault();
                    const form = new FormData(event.currentTarget);
                    void run(() => api('/admin/variants', { method: 'POST', body: {
                      productId: row.id,
                      sku: form.get('sku'),
                      color: form.get('color'),
                      size: form.get('size'),
                    } }));
                  }}>
                    <input className="field" name="sku" placeholder="Unique SKU" required />
                    <input className="field" name="color" placeholder="Color option" />
                    <input className="field" name="size" placeholder="Size option" />
                    <button className="btn-secondary" disabled={busy}>Add variant</button>
                  </form>
              </details>
              <button
                type="button"
                className="underline mt-3 text-red-700"
                disabled={busy || !row.active}
                onClick={() => {
                  if (window.confirm('Archive this product? It will be removed from the storefront but its order history and inventory records will be retained.')) {
                    void run(() => api(`/admin/products/${row.id}`, { method: 'DELETE' }));
                  }
                }}
              >
                Archive product
              </button>
              <button
                type="button"
                className="underline mt-3 ml-4 text-red-700"
                disabled={busy}
                onClick={() => {
                  if (window.confirm(`Permanently delete ${row.name}? This removes it from the website and cannot be undone. Products with order history cannot be permanently deleted.`)) {
                    void run(() => api(`/admin/products/${encodeURIComponent(row.id)}/permanent`, { method: 'DELETE' }));
                  }
                }}
              >
                Permanently delete
              </button>
            </>
          )}

          {['categories', 'coupons'].includes(tab) && (
            <>
              {tab === 'categories' && row.image && (
                <div className="mb-4">
                  <img
                    src={row.image}
                    alt={row.name}
                    className="w-full max-w-md h-48 object-cover rounded"
                    onError={(e) => {
                      console.error('Failed to load image:', row.image);
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                  {row.images && row.images.length > 0 && (
                    <div className="flex gap-2 mt-2 flex-wrap">
                      {row.images.map((img: string, idx: number) => (
                        <img
                          key={idx}
                          src={img}
                          alt={`${row.name} ${idx + 1}`}
                          className="w-20 h-20 object-cover rounded border"
                          onError={(e) => {
                            console.error('Failed to load gallery image:', img);
                            (e.target as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}
              <h2 className="font-semibold">{row.name || row.code}</h2>
              <p className="text-sm text-gray-600 mt-1">{row.description || `${row.percent}% · ${row.used ?? 0}/${row.maxUses ?? 0} uses · ${row.active ? 'Active' : 'Disabled'}`}</p>
              {tab === 'categories' && (
                <p className="text-xs text-gray-500 mt-1">ID: {row.id}</p>
              )}
              <div className="mt-3 flex gap-4">
                <button type="button" className="underline text-blue-600 hover:text-blue-800" onClick={() => edit(row)}>Edit</button>
                <button type="button" className="underline text-red-600 hover:text-red-800" disabled={busy} onClick={() => {
                  const key = tab === 'coupons' ? row.code : row.id;
                  if (window.confirm(`Delete ${row.name || row.code}? This action cannot be undone.`)) {
                    void run(() => api(`/admin/${tab}/${encodeURIComponent(key)}`, { method: 'DELETE' }));
                  }
                }}>Delete</button>
              </div>
            </>
          )}

          {tab === 'inventory' && (
            <dl className="grid sm:grid-cols-2 gap-2 text-sm">
              {Object.entries(row).map(([key, value]) => (
                <div key={key}><dt className="text-nova-500">{key}</dt><dd className="break-all">{String(value)}</dd></div>
              ))}
            </dl>
          )}

          {tab === 'reviews' && (
            <>
              <div className="flex justify-between gap-3">
                <p>Product {row.productId} · {row.rating}/5 · {row.verified ? 'Verified purchase' : 'Unverified'}</p>
                <span>{row.approved ? 'Published' : 'Hidden'}</span>
              </div>
              <h3 className="font-semibold mt-3">{row.title}</h3>
              <p className="mt-2">{row.content}</p>
              <div className="flex gap-3 mt-4">
                <button type="button" className="btn-secondary" disabled={busy} onClick={() => void run(() => api(`/admin/reviews/${row.id}`, { method: 'PATCH', body: { approved: !row.approved } }))}>
                  {row.approved ? 'Hide review' : 'Approve review'}
                </button>
                <button type="button" className="underline text-red-700" disabled={busy} onClick={() => {
                  if (window.confirm('Permanently delete this review?')) void run(() => api(`/admin/reviews/${row.id}`, { method: 'DELETE' }));
                }}>Delete review</button>
              </div>
            </>
          )}

          {tab === 'contacts' && (
            <>
              <h3 className="font-semibold">{row.name} — {row.email}</h3>
              <p className="font-medium mt-3">{row.subject}</p>
              <p className="mt-2 whitespace-pre-wrap">{row.message}</p>
              <label className="block mt-4 max-w-xs">Status
                <select className="field mt-1" value={row.status} disabled={busy} onChange={(event) => void run(() => api(`/admin/contacts/${row.id}`, { method: 'PATCH', body: { status: event.target.value } }))}>
                  {['new', 'in-progress', 'closed'].map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
              <button type="button" className="underline text-red-700 mt-3" disabled={busy} onClick={() => {
                if (window.confirm('Delete this contact message permanently?')) void run(() => api(`/admin/contacts/${row.id}`, { method: 'DELETE' }));
              }}>Delete message</button>
            </>
          )}

          {tab === 'customers' && (
            <dl className="grid sm:grid-cols-2 gap-2 text-sm">
              {Object.entries(row).map(([key, value]) => (
                <div key={key}>
                  <dt className="text-nova-500">{key}</dt>
                  <dd className="break-all">{String(value)}</dd>
                </div>
              ))}
            </dl>
          )}

          {tab === 'audit' && (
            <dl className="grid sm:grid-cols-2 gap-2 text-sm">
              {Object.entries(row).map(([key, value]) => (
                <div key={key}>
                  <dt className="text-nova-500">{key}</dt>
                  <dd className="break-all">{String(value)}</dd>
                </div>
              ))}
            </dl>
          )}
        </article>
      ))}
    </div>
  );
}
