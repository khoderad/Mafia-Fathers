import { useEffect, useRef, useState } from 'react';
import {
  FAMILY_DEFAULT_BANNER,
  FAMILY_ROLES,
  canInviteToFamily,
  canKickMember,
  createFamily,
  formatMemberPresence,
  getAllowedRoleTargets,
  getFamilyRoleMeta,
  kickFamilyMember,
  leaveFamily,
  loadFamilyPanelBundle,
  loadPublicPlayerProfile,
  respondFamilyInvite,
  sendFamilyInvite,
  setFamilyMemberRole,
  updateFamilyMotto,
  uploadFamilyHeaderBg,
} from '../services/familyData.js';
import { formatMoney } from '../services/playerData.js';

export default function FamilyPanel({ open, onClose, session, fa = true, onFamilyChanged }) {
  const [bundle, setBundle] = useState(null);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);

  // Selected member row menu & sub-modals
  const [selectedUserId, setSelectedUserId] = useState('');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteUsername, setInviteUsername] = useState('');
  const [mottoOpen, setMottoOpen] = useState(false);
  const [mottoDraft, setMottoDraft] = useState('');
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [rankTarget, setRankTarget] = useState(null);
  const [profileTarget, setProfileTarget] = useState(null);
  const [profileData, setProfileData] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  // Create family form (if player is not yet in any family)
  const [newFamName, setNewFamName] = useState('');
  const [newFamMotto, setNewFamMotto] = useState('');

  const bannerInputRef = useRef(null);

  async function refresh() {
    if (!session?.user?.id) return;
    setLoading(true);
    const res = await loadFamilyPanelBundle(fa);
    setLoading(false);
    if (!res.ok) {
      setNotice({ type: 'error', text: res.error });
      return;
    }
    setBundle(res.data);
  }

  useEffect(() => {
    if (!open) return;
    setNotice(null);
    setSelectedUserId('');
    setInviteOpen(false);
    setMottoOpen(false);
    setLeaveConfirmOpen(false);
    setRankTarget(null);
    setProfileTarget(null);
    if (session?.user?.id) refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, session?.user?.id]);

  if (!open) return null;

  const myId = session?.user?.id;
  const family = bundle?.family || null;
  const members = bundle?.members || [];
  const incomingInvites = bundle?.incoming_invites || [];
  const outgoingInvites = bundle?.outgoing_invites || [];
  const myRole = family?.my_role || 'unofficial';
  const isLeader = myRole === 'leader';
  const allowInvite = canInviteToFamily(myRole);

  async function handleBannerFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !family?.id) return;
    setBusy(true);
    setNotice(null);
    const res = await uploadFamilyHeaderBg(family.id, file, fa);
    setBusy(false);
    if (!res.ok) { setNotice({ type: 'error', text: res.error }); return; }
    setNotice({ type: 'success', text: fa ? 'تصویر هدر فمیلی به‌روزرسانی شد.' : 'Family banner updated.' });
    await refresh();
  }

  async function handleSaveMotto(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setNotice(null);
    const res = await updateFamilyMotto(mottoDraft.trim(), fa);
    setBusy(false);
    if (!res.ok) { setNotice({ type: 'error', text: res.error }); return; }
    setMottoOpen(false);
    setNotice({ type: 'success', text: fa ? 'شعار فمیلی ذخیره شد.' : 'Family motto updated.' });
    await refresh();
  }

  async function handleSendInvite(e) {
    e.preventDefault();
    if (!inviteUsername.trim() || busy) return;
    setBusy(true);
    setNotice(null);
    const res = await sendFamilyInvite(inviteUsername.trim(), fa);
    setBusy(false);
    if (!res.ok) { setNotice({ type: 'error', text: res.error }); return; }
    setInviteUsername('');
    setInviteOpen(false);
    setNotice({
      type: 'success',
      text: fa
        ? `دعوت‌نامه برای «${res.data?.invitee_name || inviteUsername.trim()}» ارسال شد و در باکس پیام‌های او نمایش داده می‌شود.`
        : `Invite sent to ${res.data?.invitee_name || inviteUsername.trim()}.`,
    });
    await refresh();
  }

  async function handleRespondInvite(invId, accept) {
    setBusy(true);
    setNotice(null);
    const res = await respondFamilyInvite(invId, accept, fa);
    setBusy(false);
    if (!res.ok) { setNotice({ type: 'error', text: res.error }); return; }
    setNotice({
      type: 'success',
      text: accept ? (fa ? 'به فمیلی پیوستید (رتبه: عضو غیر رسمی).' : 'Joined family!') : (fa ? 'دعوت‌نامه رد شد.' : 'Invite declined.'),
    });
    await refresh();
    if (onFamilyChanged) onFamilyChanged();
  }

  async function handleLeaveConfirm() {
    setBusy(true);
    setNotice(null);
    const res = await leaveFamily(fa);
    setBusy(false);
    setLeaveConfirmOpen(false);
    if (!res.ok) { setNotice({ type: 'error', text: res.error }); return; }
    setNotice({ type: 'success', text: fa ? 'از فمیلی خارج شدید.' : 'You left the family.' });
    await refresh();
    if (onFamilyChanged) onFamilyChanged();
  }

  async function handleSetRank(newRole) {
    if (!rankTarget || busy) return;
    setBusy(true);
    setNotice(null);
    const res = await setFamilyMemberRole(rankTarget.user_id, newRole, fa);
    setBusy(false);
    if (!res.ok) { setNotice({ type: 'error', text: res.error }); return; }
    const meta = getFamilyRoleMeta(newRole);
    setNotice({
      type: 'success',
      text: newRole === 'leader'
        ? (fa ? `رهبری به «${rankTarget.username}» منتقل شد و رتبه شما به مشاور تغییر یافت.` : `Leadership transferred to ${rankTarget.username}.`)
        : (fa ? `رتبه «${rankTarget.username}» به ${meta.labelFa} تغییر یافت.` : `Updated rank to ${meta.labelEn}.`),
    });
    setRankTarget(null);
    setSelectedUserId('');
    await refresh();
    if (onFamilyChanged) onFamilyChanged();
  }

  async function handleKick(member) {
    setBusy(true);
    setNotice(null);
    const res = await kickFamilyMember(member.user_id, fa);
    setBusy(false);
    if (!res.ok) { setNotice({ type: 'error', text: res.error }); return; }
    setSelectedUserId('');
    setNotice({ type: 'success', text: fa ? `بازیکن «${member.username}» از فمیلی اخراج شد.` : `Kicked ${member.username}.` });
    await refresh();
  }

  async function handleOpenProfile(member) {
    setProfileTarget(member);
    setProfileData(null);
    setProfileLoading(true);
    const res = await loadPublicPlayerProfile(member.user_id, fa);
    setProfileLoading(false);
    if (res.ok) setProfileData(res.data);
  }

  async function handleCreateFamily(e) {
    e.preventDefault();
    if (!newFamName.trim() || busy) return;
    setBusy(true);
    setNotice(null);
    const res = await createFamily({ name: newFamName.trim(), motto: newFamMotto.trim() }, fa);
    setBusy(false);
    if (!res.ok) { setNotice({ type: 'error', text: res.error }); return; }
    setNewFamName('');
    setNewFamMotto('');
    setNotice({ type: 'success', text: fa ? 'فمیلی جدید ساخته شد و شما به‌عنوان رهبر ثبت شدید.' : 'Family created!' });
    await refresh();
    if (onFamilyChanged) onFamilyChanged();
  }

  return (
    <div className="nx-fam-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="nx-fam-modal" role="dialog" aria-modal="true" aria-label={fa ? 'پنل فمیلی' : 'Family Panel'} dir={fa ? 'rtl' : 'ltr'}>
        {!family ? (
          <>
            <header className="nx-fam-header" style={{ backgroundImage: `url("${FAMILY_DEFAULT_BANNER}")` }}>
              <div className="nx-fam-head-top">
                <span className="nx-owned-badge">{fa ? 'بدون فمیلی' : 'No Family'}</span>
                <button type="button" className="nx-fam-icon-btn" onClick={onClose} aria-label={fa ? 'بستن' : 'Close'}>×</button>
              </div>
              <div className="nx-fam-title-block">
                <h2>{fa ? 'پنل فمیلی' : 'Family Panel'}</h2>
                <div className="nx-fam-motto-row">
                  <p>{fa ? 'دعوت‌نامه‌های خود را بپذیرید یا یک فمیلی جدید تأسیس کنید.' : 'Accept an invite or found a new family.'}</p>
                </div>
              </div>
            </header>
            <div className="nx-fam-body">
              {notice && <div className={`nx-fam-notice ${notice.type === 'success' ? 'is-ok' : 'is-err'}`}>{notice.text}</div>}

              {incomingInvites.length > 0 && (
                <>
                  <h4 className="nx-fam-section-title">{fa ? 'دعوت‌نامه‌های در انتظار' : 'Pending Invites'}</h4>
                  {incomingInvites.map((inv) => (
                    <div className="nx-chat-invite-card" key={inv.id}>
                      <span>{fa ? `دعوت به فمیلی «${inv.family_name}» از طرف ${inv.inviter_name}` : `Invite to ${inv.family_name} from ${inv.inviter_name}`}</span>
                      <div className="nx-chat-invite-actions">
                        <button type="button" disabled={busy} onClick={() => handleRespondInvite(inv.id, true)}>{fa ? 'پذیرش' : 'Accept'}</button>
                        <button type="button" className="is-decline" disabled={busy} onClick={() => handleRespondInvite(inv.id, false)}>{fa ? 'رد' : 'Decline'}</button>
                      </div>
                    </div>
                  ))}
                </>
              )}

              <form onSubmit={handleCreateFamily} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <h4 className="nx-fam-section-title">{fa ? 'ساخت فمیلی جدید (سازنده به‌صورت پیش‌فرض رهبر می‌شود)' : 'Create New Family'}</h4>
                <label className="nx-submodal-field">
                  <span>{fa ? 'نام فمیلی' : 'Family name'}</span>
                  <input value={newFamName} onChange={(e) => setNewFamName(e.target.value)} maxLength={40} placeholder={fa ? 'مثال: خاندان نکسورا' : 'Nexora Syndicate'} required />
                </label>
                <label className="nx-submodal-field">
                  <span>{fa ? 'شعار فمیلی (اختیاری)' : 'Motto (optional)'}</span>
                  <input value={newFamMotto} onChange={(e) => setNewFamMotto(e.target.value)} maxLength={120} placeholder={fa ? 'اتحاد و قدرت…' : 'Unity & power…'} />
                </label>
                <button type="submit" className="nx-fam-action-btn" disabled={busy || newFamName.trim().length < 2}>
                  {busy ? '…' : (fa ? 'ایجاد فمیلی' : 'Create Family')}
                </button>
              </form>
            </div>
          </>
        ) : (
          <>
            {/* Header with customizable background image, family name & editable motto */}
            <header
              className="nx-fam-header"
              style={{ backgroundImage: `url("${family.header_bg_url || FAMILY_DEFAULT_BANNER}")` }}
            >
              <div className="nx-fam-head-top">
                <div className="nx-fam-head-tools">
                  <span className={`nx-fam-role-pill ${getFamilyRoleMeta(myRole).badgeClass}`}>
                    {fa ? `رتبه شما: ${getFamilyRoleMeta(myRole).labelFa}` : getFamilyRoleMeta(myRole).labelEn}
                  </span>
                  {isLeader && (
                    <>
                      <input
                        ref={bannerInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        style={{ display: 'none' }}
                        onChange={handleBannerFile}
                      />
                      <button
                        type="button"
                        className="nx-fam-icon-btn"
                        disabled={busy}
                        onClick={() => bannerInputRef.current?.click()}
                        title={fa ? 'تغییر تصویر هدر' : 'Change header image'}
                      >
                        📷 {fa ? 'تغییر هدر' : 'Banner'}
                      </button>
                    </>
                  )}
                </div>
                <button type="button" className="nx-fam-icon-btn" onClick={onClose} aria-label={fa ? 'بستن' : 'Close'}>×</button>
              </div>

              <div className="nx-fam-title-block">
                <h2>{family.name}</h2>
                <div className="nx-fam-motto-row">
                  <p>{family.motto || (fa ? 'هنوز شعاری برای این فمیلی ثبت نشده است.' : 'No motto set yet.')}</p>
                  {isLeader && (
                    <button
                      type="button"
                      className="nx-fam-pencil-btn"
                      onClick={() => { setMottoDraft(family.motto || ''); setMottoOpen(true); }}
                      aria-label={fa ? 'ویرایش شعار فمیلی' : 'Edit motto'}
                      title={fa ? 'ویرایش شعار' : 'Edit motto'}
                    >
                      ✎
                    </button>
                  )}
                </div>
              </div>
            </header>

            {/* Row of Action Buttons: Leave Family & Invite */}
            <div className="nx-fam-actions-row">
              <button
                type="button"
                className="nx-fam-action-btn is-leave"
                disabled={busy}
                onClick={() => setLeaveConfirmOpen(true)}
              >
                {fa ? 'خروج از فمیلی' : 'Leave Family'}
              </button>
              <button
                type="button"
                className="nx-fam-action-btn"
                disabled={busy || !allowInvite}
                title={!allowInvite ? (fa ? 'فقط رهبر و مشاور می‌توانند دعوت بفرستند' : 'Leader/Counselor only') : undefined}
                onClick={() => { setInviteUsername(''); setInviteOpen(true); }}
              >
                + {fa ? 'دعوت' : 'Invite'}
              </button>
            </div>

            {/* Members Section */}
            <div className="nx-fam-body">
              {notice && <div className={`nx-fam-notice ${notice.type === 'success' ? 'is-ok' : 'is-err'}`}>{notice.text}</div>}

              <h4 className="nx-fam-section-title">
                <span>{fa ? `اعضای فمیلی (${formatMoney(members.length, true)})` : `Members (${members.length})`}</span>
                {outgoingInvites.length > 0 && (
                  <small>{fa ? `${formatMoney(outgoingInvites.length, true)} دعوت در انتظار` : `${outgoingInvites.length} pending`}</small>
                )}
              </h4>

              {loading && members.length === 0 ? (
                <div className="nx-illegal-empty">{fa ? 'در حال دریافت لیست اعضا…' : 'Loading members…'}</div>
              ) : (
                <div className="nx-fam-members-list">
                  {members.map((m) => {
                    const isSelf = m.user_id === myId;
                    const roleMeta = getFamilyRoleMeta(m.role);
                    const presence = formatMemberPresence(m.is_online, m.last_seen_at, fa);
                    const isOpen = selectedUserId === m.user_id;
                    const allowedRanks = getAllowedRoleTargets(myRole, m.role, isSelf);
                    const canKick = canKickMember(myRole, m.role, isSelf);

                    return (
                      <div key={m.user_id}>
                        <button
                          type="button"
                          className="nx-fam-member-row"
                          onClick={() => setSelectedUserId(isOpen ? '' : m.user_id)}
                        >
                          <div className="nx-fam-member-main">
                            {m.avatar_url ? (
                              <img src={m.avatar_url} alt="" className="nx-fam-avatar" />
                            ) : (
                              <span className="nx-fam-avatar">{(m.username || 'P')[0].toUpperCase()}</span>
                            )}
                            <div className="nx-fam-name-stack">
                              <b>{m.full_name || m.username}</b>
                              <span className={`nx-fam-role-pill ${roleMeta.badgeClass}`}>
                                {fa ? roleMeta.labelFa : roleMeta.labelEn}
                              </span>
                            </div>
                          </div>
                          <span className="nx-fam-col-chip">{fa ? `سطح ${formatMoney(m.level || 1, true)}` : `LVL ${m.level || 1}`}</span>
                          <span className="nx-fam-col-chip">{m.primary_job || (fa ? 'بیکار' : 'None')}</span>
                          <span className={`nx-fam-presence ${presence.online ? 'is-online' : ''}`}>
                            <i aria-hidden="true" />
                            {presence.text}
                          </span>
                        </button>

                        {isOpen && (
                          <div className="nx-fam-row-menu">
                            <button type="button" onClick={() => handleOpenProfile(m)}>
                              {fa ? 'پروفایل بازیکن' : 'Profile'}
                            </button>
                            <button
                              type="button"
                              disabled={allowedRanks.length === 0}
                              onClick={() => setRankTarget(m)}
                            >
                              {fa ? 'ارتقا رتبه' : 'Rank'}
                            </button>
                            <button
                              type="button"
                              className="is-danger"
                              disabled={!canKick || busy}
                              onClick={() => handleKick(m)}
                            >
                              {fa ? 'اخراج بازیکن' : 'Kick'}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </section>

      {/* Invite Popup */}
      {inviteOpen && (
        <div className="nx-submodal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setInviteOpen(false); }}>
          <form className="nx-submodal-card" onSubmit={handleSendInvite} dir={fa ? 'rtl' : 'ltr'}>
            <div className="nx-submodal-head">
              <h3>{fa ? 'دعوت بازیکن به فمیلی' : 'Invite Player'}</h3>
              <button type="button" className="nx-submodal-close" onClick={() => setInviteOpen(false)}>×</button>
            </div>
            <label className="nx-submodal-field">
              <span>{fa ? 'نام کاربری (Username) بازیکن' : 'Player Username'}</span>
              <input
                type="text"
                value={inviteUsername}
                onChange={(e) => setInviteUsername(e.target.value)}
                placeholder={fa ? 'مثال: alex_nexora' : 'alex_nexora'}
                required
              />
            </label>
            <p className="nx-submodal-hint">
              {fa ? 'دعوت‌نامه در باکس پیام‌های (چت) بازیکن مقصد نمایش داده می‌شود و پس از پذیرش با رتبه «عضو غیر رسمی» وارد می‌شود.' : 'Invite appears directly in the target player messages box.'}
            </p>
            <button type="submit" className="nx-fam-action-btn" disabled={busy || !inviteUsername.trim()}>
              {busy ? '…' : (fa ? 'ارسال دعوت‌نامه' : 'Send Invite')}
            </button>
          </form>
        </div>
      )}

      {/* Motto Edit Popup */}
      {mottoOpen && (
        <form className="nx-submodal-overlay" onSubmit={handleSaveMotto} onMouseDown={(e) => { if (e.target === e.currentTarget) setMottoOpen(false); }}>
          <div className="nx-submodal-card" dir={fa ? 'rtl' : 'ltr'}>
            <div className="nx-submodal-head">
              <h3>✎ {fa ? 'ویرایش شعار فمیلی' : 'Edit Motto'}</h3>
              <button type="button" className="nx-submodal-close" onClick={() => setMottoOpen(false)}>×</button>
            </div>
            <label className="nx-submodal-field">
              <span>{fa ? 'شعار جدید فمیلی' : 'New motto'}</span>
              <input type="text" maxLength={120} value={mottoDraft} onChange={(e) => setMottoDraft(e.target.value)} />
            </label>
            <button type="submit" className="nx-fam-action-btn" disabled={busy}>
              {busy ? '…' : (fa ? 'ذخیره شعار' : 'Save Motto')}
            </button>
          </div>
        </form>
      )}

      {/* Rank Selection Popup: رهبر، مشاور، عضو رسمی، عضو غیر رسمی */}
      {rankTarget && (
        <div className="nx-submodal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setRankTarget(null); }}>
          <div className="nx-submodal-card" dir={fa ? 'rtl' : 'ltr'}>
            <div className="nx-submodal-head">
              <h3>{fa ? `تغییر رتبه: ${rankTarget.username}` : `Change Rank: ${rankTarget.username}`}</h3>
              <button type="button" className="nx-submodal-close" onClick={() => setRankTarget(null)}>×</button>
            </div>
            <div className="nx-fam-rank-grid">
              {FAMILY_ROLES.map((role) => {
                const allowed = getAllowedRoleTargets(myRole, rankTarget.role, false).includes(role.key);
                const hint = role.key === 'leader'
                  ? (fa ? 'فقط ۱ نفر · رهبر قبلی مشاور می‌شود' : 'Single leader')
                  : role.key === 'counselor'
                    ? (fa ? 'اخراج غیر رسمی و رسمی · ارتقا به رسمی' : 'Kick & promote')
                    : role.key === 'official'
                      ? (fa ? 'اخراج عضو غیر رسمی' : 'Kick unofficial')
                      : (fa ? 'بدون دسترسی مدیریتی' : 'No powers');
                return (
                  <button
                    key={role.key}
                    type="button"
                    className="nx-fam-rank-btn"
                    disabled={!allowed || busy || rankTarget.role === role.key}
                    onClick={() => handleSetRank(role.key)}
                  >
                    <span>{fa ? role.labelFa : role.labelEn}</span>
                    <small>{hint}</small>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Leave Confirm Popup */}
      {leaveConfirmOpen && (
        <div className="nx-submodal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setLeaveConfirmOpen(false); }}>
          <div className="nx-submodal-card" dir={fa ? 'rtl' : 'ltr'}>
            <div className="nx-submodal-head">
              <h3>{fa ? 'تأیید خروج از فمیلی' : 'Confirm Leave'}</h3>
              <button type="button" className="nx-submodal-close" onClick={() => setLeaveConfirmOpen(false)}>×</button>
            </div>
            <p className="nx-submodal-hint">
              {isLeader && members.length > 1
                ? (fa ? 'شما رهبر فمیلی هستید؛ قبل از خروج باید رهبری را به عضو دیگری منتقل کنید.' : 'Transfer leadership before leaving.')
                : (fa ? `آیا مطمئن هستید می‌خواهید از فمیلی «${family.name}» خارج شوید؟` : `Leave ${family.name}?`)}
            </p>
            <div className="nx-chat-invite-actions">
              <button type="button" className="is-decline" disabled={busy || (isLeader && members.length > 1)} onClick={handleLeaveConfirm}>
                {fa ? 'بله، خروج' : 'Leave'}
              </button>
              <button type="button" onClick={() => setLeaveConfirmOpen(false)}>
                {fa ? 'انصراف' : 'Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Public Player Profile Popup (respects privacy flags) */}
      {profileTarget && (
        <div className="nx-submodal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setProfileTarget(null); }}>
          <div className="nx-submodal-card" dir={fa ? 'rtl' : 'ltr'}>
            <div className="nx-submodal-head">
              <h3>{fa ? `پروفایل: ${profileTarget.full_name || profileTarget.username}` : profileTarget.username}</h3>
              <button type="button" className="nx-submodal-close" onClick={() => setProfileTarget(null)}>×</button>
            </div>
            {profileLoading ? (
              <p className="nx-submodal-hint">{fa ? 'در حال دریافت اطلاعات…' : 'Loading…'}</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 11.5 }}>
                <span>{fa ? `نام کاربری: ${profileData?.username || profileTarget.username}` : `Username: ${profileTarget.username}`}</span>
                <span>{fa ? `سطح: ${formatMoney(profileData?.level || profileTarget.level || 1, true)}` : `Level: ${profileTarget.level || 1}`}</span>
                <span>{fa ? `شغل اول: ${profileTarget.primary_job || 'بیکار'}` : `Primary Job: ${profileTarget.primary_job || 'None'}`}</span>
                <span>{fa ? `رتبه در فمیلی: ${getFamilyRoleMeta(profileTarget.role).labelFa}` : getFamilyRoleMeta(profileTarget.role).labelEn}</span>
                {profileData?.show_resume_public ? (
                  <span style={{ color: '#93c5fd' }}>
                    {fa ? `مدارک: ${(profileData.degrees || []).length} · گواهینامه‌ها: ${(profileData.certificates || []).length}` : 'Resume visible'}
                  </span>
                ) : (
                  <span style={{ color: '#94a3b8' }}>{fa ? 'رزومه این بازیکن خصوصی است.' : 'Resume is private.'}</span>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
