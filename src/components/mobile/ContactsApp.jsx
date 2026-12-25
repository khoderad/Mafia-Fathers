import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../../supabaseClient';
import {
  contactAction,
  formatRelativeFa,
  loadContacts,
  loadDirectMessages,
  markDmRead,
  sendDirectMessage,
} from '../../services/mobileData.js';

export default function ContactsApp({ userId, fa = true, onBackHome, onOpenProfile, initialPeer = null }) {
  const [search, setSearch] = useState('');
  const [summary, setSummary] = useState({ total_count: 0, online_count: 0, contacts: [] });
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  const [expandedId, setExpandedId] = useState('');
  const [activePeer, setActivePeer] = useState(initialPeer);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);

  const refreshContacts = useCallback(async (q = search) => {
    setLoading(true);
    const res = await loadContacts(q, fa);
    setLoading(false);
    if (!res.ok) {
      setNotice({ type: 'warn', text: res.error });
      return;
    }
    setNotice(null);
    setSummary(res.data);
  }, [search, fa]);

  useEffect(() => {
    if (activePeer) return;
    refreshContacts(search);
  }, [activePeer, search, refreshContacts]);

  const loadThread = useCallback(async (peer) => {
    if (!peer?.user_id || !userId) return;
    const res = await loadDirectMessages(userId, peer.user_id, fa);
    if (res.ok) setMessages(res.data);
    await markDmRead(peer.user_id);
  }, [userId, fa]);

  useEffect(() => {
    if (!activePeer?.user_id || !userId || !supabase) return undefined;
    loadThread(activePeer);
    const channel = supabase
      .channel(`nxm-dm-${userId}-${activePeer.user_id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'direct_messages' }, (payload) => {
        const row = payload.new;
        if (!row) return;
        const relevant =
          (row.sender_id === userId && row.recipient_id === activePeer.user_id) ||
          (row.sender_id === activePeer.user_id && row.recipient_id === userId);
        if (!relevant) return;
        setMessages((prev) => (prev.some((m) => m.id === row.id) ? prev : [...prev, row]));
        if (row.recipient_id === userId) markDmRead(activePeer.user_id);
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [activePeer, userId, loadThread]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  async function handleSendDm(e) {
    e.preventDefault();
    if (!draft.trim() || !activePeer?.user_id || busy) return;
    setBusy(true);
    setNotice(null);
    const res = await sendDirectMessage(activePeer.user_id, draft, fa);
    setBusy(false);
    if (!res.ok) {
      setNotice({ type: 'err', text: res.error });
      return;
    }
    setDraft('');
    if (res.data) {
      setMessages((prev) => (prev.some((m) => m.id === res.data.id) ? prev : [...prev, res.data]));
    }
  }

  async function handleContactOp(contact, action) {
    setBusy(true);
    setNotice(null);
    const res = await contactAction(contact.user_id, action, fa);
    setBusy(false);
    if (!res.ok) {
      setNotice({ type: 'err', text: res.error });
      return;
    }
    setNotice({
      type: 'ok',
      text: action === 'remove'
        ? (fa ? 'مخاطب از لیست حذف شد.' : 'Removed.')
        : action === 'block'
          ? (fa ? 'کاربر مسدود شد.' : 'Blocked.')
          : (fa ? 'رفع مسدودیت انجام شد.' : 'Unblocked.'),
    });
    setExpandedId('');
    await refreshContacts(search);
  }

  // ---------- Active Private Chat Thread ----------
  if (activePeer) {
    return (
      <>
        <header className="nxm-app-head">
          <button type="button" className="nxm-back-btn" onClick={() => { setActivePeer(null); setNotice(null); }}>
            ‹ {fa ? 'مخاطبین' : 'Contacts'}
          </button>
          <h2>{activePeer.display_name || activePeer.username}</h2>
          <button type="button" className="nxm-app-head-icon" onClick={() => onOpenProfile?.(activePeer.user_id)} title={fa ? 'مشاهده پروفایل' : 'Profile'}>
            👤
          </button>
        </header>
        <div className="nxm-app-body" style={{ display: 'flex', flexDirection: 'column' }}>
          {notice && <div className={`nxm-notice is-${notice.type}`}>{notice.text}</div>}
          <div className="nxm-dm-messages">
            {messages.length === 0 ? (
              <div className="nxm-empty">{fa ? 'هنوز پیامی ردوبدل نشده است. اولین پیام را ارسال کنید.' : 'No messages yet.'}</div>
            ) : (
              messages.map((m) => {
                const mine = m.sender_id === userId;
                return (
                  <div key={m.id} className={`nxm-dm-bubble ${mine ? 'is-mine' : ''}`}>
                    <div>{m.body}</div>
                    <small>
                      {new Date(m.created_at).toLocaleTimeString(fa ? 'fa-IR' : undefined, { hour: '2-digit', minute: '2-digit' })}
                      {mine ? (m.is_read ? ' ✓✓' : ' ✓') : ''}
                    </small>
                  </div>
                );
              })
            )}
            <div ref={endRef} />
          </div>
          <form className="nxm-dm-compose" onSubmit={handleSendDm}>
            <input
              className="nxm-input"
              placeholder={fa ? 'پیام خود را بنویسید…' : 'Type a message…'}
              value={draft}
              maxLength={1000}
              onChange={(e) => setDraft(e.target.value)}
            />
            <button type="submit" className="nxm-btn" disabled={busy || !draft.trim()}>
              {busy ? '…' : (fa ? 'ارسال' : 'Send')}
            </button>
          </form>
        </div>
      </>
    );
  }

  // ---------- Contacts List ----------
  return (
    <>
      <header className="nxm-app-head">
        <button type="button" className="nxm-back-btn" onClick={onBackHome}>
          ‹ {fa ? 'خانه' : 'Home'}
        </button>
        <h2>{fa ? 'مخاطبین' : 'Contacts'}</h2>
        <span className="nxm-app-head-icon" aria-hidden="true">👥</span>
      </header>
      <div className="nxm-app-body">
        <input
          type="search"
          className="nxm-input"
          placeholder={fa ? '🔍 جستجوی مخاطبین…' : 'Search contacts…'}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div style={{ fontSize: 10, color: '#94a3b8', textAlign: 'center', fontWeight: 700 }}>
          {fa
            ? `دوستان من (${Number(summary.total_count || 0).toLocaleString('fa-IR')} مخاطب | ${Number(summary.online_count || 0).toLocaleString('fa-IR')} آنلاین)`
            : `My Friends (${summary.total_count} total | ${summary.online_count} online)`}
        </div>
        {notice && <div className={`nxm-notice is-${notice.type}`}>{notice.text}</div>}

        {loading ? (
          <div className="nxm-empty">{fa ? 'در حال دریافت لیست مخاطبین…' : 'Loading contacts…'}</div>
        ) : !summary.contacts?.length ? (
          <div className="nxm-empty">
            {fa
              ? 'هنوز مخاطبی در لیست دوستان شما ثبت نشده است. از پروفایل بازیکنان روی «افزودن به دوستان» بزنید.'
              : 'No contacts yet. Add friends from player profiles.'}
          </div>
        ) : (
          summary.contacts.map((c) => {
            const expanded = expandedId === c.user_id;
            return (
              <article key={c.user_id} className={`nxm-contact-card ${expanded ? 'is-expanded' : ''}`}>
                <button
                  type="button"
                  className="nxm-contact-row"
                  onClick={() => setExpandedId(expanded ? '' : c.user_id)}
                >
                  <div className="nxm-avatar-wrap">
                    {c.avatar_url ? <img src={c.avatar_url} alt={c.username} /> : <span className="nxm-avatar-fallback">👤</span>}
                    <span className={`nxm-presence-dot ${c.is_online ? 'is-on' : ''}`} />
                  </div>
                  <div className="nxm-contact-meta">
                    <b>
                      {c.display_name} <span style={{ color: '#7dd3fc', fontSize: 9.5 }}>({c.username})</span>
                    </b>
                    <small>
                      {c.is_online
                        ? (fa ? `آنلاین • سطح ${Number(c.level || 1).toLocaleString('fa-IR')}` : `Online • LVL ${c.level}`)
                        : (fa ? `آفلاین • ${formatRelativeFa(c.last_seen_at, true)} • سطح ${Number(c.level || 1).toLocaleString('fa-IR')}` : `Offline • LVL ${c.level}`)}
                    </small>
                    {c.last_message && (
                      <small style={{ color: '#cbd5e1', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        💬 {c.last_message}
                      </small>
                    )}
                  </div>
                  {c.unread_count > 0 && <span className="nxm-status-notif-dot">{c.unread_count}</span>}
                  <span style={{ color: '#7dd3fc', fontSize: 12 }}>{expanded ? '⌃' : '⌄'}</span>
                </button>
                {expanded && (
                  <div className="nxm-contact-actions">
                    <button type="button" className="nxm-btn is-sm" onClick={() => setActivePeer(c)}>
                      💬 {fa ? 'پیام شخصی' : 'Message'}
                    </button>
                    <button type="button" className="nxm-btn is-sm is-ghost" onClick={() => onOpenProfile?.(c.user_id)}>
                      👤 {fa ? 'پروفایل' : 'Profile'}
                    </button>
                    <button
                      type="button"
                      className="nxm-btn is-sm is-ghost"
                      disabled={busy}
                      onClick={() => handleContactOp(c, c.is_blocked ? 'unblock' : 'block')}
                    >
                      {c.is_blocked ? (fa ? 'رفع مسدودیت' : 'Unblock') : (fa ? 'مسدود' : 'Block')}
                    </button>
                    <button
                      type="button"
                      className="nxm-btn is-sm is-red"
                      disabled={busy}
                      onClick={() => handleContactOp(c, 'remove')}
                    >
                      {fa ? 'حذف' : 'Remove'}
                    </button>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </>
  );
}
