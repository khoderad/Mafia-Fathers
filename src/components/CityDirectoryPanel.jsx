import { useEffect, useMemo, useState } from 'react';
import {
  DIRECTORY_CATEGORIES,
  ENTERTAINMENT_SUBCATEGORIES,
  SERVICES_SUBCATEGORIES,
  SHOP_SUBCATEGORIES,
  buildCityDirectory,
} from '../services/cityDirectoryData.js';
import { formatMoney } from '../services/playerData.js';

export default function CityDirectoryPanel({
  open,
  buildingsCatalog = [],
  activeStores = [],
  activeTaxis = [],
  activeUnits = [],
  fa = true,
  onClose,
  onSelectBuilding,
}) {
  const [selectedCategory, setSelectedCategory] = useState(null); // null | category key
  const [selectedSub, setSelectedSub] = useState(null); // null | subcategory key
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    setSelectedCategory(null);
    setSelectedSub(null);
    setQuery('');
  }, [open]);

  const directory = useMemo(
    () => buildCityDirectory({ buildingsCatalog, activeStores, activeTaxis, activeUnits }),
    [buildingsCatalog, activeStores, activeTaxis, activeUnits]
  );

  // Global cross-category search across ALL real buildings on the map
  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return directory.allItems.filter((item) =>
      `${item.name} ${item.address} ${item.street} ${item.region} ${item.blockLabel} ${item.type}`
        .toLowerCase()
        .includes(q)
    );
  }, [query, directory]);

  if (!open) return null;

  const isSearching = query.trim().length > 0;
  const activeCatMeta = DIRECTORY_CATEGORIES.find((c) => c.key === selectedCategory) || null;

  const subCatalog = selectedCategory === 'shops'
    ? SHOP_SUBCATEGORIES
    : selectedCategory === 'entertainment'
      ? ENTERTAINMENT_SUBCATEGORIES
      : selectedCategory === 'services'
        ? SERVICES_SUBCATEGORIES
        : null;

  const activeSubMeta = subCatalog?.find((s) => s.key === selectedSub) || null;

  const currentBuildings = (() => {
    if (!selectedCategory) return [];
    if (subCatalog) {
      if (!selectedSub) return [];
      return directory.categories[selectedCategory]?.[selectedSub] || [];
    }
    return directory.categories[selectedCategory] || [];
  })();

  function handleBack() {
    // Navigating back NEVER moves the camera or selects any building!
    if (isSearching) {
      setQuery('');
      return;
    }
    if (selectedSub) {
      setSelectedSub(null);
      return;
    }
    if (selectedCategory) {
      setSelectedCategory(null);
      return;
    }
    onClose();
  }

  function handlePickBuilding(item) {
    if (!item?.hasCoords) return;
    // Stage 3 ONLY: close directory, glide camera to exact building, select & open native panel
    onClose();
    if (onSelectBuilding) onSelectBuilding(item);
  }

  return (
    <div
      className="nx-dir-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section className="nx-dir-panel" role="dialog" aria-modal="true" aria-label={fa ? 'راهنمای شهر' : 'City Directory'}>
        <header className="nx-dir-head">
          <div className="nx-dir-title-wrap">
            <span className="nx-dir-title-icon" aria-hidden="true">🗺️</span>
            <div>
              <h2>{fa ? 'راهنمای شهر | CITY DIRECTORY' : 'CITY DIRECTORY'}</h2>
              <small>
                {fa
                  ? 'انتخاب سریع ساختمان و انتقال مستقیم دوربین به موقعیت واقعی'
                  : 'Quick building finder & smooth Three.js camera navigation'}
              </small>
            </div>
          </div>

          <div className="nx-dir-head-actions">
            {(selectedCategory || isSearching) && (
              <button type="button" className="nx-dir-icon-btn" onClick={handleBack} aria-label={fa ? 'بازگشت' : 'Back'}>
                <span>↶</span>
                <span>{fa ? 'بازگشت' : 'Back'}</span>
              </button>
            )}
            <button type="button" className="nx-dir-icon-btn" onClick={onClose} aria-label={fa ? 'بستن' : 'Close'}>
              ×
            </button>
          </div>
        </header>

        <div className="nx-dir-toolbar">
          <div className="nx-dir-search-wrap">
            <span className="nx-dir-search-icon" aria-hidden="true">🔍</span>
            <input
              type="search"
              className="nx-dir-search"
              placeholder={fa ? 'جستجوی نام ساختمان، خیابان، منطقه یا بلوک…' : 'Search building, street, region, block…'}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          {!isSearching && (
            <nav className="nx-dir-breadcrumb" aria-label={fa ? 'مسیر دسته‌بندی' : 'Breadcrumb'}>
              <button
                type="button"
                className="nx-dir-crumb-btn"
                onClick={() => { setSelectedCategory(null); setSelectedSub(null); }}
              >
                {fa ? 'دسته‌بندی‌ها' : 'Categories'}
              </button>
              {activeCatMeta && (
                <>
                  <span>/</span>
                  {activeSubMeta ? (
                    <button
                      type="button"
                      className="nx-dir-crumb-btn"
                      onClick={() => setSelectedSub(null)}
                    >
                      {activeCatMeta.titleFa}
                    </button>
                  ) : (
                    <span className="nx-dir-crumb-current">{activeCatMeta.titleFa}</span>
                  )}
                </>
              )}
              {activeSubMeta && (
                <>
                  <span>/</span>
                  <span className="nx-dir-crumb-current">{activeSubMeta.titleFa}</span>
                </>
              )}
            </nav>
          )}
        </div>

        <div className="nx-dir-body">
          {/* GLOBAL SEARCH RESULTS */}
          {isSearching ? (
            searchResults.length === 0 ? (
              <div className="nx-dir-empty">
                {fa ? 'ساختمانی با این نام یا آدرس در نقشه شهر پیدا نشد.' : 'No matching buildings found.'}
              </div>
            ) : (
              <div className="nx-dir-list">
                {searchResults.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="nx-dir-item"
                    disabled={!item.hasCoords}
                    onClick={() => handlePickBuilding(item)}
                  >
                    <span className="nx-dir-item-media">
                      {item.image ? <img src={item.image} alt="" /> : item.icon}
                    </span>
                    <span className="nx-dir-item-copy">
                      <span className="nx-dir-item-name">{item.name}</span>
                      <span className="nx-dir-item-meta">
                        <strong>{item.region}</strong>
                        <span>·</span>
                        <span>{item.blockLabel}</span>
                        <span>·</span>
                        <span><bdi dir="ltr">{item.street}</bdi></span>
                      </span>
                    </span>
                    <span className="nx-dir-item-end">
                      <span className={`nx-dir-badge is-${item.status}`}>{item.statusLabelFa}</span>
                      <span className="nx-dir-go-hint">{fa ? 'انتقال ⟵' : 'Go →'}</span>
                    </span>
                  </button>
                ))}
              </div>
            )
          ) : !selectedCategory ? (
            /* STAGE 1: 7 MAIN CATEGORIES (NO camera movement) */
            <div className="nx-dir-cat-grid">
              {DIRECTORY_CATEGORIES.map((cat) => (
                <button
                  key={cat.key}
                  type="button"
                  className="nx-dir-cat-card"
                  onClick={() => { setSelectedCategory(cat.key); setSelectedSub(null); }}
                >
                  <div className="nx-dir-cat-top">
                    <span className="nx-dir-cat-emoji" aria-hidden="true">{cat.icon}</span>
                    <span className="nx-dir-count-pill">
                      {formatMoney(directory.counts[cat.key] || 0, fa)}
                    </span>
                  </div>
                  <span className="nx-dir-cat-title">{fa ? cat.titleFa : cat.titleEn}</span>
                  <span className="nx-dir-cat-desc">{cat.descFa}</span>
                </button>
              ))}
            </div>
          ) : subCatalog && !selectedSub ? (
            /* STAGE 2A: SUBCATEGORIES (Shops / Entertainment / Services — NO camera movement) */
            <div className="nx-dir-sub-grid">
              {subCatalog.map((sub) => {
                const subItems = directory.categories[selectedCategory]?.[sub.key] || [];
                const hasActiveShopFlag = selectedCategory === 'shops'
                  ? directory.shopSubActive[sub.key]
                  : selectedCategory === 'services' && sub.key === 'car_dealer'
                    ? (activeStores || []).some((s) => s.status === 'active' && s.store_type === 'car_dealer')
                    : subItems.length > 0;
                const badgeClass = subItems.length === 0
                  ? 'is-unavailable'
                  : hasActiveShopFlag
                    ? 'is-active'
                    : 'is-inactive';
                const badgeText = subItems.length === 0
                  ? (fa ? 'ثبت نشده' : 'None')
                  : hasActiveShopFlag
                    ? (fa ? 'فعال' : 'Active')
                    : (fa ? 'غیرفعال' : 'Inactive');

                return (
                  <button
                    key={sub.key}
                    type="button"
                    className="nx-dir-sub-card"
                    onClick={() => setSelectedSub(sub.key)}
                  >
                    <span className="nx-dir-sub-left">
                      <span style={{ fontSize: 20 }} aria-hidden="true">{sub.icon}</span>
                      <span className="nx-dir-sub-title">{sub.titleFa}</span>
                    </span>
                    <span className="nx-dir-sub-meta">
                      <span className="nx-dir-count-pill">{formatMoney(subItems.length, fa)}</span>
                      <span className={`nx-dir-badge ${badgeClass}`}>{badgeText}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          ) : currentBuildings.length === 0 ? (
            <div className="nx-dir-empty">
              {fa
                ? 'در حال حاضر هیچ ساختمانی از این دسته در نقشه ثبت نشده است.'
                : 'No buildings of this type exist on the map yet.'}
            </div>
          ) : (
            /* STAGE 2B: REAL BUILDINGS LIST (clicking an item triggers Stage 3!) */
            <div className="nx-dir-list">
              {currentBuildings.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="nx-dir-item"
                  disabled={!item.hasCoords}
                  onClick={() => handlePickBuilding(item)}
                >
                  <span className="nx-dir-item-media">
                    {item.image ? <img src={item.image} alt="" /> : item.icon}
                  </span>
                  <span className="nx-dir-item-copy">
                    <span className="nx-dir-item-name">{item.name}</span>
                    <span className="nx-dir-item-meta">
                      <strong>{item.region}</strong>
                      <span>·</span>
                      <span>{item.blockLabel}</span>
                      <span>·</span>
                      <span><bdi dir="ltr">{item.street}</bdi></span>
                    </span>
                  </span>
                  <span className="nx-dir-item-end">
                    <span className={`nx-dir-badge is-${item.status}`}>{item.statusLabelFa}</span>
                    <span className="nx-dir-go-hint">{fa ? 'رفتن به ساختمان ⟵' : 'Focus →'}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
