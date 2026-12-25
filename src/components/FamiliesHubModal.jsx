import { useCallback, useEffect, useState } from 'react';
import { formatMoney } from '../services/playerData.js';
import {
  cancelFamilyJoinRequest,
  formatCooldownRemaining,
  listFamiliesDirectory,
  requestJoinFamily,
} from '../services/socialHubData.js';

export default function FamiliesHubModal({ open, fa = true, onClose, onFamilyUpdated, onOpenPlayerProfile }) {
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [illegalOnly, setIllegalOnly] = useState(false);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [notice, setNotice] = useState(null);

  const fetchRows = useCallback(async (q = appliedSearch, ill = illegalOnly) => {
    setLoading(true);
    setNotice((prev) => (prev?.type === 'warn' ? null : prev));
    const res = await listFamiliesDirectory({ search: q, illegalOnly: ill }, fa);
    setLoading(false);
    if (!res.ok) {
      setRows([]);
      setNotice({ type: 'warn', text: res.error });
      return;
    }
    setRows(res.data);
  }, [appliedSearch, illegalOnly, fa]);

  useEffect(() => {
    if (!open) return;
    fetchRows(appliedSearch, illegalOnly);
  }, [open, appliedSearch, illegalOnly, fetchRows]);

  if (!open) return null;

  function handleSearchSubmit(e) {
    e.preventDefault();
    setAppliedSearch(searchInput.trim());
  }

  async function handleJoin(family) {
    setBusyId(family.id);
    setNotice(null);
    const res = await requestJoinFamily(family.id, fa);
    setBusyId('');
    if (!res.ok) {
      setNotice({ type: 'err', text: res.error });
      return;
    }
    setNotice({
      type: 'ok',
      text: fa
        ? `درخواست عضویت شما در «${family.name}» ثبت و به چت فمیلی ارسال شد.`
        : `Join request sent to ${family.name}.`,
    });
    await fetchRows(appliedSearch, illegalOnly);
    if (onFamilyUpdated) onFamilyUpdated();
  }

  async function handleCancel(family) {
    if (!family.my_request_id) return;
    setBusyId(family.id);
    setNotice(null);
    const res = await cancelFamilyJoinRequest(family.my_request_id, fa);
    setBusyId('');
    if (!res.ok) {
      setNotice({ type: 'err', text: res.error });
      return;
    }
    setNotice({
      type: 'ok',
      text: fa ? `درخواست عضویت در «${family.name}» لغو شد.` : 'Request cancelled.',
    });
    await fetchRows(appliedSearch, illegalOnly);
  }

  return (
    <div className="nx-hub-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="nx-hub-panel" role="dialog" aria-modal="true" aria-label={fa ? 'فمیلی‌ها' : 'Families'}>
        <header className="nx-hub-head">
          <div className="nx-hub-title-wrap">
            <span className="nx-hub-icon" aria-hidden="true">🛡️</span>
            <div>
              <h2>{fa ? 'فمیلی‌های نکسورا سیتی' : 'NEXORA FAMILIES'}</h2>
              <small>{fa ? 'مرتب‌شده بر اساس مجموع دارایی اعضای فعال' : 'Ranked by total real member wealth'}</small>
            </div>
          </div>
          <button type="button" className="nx-hub-close" onClick={onClose} aria-label={fa ? 'بازگشت به چت' : 'Close'}>×</button>
        </header>

        <div className="nx-hub-toolbar">
          <form className="nx-hub-search-form" onSubmit={handleSearchSubmit}>
            <input
              type="search"
              className="nx-hub-input"
              placeholder={fa ? 'نام فمیلی را جست‌وجو کنید…' : 'Search family name…'}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <button type="submit" className="nx-hub-btn">{fa ? 'جست‌وجو' : 'Search'}</button>
          </form>

          <label className="nx-hub-check">
            <input
              type="checkbox"
              checked={illegalOnly}
              onChange={(e) => setIllegalOnly(e.target.checked)}
            />
            <span>{fa ? 'فقط فمیلی‌های غیرقانونی' : 'Illegal families only'}</span>
          </label>
        </div>

        {notice && (
          <div className={`nx-hub-notice ${notice.type === 'ok' ? 'is-ok' : notice.type === 'warn' ? 'is-warn' : 'is-err'}`}>
            {notice.text}
          </div>
        )}

        <div className="nx-hub-list">
          {loading ? (
            <div className="nx-hub-empty">{fa ? 'در حال دریافت فهرست فمیلی‌ها…' : 'Loading families…'}</div>
          ) : rows.length === 0 ? (
            <div className="nx-hub-empty">
              {fa
                ? 'فمیلی فعالی مطابق با فیلتر انتخاب‌شده یافت نشد.'
                : 'No active families match your filter.'}
            </div>
          ) : (
            rows.map((fam) => {
              const cooldownText = formatCooldownRemaining(fam.cooldown_until, fa);
              const isFull = Number(fam.member_count) >= Number(fam.member_capacity);
              const isBusy = busyId === fam.id;

              return (
                <article
                  key={fam.id}
                  className={`nx-hub-row ${fam.rank === 1 ? 'is-rank-1' : fam.rank === 2 ? 'is-rank-2' : fam.rank === 3 ? 'is-rank-3' : ''}`}
                >
                  <div className="nx-hub-rank">#{fam.rank}</div>
                  <div className="nx-hub-avatar">
                    {fam.logo_url ? <img src={fam.logo_url} alt={fam.name} /> : '🏰'}
                  </div>
                  <div className="nx-hub-main">
                    <div className="nx-hub-name-line">
                      <span className="nx-hub-name">{fam.name}</span>
                      {fam.is_illegal && (
                        <span className="nx-hub-tag is-illegal">{fa ? 'غیرقانونی' : 'ILLEGAL'}</span>
                      )}
                    </div>
                    <div className="nx-hub-meta">
                      <span>
                        {fa ? 'رهبر:' : 'Leader:'}{' '}
                        {fam.leader_id && onOpenPlayerProfile ? (
                          <button
                            type="button"
                            className="nx-inline-user-link"
                            onClick={() => onOpenPlayerProfile(fam.leader_id)}
                          >
                            {fam.leader_username}
                          </button>
                        ) : (
                          <strong>{fam.leader_username}</strong>
                        )}
                      </span>
                      <span>
                        {fa ? 'اعضا:' : 'Members:'}{' '}
                        <strong>{formatMoney(fam.member_count, fa)} / {formatMoney(fam.member_capacity, fa)}</strong>
                      </span>
                      <span>{fa ? `سطح ${formatMoney(fam.family_level || 1, true)}` : `Lv ${fam.family_level || 1}`}</span>
                    </div>
                  </div>
                  <div className="nx-hub-end">
                    <span className="nx-hub-worth"><bdi dir="ltr">${formatMoney(fam.total_wealth || 0, false)}</bdi></span>
                    {fam.is_member ? (
                      <button type="button" className="nx-hub-btn is-green" disabled>
                        {fa ? 'عضو هستید' : 'Joined'}
                      </button>
                    ) : fam.my_request_id ? (
                      <button
                        type="button"
                        className="nx-hub-btn is-red"
                        disabled={isBusy}
                        onClick={() => handleCancel(fam)}
                      >
                        {isBusy ? '…' : (fa ? 'لغو درخواست' : 'Cancel Request')}
                      </button>
                    ) : cooldownText ? (
                      <button type="button" className="nx-hub-btn is-amber" disabled title={cooldownText}>
                        {fa ? `محدودیت (${cooldownText})` : `Cooldown (${cooldownText})`}
                      </button>
                    ) : fam.in_another_family ? (
                      <button type="button" className="nx-hub-btn" disabled>
                        {fa ? 'در فمیلی دیگر' : 'In Family'}
                      </button>
                    ) : isFull ? (
                      <button type="button" className="nx-hub-btn is-red" disabled>
                        {fa ? 'ظرفیت پر' : 'Full'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="nx-hub-btn"
                        disabled={isBusy}
                        onClick={() => handleJoin(fam)}
                      >
                        {isBusy ? '…' : (fa ? 'ورود' : 'Request Join')}
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
