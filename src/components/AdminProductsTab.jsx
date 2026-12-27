import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  PRODUCT_CATEGORIES,
  adminCreateProduct,
  adminDeleteProduct,
  adminListProducts,
  adminUpdateProduct,
  getCategoryMeta,
  uploadProductImage,
} from '../services/productCatalogData.js';

const fmtUsd = (n) => `$${Number(n || 0).toLocaleString('en-US')}`;
const fmtFa = (n) => Number(n || 0).toLocaleString('fa-IR');

export default function AdminProductsTab({ onNotice }) {
  const [selectedCategory, setSelectedCategory] = useState('mobile');
  const [counts, setCounts] = useState({});
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // all | active | inactive

  // Modal state (add / edit)
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formName, setFormName] = useState('');
  const [formBrand, setFormBrand] = useState('');
  const [formModel, setFormModel] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [formCategory, setFormCategory] = useState('mobile');
  const [formActive, setFormActive] = useState(true);
  const [formImageUrl, setFormImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState('');
  const fileRef = useRef(null);

  // Delete confirm state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadProducts = useCallback(async (cat = selectedCategory) => {
    setLoading(true);
    setErrorMsg('');
    const res = await adminListProducts(cat, true);
    setLoading(false);
    if (!res.ok) {
      setErrorMsg(res.error);
      setProducts([]);
      return;
    }
    setCounts(res.counts || {});
    setProducts(res.products || []);
  }, [selectedCategory]);

  useEffect(() => {
    loadProducts(selectedCategory);
  }, [selectedCategory, loadProducts]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter === 'active' && !p.is_active) return false;
      if (statusFilter === 'inactive' && p.is_active) return false;
      const searchable = [p.name, p.metadata?.brand, p.metadata?.model].filter(Boolean).join(' ').toLowerCase();
      if (q && !searchable.includes(q)) return false;
      return true;
    });
  }, [products, search, statusFilter]);

  function openCreateModal() {
    setEditing(null);
    setFormName('');
    setFormBrand('');
    setFormModel('');
    setFormPrice('');
    setFormCategory(selectedCategory);
    setFormActive(true);
    setFormImageUrl('');
    setFormErr('');
    setModalOpen(true);
  }

  function openEditModal(product) {
    setEditing(product);
    setFormName(product.name || '');
    setFormBrand(String(product.metadata?.brand || ''));
    setFormModel(String(product.metadata?.model || ''));
    setFormPrice(String(product.purchase_price || ''));
    setFormCategory(product.category || selectedCategory);
    setFormActive(Boolean(product.is_active));
    setFormImageUrl(product.image_url || '');
    setFormErr('');
    setModalOpen(true);
  }

  async function handleFileSelect(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    setFormErr('');
    const res = await uploadProductImage(formCategory, file);
    setUploading(false);
    if (!res.ok) {
      setFormErr(res.error);
      return;
    }
    setFormImageUrl(res.url);
  }

  async function handleSaveProduct(e) {
    e.preventDefault();
    setFormErr('');
    const isCar = formCategory === 'car_dealer';
    const cleanBrand = formBrand.trim();
    const cleanModel = formModel.trim();
    const cleanName = isCar ? (cleanBrand + ' ' + cleanModel).trim() : formName.trim();
    const metadata = isCar ? { ...(editing?.metadata || {}), brand: cleanBrand, model: cleanModel } : null;
    const numPrice = Math.floor(Number(String(formPrice).replace(/[,_\s]/g, '')));

    if (isCar && (!cleanBrand || !cleanModel)) {
      setFormErr('برند و مدل خودرو را وارد کنید.');
      return;
    }
    if (cleanName.length < 2 || cleanName.length > 80) {
      setFormErr('نام محصول باید بین ۲ تا ۸۰ کاراکتر باشد.');
      return;
    }
    if (!Number.isFinite(numPrice) || numPrice <= 0) {
      setFormErr('قیمت خرید اولیه باید عددی معتبر و بزرگ‌تر از صفر باشد.');
      return;
    }
    if (!formImageUrl.trim()) {
      setFormErr('لطفاً تصویر محصول را آپلود کنید.');
      return;
    }

    setSaving(true);
    const res = editing
      ? await adminUpdateProduct({
          id: editing.id,
          name: cleanName,
          imageUrl: formImageUrl.trim(),
          purchasePrice: numPrice,
          isActive: formActive,
          metadata,
        })
      : await adminCreateProduct({
          category: formCategory,
          name: cleanName,
          imageUrl: formImageUrl.trim(),
          purchasePrice: numPrice,
          isActive: formActive,
          metadata: metadata || {},
        });
    setSaving(false);

    if (!res.ok) {
      setFormErr(res.error);
      return;
    }
    setModalOpen(false);
    onNotice?.({
      type: 'ok',
      text: editing
        ? `محصول «${cleanName}» با موفقیت ویرایش شد (سابقه خریدهای قبلی تغییر نکرد).`
        : `محصول جدید «${cleanName}» ثبت شد و برای کسب‌وکارهای واجد شرایط در دسترس است.`,
    });
    if (formCategory !== selectedCategory) setSelectedCategory(formCategory);
    else await loadProducts(selectedCategory);
  }

  async function handleQuickToggle(product) {
    const res = await adminUpdateProduct({
      id: product.id,
      name: product.name,
      imageUrl: product.image_url,
      purchasePrice: product.purchase_price,
      isActive: !product.is_active,
    });
    if (!res.ok) {
      onNotice?.({ type: 'err', text: res.error });
      return;
    }
    onNotice?.({
      type: 'ok',
      text: !product.is_active
        ? `«${product.name}» فعال شد و در فهرست خرید کسب‌وکارها نمایش داده می‌شود.`
        : `«${product.name}» غیرفعال شد و دیگر برای خرید جدید در دسترس نیست.`,
    });
    await loadProducts(selectedCategory);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    const res = await adminDeleteProduct(deleteTarget.id);
    setDeleting(false);
    setDeleteTarget(null);
    if (!res.ok) {
      onNotice?.({ type: 'err', text: res.error });
      return;
    }
    onNotice?.({
      type: 'ok',
      text: res.data?.mode === 'soft_deleted'
        ? `«${deleteTarget.name}» به دلیل وجود سابقه خرید/موجودی، به‌صورت امن آرشیو (غیرفعال) شد.`
        : `محصول «${deleteTarget.name}» با موفقیت حذف شد.`,
    });
    await loadProducts(selectedCategory);
  }

  const activeCatMeta = getCategoryMeta(selectedCategory) || PRODUCT_CATEGORIES[0];

  return (
    <div className="nx-adm-products-shell">
      {/* Left column: 4 strictly supported business categories */}
      <section className="nx-adm-prod-cats" aria-label="دسته‌بندی مشاغل">
        <div className="nx-adm-prod-col-head">
          <h2>دسته‌بندی مشاغل</h2>
          <small>انتخاب دسته‌بندی برای مدیریت محصولات</small>
        </div>
        <div className="nx-adm-cat-grid">
          {PRODUCT_CATEGORIES.map((cat) => {
            const isSel = selectedCategory === cat.id;
            const cnt = Number(counts[cat.id] || 0);
            return (
              <button
                key={cat.id}
                type="button"
                className={`nx-adm-cat-card ${isSel ? 'is-selected' : ''}`}
                onClick={() => setSelectedCategory(cat.id)}
              >
                <img src={cat.image} alt={cat.labelFa} />
                <div className="nx-adm-cat-shade" />
                {isSel && <span className="nx-adm-cat-badge">انتخاب شده</span>}
                <div className="nx-adm-cat-info">
                  <b>{cat.labelFa}</b>
                  <small>{fmtFa(cnt)} محصول</small>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Right column: Dedicated product management view for selected category */}
      <section className="nx-adm-prod-panel">
        <header className="nx-adm-prod-head">
          <div>
            <h2>مدیریت محصولات - {activeCatMeta.labelFa}</h2>
            <small>کاتالوگ مرکزی خرید اولیه و شارژ مجدد کسب‌وکارهای این دسته</small>
          </div>
          <button type="button" className="nx-adm-btn is-primary" onClick={openCreateModal}>
            + افزودن محصول
          </button>
        </header>

        <div className="nx-adm-prod-toolbar">
          <input
            type="search"
            className="nx-adm-prod-search"
            placeholder="جستجوی محصول…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="nx-adm-prod-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="فیلتر وضعیت"
          >
            <option value="all">همه وضعیت‌ها</option>
            <option value="active">فقط فعال</option>
            <option value="inactive">فقط غیرفعال</option>
          </select>
        </div>

        {errorMsg ? (
          <div className="nx-adm-empty" style={{ color: '#fecaca' }}>{errorMsg}</div>
        ) : loading ? (
          <div className="nx-adm-empty">در حال دریافت کاتالوگ محصولات…</div>
        ) : filteredProducts.length === 0 ? (
          <div className="nx-adm-empty">
            {products.length === 0
              ? `هنوز محصولی در دسته «${activeCatMeta.labelFa}» ثبت نشده است.`
              : 'محصولی مطابق فیلتر انتخاب‌شده یافت نشد.'}
          </div>
        ) : (
          <div className="nx-adm-prod-list">
            {filteredProducts.map((p) => (
              <article key={p.id} className={`nx-adm-prod-card ${p.is_active ? '' : 'is-inactive'}`}>
                <div className="nx-adm-prod-thumb">
                  <img src={p.image_url} alt={p.name} />
                </div>
                <div className="nx-adm-prod-meta">
                  <b>{p.name}</b>
                  <span className="nx-adm-prod-price">
                    قیمت پایه: <bdi dir="ltr">{fmtUsd(p.purchase_price)}</bdi>
                  </span>
                  {p.has_history && (
                    <small className="nx-adm-prod-hist-tag">دارای سابقه خرید/موجودی</small>
                  )}
                </div>
                <div className="nx-adm-prod-side">
                  <button
                    type="button"
                    className={`nx-adm-status-pill ${p.is_active ? 'is-on' : 'is-off'}`}
                    onClick={() => handleQuickToggle(p)}
                    title="تغییر سریع وضعیت فعال/غیرفعال"
                  >
                    <i />
                    {p.is_active ? 'فعال' : 'غیرفعال'}
                  </button>
                  <div className="nx-adm-prod-actions">
                    <button type="button" className="nx-adm-mini-act" onClick={() => openEditModal(p)}>
                      ویرایش
                    </button>
                    <button type="button" className="nx-adm-mini-act is-del" onClick={() => setDeleteTarget(p)}>
                      حذف
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        <button type="button" className="nx-adm-prod-add-bar" onClick={openCreateModal}>
          + افزودن محصول جدید
        </button>
      </section>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="nx-adm-sub-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) setModalOpen(false); }}>
          <form className="nx-adm-sub-modal" onSubmit={handleSaveProduct} dir="rtl">
            <header className="nx-adm-sub-head">
              <h3>{editing ? 'ویرایش محصول' : 'افزودن محصول جدید'}</h3>
              <button type="button" onClick={() => setModalOpen(false)} disabled={saving}>×</button>
            </header>

            <div className="nx-adm-form-grid">
              {formCategory === 'car_dealer' ? (
                <>
                  <label><span>برند خودرو</span><input type="text" maxLength={40} value={formBrand} onChange={(e) => setFormBrand(e.target.value)} placeholder="مثلاً: Mercedes-Benz" required /></label>
                  <label><span>مدل خودرو</span><input type="text" maxLength={40} value={formModel} onChange={(e) => setFormModel(e.target.value)} placeholder="مثلاً: G 63 Mansory" required /></label>
                </>
              ) : (
                <label><span>نام محصول</span><input type="text" maxLength={80} value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="مثلاً: Apple iPhone 16 Pro" required /></label>
              )}

              <label>
                <span>دسته‌بندی</span>
                <select
                  value={formCategory}
                  disabled={Boolean(editing)}
                  onChange={(e) => setFormCategory(e.target.value)}
                >
                  {PRODUCT_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>{c.labelFa}</option>
                  ))}
                </select>
              </label>

              <label>
                <span>قیمت خرید اولیه (USD)</span>
                <input
                  type="number"
                  min="1"
                  dir="ltr"
                  value={formPrice}
                  onChange={(e) => setFormPrice(e.target.value)}
                  placeholder="1200"
                  required
                />
              </label>

              <label className="nx-adm-toggle-line">
                <input
                  type="checkbox"
                  checked={formActive}
                  onChange={(e) => setFormActive(e.target.checked)}
                />
                <span>وضعیت: {formActive ? 'فعال (قابل خرید برای کسب‌وکارها)' : 'غیرفعال (مخفی از خرید جدید)'}</span>
              </label>

              <div className="nx-adm-upload-box">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileSelect}
                  hidden
                />
                <div className="nx-adm-upload-preview">
                  {formImageUrl ? <img src={formImageUrl} alt="Preview" /> : <span>تصویر محصول</span>}
                </div>
                <div className="nx-adm-upload-controls">
                  <button
                    type="button"
                    className="nx-adm-btn"
                    disabled={uploading}
                    onClick={() => fileRef.current?.click()}
                  >
                    {uploading ? 'در حال آپلود در Storage…' : 'آپلود تصویر محصول'}
                  </button>
                  <small>فرمت مجاز: JPG, PNG, WebP (حداکثر ۳ مگابایت) — ذخیره در Supabase Storage</small>
                </div>
              </div>
            </div>

            {editing && (
              <p className="nx-adm-form-hint">
                ویرایش قیمت یا نام محصول، سوابق خرید گذشته و قیمت خرید موجودی‌های فعلی بازیکنان را تغییر نمی‌دهد.
              </p>
            )}
            {formErr && <div className="nx-adm-notice is-err">{formErr}</div>}

            <footer className="nx-adm-sub-foot">
              <button type="submit" className="nx-adm-btn is-primary" disabled={saving || uploading}>
                {saving ? 'در حال ذخیره…' : editing ? 'ذخیره تغییرات' : 'ثبت محصول'}
              </button>
              <button type="button" className="nx-adm-btn" disabled={saving} onClick={() => setModalOpen(false)}>
                انصراف
              </button>
            </footer>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="nx-adm-sub-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget && !deleting) setDeleteTarget(null); }}>
          <div className="nx-adm-sub-modal" dir="rtl">
            <header className="nx-adm-sub-head">
              <h3>تأیید حذف محصول</h3>
              <button type="button" onClick={() => setDeleteTarget(null)} disabled={deleting}>×</button>
            </header>
            <p className="nx-adm-form-hint" style={{ fontSize: 10 }}>
              آیا از حذف محصول «{deleteTarget.name}» اطمینان دارید؟
              {deleteTarget.has_history
                ? ' چون این محصول دارای سابقه خرید یا موجودی در فروشگاه‌ها است، به‌صورت امن غیرفعال/آرشیو می‌شود و سوابق تاریخی حفظ می‌گردند.'
                : ' این محصول بدون سابقه خرید است و از کاتالوگ حذف می‌شود.'}
            </p>
            <footer className="nx-adm-sub-foot">
              <button type="button" className="nx-adm-btn is-danger" disabled={deleting} onClick={handleConfirmDelete}>
                {deleting ? 'در حال انجام…' : deleteTarget.has_history ? 'آرشیو امن محصول' : 'حذف محصول'}
              </button>
              <button type="button" className="nx-adm-btn" disabled={deleting} onClick={() => setDeleteTarget(null)}>
                انصراف
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
