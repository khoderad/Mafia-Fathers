import { useEffect, useRef, useState } from 'react';
import { supabase } from '../supabaseClient';
import {
  DEGREE_META,
  JOB_META,
  cancelFriendRequest,
  checkUsernameAvailability,
  copyToClipboard,
  endReasonLabel,
  formatDurationSince,
  formatJoinDate,
  genderLabel,
  loadFullProfileData,
  loadPublicProfileData,
  respondFriendRequest,
  sendFriendRequest,
  updatePlayerEmail,
  updatePlayerGender,
  updatePlayerPassword,
  updatePlayerUsername,
  updatePrivacySetting,
  uploadPlayerAvatar,
} from '../services/profileData.js';
import '../profile-panel.css';

function CopyIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="9" width="12" height="12" rx="2.2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function EyeIcon({ open }) {
  return open ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7-10-7-10-7z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17.9 17.9A10.1 10.1 0 0 1 12 19c-6.2 0-10-7-10-7a18.2 18.2 0 0 1 4.1-5" />
      <path d="M9.9 4.2A9.9 9.9 0 0 1 12 4c6.2 0 10 7 10 7a18.4 18.4 0 0 1-2.2 3.2" />
      <path d="M1 1l22 22" />
      <path d="M14.1 14.1a3 3 0 0 1-4.2-4.2" />
    </svg>
  );
}

function DefaultAvatarSvg() {
  return (
    <svg viewBox="0 0 100 100" role="img" aria-hidden="true">
      <defs>
        <linearGradient id="nxProfAvBg" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#2f5675" />
          <stop offset="1" stopColor="#0a1626" />
        </linearGradient>
        <linearGradient id="nxProfSkin" x1="0" y1="0" x2="0.8" y2="1">
          <stop stopColor="#f0bf96" />
          <stop offset="1" stopColor="#9c5e3f" />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="49" fill="url(#nxProfAvBg)" />
      <path d="M10 102c5-24 19-34 40-34s35 10 40 34" fill="#141923" />
      <path d="M36 72l14 20 14-20" fill="#232c3b" />
      <path d="M44 68l6 14 6-14" fill="#0d1118" />
      <path d="M32 40c0-18 8-28 19-28 14 0 21 11 20 29l-4 20c-4 9-10 13-17 13s-13-4-16-14z" fill="url(#nxProfSkin)" />
      <path d="M29 41c-3-20 10-31 24-30 16 1 23 13 18 31l-4-11-9-9c-8 6-18 8-29 19z" fill="#151920" />
      <path d="M33 58c3 13 10 19 17 19 8 0 14-6 18-19-5 4-11 6-18 6s-12-2-17-6z" fill="#26252b" opacity=".72" />
      <path d="M38 45h10M54 45h10" stroke="#181c24" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M41 50h4M57 50h4" stroke="#12161d" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M43 65c4 2.5 10 2.5 14 0" fill="none" stroke="#c98566" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

export default function ProfilePanel({
  session,
  viewedUserId = null,
  fa = true,
  onClose,
  onSignOut,
  onProfileUpdated,
}) {
  const user = session?.user || null;
  const normalizedViewedId = viewedUserId ? String(viewedUserId).trim() : '';
  const isOwnProfile = !normalizedViewedId || Boolean(user?.id && normalizedViewedId === user.id);

  const [activeTab, setActiveTab] = useState('personal');
  const [loading, setLoading] = useState(Boolean(user));
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [copyToast, setCopyToast] = useState('');
  const [feedback, setFeedback] = useState(null); // { scope, type, text }
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [friendStatus, setFriendStatus] = useState('none'); // none|pending_outgoing|pending_incoming|friends|self
  const [friendId, setFriendId] = useState(null);
  const [friendBusy, setFriendBusy] = useState(false);
  const [genderBusy, setGenderBusy] = useState(false);
  const [privacyBusy, setPrivacyBusy] = useState('');
  const fileInputRef = useRef(null);
  const copyTimerRef = useRef(null);

  // Account tab forms (owner only)
  const [newEmail, setNewEmail] = useState('');
  const [emailBusy, setEmailBusy] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);

  const [newUsername, setNewUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState('idle'); // idle|checking|available|taken|invalid|error
  const [usernameBusy, setUsernameBusy] = useState(false);

  const canMutate = isOwnProfile && Boolean(user?.id) && data?.isSelf !== false;

  // Never allow account tab to stay selected when switching into viewer mode.
  useEffect(() => {
    if (!isOwnProfile && activeTab === 'account') {
      setActiveTab('personal');
    }
  }, [isOwnProfile, activeTab]);

  // Reset transient state when switching target profile.
  useEffect(() => {
    setActiveTab('personal');
    setFeedback(null);
    setCopyToast('');
    setLoadError('');
    setFriendStatus(isOwnProfile ? 'self' : 'none');
    setFriendId(null);
  }, [normalizedViewedId, isOwnProfile]);

  useEffect(() => {
    let alive = true;
    async function load() {
      if (!user?.id) {
        setData(null);
        setLoadError('');
        setLoading(false);
        return;
      }
      setLoading(true);
      setLoadError('');

      if (isOwnProfile) {
        const res = await loadFullProfileData(user);
        if (!alive) return;
        setData({ ...res, isSelf: true });
        setFriendStatus('self');
        setFriendId(null);
        setLoading(false);
        return;
      }

      const res = await loadPublicProfileData(normalizedViewedId, fa);
      if (!alive) return;
      if (!res.ok) {
        setData(null);
        setLoadError(res.error || (fa ? 'دریافت پروفایل ناموفق بود.' : 'Failed to load profile.'));
        setFriendStatus('none');
        setFriendId(null);
      } else {
        setData(res);
        setFriendStatus(res.friendshipStatus || 'none');
        setFriendId(res.friendshipId || null);
      }
      setLoading(false);
    }
    load();
    return () => {
      alive = false;
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, [user?.id, normalizedViewedId, isOwnProfile, fa]);

  // Keep the OWNER profile level and XP bar synchronized with live player progress.
  // Never subscribe when viewing another player's profile.
  useEffect(() => {
    if (!isOwnProfile || !user?.id || !supabase) return undefined;
    let alive = true;
    const refresh = async () => {
      const latest = await loadFullProfileData(user);
      if (alive && latest?.profile) setData({ ...latest, isSelf: true });
    };
    const channel = supabase.channel(`profile-xp-${user.id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${user.id}` }, refresh)
      .subscribe();
    const onFocus = () => refresh();
    window.addEventListener('focus', onFocus);
    return () => { alive = false; window.removeEventListener('focus', onFocus); supabase.removeChannel(channel); };
  }, [user?.id, isOwnProfile]);

  // Debounced username uniqueness check (owner only).
  useEffect(() => {
    if (!isOwnProfile) {
      setUsernameStatus('idle');
      return undefined;
    }
    const clean = newUsername.trim();
    const current = data?.profile?.username || '';
    if (!clean || clean.toLowerCase() === current.toLowerCase()) {
      setUsernameStatus('idle');
      return undefined;
    }
    if (!/^[A-Za-z0-9_]{3,24}$/.test(clean)) {
      setUsernameStatus('invalid');
      return undefined;
    }
    if (!user?.id) return undefined;
    setUsernameStatus('checking');
    const timer = setTimeout(async () => {
      const res = await checkUsernameAvailability(user.id, clean);
      setUsernameStatus(res.status);
    }, 350);
    return () => clearTimeout(timer);
  }, [newUsername, data?.profile?.username, user?.id, isOwnProfile]);

  async function handleCopy(value, key) {
    if (!value) {
      setCopyToast(fa ? 'مقداری برای کپی ثبت نشده است.' : 'Nothing to copy yet.');
    } else {
      const ok = await copyToClipboard(value);
      setCopyToast(
        ok
          ? (fa ? 'کپی شد' : 'Copied')
          : (fa ? 'کپی ناموفق بود' : 'Copy failed')
      );
    }
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopyToast(''), 1900);
    if (key) {
      // no-op for clean lint; key helps future telemetry
    }
  }

  async function handleSendFriendRequest() {
    if (isOwnProfile || !user?.id || !normalizedViewedId || friendBusy) return;
    setFriendBusy(true);
    setFeedback(null);
    const res = await sendFriendRequest(normalizedViewedId, fa);
    setFriendBusy(false);
    if (!res.ok) {
      if (String(res.error || '').includes('قبلاً ارسال شده')) setFriendStatus('pending_outgoing');
      if (String(res.error || '').includes('در لیست دوستان')) setFriendStatus('friends');
      setFeedback({ scope: 'friend', type: 'error', text: res.error });
      return;
    }
    setFriendStatus(res.status || 'pending_outgoing');
    setFriendId(res.friendshipId || null);
    setFeedback({ scope: 'friend', type: 'success', text: res.message });
  }

  async function handleCancelFriendRequest() {
    if (isOwnProfile || !friendId || friendBusy) return;
    setFriendBusy(true);
    setFeedback(null);
    const res = await cancelFriendRequest(friendId, fa);
    setFriendBusy(false);
    if (!res.ok) {
      setFeedback({ scope: 'friend', type: 'error', text: res.error });
      return;
    }
    setFriendStatus('none');
    setFriendId(null);
    setFeedback({ scope: 'friend', type: 'success', text: res.message });
  }

  async function handleRespondFriendRequest(accept) {
    if (isOwnProfile || !friendId || friendBusy) return;
    setFriendBusy(true);
    setFeedback(null);
    const res = await respondFriendRequest(friendId, accept, fa);
    setFriendBusy(false);
    if (!res.ok) {
      setFeedback({ scope: 'friend', type: 'error', text: res.error });
      return;
    }
    setFriendStatus(res.status || (accept ? 'friends' : 'none'));
    setFriendId(accept ? (res.friendshipId || friendId) : null);
    setFeedback({ scope: 'friend', type: 'success', text: res.message });
  }

  async function handleAvatarChange(event) {
    if (!canMutate) return;
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !user?.id || avatarBusy) return;
    setAvatarBusy(true);
    setFeedback(null);
    const res = await uploadPlayerAvatar(user.id, file, fa);
    setAvatarBusy(false);
    if (!res.ok) {
      setFeedback({ scope: 'header', type: 'error', text: res.error });
      return;
    }
    setData((prev) => prev ? {
      ...prev,
      profile: { ...prev.profile, avatarUrl: res.avatarUrl },
    } : prev);
    onProfileUpdated?.({ avatar_url: res.avatarUrl });
    setFeedback({ scope: 'header', type: 'success', text: res.message });
  }

  async function handleGenderChange(nextGender) {
    if (!canMutate || !user?.id || genderBusy || !['male', 'female'].includes(nextGender)) return;
    setGenderBusy(true);
    setFeedback(null);
    const res = await updatePlayerGender(user.id, nextGender, fa);
    setGenderBusy(false);
    if (!res.ok) {
      setFeedback({ scope: 'gender', type: 'error', text: res.error });
      return;
    }
    setData((prev) => prev ? { ...prev, profile: { ...prev.profile, characterGender: nextGender } } : prev);
    setFeedback({ scope: 'gender', type: 'success', text: res.message });
  }

  async function handlePrivacyToggle(field) {
    if (!canMutate || !user?.id || !data?.profile || privacyBusy) return;
    const key = field === 'resume' ? 'show_resume_public' : 'show_job_history_public';
    const prop = field === 'resume' ? 'showResumePublic' : 'showJobHistoryPublic';
    const nextVal = !data.profile[prop];
    setPrivacyBusy(field);
    setFeedback(null);
    const res = await updatePrivacySetting(user.id, key, nextVal, fa);
    setPrivacyBusy('');
    if (!res.ok) {
      setFeedback({ scope: field, type: 'error', text: res.error });
      return;
    }
    setData((prev) => prev ? {
      ...prev,
      profile: { ...prev.profile, [prop]: nextVal },
    } : prev);
    setFeedback({ scope: field, type: 'success', text: res.message });
  }

  async function handleEmailSubmit(e) {
    e.preventDefault();
    if (!canMutate || emailBusy) return;
    setEmailBusy(true);
    setFeedback(null);
    const res = await updatePlayerEmail(newEmail, fa);
    setEmailBusy(false);
    if (!res.ok) {
      setFeedback({ scope: 'email', type: 'error', text: res.error });
      return;
    }
    setNewEmail('');
    setFeedback({ scope: 'email', type: 'success', text: res.message });
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    if (!canMutate || pwBusy) return;
    setPwBusy(true);
    setFeedback(null);
    const res = await updatePlayerPassword({
      currentEmail: data?.profile?.rawEmail || user?.email || '',
      currentPassword,
      newPassword,
      confirmPassword,
    }, fa);
    setPwBusy(false);
    if (!res.ok) {
      setFeedback({ scope: 'password', type: 'error', text: res.error });
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setFeedback({ scope: 'password', type: 'success', text: res.message });
  }

  async function handleUsernameSubmit(e) {
    e.preventDefault();
    if (!canMutate || !user?.id || usernameBusy) return;
    setUsernameBusy(true);
    setFeedback(null);
    const res = await updatePlayerUsername(user.id, newUsername, fa);
    setUsernameBusy(false);
    if (!res.ok) {
      setFeedback({ scope: 'username', type: 'error', text: res.error });
      return;
    }
    setData((prev) => prev ? {
      ...prev,
      profile: { ...prev.profile, username: res.username },
    } : prev);
    onProfileUpdated?.({ username: res.username });
    setNewUsername('');
    setUsernameStatus('idle');
    setFeedback({ scope: 'username', type: 'success', text: res.message });
  }

  const profile = data?.profile || null;
  const tabs = isOwnProfile
    ? [
        { id: 'personal', label: fa ? 'اطلاعات شخصی' : 'Personal' },
        { id: 'resume', label: fa ? 'رزومه' : 'Resume' },
        { id: 'jobs', label: fa ? 'سابقه شغلی' : 'Job History' },
        { id: 'account', label: fa ? 'حساب کاربری' : 'Account' },
      ]
    : [
        { id: 'personal', label: fa ? 'اطلاعات شخصی' : 'Personal' },
        { id: 'resume', label: fa ? 'رزومه' : 'Resume' },
        { id: 'jobs', label: fa ? 'سابقه شغلی' : 'Job History' },
      ];

  const displayUsername = profile?.username || '';
  const bankAcc = profile?.bankAccountNumber || '';
  const canViewResume = isOwnProfile || Boolean(profile?.showResumePublic);
  const canViewJobs = isOwnProfile || Boolean(profile?.showJobHistoryPublic);
  const formatJobTitle = (j, m) => (
    fa
      ? ((j.job_title && j.job_title !== j.job_id) ? j.job_title : (m.titleFa || j.job_title))
      : (m.titleEn || j.job_title)
  );

  return (
    <div
      className={`nx-prof-overlay ${isOwnProfile ? '' : 'is-viewer'}`}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}
      role="presentation"
    >
      <section
        className="nx-prof-panel"
        role="dialog"
        aria-modal="true"
        aria-label={isOwnProfile ? (fa ? 'پنل پروفایل بازیکن' : 'Player profile') : (fa ? 'مشاهده پروفایل بازیکن' : 'View player profile')}
        dir={fa ? 'rtl' : 'ltr'}
      >
        {/* Toast notification for clipboard copy */}
        {copyToast && (
          <div className="nx-prof-toast" role="status">{copyToast}</div>
        )}

        {/* Header */}
        <header className="nx-prof-head">
          <div className="nx-prof-avatar-box" style={isOwnProfile ? undefined : { marginBottom: 0 }}>
            <div className="nx-prof-avatar">
              {profile?.avatarUrl ? (
                <img src={profile.avatarUrl} alt={displayUsername || 'Avatar'} />
              ) : (
                <DefaultAvatarSvg />
              )}
            </div>
            {canMutate && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAvatarChange}
                  hidden
                />
                <button
                  type="button"
                  className="nx-prof-avatar-edit"
                  disabled={avatarBusy}
                  onClick={() => fileInputRef.current?.click()}
                  aria-label={fa ? 'تغییر تصویر پروفایل' : 'Change profile photo'}
                  title={fa ? 'تغییر تصویر پروفایل' : 'Change profile photo'}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                    <circle cx="12" cy="13" r="4" />
                  </svg>
                </button>
              </>
            )}
          </div>

          <div className="nx-prof-identity">
            <div className="nx-prof-name-row">
              <h2>{user ? (displayUsername || (loading ? '…' : '—')) : (fa ? 'حساب مهمان' : 'Guest')}</h2>
              {user && profile && (
                <span className="nx-prof-lvl-pill">
                  {fa ? `سطح ${Number(profile.level || 1).toLocaleString('fa-IR')}` : `LVL ${profile.level || 1}`}
                </span>
              )}
            </div>

            <div className="nx-prof-xp-row">
              <span className="nx-prof-xp-lbl">XP</span>
              <div className="nx-prof-xp-bar" aria-hidden="true">
                <span style={{ width: `${profile?.xpPercent ?? 0}%` }} />
              </div>
              <small dir="ltr">{profile ? `${profile.xp} / ${profile.xpForNext}` : '—'}</small>
            </div>
          </div>

          <button
            type="button"
            className="nx-prof-close"
            onClick={onClose}
            aria-label={fa ? 'بستن' : 'Close'}
          >
            ×
          </button>
        </header>

        {canMutate && feedback?.scope === 'header' && (
          <div className={`nx-prof-msg ${feedback.type === 'success' ? 'is-ok' : 'is-err'}`} role="status">
            {feedback.text}
          </div>
        )}

        {/* Horizontal Tabs: 4 for owner, strictly 3 for viewer */}
        <nav className={`nx-prof-tabs ${isOwnProfile ? '' : 'is-three'}`} aria-label={fa ? 'بخش‌های پروفایل' : 'Profile sections'}>
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              className={activeTab === t.id ? 'active' : ''}
              onClick={() => { setActiveTab(t.id); setFeedback(null); }}
            >
              {t.label}
            </button>
          ))}
        </nav>

        {/* Body */}
        <div className="nx-prof-body">
          {!user ? (
            <div className="nx-prof-empty">
              {fa
                ? 'برای مشاهده اطلاعات واقعی پروفایل، ابتدا وارد حساب کاربری خود شوید.'
                : 'Sign in to view player profiles.'}
            </div>
          ) : loading ? (
            <div className="nx-prof-empty">{fa ? 'در حال دریافت اطلاعات پروفایل…' : 'Loading profile…'}</div>
          ) : !isOwnProfile && loadError ? (
            <div className="nx-prof-empty">{loadError}</div>
          ) : activeTab === 'personal' ? (
            <div className="nx-prof-personal">
              {canMutate && feedback?.scope === 'gender' && (
                <div className={`nx-prof-msg ${feedback.type === 'success' ? 'is-ok' : 'is-err'}`} role="status">{feedback.text}</div>
              )}
              {!isOwnProfile && feedback?.scope === 'friend' && (
                <div className={`nx-prof-msg ${feedback.type === 'success' ? 'is-ok' : 'is-err'}`} role="status">{feedback.text}</div>
              )}
              <div className="nx-prof-info-grid">
                <div className="nx-prof-field">
                  <small>{fa ? 'جنسیت کاراکتر' : 'Character Gender'}</small>
                  {canMutate ? (
                    <select value={profile?.characterGender || ''} disabled={genderBusy} onChange={(e) => handleGenderChange(e.target.value)}>
                      <option value="">{fa ? 'انتخاب جنسیت' : 'Select gender'}</option>
                      <option value="male">{fa ? 'مرد' : 'Male'}</option>
                      <option value="female">{fa ? 'زن' : 'Female'}</option>
                    </select>
                  ) : (
                    <strong>{genderLabel(profile?.characterGender, fa)}</strong>
                  )}
                </div>

                <div className="nx-prof-field">
                  <small>{fa ? 'تاریخ عضویت در شهر' : 'Joined City'}</small>
                  <strong>{formatJoinDate(profile?.joinedAt, fa)}</strong>
                </div>

                <div className="nx-prof-field">
                  <small>{fa ? 'سطح فعلی بازیکن' : 'Current Level'}</small>
                  <strong>{fa ? `سطح ${Number(profile?.level || 1).toLocaleString('fa-IR')}` : `Level ${profile?.level || 1}`}</strong>
                </div>

                <div className="nx-prof-field">
                  <small>{fa ? 'نام کاربری' : 'Username'}</small>
                  <div className="nx-prof-field-val">
                    <strong dir="ltr">{displayUsername || '—'}</strong>
                    <button
                      type="button"
                      className="nx-prof-copy-btn"
                      onClick={() => handleCopy(displayUsername, 'username')}
                      aria-label={fa ? 'کپی نام کاربری' : 'Copy username'}
                      title={fa ? 'کپی نام کاربری' : 'Copy username'}
                    >
                      <CopyIcon />
                    </button>
                  </div>
                </div>

                <div className="nx-prof-field">
                  <small>{fa ? 'شماره حساب بانکی' : 'Bank Account Number'}</small>
                  <div className="nx-prof-field-val">
                    <strong dir="ltr">{bankAcc || '—'}</strong>
                    <button
                      type="button"
                      className="nx-prof-copy-btn"
                      onClick={() => handleCopy(bankAcc, 'bank')}
                      aria-label={fa ? 'کپی شماره حساب بانکی' : 'Copy bank account'}
                      title={fa ? 'کپی شماره حساب بانکی' : 'Copy bank account'}
                    >
                      <CopyIcon />
                    </button>
                  </div>
                </div>
              </div>

              {!isOwnProfile && user?.id && (
                <div className="nx-prof-viewer-friend-row">
                  <div className="nx-prof-viewer-friend-info">
                    <span aria-hidden="true">🤝</span>
                    <span>
                      {friendStatus === 'friends'
                        ? (fa ? 'شما و این بازیکن دوست هستید.' : 'You are friends with this player.')
                        : friendStatus === 'pending_outgoing'
                          ? (fa ? 'درخواست دوستی ارسال شده و در انتظار پاسخ است.' : 'Friend request sent and awaiting response.')
                          : friendStatus === 'pending_incoming'
                            ? (fa ? 'این بازیکن برای شما درخواست دوستی ارسال کرده است.' : 'This player sent you a friend request.')
                            : (fa ? 'این بازیکن را به لیست دوستان خود اضافه کنید.' : 'Add this player to your friends list.')}
                    </span>
                  </div>
                  <div className="nx-prof-viewer-friend-actions">
                    {friendStatus === 'friends' ? (
                      <button type="button" className="nx-prof-action-btn is-friends" disabled>
                        {fa ? 'دوست شما ✓' : 'Friends ✓'}
                      </button>
                    ) : friendStatus === 'pending_outgoing' ? (
                      <>
                        <button type="button" className="nx-prof-action-btn is-pending" disabled>
                          {fa ? 'درخواست ارسال شد' : 'Request Sent'}
                        </button>
                        <button
                          type="button"
                          className="nx-prof-action-btn is-danger"
                          disabled={friendBusy}
                          onClick={handleCancelFriendRequest}
                        >
                          {friendBusy ? '…' : (fa ? 'لغو درخواست' : 'Cancel')}
                        </button>
                      </>
                    ) : friendStatus === 'pending_incoming' ? (
                      <>
                        <button
                          type="button"
                          className="nx-prof-action-btn"
                          disabled={friendBusy}
                          onClick={() => handleRespondFriendRequest(true)}
                        >
                          {friendBusy ? '…' : (fa ? 'پذیرش درخواست' : 'Accept')}
                        </button>
                        <button
                          type="button"
                          className="nx-prof-action-btn is-danger"
                          disabled={friendBusy}
                          onClick={() => handleRespondFriendRequest(false)}
                        >
                          {fa ? 'رد' : 'Decline'}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="nx-prof-action-btn"
                        disabled={friendBusy}
                        onClick={handleSendFriendRequest}
                      >
                        {friendBusy ? '…' : (fa ? 'افزودن به دوستان' : 'Add Friend')}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : activeTab === 'resume' ? (
            <div className="nx-prof-stack">
              {canMutate && (
                <div className="nx-prof-toggle-bar">
                  <span>{fa ? 'نمایش رزومه برای سایر بازیکنان' : 'Show resume to other players'}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(profile?.showResumePublic)}
                    disabled={privacyBusy === 'resume'}
                    className={`nx-prof-switch ${profile?.showResumePublic ? 'is-on' : ''}`}
                    onClick={() => handlePrivacyToggle('resume')}
                  >
                    <i />
                  </button>
                </div>
              )}
              {canMutate && feedback?.scope === 'resume' && (
                <div className={`nx-prof-msg ${feedback.type === 'success' ? 'is-ok' : 'is-err'}`} role="status">
                  {feedback.text}
                </div>
              )}

              {!canViewResume ? (
                <div className="nx-prof-privacy-lock" role="status">
                  <span aria-hidden="true">🔒</span>
                  <p style={{ margin: 0 }}>
                    {fa
                      ? 'این بازیکن نمایش رزومه خود را برای سایر بازیکنان غیرفعال کرده است.'
                      : 'This player has hidden their resume from other players.'}
                  </p>
                </div>
              ) : (
                <>
                  <div className="nx-prof-section">
                    <h3>{fa ? 'مدارک تحصیلی' : 'Educational Degrees'}</h3>
                    {!data?.degreesReady ? (
                      <p className="nx-prof-note">{fa ? 'جدول مدارک تحصیلی هنوز روی سرور فعال نشده است.' : 'Degrees table is not yet active on the server.'}</p>
                    ) : data.degrees.length === 0 ? (
                      <p className="nx-prof-note">{fa ? 'هنوز مدرک تحصیلی برای این حساب ثبت نشده است.' : 'No degrees registered yet.'}</p>
                    ) : (
                      <div className="nx-prof-list">
                        {data.degrees.map((d, i) => {
                          const m = DEGREE_META[d.code] || { nameFa: d.code, nameEn: d.code, fieldFa: '—', fieldEn: '—', levelFa: '—', levelEn: '—' };
                          return (
                            <article className="nx-prof-item" key={`${d.code}-${i}`}>
                              <div className="nx-prof-item-main">
                                <b>{fa ? m.nameFa : m.nameEn}</b>
                                <small>{fa ? `${m.fieldFa} · مقطع: ${m.levelFa}` : `${m.fieldEn} · ${m.levelEn}`}</small>
                              </div>
                              <span className={`nx-prof-status ${d.valid ? 'is-ok' : 'is-err'}`}>
                                {d.valid ? (fa ? 'معتبر ✓' : 'Valid ✓') : (fa ? 'نامعتبر' : 'Invalid')}
                              </span>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="nx-prof-section">
                    <h3>{fa ? 'گواهینامه‌ها' : 'Certificates & Licenses'}</h3>
                    {!data?.certificatesReady ? (
                      <p className="nx-prof-note">{fa ? 'جدول گواهینامه‌ها هنوز روی سرور فعال نشده است.' : 'Certificates table is not yet active on the server.'}</p>
                    ) : data.certificates.length === 0 ? (
                      <p className="nx-prof-note">{fa ? 'هنوز گواهینامه‌ای برای این حساب ثبت نشده است.' : 'No certificates registered yet.'}</p>
                    ) : (
                      <div className="nx-prof-list">
                        {data.certificates.map((c) => (
                          <article className="nx-prof-item" key={c.id}>
                            <div className="nx-prof-item-main">
                              <b>{c.name}</b>
                              <small>{fa ? `تاریخ دریافت: ${formatJoinDate(c.issuedAt, true)}` : `Issued: ${formatJoinDate(c.issuedAt, false)}`}</small>
                            </div>
                            <span className={`nx-prof-status ${c.valid ? 'is-ok' : 'is-err'}`}>
                              {c.valid ? (fa ? 'معتبر ✓' : 'Valid ✓') : (fa ? 'منقضی' : 'Expired')}
                            </span>
                          </article>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          ) : activeTab === 'jobs' ? (
            <div className="nx-prof-stack">
              {canMutate && (
                <div className="nx-prof-toggle-bar">
                  <span>{fa ? 'نمایش سابقه شغلی برای سایر بازیکنان' : 'Show job history to other players'}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(profile?.showJobHistoryPublic)}
                    disabled={privacyBusy === 'jobs'}
                    className={`nx-prof-switch ${profile?.showJobHistoryPublic ? 'is-on' : ''}`}
                    onClick={() => handlePrivacyToggle('jobs')}
                  >
                    <i />
                  </button>
                </div>
              )}
              {canMutate && feedback?.scope === 'jobs' && (
                <div className={`nx-prof-msg ${feedback.type === 'success' ? 'is-ok' : 'is-err'}`} role="status">
                  {feedback.text}
                </div>
              )}

              {!canViewJobs ? (
                <div className="nx-prof-privacy-lock" role="status">
                  <span aria-hidden="true">🔒</span>
                  <p style={{ margin: 0 }}>
                    {fa
                      ? 'این بازیکن نمایش سابقه شغلی خود را برای سایر بازیکنان غیرفعال کرده است.'
                      : 'This player has hidden their job history from other players.'}
                  </p>
                </div>
              ) : (
                <>
                  <div className="nx-prof-section">
                    <h3>{fa ? 'شغل فعلی' : 'Current Job'}</h3>
                    {!data?.currentJob ? (
                      <p className="nx-prof-note">{fa ? 'در حال حاضر شغل فعالی برای این حساب ثبت نشده است.' : 'No active job registered.'}</p>
                    ) : (() => {
                      const j = data.currentJob;
                      const m = JOB_META[j.job_id] || { titleFa: j.job_title, titleEn: j.job_title, image: null, icon: j.job_icon || '💼' };
                      const lvl = Math.min(3, Math.max(1, Number(j.last_level || 1)));
                      return (
                        <article className="nx-prof-item is-current">
                          <div className="nx-prof-job-thumb">
                            {m.image ? <img src={m.image} alt="" /> : <span>{m.icon}</span>}
                          </div>
                          <div className="nx-prof-item-main">
                            <b>{formatJobTitle(j, m)}</b>
                            <small>{fa ? `مدت فعالیت: ${formatDurationSince(j.started_at, null, true)}` : `Duration: ${formatDurationSince(j.started_at, null, false)}`}</small>
                          </div>
                          <span className="nx-prof-lvl-badge">{fa ? `لول ${lvl.toLocaleString('fa-IR')}` : `LVL ${lvl}`}</span>
                        </article>
                      );
                    })()}
                  </div>

                  <div className="nx-prof-section">
                    <h3>{fa ? 'شغل‌های گذشته' : 'Past Jobs'}</h3>
                    {!data?.jobHistoryReady ? (
                      <p className="nx-prof-note">{fa ? 'جدول سوابق شغلی گذشته هنوز روی سرور فعال نشده است.' : 'Job history table is not yet active on the server.'}</p>
                    ) : data.pastJobs.length === 0 ? (
                      <p className="nx-prof-note">{fa ? 'سابقه شغل قبلی ثبت نشده است.' : 'No past jobs recorded.'}</p>
                    ) : (
                      <div className="nx-prof-list">
                        {data.pastJobs.map((j) => {
                          const m = JOB_META[j.job_id] || { titleFa: j.job_title, titleEn: j.job_title, image: null, icon: j.job_icon || '💼' };
                          const lvl = Math.min(3, Math.max(1, Number(j.last_level || 1)));
                          return (
                            <article className="nx-prof-item" key={j.id}>
                              <div className="nx-prof-job-thumb">
                                {m.image ? <img src={m.image} alt="" /> : <span>{m.icon}</span>}
                              </div>
                              <div className="nx-prof-item-main">
                                <b>{formatJobTitle(j, m)}</b>
                                <small>
                                  {fa
                                    ? `مدت: ${formatDurationSince(j.started_at, j.ended_at, true)} · آخرین سطح: لول ${lvl.toLocaleString('fa-IR')}`
                                    : `${formatDurationSince(j.started_at, j.ended_at, false)} · LVL ${lvl}`}
                                </small>
                              </div>
                              <span className={`nx-prof-status ${j.end_reason === 'dismissed' ? 'is-err' : 'is-neutral'}`}>
                                {endReasonLabel(j.end_reason, fa)}
                              </span>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          ) : isOwnProfile && activeTab === 'account' ? (
            <div className="nx-prof-account-grid">
              {/* 1. Change Email */}
              <form className="nx-prof-form-card" onSubmit={handleEmailSubmit}>
                <h3>{fa ? 'تغییر ایمیل' : 'Change Email'}</h3>
                <div className="nx-prof-current-line">
                  <small>{fa ? 'ایمیل فعلی:' : 'Current:'}</small>
                  <b dir="ltr">{profile?.maskedEmail || '—'}</b>
                </div>
                <input
                  type="email"
                  autoComplete="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder={fa ? 'ایمیل جدید' : 'New email address'}
                  required
                />
                {feedback?.scope === 'email' && (
                  <div className={`nx-prof-msg ${feedback.type === 'success' ? 'is-ok' : 'is-err'}`} role="status">
                    {feedback.text}
                  </div>
                )}
                <button type="submit" disabled={emailBusy || !newEmail.trim()}>
                  {emailBusy ? (fa ? 'در حال ثبت…' : 'Saving…') : (fa ? 'تغییر ایمیل' : 'UPDATE EMAIL')}
                </button>
              </form>

              {/* 2. Change Username */}
              <form className="nx-prof-form-card" onSubmit={handleUsernameSubmit}>
                <h3>{fa ? 'تغییر نام کاربری' : 'Change Username'}</h3>
                <div className="nx-prof-current-line">
                  <small>{fa ? 'فعلی:' : 'Current:'}</small>
                  <b dir="ltr">{displayUsername || '—'}</b>
                </div>
                <input
                  type="text"
                  autoComplete="username"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder={fa ? 'نام کاربری جدید (۳ تا ۲۴ حرف)' : 'New username (3–24 chars)'}
                  minLength={3}
                  maxLength={24}
                  required
                />
                {usernameStatus !== 'idle' && (
                  <small className={`nx-prof-avail is-${usernameStatus}`}>
                    {usernameStatus === 'checking' && (fa ? 'در حال بررسی تکراری نبودن…' : 'Checking availability…')}
                    {usernameStatus === 'available' && (fa ? 'نام کاربری آزاد است ✓' : 'Available ✓')}
                    {usernameStatus === 'taken' && (fa ? 'این نام کاربری قبلاً ثبت شده ✕' : 'Already taken ✕')}
                    {usernameStatus === 'invalid' && (fa ? 'فقط حروف انگلیسی، عدد یا _ (۳ تا ۲۴ کاراکتر)' : '3–24 letters, numbers, or _')}
                  </small>
                )}
                {feedback?.scope === 'username' && (
                  <div className={`nx-prof-msg ${feedback.type === 'success' ? 'is-ok' : 'is-err'}`} role="status">
                    {feedback.text}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={usernameBusy || !newUsername.trim() || usernameStatus === 'taken' || usernameStatus === 'invalid' || usernameStatus === 'checking'}
                >
                  {usernameBusy ? (fa ? 'در حال ثبت…' : 'Saving…') : (fa ? 'ثبت تغییرات' : 'SAVE USERNAME')}
                </button>
              </form>

              {/* 3. Change Password */}
              <form className="nx-prof-form-card is-wide" onSubmit={handlePasswordSubmit}>
                <h3>{fa ? 'تغییر رمز عبور' : 'Change Password'}</h3>
                <div className="nx-prof-pw-grid">
                  <div className="nx-prof-pw-wrap">
                    <input
                      type={showCurrentPw ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder={fa ? 'رمز عبور فعلی (اختیاری)' : 'Current password (optional)'}
                    />
                    <button type="button" onClick={() => setShowCurrentPw((v) => !v)} aria-label={fa ? 'نمایش یا مخفی کردن رمز' : 'Toggle password'}>
                      <EyeIcon open={showCurrentPw} />
                    </button>
                  </div>
                  <div className="nx-prof-pw-wrap">
                    <input
                      type={showNewPw ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder={fa ? 'رمز عبور جدید (حداقل ۸ کاراکتر)' : 'New password (min 8)'}
                      minLength={8}
                      required
                    />
                    <button type="button" onClick={() => setShowNewPw((v) => !v)} aria-label={fa ? 'نمایش یا مخفی کردن رمز' : 'Toggle password'}>
                      <EyeIcon open={showNewPw} />
                    </button>
                  </div>
                  <div className="nx-prof-pw-wrap">
                    <input
                      type={showConfirmPw ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder={fa ? 'تکرار رمز عبور جدید' : 'Confirm new password'}
                      minLength={8}
                      required
                    />
                    <button type="button" onClick={() => setShowConfirmPw((v) => !v)} aria-label={fa ? 'نمایش یا مخفی کردن رمز' : 'Toggle password'}>
                      <EyeIcon open={showConfirmPw} />
                    </button>
                  </div>
                </div>
                {feedback?.scope === 'password' && (
                  <div className={`nx-prof-msg ${feedback.type === 'success' ? 'is-ok' : 'is-err'}`} role="status">
                    {feedback.text}
                  </div>
                )}
                <button type="submit" disabled={pwBusy || !newPassword || !confirmPassword}>
                  {pwBusy ? (fa ? 'در حال تغییر…' : 'Updating…') : (fa ? 'تغییر رمز عبور' : 'UPDATE PASSWORD')}
                </button>
              </form>
              <div className="nx-prof-account-signout">
                <button type="button" onClick={onSignOut}>{fa ? 'خروج از حساب کاربری' : 'SIGN OUT OF ACCOUNT'}</button>
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
