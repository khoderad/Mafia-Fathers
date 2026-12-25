import { useCallback, useEffect, useState } from 'react';
import { formatMoney } from '../services/playerData.js';
import { listWealthLeaderboard } from '../services/socialHubData.js';

function rankBadge(rank) {
  if (rank === 1) return '🥇';
  if (rank === 2) return '🥈';
  if (rank === 3) return '🥉';
  return `#${rank}`;
}

export default function WealthLeaderboardModal({ open, fa = true, onClose, onOpenPlayerProfile }) {
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');

  const fetchRows = useCallback(async (q = appliedSearch) => {
    setLoading(true);
    setNotice('');
    const res = await listWealthLeaderboard({ search: q, limit: 50 }, fa);
    setLoading(false);
    if (!res.ok) {
      setRows([]);
      setNotice(res.error);
      return;
    }
    setRows(res.data);
  }, [appliedSearch, fa]);

  useEffect(() => {
    if (!open) return;
    fetchRows(appliedSearch);
  }, [open, appliedSearch, fetchRows]);

  if (!open) return null;

  function handleViewProfile(row) {
    if (!row?.user_id) return;
    onOpenPlayerProfile?.(row.user_id);
  }

  return (
    <div className="nx-hub-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="nx-hub-panel" role="dialog" aria-modal="true" aria-label={fa ? 'ثروتمندان' : 'Wealth Leaderboard'}>
        <header className="nx-hub-head">
          <div className="nx-hub-title-wrap">
            <span className="nx-hub-icon" aria-hidden="true">👑</span>
            <div>
              <h2>{fa ? 'ثروتمندان نکسورا سیتی' : 'RICHEST PLAYERS'}</h2>
              <small>{fa ? 'رتبه‌بندی جهانی بر اساس ارزش واقعی تمام دارایی‌ها' : 'Global wealth ranking across verified assets'}</small>
            </div>
          </div>
          <button type="button" className="nx-hub-close" onClick={onClose} aria-label={fa ? 'بازگشت به چت' : 'Close'}>×</button>
        </header>

        <div className="nx-hub-toolbar">
          <form
            className="nx-hub-search-form"
            onSubmit={(e) => { e.preventDefault(); setAppliedSearch(searchInput.trim()); }}
          >
            <input
              type="search"
              className="nx-hub-input"
              placeholder={fa ? 'جست‌وجو بر اساس نام کاربری (رتبه جهانی حفظ می‌شود)…' : 'Search by username…'}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <button type="submit" className="nx-hub-btn">{fa ? 'جست‌وجو' : 'Search'}</button>
          </form>
          <span className="nx-hub-rule-chip">
            🔒 {fa ? 'بدون احتساب محتویات گاوصندوق' : 'Safe contents excluded'}
          </span>
        </div>

        {notice && <div className="nx-hub-notice is-warn">{notice}</div>}

        <div className="nx-hub-list">
          {loading ? (
            <div className="nx-hub-empty">{fa ? 'در حال محاسبه رتبه‌بندی ثروتمندان…' : 'Loading leaderboard…'}</div>
          ) : rows.length === 0 ? (
            <div className="nx-hub-empty">{fa ? 'بازیکنی یافت نشد.' : 'No players found.'}</div>
          ) : (
            rows.map((row) => (
              <article
                key={row.user_id}
                className={`nx-hub-row ${row.rank === 1 ? 'is-rank-1' : row.rank === 2 ? 'is-rank-2' : row.rank === 3 ? 'is-rank-3' : ''}`}
              >
                <div className="nx-hub-rank">{rankBadge(row.rank)}</div>
                <div className="nx-hub-avatar">
                  {row.avatar_url ? <img src={row.avatar_url} alt={row.username} /> : '👤'}
                </div>
                <div className="nx-hub-main">
                  <div className="nx-hub-name-line">
                    <span className="nx-hub-name">{row.username}</span>
                    {row.rank <= 3 && (
                      <span className="nx-hub-tag" style={{
                        border: `1px solid ${row.rank === 1 ? '#fbbf24' : row.rank === 2 ? '#e2e8f0' : '#f59e0b'}`,
                        color: row.rank === 1 ? '#fde68a' : row.rank === 2 ? '#f1f5f9' : '#fed7aa',
                      }}>
                        {row.rank === 1 ? (fa ? 'طلایی' : 'GOLD') : row.rank === 2 ? (fa ? 'نقره‌ای' : 'SILVER') : (fa ? 'برنزی' : 'BRONZE')}
                      </span>
                    )}
                  </div>
                  <div className="nx-hub-meta">
                    <span>{fa ? 'املاک:' : 'Properties:'} <strong>{formatMoney(row.properties_count || 0, fa)}</strong></span>
                    <span>{fa ? 'خودروها:' : 'Vehicles:'} <strong>{formatMoney(row.vehicles_count || 0, fa)}</strong></span>
                    <span>{fa ? 'کسب‌وکارها:' : 'Businesses:'} <strong>{formatMoney(row.businesses_count || 0, fa)}</strong></span>
                  </div>
                </div>
                <div className="nx-hub-end">
                  <span className="nx-hub-worth"><bdi dir="ltr">${formatMoney(row.net_worth || 0, false)}</bdi></span>
                  <button
                    type="button"
                    className="nx-hub-btn"
                    onClick={() => handleViewProfile(row)}
                  >
                    {fa ? 'مشاهده پروفایل' : 'View Profile'}
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
