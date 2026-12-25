import { useCallback, useEffect, useState } from 'react';
import {
  clearAllNotifications,
  deleteNotification,
  formatRelativeFa,
  loadNotifications,
  markNotificationsRead,
} from '../../services/mobileData.js';
import { respondFamilyInvite } from '../../services/familyData.js';

const CAT_ICON = {
  bank: '🏦',
  family: '👥',
  job: '💼',
  legal: '🛡️',
  market: '🏷️',
  system: '🎁',
};

export default function NotificationsApp({ userId, fa = true, onBackHome, onUnreadChange, onRefreshGame }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [notice, setNotice] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    const res = await loadNotifications(userId, fa);
    setLoading(false);
    if (!res.ok) {
      setNotice({ type: 'warn', text: res.error });
      return;
    }
    setItems(res.data);
    onUnreadChange?.(res.data.filter((n) => !n.is_read).length);
  }, [userId, fa, onUnreadChange]);

  useEffect(() => { refresh(); }, [refresh]);

  async function handleMarkAllRead() {
    setBusyId('all-read');
    const res = await markNotificationsRead(null, fa);
    setBusyId('');
    if (!res.ok) { setNotice({ type: 'err', text: res.error }); return; }
    setItems((prev) => prev.map((x) => ({ ...x, is_read: true })));
    onUnreadChange?.(0);
  }

  async function handleClearAll() {
    setBusyId('all-del');
    const res = await clearAllNotifications(fa);
    setBusyId('');
    if (!res.ok) { setNotice({ type: 'err', text: res.error }); return; }
    setItems([]);
    onUnreadChange?.(0);
  }

  async function handleDeleteOne(id) {
    setBusyId(id);
    const res = await deleteNotification(id, fa);
    setBusyId('');
    if (!res.ok) { setNotice({ type: 'err', text: res.error }); return; }
    const next = items.filter((x) => x.id !== id);
    setItems(next);
    onUnreadChange?.(next.filter((x) => !x.is_read).length);
  }

  async function handleInviteAction(notif, accept) {
    if (!notif.action_ref_id) return;
    setBusyId(notif.id);
    setNotice(null);
    const res = await respondFamilyInvite(notif.action_ref_id, accept, fa);
    setBusyId('');
    if (!res.ok) { setNotice({ type: 'err', text: res.error }); return; }
    setNotice({ type: 'ok', text: accept ? (fa ? 'عضویت در فمیلی با موفقیت انجام شد.' : 'Joined family.') : (fa ? 'دعوت رد شد.' : 'Invite declined.') });
    await deleteNotification(notif.id, fa);
    await refresh();
    onRefreshGame?.();
  }

  const unreadCount = items.filter((x) => !x.is_read).length;

  return (
    <>
      <header className="nxm-app-head">
        <button type="button" className="nxm-back-btn" onClick={onBackHome}>
          ‹ {fa ? 'خانه' : 'Home'}
        </button>
        <h2>{fa ? 'اعلان‌ها' : 'Notifications'}</h2>
        <span className="nxm-app-head-icon" aria-hidden="true">
          🔔
          {unreadCount > 0 && <span className="mf-mobile-hud-badge" style={{ top: -4, left: -4 }}>{unreadCount}</span>}
        </span>
      </header>
      <div className="nxm-app-body">
        <div className="nxm-notif-actions-bar">
          <button type="button" className="nxm-btn is-sm is-red" disabled={!items.length || busyId === 'all-del'} onClick={handleClearAll}>
            🗑 {fa ? 'حذف همه' : 'Clear All'}
          </button>
          <button type="button" className="nxm-btn is-sm is-ghost" disabled={!unreadCount || busyId === 'all-read'} onClick={handleMarkAllRead}>
            ✓ {fa ? 'خوانده شدن همه' : 'Mark All Read'}
          </button>
        </div>

        {notice && <div className={`nxm-notice is-${notice.type}`}>{notice.text}</div>}

        {loading ? (
          <div className="nxm-empty">{fa ? 'در حال دریافت اعلان‌ها…' : 'Loading notifications…'}</div>
        ) : items.length === 0 ? (
          <div className="nxm-empty">{fa ? 'هیچ اعلانی برای نمایش وجود ندارد.' : 'No notifications.'}</div>
        ) : (
          items.map((n) => (
            <article key={n.id} className={`nxm-notif-card ${n.is_read ? '' : 'is-unread'}`}>
              <div className="nxm-notif-ico" aria-hidden="true">{CAT_ICON[n.category] || '🔔'}</div>
              <div className="nxm-notif-content">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <b>{n.title}</b>
                  <button
                    type="button"
                    style={{ border: 0, background: 'transparent', color: '#94a3b8', cursor: 'pointer', fontSize: 14, padding: 0, lineHeight: 1 }}
                    disabled={busyId === n.id}
                    onClick={() => handleDeleteOne(n.id)}
                    aria-label={fa ? 'حذف' : 'Delete'}
                  >
                    ×
                  </button>
                </div>
                <p>{n.body}</p>
                <small>{formatRelativeFa(n.created_at, fa)}</small>
                {n.action_type === 'family_invite' && n.action_ref_id && (
                  <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                    <button type="button" className="nxm-btn is-sm" style={{ flex: 1 }} disabled={busyId === n.id} onClick={() => handleInviteAction(n, true)}>
                      {fa ? 'قبول' : 'Accept'}
                    </button>
                    <button type="button" className="nxm-btn is-sm is-ghost" style={{ flex: 1 }} disabled={busyId === n.id} onClick={() => handleInviteAction(n, false)}>
                      {fa ? 'رد' : 'Decline'}
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))
        )}
      </div>
    </>
  );
}
