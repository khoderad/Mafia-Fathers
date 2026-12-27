import { useEffect, useRef, useState } from 'react';
import ThreeCityPreview from './ThreeCityPreview.jsx';
import { supabase } from './supabaseClient';
import AuthGate, { ResetPassword } from './AuthGate.jsx';
import {
  GOVERNMENT_JOBS,
  ILLEGAL_JOBS,
  STORE_CATEGORIES,
  STORE_JOB_TYPES,
  TAXI_JOB_CONFIG,
  confirmGovernmentJob,
  formatMoney,
  loadEconomySnapshot,
  loadGovernmentJobInquiry,
  loadIllegalJobStatus,
  loadJobSummary,
  loadOwnedProperties,
  loadOwnedVehicles,
  loadStoreJobInquiry,
  loadTaxiJobInquiry,
  propertyUseLabel,
  registerIllegalJob,
  registerStoreJob,
  registerTaxiJob,
  vehicleStatusLabel,
} from './services/playerData.js';
import {
  REALTOR_JOB_CONFIG,
  buyRealtorListing,
  cancelRealtorListing,
  createRealtorListing,
  formatStarString,
  loadRealtorDirectory,
  loadRealtorInquiry,
  loadRealtorMarketplace,
  rateRealtorListing,
  registerRealtorJob,
} from './services/realtorData.js';
import './nexora-login.css';
import './owned-jobs.css';
import './family-panel.css';
import './building-panels.css';
import './building-units-panel.css';
import './safe-panel.css';
import './commercial-units-panel.css';
import './city-directory.css';
import './social-hub.css';
import ProfilePanel from './components/ProfilePanel.jsx';
import AdminCenter from './components/AdminCenter.jsx';
import FamilyPanel from './components/FamilyPanel.jsx';
import CityBuildingModal from './components/CityBuildingPanels.jsx';
import BuildingUnitsPanel from './components/BuildingUnitsPanel.jsx';
import CommercialUnitsPanel from './components/CommercialUnitsPanel.jsx';
import CityDirectoryPanel from './components/CityDirectoryPanel.jsx';
import FamiliesHubModal from './components/FamiliesHubModal.jsx';
import WealthLeaderboardModal from './components/WealthLeaderboardModal.jsx';
import NexoraMobile from './components/NexoraMobile.jsx';
import SafePanel from './components/SafePanel.jsx';
import OwnedJobView from './components/OwnedJobPanels.jsx';
import { clearCriminalRecordWithNC, loadOwnedJobsBundle } from './services/ownedJobsData.js';
import { loadMyFamilyInvites, respondFamilyInvite } from './services/familyData.js';
import { loadFamilyPendingJoinRequests, reviewFamilyJoinRequest } from './services/socialHubData.js';
import { loadOwnedMobilesAndJewelry, loadShopDirectory } from './services/buildingPanelsData.js';
import CarDealerShowroom from './components/CarDealerShowroom.jsx';
import { isOwnerEmailClientHint, pingPlayerPresence } from './services/adminData.js';
const readLevels = () => {
  try { return { master:70, city:60, music:80, ...JSON.parse(localStorage.getItem('mf-sound-levels') || '{}') }; }
  catch { return { master:70, city:60, music:80 }; }
};
const isPreviewBypass = import.meta.env.VITE_LANDSCAPE_PREVIEW === 'true';

export default function LandscapePreview() {
  const [selectedBuilding, setSelectedBuilding] = useState(null);
  const [residentialCatalog, setResidentialCatalog] = useState([]);
  const [allBuildingsCatalog, setAllBuildingsCatalog] = useState([]);
  const [commercialBuilding, setCommercialBuilding] = useState(null);
  const [apartmentBuilding, setApartmentBuilding] = useState(null);
  const [apartmentUnits, setApartmentUnits] = useState([]);
  const [apartmentBusy, setApartmentBusy] = useState(false);
  const [apartmentNotice, setApartmentNotice] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [infoModal, setInfoModal] = useState(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [managementOpen, setManagementOpen] = useState(false);
  const [managementSection, setManagementSection] = useState('home');
  const [myPropertiesOpen, setMyPropertiesOpen] = useState(false);
  const [myParkingOpen, setMyParkingOpen] = useState(false);
  const [parkingDealerView, setParkingDealerView] = useState(null);
  const [parkingDealers, setParkingDealers] = useState([]);
  const [parkingDealersLoading, setParkingDealersLoading] = useState(false);
  const [selectedParkingDealer, setSelectedParkingDealer] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [viewedProfileUserId, setViewedProfileUserId] = useState(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [myJobOpen, setMyJobOpen] = useState(false);
  const [familyPanelOpen, setFamilyPanelOpen] = useState(false);
  const [activeBuildingPanel, setActiveBuildingPanel] = useState(null);
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [directoryBizState, setDirectoryBizState] = useState({ stores: [], taxis: [], units: [] });
  const [familiesHubOpen, setFamiliesHubOpen] = useState(false);
  const [wealthHubOpen, setWealthHubOpen] = useState(false);
  const [familyJoinRequests, setFamilyJoinRequests] = useState([]);
  const [familyJoinBusyId, setFamilyJoinBusyId] = useState('');
  const [ownedMobiles, setOwnedMobiles] = useState([]);
  const [ownedJewelry, setOwnedJewelry] = useState([]);
  const [familyInvites, setFamilyInvites] = useState([]);
  const [familyInviteBusyId, setFamilyInviteBusyId] = useState('');
  const [familyRefreshKey, setFamilyRefreshKey] = useState(0);
  const [ownedJobsBundle, setOwnedJobsBundle] = useState(null);
  const [myJobViewMode, setMyJobViewMode] = useState('owned');
  const [activeOwnedJobId, setActiveOwnedJobId] = useState('');
  const [nexoraMobileOpen, setNexoraMobileOpen] = useState(false);
  const [nexoraMobileApp, setNexoraMobileApp] = useState('home');
  const [mobileUnreadCount, setMobileUnreadCount] = useState(0);
  const openNexoraMobile = (app = 'home') => {
    setNexoraMobileApp(app);
    setNexoraMobileOpen(true);
  };
  const [ncClearBusy, setNcClearBusy] = useState(false);
  const [plusTabNotice, setPlusTabNotice] = useState('');
  const [jobPortalTab, setJobPortalTab] = useState('government');
  const [selectedGovJob, setSelectedGovJob] = useState('hospital');
  const [acceptedGovTerms, setAcceptedGovTerms] = useState(false);
  const [jobInquiry, setJobInquiry] = useState(null);
  const [jobInquiryLoading, setJobInquiryLoading] = useState(false);
  const [jobConfirmBusy, setJobConfirmBusy] = useState(false);
  const [jobNotice, setJobNotice] = useState(null);
  const [selectedStoreType, setSelectedStoreType] = useState('regular_store');
  const [storeName, setStoreName] = useState('');
  const [storeCategory, setStoreCategory] = useState('jewelry');
  const [selectedStoreUnitId, setSelectedStoreUnitId] = useState('');
  const [acceptedStoreTerms, setAcceptedStoreTerms] = useState(false);
  const [storeInquiry, setStoreInquiry] = useState(null);
  const [storeInquiryLoading, setStoreInquiryLoading] = useState(false);
  const [storeConfirmBusy, setStoreConfirmBusy] = useState(false);
  const [storeNotice, setStoreNotice] = useState(null);
  const [taxiCompanyName, setTaxiCompanyName] = useState('');
  const [selectedTaxiUnitId, setSelectedTaxiUnitId] = useState('');
  const [acceptedTaxiTerms, setAcceptedTaxiTerms] = useState(false);
  const [taxiInquiry, setTaxiInquiry] = useState(null);
  const [taxiInquiryLoading, setTaxiInquiryLoading] = useState(false);
  const [taxiConfirmBusy, setTaxiConfirmBusy] = useState(false);
  const [taxiNotice, setTaxiNotice] = useState(null);
  const [selectedIllegalJob, setSelectedIllegalJob] = useState('');
  const [acceptedIllegalTerms, setAcceptedIllegalTerms] = useState(false);
  const [illegalStatus, setIllegalStatus] = useState(null);
  const [illegalLoading, setIllegalLoading] = useState(false);
  const [illegalConfirmBusy, setIllegalConfirmBusy] = useState(false);
  const [illegalNotice, setIllegalNotice] = useState(null);
  const [realtorSubTab, setRealtorSubTab] = useState('office');
  const [selectedRealtorUnitId, setSelectedRealtorUnitId] = useState('');
  const [acceptedRealtorTerms, setAcceptedRealtorTerms] = useState(false);
  const [realtorInquiry, setRealtorInquiry] = useState(null);
  const [realtorLoading, setRealtorLoading] = useState(false);
  const [realtorConfirmBusy, setRealtorConfirmBusy] = useState(false);
  const [realtorNotice, setRealtorNotice] = useState(null);
  const [realtorMarket, setRealtorMarket] = useState({ activeListings: [], myListedUnitIds: [], unratedPurchases: [], myAgentListings: [], realtors: [], tableReady: false });
  const [realtorMarketLoading, setRealtorMarketLoading] = useState(false);
  const [realtorDir, setRealtorDir] = useState([]);
  const [realtorDirLoading, setRealtorDirLoading] = useState(false);
  const [pickedRealtor, setPickedRealtor] = useState(null);
  const [listingConfirmBusy, setListingConfirmBusy] = useState(false);
  const [listingNotice, setListingNotice] = useState(null);
  const [buyBusyId, setBuyBusyId] = useState('');
  const [ratingModal, setRatingModal] = useState(null);
  const [ratingValue, setRatingValue] = useState(5);
  const [ratingBusy, setRatingBusy] = useState(false);
  const [ownedProperties, setOwnedProperties] = useState([]);
  const [propertiesLoading, setPropertiesLoading] = useState(false);
  const [propertiesError, setPropertiesError] = useState('');
  const [ownedVehicles, setOwnedVehicles] = useState([]);
  const [vehiclesLoading, setVehiclesLoading] = useState(false);
  const [vehiclesError, setVehiclesError] = useState('');
  const [economySnapshot, setEconomySnapshot] = useState(null);
  const [jobSummary, setJobSummary] = useState(null);
  const [jobLoading, setJobLoading] = useState(false);
  const [vehicleAction, setVehicleAction] = useState(null);
  const [vehicleRecipient, setVehicleRecipient] = useState('');
  const [propertyAction, setPropertyAction] = useState(null);
  const [transferUsername, setTransferUsername] = useState('');
  const [chatTab, setChatTab] = useState('family');
  const [chatSession, setChatSession] = useState(null);
  const openPlayerProfile = (targetUserId) => {
    const cleanId = targetUserId ? String(targetUserId).trim() : '';
    if (!cleanId) return;
    if (chatSession?.user?.id && cleanId === chatSession.user.id) {
      setViewedProfileUserId(null);
      setProfileOpen(true);
    } else {
      setViewedProfileUserId(cleanId);
    }
  };
  const [authReady, setAuthReady] = useState(() => !supabase || isPreviewBypass);
  const [gameLoading, setGameLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const loadingStartedAtRef = useRef(Date.now());
  const loadingHideTimerRef = useRef(null);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [chatProfile, setChatProfile] = useState(null);
  const [chatFamily, setChatFamily] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatDraft, setChatDraft] = useState('');
  const [chatEmail, setChatEmail] = useState('');
  const [chatPassword, setChatPassword] = useState('');
  const [chatAuthBusy, setChatAuthBusy] = useState(false);
  const [chatBusy, setChatBusy] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const [themeMode, setThemeMode] = useState(() => localStorage.getItem('mf-theme-mode') || 'auto');
  const [soundEnabled, setSoundEnabled] = useState(() => localStorage.getItem('mf-sound-enabled') !== 'false');
  const [soundLevels, setSoundLevels] = useState(readLevels);
  const [language, setLanguage] = useState(() => localStorage.getItem('mf-language') || 'fa');
  const fa = language === 'fa';
  const chatMessagesRef = useRef(null);

  useEffect(() => {
    if (!chatOpen) return;
    const el = chatMessagesRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chatOpen, chatTab, chatMessages.length]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      if (viewedProfileUserId) setViewedProfileUserId(null);
      else if (nexoraMobileOpen) setNexoraMobileOpen(false);
      else if (infoModal) setInfoModal(null);
      else if (familiesHubOpen) setFamiliesHubOpen(false);
      else if (wealthHubOpen) setWealthHubOpen(false);
      else if (vehicleAction) setVehicleAction(null);
      else if (propertyAction) setPropertyAction(null);
      else if (directoryOpen) setDirectoryOpen(false);
      else if (commercialBuilding) setCommercialBuilding(null);
      else if (apartmentBuilding) setApartmentBuilding(null);
      else if (settingsOpen) setSettingsOpen(false);
      else if (adminOpen) setAdminOpen(false);
      else if (profileOpen) setProfileOpen(false);
      else if (activeBuildingPanel) setActiveBuildingPanel(null);
      else if (familyPanelOpen) setFamilyPanelOpen(false);
      else if (myJobOpen) setMyJobOpen(false);
      else if (myPropertiesOpen) setMyPropertiesOpen(false);
      else if (myParkingOpen) setMyParkingOpen(false);
      else if (managementOpen) setManagementOpen(false);
      else if (chatOpen) setChatOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewedProfileUserId, nexoraMobileOpen, infoModal, familiesHubOpen, wealthHubOpen, vehicleAction, propertyAction, directoryOpen, commercialBuilding, apartmentBuilding, settingsOpen, adminOpen, profileOpen, activeBuildingPanel, familyPanelOpen, myJobOpen, myPropertiesOpen, myParkingOpen, managementOpen, chatOpen]);

  useEffect(() => {
    const uid = chatSession?.user?.id;
    if (!supabase || !uid) { setMobileUnreadCount(0); return undefined; }
    let alive = true;
    const loadCount = async () => {
      const { count, error } = await supabase
        .from('player_notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', uid)
        .eq('is_read', false);
      if (alive && !error) setMobileUnreadCount(Number(count || 0));
    };
    loadCount();
    const channel = supabase
      .channel(`nxm-notif-count-${uid}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'player_notifications', filter: `user_id=eq.${uid}` }, loadCount)
      .subscribe();
    return () => { alive = false; supabase.removeChannel(channel); };
  }, [chatSession?.user?.id]);

  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return undefined;
    }
    let alive = true;
    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (!alive) return;
        if (error) setChatError(error.message);
        setChatSession(data?.session || null);
        setAuthReady(true);
      })
      .catch((error) => {
        if (!alive) return;
        setChatError(error?.message || 'Auth initialization failed.');
        setAuthReady(true);
      });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setChatSession(session || null);
      setAuthReady(true);
      if (event === 'PASSWORD_RECOVERY') setRecoveryMode(true);
      else if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') setRecoveryMode(false);
      if (!session) {
        setChatProfile(null);
        setChatFamily(null);
        setChatMessages([]);
      }
    });
    return () => { alive = false; subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    let alive = true;
    async function loadChatIdentity() {
      if (!supabase || !chatSession?.user?.id) {
        setChatProfile(null);
        setChatFamily(null);
        return;
      }
      const userId = chatSession.user.id;
      let [{ data: profile }, { data: membership, error: membershipError }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
        supabase.from('family_memberships').select('family_id,role').eq('user_id', userId).maybeSingle()
      ]);
      if (!alive) return;
      const meta = chatSession.user.user_metadata || {};
      if (!profile) {
        const suggested = (meta.username || chatSession.user.email?.split('@')[0] || 'Player')
          .replace(/[^A-Za-z0-9_]/g, '').slice(0, 24) || 'Player';
        const { data: created, error: createError } = await supabase
          .from('profiles')
          .insert({ id: userId, username: suggested, family_name: meta.family_name || 'New Family' })
          .select('*')
          .maybeSingle();
        if (!createError && created) profile = created;
      }
      if (!alive) return;
      setChatProfile({
        ...(profile || { id: userId, username: meta.username || chatSession.user.email?.split('@')[0] || 'PLAYER' }),
        avatar_url: profile?.avatar_url || meta.avatar_url || null,
      });
      if (membershipError) {
        setChatError(membershipError.message);
        setChatFamily(null);
        return;
      }
      if (!membership?.family_id) {
        setChatFamily(null);
        return;
      }
      const { data: family, error } = await supabase.from('families').select('id,name').eq('id', membership.family_id).maybeSingle();
      if (!alive) return;
      if (error) setChatError(error.message);
      setChatFamily(family ? { ...family, role: membership.role } : null);
    }
    loadChatIdentity();
    return () => { alive = false; };
  }, [chatSession?.user?.id]);

  // Live online presence heartbeat for signed-in players (powers Admin Center online counter).
  useEffect(() => {
    if (!supabase || !chatSession?.user?.id) return undefined;
    pingPlayerPresence();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') pingPlayerPresence();
    }, 45_000);
    const onVis = () => {
      if (document.visibilityState === 'visible') pingPlayerPresence();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [chatSession?.user?.id]);

  useEffect(() => {
    if (!supabase || !chatOpen || !chatSession?.user?.id) return undefined;
    let alive = true;
    async function loadMessages() {
      if (chatTab === 'family' && !chatFamily?.id) {
        setChatMessages([]);
        setChatLoading(false);
        return;
      }
      setChatLoading(true);
      let query = supabase.from('player_chat_messages')
        .select('id,sender_id,channel,family_id,body,created_at')
        .eq('channel', chatTab)
        .order('created_at', { ascending: false })
        .limit(80);
      query = chatTab === 'global' ? query.is('family_id', null) : query.eq('family_id', chatFamily.id);
      const { data, error } = await query;
      if (!alive) return;
      if (error) {
        setChatError(error.message);
        setChatLoading(false);
        return;
      }
      const rows = data || [];
      const senderIds = [...new Set(rows.map(row => row.sender_id))];
      const { data: senders, error: senderError } = senderIds.length
        ? await supabase.from('profiles').select('id,username').in('id', senderIds)
        : { data: [], error: null };
      if (!alive) return;
      if (senderError) setChatError(senderError.message);
      const names = Object.fromEntries((senders || []).map(sender => [sender.id, sender.username]));
      setChatMessages(rows.reverse().map(row => ({
        ...row,
        username: names[row.sender_id] || (row.sender_id === chatSession.user.id ? chatProfile?.username : 'PLAYER') || 'PLAYER'
      })));
      setChatLoading(false);
    }
    loadMessages();
    const filter = chatTab === 'family' && chatFamily?.id
      ? `family_id=eq.${chatFamily.id}`
      : `channel=eq.${chatTab}`;
    const channel = supabase.channel('nexora-chat-' + chatTab + '-' + (chatTab === 'family' ? chatFamily?.id || 'none' : 'global'))
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'player_chat_messages', filter }, async (payload) => {
        const row = payload?.new;
        if (!row || !alive) return;
        if (chatTab === 'global' && (row.channel !== 'global' || row.family_id !== null)) return;
        if (chatTab === 'family' && (row.channel !== 'family' || row.family_id !== chatFamily?.id)) return;
        let username = row.sender_id === chatSession.user.id ? chatProfile?.username : null;
        if (!username) {
          const { data: sender } = await supabase.from('profiles').select('username').eq('id', row.sender_id).maybeSingle();
          username = sender?.username || 'PLAYER';
        }
        if (!alive) return;
        setChatMessages((prev) => prev.some((m) => m.id === row.id) ? prev : [...prev.slice(-79), { ...row, username }]);
      })
      .subscribe();
    return () => { alive = false; supabase.removeChannel(channel); };
  }, [chatOpen, chatTab, chatSession?.user?.id, chatFamily?.id, chatProfile?.username]);

  // Load pending join requests inside Family Chat (server RPC returns rows ONLY for leader/counselor/official)
  useEffect(() => {
    if (!supabase || !chatOpen || chatTab !== 'family' || !chatFamily?.id || !chatSession?.user?.id) {
      setFamilyJoinRequests([]);
      return undefined;
    }
    let alive = true;
    const refreshReqs = () => {
      loadFamilyPendingJoinRequests(chatFamily.id).then((rows) => {
        if (alive) setFamilyJoinRequests(rows);
      });
    };
    refreshReqs();
    const ch = supabase
      .channel(`nexora-family-join-reqs-${chatFamily.id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'family_join_requests',
        filter: `family_id=eq.${chatFamily.id}`,
      }, refreshReqs)
      .subscribe();
    return () => { alive = false; supabase.removeChannel(ch); };
  }, [chatOpen, chatTab, chatFamily?.id, chatSession?.user?.id, familyRefreshKey]);

  async function signInForChat(event) {
    event.preventDefault();
    if (!supabase || chatAuthBusy) return;
    setChatAuthBusy(true);
    setChatError('');
    const { error } = await supabase.auth.signInWithPassword({
      email: chatEmail.trim(),
      password: chatPassword
    });
    setChatAuthBusy(false);
    if (error) setChatError(error.message);
    else setChatPassword('');
  }

  async function sendChatMessage(event) {
    event.preventDefault();
    const body = chatDraft.trim();
    if (!supabase || !chatSession?.user?.id || !body || chatBusy || body.length > 1000) return;
    if (chatTab === 'family' && !chatFamily?.id) {
      setChatError(fa ? 'برای استفاده از چت فمیلی ابتدا عضو یک خانواده شو.' : 'Join a family to use Family Chat.');
      return;
    }
    setChatBusy(true);
    setChatError('');
    const { error } = await supabase.from('player_chat_messages').insert({
      sender_id: chatSession.user.id,
      channel: chatTab,
      family_id: chatTab === 'family' ? chatFamily.id : null,
      body
    });
    setChatBusy(false);
    if (error) {
      setChatError(error.message);
      return;
    }
    setChatDraft('');
  }

  useEffect(() => {
    if (!supabase || !chatSession?.user?.id) {
      setResidentialCatalog([]);
      setAllBuildingsCatalog([]);
      return undefined;
    }
    let alive = true;
    supabase.from('residential_buildings')
      .select('*, city_streets(label)')
      .then(({ data, error }) => {
        if (!alive) return;
        if (error) { console.error('Buildings catalog load failed:', error.message); return; }
        const rows = data || [];
        setAllBuildingsCatalog(rows);
        setResidentialCatalog(rows.filter((b) => b.building_type === 'residential' && b.visual_lot_index != null));
      });
    return () => { alive = false; };
  }, [chatSession?.user?.id]);

  async function refreshOwnedProperties(catalogOverride = residentialCatalog) {
    const userId = chatSession?.user?.id;
    if (!supabase || !userId) { setOwnedProperties([]); return; }
    setPropertiesLoading(true);
    setPropertiesError('');
    const { data, error } = await loadOwnedProperties(userId, catalogOverride);
    if (error) setPropertiesError(error);
    else setOwnedProperties(data);
    setPropertiesLoading(false);
  }

  async function refreshOwnedVehicles() {
    const userId = chatSession?.user?.id;
    if (!supabase || !userId) { setOwnedVehicles([]); return; }
    setVehiclesLoading(true);
    setVehiclesError('');
    const { data, error } = await loadOwnedVehicles(userId);
    if (error) setVehiclesError(error);
    else setOwnedVehicles(data);
    setVehiclesLoading(false);
  }

  async function openParkingDealerDirectory() {
    setParkingDealerView('list');
    setSelectedParkingDealer(null);
    setParkingDealersLoading(true);
    const rows = await loadShopDirectory();
    setParkingDealers((Array.isArray(rows) ? rows : []).filter((store) => store.store_type === 'car_dealer' && store.id));
    setParkingDealersLoading(false);
  }

  async function refreshEconomyAndJobs() {
    const userId = chatSession?.user?.id;
    if (!supabase || !userId) { setEconomySnapshot(null); setJobSummary(null); return; }
    setJobLoading(true);
    const [eco, jobs] = await Promise.all([loadEconomySnapshot(), loadJobSummary(userId)]);
    if (!eco.error && eco.data) setEconomySnapshot(eco.data);
    if (!jobs.error && jobs.data) setJobSummary(jobs.data);
    setJobLoading(false);
  }

  async function refreshJobInquiry() {
    const userId = chatSession?.user?.id;
    if (!supabase || !userId) {
      setJobInquiry(null);
      return;
    }
    setJobInquiryLoading(true);
    const inq = await loadGovernmentJobInquiry(userId);
    setJobInquiry(inq);
    if (inq?.activeCareerId && GOVERNMENT_JOBS.some((j) => j.id === inq.activeCareerId)) {
      setSelectedGovJob(inq.activeCareerId);
    }
    setJobInquiryLoading(false);
  }

  async function refreshOwnedJobs(forceSelectOwned = false) {
    const userId = chatSession?.user?.id;
    if (!supabase || !userId) {
      setOwnedJobsBundle(null);
      return null;
    }
    const bundle = await loadOwnedJobsBundle(userId);
    setOwnedJobsBundle(bundle);
    if (bundle.jobs.length > 0) {
      setActiveOwnedJobId((prev) => (bundle.jobs.some((j) => j.id === prev) ? prev : bundle.jobs[0].id));
      if (forceSelectOwned) setMyJobViewMode('owned');
    } else {
      setMyJobViewMode('picker');
    }
    return bundle;
  }

  async function handleClearCriminalRecord() {
    if (ncClearBusy) return;
    setNcClearBusy(true);
    setJobNotice(null);
    const res = await clearCriminalRecordWithNC();
    setNcClearBusy(false);
    if (!res.ok) {
      setJobNotice({ type: 'error', text: res.error });
      return;
    }
    setJobNotice({
      type: 'success',
      text: fa
        ? `سوءپیشینه با پرداخت ${formatMoney(res.data?.cost || 0, true)} سکه NC پاک شد.`
        : `Criminal record cleared (${res.data?.cost || 0} NC).`,
    });
    await Promise.all([refreshJobInquiry(), refreshOwnedJobs(), refreshEconomyAndJobs()]);
  }

  async function handleConfirmGovJob() {
    if (!selectedGovJob || !acceptedGovTerms || jobConfirmBusy) return;
    if (!chatSession?.user?.id) {
      setJobNotice({ type: 'error', text: fa ? 'برای ثبت شغل دولتی ابتدا وارد حساب کاربری شوید.' : 'Sign in to register a government job.' });
      return;
    }
    if (ownedJobsBundle?.hasIllegalJob) {
      setJobNotice({ type: 'error', text: fa ? 'شغل دولتی و شغل غیرقانونی هم‌زمان قابل انتخاب نیستند.' : 'Government and illegal jobs are mutually exclusive.' });
      return;
    }
    if ((ownedJobsBundle?.jobs?.length || 0) >= 2 && !ownedJobsBundle?.hasGovJob) {
      setJobNotice({ type: 'error', text: fa ? 'حداکثر ۲ شغل قابل ثبت است.' : 'Maximum 2 jobs allowed.' });
      return;
    }
    setJobConfirmBusy(true);
    setJobNotice(null);
    const res = await confirmGovernmentJob(selectedGovJob, fa);
    setJobConfirmBusy(false);
    if (!res.ok) {
      setJobNotice({ type: 'error', text: res.error });
      return;
    }
    const chosen = GOVERNMENT_JOBS.find((j) => j.id === selectedGovJob);
    setJobNotice({
      type: 'success',
      text: fa
        ? `شغل «${chosen?.titleFa || selectedGovJob}» با موفقیت ثبت شد.`
        : `"${chosen?.titleEn || selectedGovJob}" confirmed successfully.`,
    });
    await Promise.all([refreshJobInquiry(), refreshEconomyAndJobs(), refreshOwnedJobs(true)]);
  }

  async function refreshStoreInquiry() {
    const userId = chatSession?.user?.id;
    if (!supabase || !userId) {
      setStoreInquiry(null);
      return;
    }
    setStoreInquiryLoading(true);
    const inq = await loadStoreJobInquiry(userId, residentialCatalog);
    setStoreInquiry(inq);
    const pool = selectedStoreType === 'gun_shop' ? inq.gunShopUnits : inq.shopUnits;
    setSelectedStoreUnitId((prev) => (pool.some((u) => u.id === prev) ? prev : (pool[0]?.id || '')));
    setStoreInquiryLoading(false);
  }

  async function handleConfirmStoreJob() {
    if (!acceptedStoreTerms || storeConfirmBusy) return;
    if (!chatSession?.user?.id) {
      setStoreNotice({ type: 'error', text: fa ? 'برای ثبت فروشگاه ابتدا وارد حساب کاربری شوید.' : 'Sign in first.' });
      return;
    }
    if (storeName.trim().length < 2) {
      setStoreNotice({ type: 'error', text: fa ? 'لطفاً نام معتبر (حداقل ۲ کاراکتر) وارد کنید.' : 'Enter a valid name (min 2 chars).' });
      return;
    }
    const pool = selectedStoreType === 'gun_shop' ? (storeInquiry?.gunShopUnits || []) : (storeInquiry?.shopUnits || []);
    const chosenUnitId = pool.some((u) => u.id === selectedStoreUnitId) ? selectedStoreUnitId : (pool[0]?.id || '');
    if (!chosenUnitId) {
      setStoreNotice({
        type: 'error',
        text: selectedStoreType === 'gun_shop'
          ? (fa ? 'ابتدا یک واحد خالی در سازه گان شاپ خریداری کنید.' : 'Buy a vacant Gun Shop unit first.')
          : (fa ? 'ابتدا یک واحد خالی در سازه شاپ خریداری کنید.' : 'Buy a vacant Shop unit first.'),
      });
      return;
    }
    if ((ownedJobsBundle?.jobs?.length || 0) >= 2) {
      setStoreNotice({ type: 'error', text: fa ? 'حداکثر ۲ شغل قابل ثبت است.' : 'Maximum 2 jobs allowed.' });
      return;
    }
    setStoreConfirmBusy(true);
    setStoreNotice(null);
    const res = await registerStoreJob({
      storeType: selectedStoreType,
      storeName: storeName.trim(),
      category: selectedStoreType === 'regular_store' ? storeCategory : null,
      unitId: chosenUnitId,
    }, fa);
    setStoreConfirmBusy(false);
    if (!res.ok) {
      setStoreNotice({ type: 'error', text: res.error });
      return;
    }
    const chosenStore = STORE_JOB_TYPES.find((s) => s.id === selectedStoreType);
    const fee = chosenStore?.licenseFee || (selectedStoreType === 'gun_shop' ? 2000 : selectedStoreType === 'car_dealer' ? 15000 : 1000);
    setStoreNotice({
      type: 'success',
      text: fa
        ? `شغل «${storeName.trim()}» با موفقیت ثبت شد و مبلغ ${formatMoney(fee, true)} دلار هزینه مجوز کسر گردید.`
        : `"${storeName.trim()}" registered. $${fee.toLocaleString('en-US')} license fee deducted.`,
    });
    setStoreName('');
    setAcceptedStoreTerms(false);
    await Promise.all([refreshStoreInquiry(), refreshEconomyAndJobs(), refreshOwnedProperties(), refreshOwnedJobs(true)]);
  }

  async function refreshTaxiInquiry() {
    const userId = chatSession?.user?.id;
    if (!supabase || !userId) {
      setTaxiInquiry(null);
      return;
    }
    setTaxiInquiryLoading(true);
    const inq = await loadTaxiJobInquiry(userId, residentialCatalog);
    setTaxiInquiry(inq);
    const pool = inq.taxiUnits || [];
    setSelectedTaxiUnitId((prev) => (pool.some((u) => u.id === prev) ? prev : (pool[0]?.id || '')));
    setTaxiInquiryLoading(false);
  }

  async function handleConfirmTaxiJob() {
    if (!acceptedTaxiTerms || taxiConfirmBusy) return;
    if (!chatSession?.user?.id) {
      setTaxiNotice({ type: 'error', text: fa ? 'برای ثبت شرکت تاکسیرانی ابتدا وارد حساب کاربری شوید.' : 'Sign in first.' });
      return;
    }
    if (taxiCompanyName.trim().length < 2) {
      setTaxiNotice({ type: 'error', text: fa ? 'لطفاً نام شرکت تاکسیرانی (حداقل ۲ کاراکتر) را وارد کنید.' : 'Enter a valid company name.' });
      return;
    }
    const pool = taxiInquiry?.taxiUnits || [];
    const chosenUnitId = pool.some((u) => u.id === selectedTaxiUnitId) ? selectedTaxiUnitId : (pool[0]?.id || '');
    if (!chosenUnitId) {
      setTaxiNotice({ type: 'error', text: fa ? 'ابتدا یک واحد خالی در سازه تاکسی خریداری کنید.' : 'Buy a vacant Taxi building unit first.' });
      return;
    }
    setTaxiConfirmBusy(true);
    setTaxiNotice(null);
    const res = await registerTaxiJob({
      companyName: taxiCompanyName.trim(),
      unitId: chosenUnitId,
    }, fa);
    setTaxiConfirmBusy(false);
    if (!res.ok) {
      setTaxiNotice({ type: 'error', text: res.error });
      return;
    }
    setTaxiNotice({
      type: 'success',
      text: fa
        ? `شرکت تاکسیرانی «${taxiCompanyName.trim()}» ثبت شد و مبلغ ${formatMoney(TAXI_JOB_CONFIG.licenseFee, true)} دلار هزینه مجوز کسر گردید.`
        : `"${taxiCompanyName.trim()}" registered. $${TAXI_JOB_CONFIG.licenseFee.toLocaleString('en-US')} license fee deducted.`,
    });
    setTaxiCompanyName('');
    setAcceptedTaxiTerms(false);
    await Promise.all([refreshTaxiInquiry(), refreshEconomyAndJobs(), refreshOwnedProperties()]);
  }

  async function refreshIllegalStatus() {
    const userId = chatSession?.user?.id;
    if (!supabase || !userId) {
      setIllegalStatus(null);
      return;
    }
    setIllegalLoading(true);
    const st = await loadIllegalJobStatus(userId);
    setIllegalStatus(st);
    setIllegalLoading(false);
  }

  async function handleConfirmIllegalJob() {
    if (!acceptedIllegalTerms || !selectedIllegalJob || illegalConfirmBusy) return;
    if (!chatSession?.user?.id) {
      setIllegalNotice({ type: 'error', text: fa ? 'برای ثبت شغل ابتدا وارد حساب کاربری شوید.' : 'Sign in first.' });
      return;
    }
    setIllegalConfirmBusy(true);
    setIllegalNotice(null);
    const res = await registerIllegalJob({
      jobType: selectedIllegalJob,
      acceptedTerms: acceptedIllegalTerms,
    }, fa);
    setIllegalConfirmBusy(false);
    if (!res.ok) {
      setIllegalNotice({ type: 'error', text: res.error });
      return;
    }
    const jobMeta = ILLEGAL_JOBS.find((j) => j.id === selectedIllegalJob);
    setIllegalNotice({
      type: 'success',
      text: fa
        ? `شغل غیرقانونی «${jobMeta?.titleFa || ''}» با موفقیت ثبت شد.`
        : `"${jobMeta?.titleEn || ''}" registered successfully.`,
    });
    setAcceptedIllegalTerms(false);
    await refreshIllegalStatus();
  }

  async function refreshRealtorAll() {
    const userId = chatSession?.user?.id;
    if (!supabase || !userId) {
      setRealtorInquiry(null);
      setRealtorMarket({ activeListings: [], myListedUnitIds: [], unratedPurchases: [], myAgentListings: [], realtors: [], tableReady: false });
      return;
    }
    setRealtorLoading(true);
    setRealtorMarketLoading(true);
    const [inq, mkt] = await Promise.all([
      loadRealtorInquiry(userId, residentialCatalog),
      loadRealtorMarketplace(userId, residentialCatalog),
    ]);
    setRealtorInquiry(inq);
    setSelectedRealtorUnitId((prev) => (inq.realtorUnits.some((u) => u.id === prev) ? prev : (inq.realtorUnits[0]?.id || '')));
    setRealtorMarket(mkt);
    setRealtorLoading(false);
    setRealtorMarketLoading(false);
  }

  async function handleConfirmRealtorJob() {
    if (!acceptedRealtorTerms || realtorConfirmBusy) return;
    if (!chatSession?.user?.id) {
      setRealtorNotice({ type: 'error', text: fa ? 'ابتدا وارد حساب کاربری خود شوید.' : 'Sign in first.' });
      return;
    }
    const pool = realtorInquiry?.realtorUnits || [];
    const chosenUnitId = pool.some((u) => u.id === selectedRealtorUnitId) ? selectedRealtorUnitId : (pool[0]?.id || '');
    if (!chosenUnitId) {
      setRealtorNotice({ type: 'error', text: fa ? 'ابتدا یک واحد خالی در ساختمان مشاور املاک خریداری کنید.' : 'Own a vacant Realtor Office unit first.' });
      return;
    }
    setRealtorConfirmBusy(true);
    setRealtorNotice(null);
    const res = await registerRealtorJob({ unitId: chosenUnitId, acceptedTerms: acceptedRealtorTerms }, fa);
    setRealtorConfirmBusy(false);
    if (!res.ok) {
      setRealtorNotice({ type: 'error', text: res.error });
      return;
    }
    setRealtorNotice({
      type: 'success',
      text: fa
        ? `شغل «مشاور املاک» ثبت شد و مبلغ ${formatMoney(REALTOR_JOB_CONFIG.licenseFee, true)} دلار کارمزد از حساب شما کسر گردید. موجودی جدید: $${Number(res.data?.balance ?? 0).toLocaleString('en-US')}`
        : `Realtor job registered. $${REALTOR_JOB_CONFIG.licenseFee} deducted.`,
    });
    setAcceptedRealtorTerms(false);
    await Promise.all([refreshRealtorAll(), refreshEconomyAndJobs(), refreshOwnedProperties(), refreshOwnedJobs(true)]);
  }

  async function handleOpenSellViaRealtor(item) {
    setPickedRealtor(null);
    setListingNotice(null);
    setPropertyAction({ kind: 'sell', item });
    setRealtorDirLoading(true);
    const { realtors } = await loadRealtorDirectory();
    const myId = chatSession?.user?.id;
    setRealtorDir((realtors || []).filter((r) => r.user_id !== myId));
    setRealtorDirLoading(false);
  }

  function handlePickRandomRealtor() {
    if (!realtorDir.length) {
      setListingNotice({ type: 'error', text: fa ? 'در حال حاضر مشاور املاک واجد شرایط فعالی در شهر وجود ندارد.' : 'No eligible active realtors found.' });
      return;
    }
    const chosen = realtorDir[Math.floor(Math.random() * realtorDir.length)];
    setPickedRealtor(chosen);
    setListingNotice(null);
  }

  async function handleConfirmListing() {
    if (!propertyAction?.item || !pickedRealtor || listingConfirmBusy) return;
    setListingConfirmBusy(true);
    setListingNotice(null);
    const res = await createRealtorListing({ unitId: propertyAction.item.id, realtorId: pickedRealtor.user_id }, fa);
    setListingConfirmBusy(false);
    if (!res.ok) {
      setListingNotice({ type: 'error', text: res.error });
      return;
    }
    setListingNotice({
      type: 'success',
      text: fa
        ? `ملک «${propertyAction.item.name}» با موفقیت به مشاور «${pickedRealtor.display_name}» سپرده شد. پرداخت پس از خرید توسط بازیکن دیگر انجام می‌شود.`
        : `Listed with ${pickedRealtor.display_name}. Payment settles when another player buys.`,
    });
    setPickedRealtor(null);
    await refreshRealtorAll();
  }

  async function handleCancelListing(listingId) {
    setBuyBusyId(listingId);
    const res = await cancelRealtorListing(listingId, fa);
    setBuyBusyId('');
    if (!res.ok) {
      setRealtorNotice({ type: 'error', text: res.error });
      return;
    }
    setRealtorNotice({ type: 'success', text: fa ? 'آگهی فروش با موفقیت لغو شد.' : 'Listing cancelled.' });
    await refreshRealtorAll();
  }

  async function handleBuyListing(listing) {
    if (buyBusyId) return;
    setBuyBusyId(listing.id);
    setRealtorNotice(null);
    const res = await buyRealtorListing(listing.id, fa);
    setBuyBusyId('');
    if (!res.ok) {
      setRealtorNotice({ type: 'error', text: res.error });
      return;
    }
    setRealtorNotice({
      type: 'success',
      text: fa
        ? `خرید ملک با موفقیت انجام شد! مبلغ $${Number(listing.sale_price).toLocaleString('en-US')} کسر و سند ملک به نام شما منتقل گردید.`
        : `Purchased! $${Number(listing.sale_price).toLocaleString('en-US')} paid and deed transferred.`,
    });
    setRatingValue(5);
    setRatingModal({ listingId: listing.id, realtorName: listing.realtorName, buildingName: listing.buildingName });
    await Promise.all([refreshRealtorAll(), refreshOwnedProperties(), refreshEconomyAndJobs()]);
  }

  async function handleSubmitRating() {
    if (!ratingModal || ratingBusy) return;
    setRatingBusy(true);
    const res = await rateRealtorListing(ratingModal.listingId, ratingValue, fa);
    setRatingBusy(false);
    if (!res.ok) {
      setRealtorNotice({ type: 'error', text: res.error });
      return;
    }
    setRealtorNotice({
      type: 'success',
      text: fa ? `امتیاز ${formatMoney(ratingValue, true)} ستاره برای مشاور «${ratingModal.realtorName}» ثبت شد.` : `Rated ${ratingValue} stars!`,
    });
    setRatingModal(null);
    await refreshRealtorAll();
  }

  useEffect(() => {
    if (!chatSession?.user?.id) {
      setOwnedProperties([]);
      setOwnedVehicles([]);
      setEconomySnapshot(null);
      setJobSummary(null);
      setJobInquiry(null);
      setStoreInquiry(null);
      setTaxiInquiry(null);
      setIllegalStatus(null);
      setRealtorInquiry(null);
      setOwnedJobsBundle(null);
      setOwnedMobiles([]);
      setOwnedJewelry([]);
      setRealtorMarket({ activeListings: [], myListedUnitIds: [], unratedPurchases: [], myAgentListings: [], realtors: [], tableReady: false });
      return;
    }
    refreshOwnedProperties();
    refreshOwnedVehicles();
    refreshEconomyAndJobs();
    refreshOwnedJobs(true);
    loadOwnedMobilesAndJewelry(chatSession.user.id).then((res) => {
      setOwnedMobiles(res.mobiles || []);
      setOwnedJewelry(res.jewelry || []);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatSession?.user?.id]);

  useEffect(() => {
    if (myJobOpen) {
      setJobNotice(null);
      setStoreNotice(null);
      setTaxiNotice(null);
      setIllegalNotice(null);
      setRealtorNotice(null);
      setPlusTabNotice('');
      setAcceptedGovTerms(false);
      setAcceptedStoreTerms(false);
      setAcceptedTaxiTerms(false);
      setAcceptedIllegalTerms(false);
      setAcceptedRealtorTerms(false);
      if (chatSession?.user?.id) {
        refreshJobInquiry();
        refreshStoreInquiry();
        refreshTaxiInquiry();
        refreshIllegalStatus();
        refreshRealtorAll();
        refreshEconomyAndJobs();
        refreshOwnedJobs(true);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myJobOpen]);

  useEffect(() => {
    if (!myJobOpen || jobPortalTab !== 'store' || !chatSession?.user?.id) return;
    if (storeInquiry) {
      const pool = selectedStoreType === 'gun_shop' ? storeInquiry.gunShopUnits : storeInquiry.shopUnits;
      setSelectedStoreUnitId((prev) => (pool.some((u) => u.id === prev) ? prev : (pool[0]?.id || '')));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedStoreType, jobPortalTab, myJobOpen]);

  useEffect(() => {
    if (myPropertiesOpen && chatSession?.user?.id) {
      refreshOwnedProperties();
      refreshRealtorAll();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myPropertiesOpen]);

  useEffect(() => {
    if (myParkingOpen && chatSession?.user?.id) refreshOwnedVehicles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myParkingOpen]);

  useEffect(() => {
    if (managementOpen && (managementSection === 'safe' || managementSection === 'job') && chatSession?.user?.id) {
      refreshEconomyAndJobs();
      if (managementSection === 'safe') {
        refreshOwnedProperties();
        refreshOwnedVehicles();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [managementOpen, managementSection]);

  async function openApartmentBuilding(building, { preserveNotice = false } = {}) {
    if (!building || !supabase) return;
    setApartmentBuilding(building);
    setApartmentBusy(true);
    if (!preserveNotice) setApartmentNotice('');
    const {data,error} = await supabase.from('residential_units')
      .select('id,building_id,unit_number,floor_number,price,owner_id,property_use')
      .eq('building_id',building.id)
      .lte('floor_number',building.floors)
      .order('floor_number',{ascending:false});
    if (error) {
      setApartmentNotice(fa ? 'بارگذاری واحدها ناموفق بود.' : 'Could not load apartment units.');
      setApartmentUnits([]);
      setApartmentBusy(false);
      return;
    }
    const ownerIds=[...new Set((data||[]).map(unit=>unit.owner_id).filter(Boolean))];
    const owners=ownerIds.length
      ? await supabase.from('profiles').select('id,username').in('id',ownerIds)
      : {data:[]};
    const ownerNames=Object.fromEntries((owners.data||[]).map(owner=>[owner.id,owner.username]));
    setApartmentUnits((data||[]).map(unit=>({...unit,owner_username:unit.owner_id?(ownerNames[unit.owner_id]||'PLAYER'):null})));
    setApartmentBusy(false);
  }

  async function buyApartmentUnit(unit) {
    if (!chatSession?.user?.id || unit.owner_id || apartmentBusy) return;
    setApartmentBusy(true);
    setApartmentNotice('');
    const {error}=await supabase.rpc('purchase_residential_unit_wallet_v1',{
      p_unit_id:unit.id,p_request_id:crypto.randomUUID()
    });
    if (error) {
      const message=error.message||'';
      const notice = message.includes('UNIT_ALREADY_SOLD')
        ? (fa?'این واحد به‌تازگی خریداری شده است.':'This unit was just purchased.')
        : message.includes('NOT_ENOUGH_CASH')
          ? (fa?'موجودی کافی نیست.':'Insufficient balance.')
          : (fa?'خرید انجام نشد: ':'Purchase failed: ')+message;
      setApartmentNotice(notice);
      await openApartmentBuilding(apartmentBuilding, { preserveNotice: true });
      return;
    }
    setApartmentNotice(fa?'واحد با موفقیت به نام شما ثبت شد.':'Unit successfully registered to your account.');
    await Promise.all([
      openApartmentBuilding(apartmentBuilding, { preserveNotice: true }),
      refreshOwnedProperties(),
      refreshEconomyAndJobs(),
    ]);
  }

  // Single shared building entry handler used by BOTH direct map clicks and City Directory navigation.
  function enterBuilding(detail) {
    if (!detail) return;
    const residential = ['home', 'largeHome', 'skylineHome'].includes(detail.type);
    const commercialTypes = ['shop', 'gunshop', 'taxi', 'realtor', 'tower'];
    const record = residentialCatalog.find((item) => Number(item.visual_lot_index) === Number(detail.lotIndex));
    window.dispatchEvent(new CustomEvent('mf-building-enter', { detail }));
    if (residential && record) {
      openApartmentBuilding(record);
    } else if (commercialTypes.includes(detail.type)) {
      const typeMatch = (b) => {
        const bt = String(b.building_type || '').toLowerCase();
        if (detail.type === 'gunshop') return bt.includes('gun');
        if (detail.type === 'taxi') return bt.includes('taxi');
        if (detail.type === 'realtor') return bt.includes('realtor') || bt.includes('real_estate');
        return bt === 'shop' || bt === 'commercial' || bt === 'retail' || bt === 'office';
      };
      const comRecord =
        allBuildingsCatalog.find((b) => b.visual_lot_index != null && Number(b.visual_lot_index) === Number(detail.lotIndex)) ||
        allBuildingsCatalog.find(typeMatch) ||
        null;
      setCommercialBuilding({
        ...(comRecord || {}),
        id: comRecord?.id || null,
        mapType: detail.type,
        floors: Number(comRecord?.floors) || (detail.type === 'tower' ? 5 : detail.type === 'taxi' ? 3 : 4),
      });
    } else if (['bank', 'townhall', 'police', 'hospital'].includes(detail.type)) {
      setActiveBuildingPanel(detail.type);
    }
  }

  const enterBuildingRef = useRef(enterBuilding);
  enterBuildingRef.current = enterBuilding;

  // Listen for ThreeCityPreview smooth camera arrival triggered by City Directory.
  useEffect(() => {
    const onArrived = (event) => {
      const detail = event?.detail;
      if (!detail || detail.openPanel === false) return;
      enterBuildingRef.current(detail);
    };
    window.addEventListener('mf-directory-arrived', onArrived);
    return () => window.removeEventListener('mf-directory-arrived', onArrived);
  }, []);

  // Load real active business categories whenever City Directory opens (non-blocking).
  useEffect(() => {
    if (!directoryOpen || !supabase) return undefined;
    let alive = true;
    Promise.all([
      supabase.from('player_store_jobs').select('store_type,category,status').eq('status', 'active'),
      supabase.from('player_taxi_companies').select('status').eq('status', 'active'),
      supabase.from('residential_units').select('business_status,business_type').eq('business_status', 'active'),
    ]).then(([sRes, tRes, uRes]) => {
      if (!alive) return;
      setDirectoryBizState({
        stores: sRes.error ? [] : (sRes.data || []),
        taxis: tRes.error ? [] : (tRes.data || []),
        units: uRes.error ? [] : (uRes.data || []),
      });
    }).catch(() => {});
    return () => { alive = false; };
  }, [directoryOpen]);

  useEffect(() => {
    if (!gameLoading) return undefined;
    const timer = window.setInterval(() => {
      const elapsed = Date.now() - loadingStartedAtRef.current;
      setLoadingProgress(Math.min(99, Math.floor((elapsed / 3000) * 99)));
    }, 30);
    return () => window.clearInterval(timer);
  }, [gameLoading]);

  useEffect(() => () => {
    if (loadingHideTimerRef.current) window.clearTimeout(loadingHideTimerRef.current);
  }, []);

  const handleGameReady = () => {
    if (!gameLoading || loadingHideTimerRef.current) return;
    const remaining = Math.max(0, 3000 - (Date.now() - loadingStartedAtRef.current));
    loadingHideTimerRef.current = window.setTimeout(() => {
      setLoadingProgress(100);
      loadingHideTimerRef.current = window.setTimeout(() => setGameLoading(false), 420);
    }, remaining);
  };

  useEffect(() => { localStorage.setItem('mf-theme-mode', themeMode); }, [themeMode]);
  useEffect(() => { localStorage.setItem('mf-sound-enabled', String(soundEnabled)); }, [soundEnabled]);
  useEffect(() => {
    localStorage.setItem('mf-sound-levels', JSON.stringify(soundLevels));
    window.dispatchEvent(new CustomEvent('mf-audio-settings-change', { detail: { enabled: soundEnabled, levels: soundLevels } }));
  }, [soundEnabled, soundLevels]);
  useEffect(() => { localStorage.setItem('mf-language', language); document.documentElement.lang = language; }, [language]);

  if (!authReady) return <main className="nexora-loading-screen"><div className="nexora-loading-progress" style={{'--loading-progress': `${loadingProgress}%`}}><span>{Math.round(loadingProgress)}%</span></div></main>;
  if (!supabase && !isPreviewBypass) {
    return (
      <main className="nexora-login-screen" dir={fa?'rtl':'ltr'}>
        <div className="nexora-login-shade"/>
        <section style={{position:'relative',zIndex:1,maxWidth:420,padding:24,borderRadius:14,background:'rgba(8,22,36,0.9)',border:'1px solid rgba(116,202,255,0.45)',color:'#fff',textAlign:'center'}}>
          <h1 style={{margin:'0 0 10px',color:'#ffd15c'}}>NEXORA CITY</h1>
          <p style={{margin:0,lineHeight:1.7}}>{fa?'تنظیمات اتصال به سرور (Supabase) یافت نشد. متغیرهای VITE_SUPABASE_URL و VITE_SUPABASE_PUBLISHABLE_KEY را بررسی کنید.':'Server configuration (Supabase) is missing. Check VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.'}</p>
        </section>
      </main>
    );
  }
  if (recoveryMode) return <ResetPassword onComplete={() => setRecoveryMode(false)} />;
  if (!chatSession && !isPreviewBypass) return <AuthGate />;

  return (
    <main className="app game-app landscape-preview-app">
      {gameLoading && <div className="nexora-loading-overlay" aria-label={fa ? 'در حال بارگذاری بازی' : 'Loading game'}><div className="nexora-loading-progress" style={{'--loading-progress': `${loadingProgress}%`}}><span>{Math.round(loadingProgress)}%</span></div></div>}
      <section className="content-grid city-screen">
        <div className="city-panel map-full-panel">
          <div className="panel-heading map-heading" style={{ position: 'absolute', zIndex: 100, pointerEvents: 'none' }}>
            <div><p className="eyebrow">NEXORA CITY · THREE.JS</p><h2>YOUR CITY</h2></div>
          </div>
          <div className="landscape-renderer-viewport">
            <ThreeCityPreview onSelect={detail => { setSelectedBuilding(detail); }} onReady={handleGameReady} themeMode={themeMode} />
          </div>
          {selectedBuilding && <button type="button" className="mf-building-enter-button" aria-label={fa?'ورود':'Enter'} onClick={() => enterBuilding(selectedBuilding)}>
            {(() => {
              const type = selectedBuilding.type;
              const paths = {
                home: <><path d="M3 10.8 12 3l9 7.8v9.1a1.1 1.1 0 0 1-1.1 1.1H4.1A1.1 1.1 0 0 1 3 19.9z"/><path d="M9 21v-6.2h6V21"/></>,
                largeHome: <><path d="M2.5 10.5 12 3l9.5 7.5v10h-19z"/><path d="M8 20.5v-7h8v7M5 8l7-5 7 5"/></>,
                skylineHome: <><path d="M4 21V5h10v16M14 10h6v11M7 8h2m-2 4h2m-2 4h2m8-1h2m-2 4h2"/></>,
                bank: <><path d="m2 9 10-6 10 6zM4 10v9m5-9v9m6-9v9m5-9v9M2 21h20M3 19h18"/></>,
                hospital: <><path d="M4 21V5h16v16M2 21h20M12 8v8m-4-4h8"/></>,
                police: <><path d="m12 2 8 3v6c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V5z"/><path d="m8 12 2.5 2.5L16 9"/></>,
                shop: <><path d="M3 9h18l-1.5-6h-15zM4 9v12h16V9M9 21v-7h6v7"/></>,
                townhall: <><path d="M3 21V8l9-5 9 5v13M2 21h20M8 21v-7h8v7M12 3v5"/></>,
                club: <><path d="M9 18V5l11-2v13M9 9l11-2"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></>,
                casino: <><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01"/></>,
                tower: <><path d="M8 21V3h8v18M5 21h14M11 7h2m-2 4h2m-2 4h2m-2 4h2"/></>,
                gunshop: <><path d="m3 13 4-4h6l2 2h6v4h-7l-2 2H7l-4-4zM7 9V6h5"/></>,
                court: <><path d="M2 9h20M4 21h16M6 9v10m4-10v10m4-10v10m4-10v10M12 3 3 8h18z"/></>,
                taxi: <><path d="m5 11 2-5h10l2 5 2 2v5H3v-5zM5 11h14M7 18v2m10-2v2"/><path d="M9 3h6"/></>,
                realtor: <><path d="m3 11 9-8 9 8v10H3zM9 21v-7h6v7"/></>,
                factory: <><path d="M3 21V10l6 4v-4l6 4V7h6v14zM6 6V3h4v5"/></>
              };
              const fallback = <><path d="M3 10.8 12 3l9 7.8v9.1a1.1 1.1 0 0 1-1.1 1.1H4.1A1.1 1.1 0 0 1 3 19.9z"/><path d="M9 21v-6.2h6V21"/></>;
              return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[type] || fallback}</svg>;
            })()}
            <span>{fa?'ورود':'ENTER'}</span>
          </button>}
        </div>
      </section>

      <CityDirectoryPanel
        open={directoryOpen}
        buildingsCatalog={allBuildingsCatalog}
        activeStores={directoryBizState.stores}
        activeTaxis={directoryBizState.taxis}
        activeUnits={directoryBizState.units}
        fa={fa}
        onClose={() => setDirectoryOpen(false)}
        onSelectBuilding={(item) => {
          // Stage 3: Smoothly glide Three.js camera to real coordinates, select building, and open its native panel.
          window.dispatchEvent(new CustomEvent('mf-directory-focus-building', {
            detail: {
              lotIndex: item.lotIndex,
              type: item.type,
              x: item.x,
              z: item.z,
              openPanel: true,
            },
          }));
        }}
      />

      {commercialBuilding && (
        <CommercialUnitsPanel
          building={commercialBuilding}
          buildingType={commercialBuilding.mapType || 'shop'}
          session={chatSession}
          fa={fa}
          onClose={() => setCommercialBuilding(null)}
          onOpenDirectory={
            ['shop', 'taxi', 'realtor'].includes(commercialBuilding.mapType)
              ? () => {
                  const dirType = commercialBuilding.mapType;
                  setCommercialBuilding(null);
                  setActiveBuildingPanel(dirType);
                }
              : undefined
          }
          onOpenMyJob={() => {
            setCommercialBuilding(null);
            setMyJobViewMode('owned');
            setMyJobOpen(true);
          }}
          onRefreshParent={async () => {
            await Promise.all([
              refreshOwnedProperties(),
              refreshEconomyAndJobs(),
              refreshOwnedJobs(false),
            ]);
          }}
        />
      )}

      {apartmentBuilding && (
        <BuildingUnitsPanel
          building={apartmentBuilding}
          units={apartmentUnits}
          busy={apartmentBusy}
          notice={apartmentNotice}
          currentUserId={chatSession?.user?.id || null}
          walletBalance={Number(economySnapshot?.wallet_balance ?? 0)}
          buildingType={selectedBuilding?.type || 'home'}
          fa={fa}
          onClose={() => setApartmentBuilding(null)}
          onBuyUnit={buyApartmentUnit}
          onSellViaRealtor={(unit) => {
            setApartmentBuilding(null);
            handleOpenSellViaRealtor(unit);
          }}
          onRefreshBuilding={async () => {
            await Promise.all([
              openApartmentBuilding(apartmentBuilding, { preserveNotice: true }),
              refreshOwnedProperties(),
              refreshEconomyAndJobs(),
            ]);
          }}
        />
      )}
      {(() => {
        const anyPanelOpen = Boolean(
          managementOpen ||
          adminOpen ||
          profileOpen ||
          viewedProfileUserId ||
          nexoraMobileOpen ||
          myJobOpen ||
          familyPanelOpen ||
          Boolean(activeBuildingPanel) ||
          myPropertiesOpen ||
          myParkingOpen ||
          vehicleAction ||
          propertyAction ||
          settingsOpen ||
          infoModal ||
          chatOpen ||
          apartmentBuilding ||
          commercialBuilding ||
          directoryOpen
        );
        if (anyPanelOpen) return null;

        const isOwnerUser = isOwnerEmailClientHint(chatSession?.user);

        const playerName = (chatProfile?.username || 'PLAYER').toUpperCase();
        const familyTag = (chatFamily?.name || 'RAD').replace(/[^a-zA-Z0-9\u0600-\u06FF]/g, '').slice(0, 3).toUpperCase() || 'RAD';
        const isGodfather = ['leader', 'boss', 'owner', 'don'].includes(String(chatFamily?.role || '').toLowerCase());
        const roleLabel = isGodfather ? 'DON' : '';
        const playerLevel = Number(chatProfile?.level ?? economySnapshot?.level ?? economySnapshot?.player_level ?? 1) || 1;
        const rawXp = Number(chatProfile?.xp ?? 0) || 0;
        const xpNext = Math.max(100, playerLevel * 100);
        const levelPct = rawXp > 0
          ? Math.min(100, Math.max(5, Math.round((rawXp % xpNext) / xpNext * 100)))
          : Math.min(100, Math.max(8, Number(economySnapshot?.xp_percent ?? 0)));

        const isSignedIn = Boolean(chatSession?.user?.id);
        const rawCash = economySnapshot?.wallet_balance;
        const cashValue = rawCash != null
          ? Number(rawCash).toLocaleString('en-US')
          : (isSignedIn ? '0' : '1,450,230');

        const rawNc = economySnapshot?.nc_coin ?? economySnapshot?.nc_coins ?? economySnapshot?.coins;
        const ncValue = rawNc != null
          ? Number(rawNc).toLocaleString('en-US')
          : (isSignedIn ? '0' : '12,850');

        // Credit advances by 10 for each player level and is capped at 100.
        const creditValue = Math.min(100, Math.max(0, playerLevel * 10)).toLocaleString('en-US');

        const regularJobSalary = Number(
          jobSummary?.regularJob?.daily_salary ??
          jobSummary?.regularJob?.dailySalary ??
          0
        );
        const fixedSalaryByCareer = { hospital: 800, police: 800, municipal: 900, bank: 700 };
        const activeCareerId = String(jobSummary?.regularJob?.career_id || jobSummary?.regularJob?.careerId || jobInquiry?.activeCareerId || '');
        const fixedDailySalary = regularJobSalary > 0
          ? regularJobSalary
          : (fixedSalaryByCareer[activeCareerId] || 0);
        const rawIncome = fixedDailySalary > 0 ? fixedDailySalary : economySnapshot?.daily_income;
        const incomeValue = rawIncome != null
          ? Number(rawIncome).toLocaleString('en-US')
          : (isSignedIn ? '0' : '45,200');

        return (
          <>
            <section className="nx-hud-bar" aria-label={fa ? 'اطلاعات بازیکن و دارایی‌ها' : 'Player and resources'} dir="ltr">
              <div className="nx-profile-col">
                <div
                  className="nx-profile-card"
                  role="button"
                  tabIndex={0}
                  aria-label={fa ? 'باز کردن پروفایل' : 'Open profile'}
                  title={fa ? 'مشاهده پروفایل' : 'Open profile'}
                  onClick={() => setProfileOpen(true)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setProfileOpen(true); } }}
                  style={{ cursor: 'pointer' }}
                >
                  <div className="nx-avatar-wrap" aria-hidden="true">
                    <div className="nx-avatar-circle">
                      {chatProfile?.avatar_url ? (
                        <img src={chatProfile.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                      ) : (
                        <svg viewBox="0 0 100 100" role="img">
                          <defs>
                            <linearGradient id="nxAvatarBg" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#2f5675"/><stop offset="1" stopColor="#0a1626"/></linearGradient>
                            <linearGradient id="nxSkin" x1="0" y1="0" x2="0.8" y2="1"><stop stopColor="#f0bf96"/><stop offset="1" stopColor="#9c5e3f"/></linearGradient>
                          </defs>
                          <circle cx="50" cy="50" r="49" fill="url(#nxAvatarBg)"/>
                          <path d="M10 102c5-24 19-34 40-34s35 10 40 34" fill="#141923"/>
                          <path d="M36 72l14 20 14-20" fill="#232c3b"/>
                          <path d="M44 68l6 14 6-14" fill="#0d1118"/>
                          <path d="M32 40c0-18 8-28 19-28 14 0 21 11 20 29l-4 20c-4 9-10 13-17 13s-13-4-16-14z" fill="url(#nxSkin)"/>
                          <path d="M29 41c-3-20 10-31 24-30 16 1 23 13 18 31l-4-11-9-9c-8 6-18 8-29 19z" fill="#151920"/>
                          <path d="M33 58c3 13 10 19 17 19 8 0 14-6 18-19-5 4-11 6-18 6s-12-2-17-6z" fill="#26252b" opacity=".72"/>
                          <path d="M38 45h10M54 45h10" stroke="#181c24" strokeWidth="3.2" strokeLinecap="round"/>
                          <path d="M41 50h4M57 50h4" stroke="#12161d" strokeWidth="2.8" strokeLinecap="round"/>
                          <path d="M43 65c4 2.5 10 2.5 14 0" fill="none" stroke="#c98566" strokeWidth="1.9" strokeLinecap="round"/>
                        </svg>
                      )}
                    </div>
                    <div className="nx-lvl-shield">
                      <span className="nx-lvl-k">LVL</span>
                      <strong>{playerLevel}</strong>
                    </div>
                  </div>

                  <div className="nx-profile-body">
                    <div className="nx-profile-top">
                      <div className="nx-name-group">
                        <strong className="nx-username">{playerName}</strong>
                        <span className="nx-family-tag">[{familyTag}]</span>
                      </div>
                      <div className="nx-role-group">
                        {isGodfather && (
                          <>
                            <span className="nx-role-pill">
                              <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M3 18h18v2H3v-2zm0-3 2-9 5 4 2-6 2 6 5-4 2 9H3z"/></svg>
                              <b>{roleLabel}</b>
                            </span>
                            <span className="nx-role-divider" aria-hidden="true" />
                            <svg className="nx-crest-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6l-7-3z"/><path d="M8.5 11.5 12 8l3.5 3.5L12 15z" fill="currentColor" stroke="none"/></svg>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="nx-profile-bottom">
                      <span className="nx-xp-label">LVL {playerLevel}</span>
                      <div className="nx-xp-track" aria-hidden="true">
                        <span className="nx-xp-fill" style={{ width: `${levelPct}%` }} />
                      </div>
                      <span className="nx-online-dot">
                        <i aria-hidden="true" />ONLINE
                      </span>
                    </div>
                  </div>
                </div>
                {isOwnerUser && (
                  <button
                    type="button"
                    className="nx-admin-launch-btn"
                    onClick={() => setAdminOpen(true)}
                    aria-label="پنل ادمین"
                  >
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2L4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5l-8-3zm-1 13l-3-3 1.4-1.4L11 12.2l4.6-4.6L17 9l-6 6z"/></svg>
                    <span>پنل ادمین</span>
                  </button>
                )}
              </div>

              <div className="nx-assets-row">
                <div className="nx-asset-pill">
                  <span className="nx-asset-icon" aria-hidden="true">
                    <svg viewBox="0 0 32 32" fill="none">
                      <rect x="4" y="13" width="22" height="12" rx="2.5" stroke="#5bd4ff" strokeWidth="2" fill="rgba(56,189,248,.16)"/>
                      <rect x="6" y="8" width="22" height="12" rx="2.5" stroke="#8de4ff" strokeWidth="2" fill="rgba(14,165,233,.28)"/>
                      <circle cx="17" cy="14" r="3.2" stroke="#c8f2ff" strokeWidth="1.8"/>
                      <path d="M9.5 11.5h1.5M23 16.5h1.5" stroke="#c8f2ff" strokeWidth="1.8" strokeLinecap="round"/>
                    </svg>
                  </span>
                  <div className="nx-asset-copy">
                    <span className="nx-asset-label">{fa ? 'پول' : 'CASH'}</span>
                    <strong className="nx-asset-value">${cashValue}</strong>
                  </div>
                  <button type="button" className="nx-asset-plus" aria-label={fa ? 'افزودن پول' : 'Add money'} onClick={() => { setManagementSection('safe'); setManagementOpen(true); }}>+</button>
                </div>

                <div className="nx-asset-pill">
                  <span className="nx-asset-icon" aria-hidden="true">
                    <svg viewBox="0 0 32 32" fill="none">
                      <path d="M16 3 27 9.3v13.4L16 29 5 22.7V9.3L16 3z" stroke="#7dd8ff" strokeWidth="2" fill="rgba(56,189,248,.22)"/>
                      <path d="M16 6.8 23.6 11v10L16 25.2 8.4 21V11L16 6.8z" stroke="#baeaff" strokeWidth="1.3" fill="rgba(14,165,233,.22)"/>
                      <text x="16" y="19.5" textAnchor="middle" fill="#e6f9ff" fontSize="9.5" fontWeight="900" fontFamily="system-ui,sans-serif">NC</text>
                    </svg>
                  </span>
                  <div className="nx-asset-copy">
                    <span className="nx-asset-label">{fa ? 'سکه' : 'NC COIN'}</span>
                    <strong className="nx-asset-value">{ncValue}{!fa && <i> NC</i>}</strong>
                  </div>
                  <button type="button" className="nx-asset-plus" aria-label={fa ? 'افزودن سکه' : 'Add NC Coin'} onClick={() => { setManagementSection('safe'); setManagementOpen(true); }}>+</button>
                </div>

                <div className="nx-asset-pill">
                  <span className="nx-asset-icon" aria-hidden="true">
                    <svg viewBox="0 0 32 32" fill="none">
                      <rect x="3.5" y="7.5" width="25" height="17" rx="3" stroke="#7dd8ff" strokeWidth="2" fill="rgba(56,189,248,.2)"/>
                      <rect x="7" y="12.5" width="5.5" height="4.2" rx="1" fill="#baeaff"/>
                      <path d="M22.2 11.2 25 12.2v2.1c0 1.8-1.1 3-2.8 3.6-1.7-.6-2.8-1.8-2.8-3.6v-2.1l2.8-1z" fill="#7dd8ff" opacity=".9"/>
                      <path d="M7 20.5h12" stroke="#c8f2ff" strokeWidth="2" strokeLinecap="round" strokeDasharray="3 2.5"/>
                    </svg>
                  </span>
                  <div className="nx-asset-copy">
                    <span className="nx-asset-label">{fa ? 'اعتبار' : 'CREDIT'}</span>
                    <strong className="nx-asset-value">{creditValue}{!fa && <i> CR</i>}</strong>
                  </div>
                </div>

                <div className="nx-asset-pill nx-asset-income">
                  <span className="nx-asset-icon" aria-hidden="true">
                    <svg viewBox="0 0 32 32" fill="none">
                      <rect x="4" y="7.5" width="19" height="17" rx="2.6" stroke="#7dd8ff" strokeWidth="1.9" fill="rgba(56,189,248,.16)"/>
                      <path d="M4 12.5h19M9 5.5v4M18 5.5v4" stroke="#baeaff" strokeWidth="1.9" strokeLinecap="round"/>
                      <path d="M13 21.5 17 17.5l3 2.5 6.5-6.5" stroke="#6ee7ff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M22.5 13.5h4v4" stroke="#6ee7ff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
                      <ellipse cx="23.5" cy="24.5" rx="4" ry="1.8" fill="#38bdf8" stroke="#c8f2ff" strokeWidth="1.2"/>
                    </svg>
                  </span>
                  <div className="nx-asset-copy">
                    <span className="nx-asset-label">{fa ? 'درآمد روزانه' : 'DAILY INCOME'}</span>
                    <strong className="nx-asset-value is-cyan">+${incomeValue}{!fa && <i>/DAY</i>}</strong>
                  </div>
                </div>
              </div>
            </section>

            <div className="mf-preview-quick-actions">
              <button type="button" className="mf-preview-action mf-preview-chat-trigger mf-clear-glass-btn" aria-label={fa ? 'چت' : 'Chat'} title={fa ? 'چت' : 'Chat'} onClick={() => setChatOpen(v => !v)}>
                <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M5 4h14a2.5 2.5 0 0 1 2.5 2.5v8.2A2.5 2.5 0 0 1 19 17.2h-7.8l-4.4 3.4a.6.6 0 0 1-.96-.48v-2.92H5A2.5 2.5 0 0 1 2.5 14.7V6.5A2.5 2.5 0 0 1 5 4z"/></svg>
                <span>{fa ? 'چت' : 'Chat'}</span>
              </button>
              <button type="button" className="mf-preview-action mf-preview-settings-trigger mf-clear-glass-btn" aria-label={fa ? 'تنظیمات' : 'Settings'} title={fa ? 'تنظیمات' : 'Settings'} onClick={(e) => { e.preventDefault(); e.stopPropagation(); setSettingsOpen(true); }}>
                <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 8.7A3.3 3.3 0 1 0 12 15.3 3.3 3.3 0 0 0 12 8.7zm8.9 2.3-1.7-.3a6.9 6.9 0 0 0-.6-1.5l1-1.4a.9.9 0 0 0-.1-1.1l-1.4-1.4a.9.9 0 0 0-1.1-.1l-1.4 1a6.9 6.9 0 0 0-1.5-.6L13.7 3a.9.9 0 0 0-.9-.7h-1.6a.9.9 0 0 0-.9.7L10 4.7a6.9 6.9 0 0 0-1.5.6l-1.4-1a.9.9 0 0 0-1.1.1L4.6 5.8a.9.9 0 0 0-.1 1.1l1 1.4a6.9 6.9 0 0 0-.6 1.5l-1.7.3a.9.9 0 0 0-.7.9v1.6a.9.9 0 0 0 .7.9l1.7.3c.15.53.36 1.03.6 1.5l-1 1.4a.9.9 0 0 0 .1 1.1l1.4 1.4a.9.9 0 0 0 1.1.1l1.4-1c.47.24.97.45 1.5.6l.3 1.7a.9.9 0 0 0 .9.7h1.6a.9.9 0 0 0 .9-.7l.3-1.7c.53-.15 1.03-.36 1.5-.6l1.4 1a.9.9 0 0 0 1.1-.1l1.4-1.4a.9.9 0 0 0 .1-1.1l-1-1.4c.24-.47.45-.97.6-1.5l1.7-.3a.9.9 0 0 0 .7-.9v-1.6a.9.9 0 0 0-.7-.9z"/></svg>
                <span>{fa ? 'تنظیمات' : 'Set'}</span>
              </button>
            </div>
            <button type="button" className="mf-management-shortcut mf-clear-glass-btn" aria-label={fa ? 'مدیریت' : 'Management'} title={fa ? 'مدیریت' : 'Management'} onClick={() => { setManagementSection('home'); setManagementOpen(true); }}>
              <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M9 3.5h6A1.5 1.5 0 0 1 16.5 5v1.5h3A2 2 0 0 1 21.5 8.5v4.2l-6.6 1.6a1 1 0 0 0-.76.97v.43h-4.28v-.43a1 1 0 0 0-.76-.97L2.5 12.7V8.5a2 2 0 0 1 2-2h3V5A1.5 1.5 0 0 1 9 3.5zm0 1.5v1.5h6V5H9zm-6.5 9.2 6.08 1.48v1.22c0 .66.54 1.2 1.2 1.2h4.44c.66 0 1.2-.54 1.2-1.2v-1.22l6.08-1.48v4.3a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2v-4.3z"/></svg>
              <span>{fa ? 'مدیریت' : 'Manage'}</span>
            </button>
            <button
              type="button"
              className="mf-mobile-shortcut"
              aria-label="NEXORA MOBILE"
              title="NEXORA MOBILE"
              onClick={() => openNexoraMobile('home')}
            >
              <img src="/mobile/hud-phone-icon.png" alt="Mobile" />
              {mobileUnreadCount > 0 && (
                <span className="mf-mobile-hud-badge">{mobileUnreadCount > 9 ? '9+' : mobileUnreadCount}</span>
              )}
            </button>
            <button
              type="button"
              className="mf-directory-shortcut mf-clear-glass-btn"
              aria-label={fa ? 'راهنمای شهر' : 'City Directory'}
              title={fa ? 'راهنمای شهر' : 'City Directory'}
              onClick={() => setDirectoryOpen(true)}
            >
              <svg viewBox="0 0 48 48" aria-hidden="true" fill="none">
                <defs>
                  <linearGradient id="nxDirGrad" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#9be7ff" />
                    <stop offset="55%" stopColor="#ffffff" />
                    <stop offset="100%" stopColor="#ffd79a" />
                  </linearGradient>
                </defs>
                {/* Folded isometric city map */}
                <path d="M7 36.5 17 31l14 4.5 10-5.5 2 6.5-12 5.5-14-4.5L5 42l2-5.5Z" stroke="url(#nxDirGrad)" strokeWidth="2.1" strokeLinejoin="round" />
                <path d="M17 31v7.5M31 35.5V42M11 38l11-2 13 3" stroke="url(#nxDirGrad)" strokeWidth="1.4" strokeLinecap="round" opacity="0.72" />
                {/* Skyline buildings */}
                <path d="M10 34V18l6-2.5V31.5" stroke="url(#nxDirGrad)" strokeWidth="2" strokeLinejoin="round" />
                <path d="M17 31V11.5h3V7h1.6v4.5H24V33" stroke="url(#nxDirGrad)" strokeWidth="2" strokeLinejoin="round" />
                <path d="M24.5 22l4 2v10.5" stroke="url(#nxDirGrad)" strokeWidth="1.8" strokeLinejoin="round" />
                <path d="M12.5 22h1.2M12.5 25.5h1.2M19.5 15.5h2M19.5 19.5h2M19.5 23.5h2" stroke="url(#nxDirGrad)" strokeWidth="1.6" strokeLinecap="round" />
                {/* Location pin with info 'i' */}
                <path d="M34 9.5c-4.4 0-8 3.45-8 7.7 0 5.4 8 13.3 8 13.3s8-7.9 8-13.3c0-4.25-3.6-7.7-8-7.7Z" stroke="url(#nxDirGrad)" strokeWidth="2.1" strokeLinejoin="round" />
                <circle cx="34" cy="17.2" r="4.6" stroke="url(#nxDirGrad)" strokeWidth="1.4" opacity="0.85" />
                <path d="M34 16.6v3.1" stroke="url(#nxDirGrad)" strokeWidth="2" strokeLinecap="round" />
                <circle cx="34" cy="14.3" r="0.9" fill="url(#nxDirGrad)" />
              </svg>
            </button>
          </>
        );
      })()}

      {managementOpen && <div className="mf-management-overlay mf-glass-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setManagementOpen(false);}}>
        <section className={`simple-panel manage-career-shell mf-glass-panel${managementSection === 'safe' ? ' is-safe-view' : ''}`} role="dialog" aria-modal="true" aria-label={fa?'پنل مدیریت':'Management panel'} dir={fa?'rtl':'ltr'}>
          <div className="manage-home-menu">
            <div className="manage-panel-title-row">
              <h2>{managementSection==='home'
                ? (fa?'مدیریت':'MANAGEMENT')
                : managementSection==='job'
                  ? (fa?'شغل من':'MY JOB')
                  : (fa?'گاو صندوق من':'MY SAFE')}</h2>
              <button
                type="button"
                className="manage-return-city"
                onClick={()=>managementSection==='home'?setManagementOpen(false):setManagementSection('home')}
                aria-label={managementSection==='home'?(fa?'بازگشت به شهر':'Back to city'):(fa?'بازگشت به پنل':'Back to panel')}
                title={managementSection==='home'?(fa?'بازگشت به شهر':'Back to city'):(fa?'بازگشت به پنل':'Back to panel')}
              >
                <span aria-hidden="true">{managementSection==='home'?'×':'↶'}</span>
              </button>
            </div>
            {managementSection==='home' ? <div className="manage-home-grid">
              <button type="button" className="manage-home-card" onClick={()=>{setManagementOpen(false);setJobPortalTab('government');setMyJobOpen(true);}} aria-label={fa?'شغل من':'My job'}>
                <span className="manage-card-media"><img src="/management/card-job.jpg" alt="" /></span>
                <b>{fa?'شغل من':'MY JOB'}</b>
              </button>
              <button type="button" className="manage-home-card" onClick={()=>{setManagementOpen(false);setMyParkingOpen(true);}} aria-label={fa?'پارکینگ من':'My parking'}>
                <span className="manage-card-media"><img src="/management/card-parking.jpg" alt="" /></span>
                <b>{fa?'پارکینگ من':'MY PARKING'}</b>
              </button>
              <button type="button" className="manage-home-card" onClick={()=>{setManagementOpen(false);setMyPropertiesOpen(true);}} aria-label={fa?'املاک من':'My real estate'}>
                <span className="manage-card-media"><img src="/management/card-real-estate.jpg" alt="" /></span>
                <b>{fa?'املاک من':'MY REAL ESTATE'}</b>
              </button>
              <button type="button" className="manage-home-card" onClick={()=>setManagementSection('safe')} aria-label={fa?'گاو صندوق من':'My safe'}>
                <span className="manage-card-media"><img src="/management/card-safe.jpg" alt="" /></span>
                <b>{fa?'گاو صندوق من':'MY SAFE'}</b>
              </button>
              {ownedMobiles.length > 0 && (
                <button type="button" className="manage-home-card" onClick={() => { setManagementOpen(false); openNexoraMobile('home'); }} aria-label={fa?'موبایل من':'My mobile'}>
                  <span className="manage-card-media" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 34, background: 'linear-gradient(135deg, rgba(14,165,233,.28), rgba(15,23,42,.82))' }}>📱</span>
                  <b>{fa ? `موبایل من (${formatMoney(ownedMobiles.length, true)})` : `MY MOBILE (${ownedMobiles.length})`}</b>
                </button>
              )}
            </div> : managementSection==='job' ? (
              <div className="mf-mini-data-view">
                {jobLoading ? (
                  <p className="mf-mini-status">{fa?'در حال دریافت اطلاعات شغل…':'Loading job info…'}</p>
                ) : !chatSession ? (
                  <p className="mf-mini-status">{fa?'برای مشاهده شغل خود وارد حساب شوید.':'Sign in to view your jobs.'}</p>
                ) : (
                  <>
                    <div className="mf-mini-stat-grid">
                      <div className="mf-mini-stat-box">
                        <small>{fa?'شغل اصلی':'Primary Job'}</small>
                        <strong>{jobSummary?.regularJob?.title || jobSummary?.savedCareer?.title || (fa?'انتخاب نشده':'None')}</strong>
                      </div>
                      <div className="mf-mini-stat-box">
                        <small>{fa?'کار پاره‌وقت امروز':'Part-time Today'}</small>
                        <strong>{`${formatMoney(jobSummary?.completedToday ?? 0, fa)} / ${formatMoney(jobSummary?.dailyLimit ?? 10, fa)}`}</strong>
                      </div>
                    </div>
                    {jobSummary?.partTimeJobs?.length > 0 && (
                      <div className="mf-mini-chip-row">
                        {jobSummary.partTimeJobs.map((j, idx) => (
                          <span className="mf-mini-chip" key={j.job_id || j.id || idx}>{j.title || j.job_id || (fa?'شغل پاره‌وقت':'Part-time')}</span>
                        ))}
                      </div>
                    )}
                    {!jobSummary?.regularJob && !jobSummary?.savedCareer && !jobSummary?.partTimeJobs?.length && (
                      <p className="mf-mini-status">{fa?'هنوز شغلی برای این حساب ثبت نشده است.':'No active job is registered on this account yet.'}</p>
                    )}
                  </>
                )}
              </div>
            ) : (
              <SafePanel
                session={chatSession}
                fa={fa}
                fallbackCash={Number(economySnapshot?.wallet_balance ?? 0)}
                fallbackJewelry={ownedJewelry}
                onChanged={async () => {
                  const uid = chatSession?.user?.id;
                  await Promise.all([
                    refreshEconomyAndJobs(),
                    uid
                      ? loadOwnedMobilesAndJewelry(uid).then((r) => {
                          setOwnedMobiles(r.mobiles || []);
                          setOwnedJewelry(r.jewelry || []);
                        })
                      : null,
                  ]);
                }}
              />
            )}
          </div>
        </section>
      </div>}

      {myJobOpen && <div className="mf-management-overlay mf-glass-backdrop nx-job-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setMyJobOpen(false);}}>
        <section className="nx-job-modal" role="dialog" aria-modal="true" aria-label={fa?'شغل من':'My job'} dir={fa?'rtl':'ltr'}>
          <header className="nx-job-head">
            <div className="nx-job-head-actions">
              <button type="button" className="nx-job-icon-btn" onClick={()=>{setMyJobOpen(false);setManagementSection('home');setManagementOpen(true);}} aria-label={fa?'بازگشت':'Back'}>↶</button>
              <button type="button" className="nx-job-icon-btn" onClick={()=>setMyJobOpen(false)} aria-label={fa?'بستن':'Close'}>×</button>
            </div>
            <div className="nx-job-title-pill">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9 3.5h6A1.5 1.5 0 0 1 16.5 5v1.5h3A2 2 0 0 1 21.5 8.5v4.2l-6.6 1.6a1 1 0 0 0-.76.97v.43h-4.28v-.43a1 1 0 0 0-.76-.97L2.5 12.7V8.5a2 2 0 0 1 2-2h3V5A1.5 1.5 0 0 1 9 3.5zm0 1.5v1.5h6V5H9zm-6.5 9.2 6.08 1.48v1.22c0 .66.54 1.2 1.2 1.2h4.44c.66 0 1.2-.54 1.2-1.2v-1.22l6.08-1.48v4.3a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2v-4.3z"/></svg>
              <h2>{fa?'شغل من':'MY JOB'}</h2>
              <span className="nx-job-title-sep" aria-hidden="true">|</span>
              <small>
                {jobPortalTab === 'store'
                  ? (fa ? 'ثبت فروشگاه، گان شاپ و نمایشگاه خودرو' : 'Store, Gun Shop & Dealership')
                  : jobPortalTab === 'taxi'
                    ? (fa ? 'تأسیس شرکت تاکسیرانی' : 'Taxi Company')
                    : jobPortalTab === 'illegal'
                      ? (fa ? 'مشاغل غیرقانونی شهر' : 'Illegal Jobs')
                      : jobPortalTab === 'realtor'
                        ? (fa ? 'مشاور املاک و بازار معاملات' : 'Real Estate & Market')
                        : (fa ? 'سامانه استخدام مشاغل دولتی' : 'Government Employment Portal')}
              </small>
            </div>
            <div className="nx-job-head-spacer" aria-hidden="true" />
          </header>

          {(ownedJobsBundle?.jobs?.length || 0) > 0 && (
            <div className="nx-owned-tabs-row">
              {ownedJobsBundle.jobs.map((oj) => (
                <button
                  type="button"
                  key={oj.id}
                  className={`nx-owned-tab ${myJobViewMode === 'owned' && activeOwnedJobId === oj.id ? 'active' : ''}`}
                  onClick={() => { setMyJobViewMode('owned'); setActiveOwnedJobId(oj.id); setPlusTabNotice(''); }}
                >
                  <span>{oj.label}</span>
                </button>
              ))}
              <button
                type="button"
                className={`nx-plus-tab ${myJobViewMode === 'picker' ? 'active' : ''}`}
                aria-label={fa ? 'انتخاب شغل دوم' : 'Add second job'}
                title={fa ? 'افزودن شغل جدید' : 'Add new job'}
                onClick={() => {
                  if ((ownedJobsBundle?.jobs?.length || 0) >= 2) {
                    setPlusTabNotice(fa ? 'حداکثر ۲ شغل قابل ثبت است.' : 'Maximum 2 jobs allowed.');
                    return;
                  }
                  setPlusTabNotice('');
                  setMyJobViewMode('picker');
                }}
              >
                +
              </button>
              {plusTabNotice && <span className="nx-owned-badge is-warn">{plusTabNotice}</span>}
            </div>
          )}

          {(ownedJobsBundle?.jobs?.length || 0) > 0 && myJobViewMode === 'owned' ? (
            <OwnedJobView
              job={ownedJobsBundle.jobs.find((j) => j.id === activeOwnedJobId) || ownedJobsBundle.jobs[0]}
              bundle={ownedJobsBundle}
              fa={fa}
              onRefresh={async () => { await Promise.all([refreshOwnedJobs(false), refreshEconomyAndJobs()]); }}
              onOpenMobileBank={() => openNexoraMobile('bank')}
              onOpenRealtor={() => { setMyJobViewMode('picker'); setJobPortalTab('realtor'); setRealtorSubTab('office'); }}
            />
          ) : (
          <>
          <div className="nx-job-tabs">
            <button type="button" className={jobPortalTab==='government'?'active':''} onClick={()=>setJobPortalTab('government')}>
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9 4h6a1 1 0 0 1 1 1v1h4a1 1 0 0 1 1 1v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a1 1 0 0 1 1-1h4V5a1 1 0 0 1 1-1zm1 2h4V5.5h-4V6z"/></svg>
              <span>{fa?'دولتی':'Government'}</span>
            </button>
            <button type="button" className={jobPortalTab==='store'?'active':''} onClick={()=>setJobPortalTab('store')}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 4h2l2.2 10.5a1 1 0 0 0 1 .8h9.6a1 1 0 0 0 1-.8L21 7H6"/><circle cx="9.5" cy="19.5" r="1.5" fill="currentColor"/><circle cx="17.5" cy="19.5" r="1.5" fill="currentColor"/></svg>
              <span>{fa?'فروشگاه':'Store'}</span>
            </button>
            <button type="button" className={jobPortalTab==='taxi'?'active':''} onClick={()=>setJobPortalTab('taxi')}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m5 11 2-5h10l2 5 2 2v5H3v-5zM5 11h14M7 18v2m10-2v2"/><path d="M9 3h6"/></svg>
              <span>{fa?'تاکسی رانی':'Taxi'}</span>
            </button>
            <button type="button" className={jobPortalTab==='illegal'?'active':''} onClick={()=>setJobPortalTab('illegal')}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 3 4 7v5c0 5 3.4 8.4 8 9.5 4.6-1.1 8-4.5 8-9.5V7l-8-4z"/><path d="m9.5 11 5 5M14.5 11l-5 5"/></svg>
              <span>{fa?'شغل غیر قانونی':'Illegal'}</span>
            </button>
            <button type="button" className={jobPortalTab==='realtor'?'active':''} onClick={()=>setJobPortalTab('realtor')}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m3 11 9-8 9 8v10H3zM9 21v-7h6v7"/></svg>
              <span>{fa?'مشاور املاک':'Realtor'}</span>
            </button>
          </div>

          {jobPortalTab === 'government' ? (() => {
            const isSignedIn = Boolean(chatSession?.user?.id);
            const activeId = jobInquiry?.activeCareerId;
            const activeRank = Number(jobInquiry?.activeCareerRank || 0);
            const hasDegree = (code) => Boolean(jobInquiry?.degrees?.includes(code));

            const renderJobIcon = (icon) => {
              if (icon === 'hospital') return (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8" strokeLinecap="round"/></svg>
              );
              if (icon === 'police') return (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6l-7-3z"/><path d="m12 8.2 1.2 2.4 2.6.4-1.9 1.8.4 2.6L12 14.2 9.7 15.4l.4-2.6-1.9-1.8 2.6-.4L12 8.2z" fill="currentColor" stroke="none"/></svg>
              );
              if (icon === 'municipal') return (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 10 12 4l9 6H3z"/><path d="M5 10v8M9 10v8M15 10v8M19 10v8M3 19h18" strokeLinecap="round"/></svg>
              );
              return (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 9 12 4l9 5H3z"/><path d="M6 9v8M10 9v8M14 9v8M18 9v8M3 18h18M4 20h16" strokeLinecap="round"/></svg>
              );
            };

            const selectedJobObj = GOVERNMENT_JOBS.find((j) => j.id === selectedGovJob) || GOVERNMENT_JOBS[0];
            const selectedHasDeg = hasDegree(selectedJobObj.requiredDegree);
            const selectedHasGun = !selectedJobObj.requiresGun || Boolean(jobInquiry?.hasGunWeapon);

            return (
              <>
                <div className="nx-job-grid">
                  {GOVERNMENT_JOBS.map((job) => {
                    const isSelected = selectedGovJob === job.id;
                    const isCurrent = activeId === job.id;
                    const degOk = hasDegree(job.requiredDegree);
                    const gunOk = Boolean(jobInquiry?.hasGunWeapon);
                    const lvl = isCurrent ? Math.min(3, Math.max(1, activeRank || 1)) : 1;
                    const pct = isCurrent ? (lvl === 3 ? 100 : lvl === 2 ? 66 : 33) : 0;

                    return (
                      <article
                        key={job.id}
                        className={`nx-job-card ${isSelected ? 'is-selected' : ''} ${isCurrent ? 'is-current' : ''}`}
                        onClick={() => { setSelectedGovJob(job.id); setJobNotice(null); }}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedGovJob(job.id); setJobNotice(null); } }}
                      >
                        <div className="nx-job-card-top">
                          <div className="nx-job-card-copy">
                            <div className="nx-job-card-title">
                              <span className="nx-job-card-icon">{renderJobIcon(job.icon)}</span>
                              <h3>{fa ? job.titleFa : job.titleEn}</h3>
                              {isCurrent && <span className="nx-job-current-badge">{fa?'فعال':'ACTIVE'}</span>}
                            </div>
                            <div className="nx-job-salary">
                              <span className="nx-job-dollar">$</span>
                              <span>{fa ? 'حقوق روزانه:' : 'Daily salary:'}</span>
                              <b>{formatMoney(job.dailySalary, fa)} {fa ? 'دلار' : 'USD'}</b>
                            </div>
                            <div className="nx-job-secondary-pill">
                              {fa ? 'امکان انتخاب شغل دوم غیر دولتی' : 'Secondary non-gov job allowed'}
                            </div>
                          </div>
                          <div className="nx-job-card-media">
                            <img src={job.image} alt={fa ? job.titleFa : job.titleEn} />
                          </div>
                        </div>

                        <div className="nx-job-reqs">
                          <div className="nx-job-req-row">
                            <span>• {fa ? job.degreeLabelFa : job.degreeLabelEn}</span>
                            {!isSignedIn ? (
                              <em className="is-pending">{fa ? 'نیاز به ورود' : 'Sign in'}</em>
                            ) : jobInquiryLoading ? (
                              <em className="is-pending">{fa ? 'در حال استعلام…' : 'Checking…'}</em>
                            ) : !jobInquiry?.degreesTableReady ? (
                              <em className="is-pending">{fa ? 'استعلام مدرک: در انتظار فعال‌سازی دانشگاه' : 'Degree DB pending'}</em>
                            ) : degOk ? (
                              <em className="is-ok">{fa ? 'تایید شده ✓' : 'Verified ✓'}</em>
                            ) : (
                              <em className="is-missing">{fa ? 'مدرک ثبت نشده ✕' : 'Missing ✕'}</em>
                            )}
                          </div>
                          {job.requiresGun && (
                            <div className="nx-job-req-row">
                              <span>• {fa ? 'خرید یک اسلحه از گان شاپ' : 'Own 1 weapon from Gun Shop'}</span>
                              {!isSignedIn ? (
                                <em className="is-pending">{fa ? 'نیاز به ورود' : 'Sign in'}</em>
                              ) : jobInquiryLoading ? (
                                <em className="is-pending">{fa ? 'در حال استعلام…' : 'Checking…'}</em>
                              ) : !jobInquiry?.gunCheckReady ? (
                                <em className="is-pending">{fa ? 'استعلام در دسترس نیست' : 'Unavailable'}</em>
                              ) : gunOk ? (
                                <em className="is-ok">{fa ? `تایید شده (${formatMoney(jobInquiry.gunPurchaseCount, fa)}) ✓` : `Verified (${jobInquiry.gunPurchaseCount}) ✓`}</em>
                              ) : (
                                <em className="is-missing">{fa ? 'خریداری نشده ✕' : 'Not owned ✕'}</em>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="nx-job-level-box">
                          <div className="nx-job-level-labels">
                            <span className={lvl >= 1 ? 'is-active' : ''}>{fa ? 'لول ۱' : 'LVL 1'}</span>
                            <div className="nx-job-progress-track">
                              <span style={{ width: `${pct}%` }} />
                            </div>
                            <span className={lvl >= 2 ? 'is-active' : ''}>{fa ? 'لول ۲' : 'LVL 2'}</span>
                            <span className="nx-job-lvl-sep">—</span>
                            <span className={lvl >= 3 ? 'is-active' : ''}>{fa ? 'لول ۳' : 'LVL 3'}</span>
                          </div>
                          <p>{fa ? 'ارتقای سطح بر اساس انجام تسک‌ها و مدت زمان فعالیت در شغل انجام می‌شود.' : 'Level increases by completing tasks and time spent in this job.'}</p>
                        </div>
                      </article>
                    );
                  })}
                </div>

                <div className={`nx-job-warning ${jobInquiry?.criminalRecord ? 'is-blocked' : ''}`}>
                  <span aria-hidden="true">⚠</span>
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: 0 }}>
                      {jobInquiry?.criminalRecord
                        ? (fa
                          ? `سابقه کیفری فعال است: تا ${formatMoney(ownedJobsBundle?.arrestDaysLeft || 30, true)} روز آینده امکان استخدام در مشاغل دولتی وجود ندارد.`
                          : `Active criminal record: ${ownedJobsBundle?.arrestDaysLeft || 30} days remaining before government job eligibility.`)
                        : (fa ? 'توجه: فردی با شغل دولتی اگر سرقت انجام دهد، با اولین دستگیری توسط پلیس از شغل دولتی اخراج می‌شود.' : 'Note: Government employees caught committing robbery are dismissed on the first arrest.')}
                    </p>
                    {jobInquiry?.criminalRecord && (
                      <div className="nx-nc-clear-box">
                        <span style={{ fontSize: 10.5 }}>
                          {fa
                            ? `هزینه رفع سوءپیشینه: ${formatMoney(ownedJobsBundle?.arrestDaysLeft || 30, true)} NC Coin (موجودی: ${formatMoney(ownedJobsBundle?.ncCoins || 0, true)} NC)`
                            : `Clear cost: ${ownedJobsBundle?.arrestDaysLeft || 30} NC (Balance: ${ownedJobsBundle?.ncCoins || 0} NC)`}
                        </span>
                        <button
                          type="button"
                          disabled={ncClearBusy || (ownedJobsBundle?.ncCoins || 0) < (ownedJobsBundle?.arrestDaysLeft || 30)}
                          onClick={handleClearCriminalRecord}
                        >
                          {ncClearBusy ? '…' : (fa ? 'رفع سوءپیشینه با NC Coin' : 'Clear with NC Coin')}
                        </button>
                      </div>
                    )}
                    {ownedJobsBundle?.hasIllegalJob && (
                      <p style={{ margin: '4px 0 0', color: '#fda4af', fontSize: 10.5 }}>
                        {fa ? 'شما دارای شغل غیرقانونی هستید؛ شغل دولتی و غیرقانونی هم‌زمان مجاز نیستند.' : 'Cannot hold government and illegal jobs simultaneously.'}
                      </p>
                    )}
                  </div>
                </div>

                {jobNotice && (
                  <div className={`nx-job-notice ${jobNotice.type === 'success' ? 'is-ok' : 'is-err'}`} role="status">
                    {jobNotice.text}
                  </div>
                )}

                <footer className="nx-job-footer">
                  <label className="nx-job-terms-check">
                    <input
                      type="checkbox"
                      checked={acceptedGovTerms}
                      onChange={(e) => setAcceptedGovTerms(e.target.checked)}
                    />
                    <span>{fa ? 'موارد بالا را قبول دارم' : 'I accept the terms above'}</span>
                  </label>
                  <button
                    type="button"
                    className="nx-job-confirm-btn"
                    disabled={
                      !acceptedGovTerms ||
                      jobConfirmBusy ||
                      !isSignedIn ||
                      Boolean(jobInquiry?.criminalRecord) ||
                      (jobInquiry?.degreesTableReady && !selectedHasDeg) ||
                      (selectedJobObj.requiresGun && jobInquiry?.gunCheckReady && !selectedHasGun)
                    }
                    onClick={handleConfirmGovJob}
                  >
                    {jobConfirmBusy
                      ? (fa ? 'در حال ثبت…' : 'SUBMITTING…')
                      : (fa ? `تأیید و ثبت شغل (${selectedJobObj.titleFa})` : `CONFIRM (${selectedJobObj.titleEn})`)}
                  </button>
                </footer>
              </>
            );
          })() : jobPortalTab === 'store' ? (() => {
            const isSignedIn = Boolean(chatSession?.user?.id);
            const activeStore = STORE_JOB_TYPES.find((s) => s.id === selectedStoreType) || STORE_JOB_TYPES[0];
            const isGun = activeStore.id === 'gun_shop';
            const isCarDealer = activeStore.id === 'car_dealer';
            const unitPool = isGun ? (storeInquiry?.gunShopUnits || []) : (storeInquiry?.shopUnits || []);
            const hasVacantUnit = unitPool.length > 0;
            const walletBal = Number(storeInquiry?.walletBalance ?? economySnapshot?.wallet_balance ?? 0);
            const feeOk = walletBal >= activeStore.licenseFee;
            const capitalOk = walletBal >= activeStore.requiredCapital;
            const canSubmit = isSignedIn && acceptedStoreTerms && !storeConfirmBusy && storeName.trim().length >= 2 && hasVacantUnit && feeOk && capitalOk;

            return (
              <div className="nx-store-tab">
                {/* Three boxes in one row */}
                <div className="nx-store-choices">
                  {STORE_JOB_TYPES.map((st) => {
                    const selected = selectedStoreType === st.id;
                    return (
                      <button
                        type="button"
                        key={st.id}
                        className={`nx-store-box ${selected ? 'is-selected' : ''}`}
                        onClick={() => {
                          setSelectedStoreType(st.id);
                          setStoreNotice(null);
                          setAcceptedStoreTerms(false);
                        }}
                      >
                        <span className="nx-store-box-media">
                          <img src={st.image} alt={fa ? st.titleFa : st.titleEn} />
                        </span>
                        <span className="nx-store-box-foot">
                          <b>{fa ? st.titleFa : st.titleEn}</b>
                          <small>{fa ? `مجوز: ${formatMoney(st.licenseFee, true)} دلار` : `Fee: $${st.licenseFee.toLocaleString('en-US')}`}</small>
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Selected store form below */}
                <div className="nx-store-form-card">
                  <div className="nx-store-form-head">
                    <img src={activeStore.image} alt="" className="nx-store-form-thumb" />
                    <div className="nx-store-form-fields">
                      <h3>{fa ? activeStore.titleFa : activeStore.titleEn}</h3>
                      <div className={`nx-store-input-grid ${(isGun || isCarDealer) ? 'is-single' : ''}`}>
                        <label>
                          <span>
                            {isGun
                              ? (fa ? 'نام گان شاپ:' : 'Gun shop name:')
                              : isCarDealer
                                ? (fa ? 'نام نمایشگاه خودرو:' : 'Dealership name:')
                                : (fa ? 'نام فروشگاه:' : 'Store name:')}
                          </span>
                          <input
                            type="text"
                            maxLength={48}
                            value={storeName}
                            onChange={(e) => setStoreName(e.target.value)}
                            placeholder={
                              isGun
                                ? (fa ? 'مثلاً: آرموری نکسورا' : 'e.g. Nexora Armory')
                                : isCarDealer
                                  ? (fa ? 'مثلاً: اتوگالری نکسورا' : 'e.g. Nexora Motors')
                                  : (fa ? 'مثلاً: بوتیک راد' : 'e.g. Rad Boutique')
                            }
                          />
                        </label>
                        {!isGun && !isCarDealer && (
                          <label>
                            <span>{fa ? 'حوزه فروش:' : 'Category:'}</span>
                            <select value={storeCategory} onChange={(e) => setStoreCategory(e.target.value)}>
                              {STORE_CATEGORIES.map((cat) => (
                                <option key={cat.id} value={cat.id}>{fa ? cat.labelFa : cat.labelEn}</option>
                              ))}
                            </select>
                          </label>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Live requirements / inquiries */}
                  <div className="nx-job-reqs nx-store-reqs">
                    <div className="nx-job-req-row">
                      <span>• {isGun ? (fa ? 'داشتن یک واحد در گان شاپ' : 'Own a vacant Gun Shop unit') : (fa ? 'داشتن یک واحد در شاپ' : 'Own a vacant Shop unit')}</span>
                      {!isSignedIn ? (
                        <em className="is-pending">{fa ? 'نیاز به ورود' : 'Sign in'}</em>
                      ) : storeInquiryLoading ? (
                        <em className="is-pending">{fa ? 'در حال استعلام…' : 'Checking…'}</em>
                      ) : hasVacantUnit ? (
                        <em className="is-ok">{fa ? `تایید شده (${formatMoney(unitPool.length, true)} واحد) ✓` : `Verified (${unitPool.length}) ✓`}</em>
                      ) : (
                        <em className="is-missing">{fa ? 'واحد خالی یافت نشد ✕' : 'No vacant unit ✕'}</em>
                      )}
                    </div>
                    <p className="nx-store-unit-hint">({fa ? activeStore.unitHintFa : activeStore.unitHintEn})</p>

                    {hasVacantUnit && (
                      <label className="nx-store-unit-select">
                        <span>{fa ? 'انتخاب واحد:' : 'Select unit:'}</span>
                        <select value={selectedStoreUnitId} onChange={(e) => setSelectedStoreUnitId(e.target.value)}>
                          {unitPool.map((u) => (
                            <option key={u.id} value={u.id}>{fa ? u.label : u.labelEn}</option>
                          ))}
                        </select>
                      </label>
                    )}

                    <div className="nx-job-req-row">
                      <span>• {fa ? `${formatMoney(activeStore.licenseFee, true)} دلار هزینه مجوز (هنگام تأیید از حساب کم می‌شود)` : `$${activeStore.licenseFee.toLocaleString('en-US')} license fee (deducted on confirm)`}</span>
                      {!isSignedIn ? (
                        <em className="is-pending">{fa ? 'نیاز به ورود' : 'Sign in'}</em>
                      ) : feeOk ? (
                        <em className="is-ok">{fa ? 'موجودی کافی ✓' : 'Sufficient ✓'}</em>
                      ) : (
                        <em className="is-missing">{fa ? 'موجودی ناکافی ✕' : 'Insufficient ✕'}</em>
                      )}
                    </div>

                    <div className="nx-job-req-row">
                      <span>• {fa ? '۵۰٬۰۰۰ دلار سرمایه (فقط استعلام گرفته می‌شود)' : '$50,000 capital (inquiry only)'}</span>
                      {!isSignedIn ? (
                        <em className="is-pending">{fa ? 'نیاز به ورود' : 'Sign in'}</em>
                      ) : capitalOk ? (
                        <em className="is-ok">{fa ? `تایید شده ($${walletBal.toLocaleString('en-US')}) ✓` : `Verified ($${walletBal.toLocaleString('en-US')}) ✓`}</em>
                      ) : (
                        <em className="is-missing">{fa ? `کمتر از حد مجاز ($${walletBal.toLocaleString('en-US')}) ✕` : `Below $50,000 ✕`}</em>
                      )}
                    </div>
                  </div>

                  {storeInquiry?.registeredStores?.length > 0 && (
                    <div className="mf-mini-chip-row">
                      {storeInquiry.registeredStores.map((s) => (
                        <span className="mf-mini-chip" key={s.id}>
                          {s.store_type === 'gun_shop' ? '🔫 ' : s.store_type === 'car_dealer' ? '🚗 ' : '🏪 '}{s.store_name}
                        </span>
                      ))}
                    </div>
                  )}

                  {storeNotice && (
                    <div className={`nx-job-notice ${storeNotice.type === 'success' ? 'is-ok' : 'is-err'}`} role="status">
                      {storeNotice.text}
                    </div>
                  )}

                  <footer className="nx-job-footer">
                    <label className="nx-job-terms-check">
                      <input
                        type="checkbox"
                        checked={acceptedStoreTerms}
                        onChange={(e) => setAcceptedStoreTerms(e.target.checked)}
                      />
                      <span>{fa ? 'موارد بالا را قبول دارم' : 'I accept the terms above'}</span>
                    </label>
                    <button
                      type="button"
                      className="nx-job-confirm-btn"
                      disabled={!canSubmit}
                      onClick={handleConfirmStoreJob}
                    >
                      {storeConfirmBusy
                        ? (fa ? 'در حال ثبت…' : 'SUBMITTING…')
                        : (fa ? `تأیید (${activeStore.titleFa})` : `CONFIRM (${activeStore.titleEn})`)}
                    </button>
                  </footer>
                </div>
              </div>
            );
          })() : jobPortalTab === 'taxi' ? (() => {
            const isSignedIn = Boolean(chatSession?.user?.id);
            const taxiUnits = taxiInquiry?.taxiUnits || [];
            const hasTaxiUnit = taxiUnits.length > 0;
            const vehicleCount = Number(taxiInquiry?.vehicleCount ?? ownedVehicles.length ?? 0);
            const vehiclesOk = vehicleCount >= TAXI_JOB_CONFIG.minVehicles;
            const hasLicense = Boolean(taxiInquiry?.hasDrivingLicense);
            const certsReady = Boolean(taxiInquiry?.certificatesReady);
            const walletBal = Number(taxiInquiry?.walletBalance ?? economySnapshot?.wallet_balance ?? 0);
            const feeOk = walletBal >= TAXI_JOB_CONFIG.licenseFee;
            const canSubmit = isSignedIn && acceptedTaxiTerms && !taxiConfirmBusy && taxiCompanyName.trim().length >= 2 && hasTaxiUnit && vehiclesOk && hasLicense && feeOk;

            return (
              <div className="nx-store-tab nx-taxi-tab">
                {/* Row 1: Taxi company image & name */}
                <div className="nx-store-form-card nx-taxi-top-card">
                  <div className="nx-store-form-head">
                    <img src={TAXI_JOB_CONFIG.image} alt={fa ? 'تاکسی رانی' : 'Taxi Company'} className="nx-taxi-hero-thumb" />
                    <div className="nx-store-form-fields">
                      <h3>{fa ? 'تاکسی رانی' : 'Taxi Company'}</h3>
                      <div className="nx-store-input-grid is-single">
                        <label>
                          <span>{fa ? 'نام شرکت تاکسی رانی:' : 'Taxi company name:'}</span>
                          <input
                            type="text"
                            maxLength={48}
                            value={taxiCompanyName}
                            onChange={(e) => setTaxiCompanyName(e.target.value)}
                            placeholder={fa ? 'مثلاً: تاکسیرانی نکسورا' : 'e.g. Nexora Cab'}
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Row 2: Requirements */}
                <div className="nx-store-form-card">
                  <div className="nx-taxi-req-title">{fa ? 'نیازمندی‌ها' : 'Requirements'}</div>
                  <div className="nx-job-reqs nx-store-reqs">
                    <div className="nx-job-req-row">
                      <span>• {fa ? 'خرید یک واحد خالی در سازه تاکسی' : 'Own a vacant unit in Taxi building'}</span>
                      {!isSignedIn ? (
                        <em className="is-pending">{fa ? 'نیاز به ورود' : 'Sign in'}</em>
                      ) : taxiInquiryLoading ? (
                        <em className="is-pending">{fa ? 'در حال استعلام…' : 'Checking…'}</em>
                      ) : hasTaxiUnit ? (
                        <em className="is-ok">{fa ? `تایید شده (${formatMoney(taxiUnits.length, true)} واحد) ✓` : `Verified (${taxiUnits.length}) ✓`}</em>
                      ) : (
                        <em className="is-missing">{fa ? 'واحد خالی یافت نشد ✕' : 'No vacant unit ✕'}</em>
                      )}
                    </div>

                    {hasTaxiUnit && (
                      <label className="nx-store-unit-select">
                        <span>{fa ? 'انتخاب واحد:' : 'Select unit:'}</span>
                        <select value={selectedTaxiUnitId} onChange={(e) => setSelectedTaxiUnitId(e.target.value)}>
                          {taxiUnits.map((u) => (
                            <option key={u.id} value={u.id}>{fa ? u.label : u.labelEn}</option>
                          ))}
                        </select>
                      </label>
                    )}

                    <div className="nx-job-req-row">
                      <span>• {fa ? `هزینه مجوز: ${formatMoney(TAXI_JOB_CONFIG.licenseFee, true)} دلار` : `License fee: $${TAXI_JOB_CONFIG.licenseFee.toLocaleString('en-US')}`}</span>
                      {!isSignedIn ? (
                        <em className="is-pending">{fa ? 'نیاز به ورود' : 'Sign in'}</em>
                      ) : feeOk ? (
                        <em className="is-ok">{fa ? 'موجودی کافی ✓' : 'Sufficient ✓'}</em>
                      ) : (
                        <em className="is-missing">{fa ? 'موجودی ناکافی ✕' : 'Insufficient ✕'}</em>
                      )}
                    </div>

                    <div className="nx-job-req-row">
                      <span>• {fa ? 'حداقل ۵ خودرو در املاک بازیکن' : 'Minimum 5 owned vehicles'}</span>
                      {!isSignedIn ? (
                        <em className="is-pending">{fa ? 'نیاز به ورود' : 'Sign in'}</em>
                      ) : taxiInquiryLoading ? (
                        <em className="is-pending">{fa ? 'در حال استعلام…' : 'Checking…'}</em>
                      ) : vehiclesOk ? (
                        <em className="is-ok">{fa ? `${formatMoney(vehicleCount, true)} / ۵ ✓` : `${vehicleCount} / 5 ✓`}</em>
                      ) : (
                        <em className="is-missing">{fa ? `${formatMoney(vehicleCount, true)} / ۵ ✕` : `${vehicleCount} / 5 ✕`}</em>
                      )}
                    </div>

                    <div className="nx-job-req-row">
                      <span>• {fa ? 'گواهینامه رانندگی معتبر' : 'Valid driving license'}</span>
                      {!isSignedIn ? (
                        <em className="is-pending">{fa ? 'نیاز به ورود' : 'Sign in'}</em>
                      ) : taxiInquiryLoading ? (
                        <em className="is-pending">{fa ? 'در حال استعلام…' : 'Checking…'}</em>
                      ) : !certsReady ? (
                        <em className="is-pending">{fa ? 'در انتظار فعال‌سازی استعلام' : 'DB pending'}</em>
                      ) : hasLicense ? (
                        <em className="is-ok">{fa ? 'تایید شده ✓' : 'Verified ✓'}</em>
                      ) : (
                        <em className="is-missing">{fa ? 'گواهینامه ثبت نشده ✕' : 'Missing ✕'}</em>
                      )}
                    </div>
                  </div>

                  {taxiInquiry?.registeredCompanies?.length > 0 && (
                    <div className="mf-mini-chip-row">
                      {taxiInquiry.registeredCompanies.map((c) => (
                        <span className="mf-mini-chip" key={c.id}>
                          🚕 {c.company_name}
                        </span>
                      ))}
                    </div>
                  )}

                  {taxiNotice && (
                    <div className={`nx-job-notice ${taxiNotice.type === 'success' ? 'is-ok' : 'is-err'}`} role="status">
                      {taxiNotice.text}
                    </div>
                  )}

                  <footer className="nx-job-footer">
                    <label className="nx-job-terms-check">
                      <input
                        type="checkbox"
                        checked={acceptedTaxiTerms}
                        onChange={(e) => setAcceptedTaxiTerms(e.target.checked)}
                      />
                      <span>{fa ? 'موارد بالا را قبول دارم' : 'I accept the terms above'}</span>
                    </label>
                    <button
                      type="button"
                      className="nx-job-confirm-btn"
                      disabled={!canSubmit}
                      onClick={handleConfirmTaxiJob}
                    >
                      {taxiConfirmBusy
                        ? (fa ? 'در حال ثبت…' : 'SUBMITTING…')
                        : (fa ? 'تأیید شغل' : 'CONFIRM JOB')}
                    </button>
                  </footer>
                </div>
              </div>
            );
          })() : jobPortalTab === 'illegal' ? (() => {
            const isSignedIn = Boolean(chatSession?.user?.id);
            const activeMeta = ILLEGAL_JOBS.find((j) => j.id === selectedIllegalJob) || null;
            const registered = illegalStatus?.activeJob || null;
            const isRegisteredSelected = Boolean(activeMeta && registered?.job_type === activeMeta.id);
            const currentLvl = isRegisteredSelected ? Math.max(1, Math.min(3, Number(registered?.job_level || 1))) : 0;
            const canSubmit = isSignedIn && Boolean(activeMeta) && acceptedIllegalTerms && !illegalConfirmBusy;

            return (
              <div className="nx-store-tab nx-illegal-tab">
                {/* Row 1: 3 Illegal jobs */}
                <div className="nx-illegal-choices">
                  {ILLEGAL_JOBS.map((job) => {
                    const selected = selectedIllegalJob === job.id;
                    const isActive = registered?.job_type === job.id;
                    return (
                      <button
                        type="button"
                        key={job.id}
                        className={`nx-illegal-box ${selected ? 'is-selected' : ''} ${isActive ? 'is-current' : ''}`}
                        onClick={() => {
                          setSelectedIllegalJob(job.id);
                          setAcceptedIllegalTerms(false);
                          setIllegalNotice(null);
                        }}
                      >
                        <span className="nx-illegal-box-media">
                          <img src={job.image} alt={fa ? job.titleFa : job.titleEn} />
                          {isActive && <em className="nx-illegal-active-pill">{fa ? 'فعال' : 'ACTIVE'}</em>}
                        </span>
                        <span className="nx-illegal-box-foot">
                          <b>{fa ? job.titleFa : job.titleEn}</b>
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Row 2: Revealed upon selecting a job */}
                {activeMeta ? (
                  <div className="nx-store-form-card nx-illegal-detail">
                    <div className="nx-illegal-detail-head">
                      <img src={activeMeta.image} alt="" className="nx-store-form-thumb" />
                      <div className="nx-illegal-head-copy">
                        <div className="nx-illegal-title-row">
                          <h3>{fa ? activeMeta.titleFa : activeMeta.titleEn}</h3>
                          {isRegisteredSelected && (
                            <span className="nx-job-current-badge">
                              {fa ? `فعال · لول ${formatMoney(currentLvl, true)}` : `ACTIVE · LVL ${currentLvl}`}
                            </span>
                          )}
                        </div>
                        <div className="nx-illegal-rules">
                          <b>{fa ? 'قوانین:' : 'Rules:'}</b>
                          <ol>
                            {(fa ? activeMeta.rulesFa : activeMeta.rulesEn).map((rule, idx) => (
                              <li key={idx}>{rule}</li>
                            ))}
                          </ol>
                        </div>
                      </div>
                    </div>

                    <div className="nx-illegal-levels">
                      {activeMeta.levels.map((lv) => {
                        const unlocked = isRegisteredSelected && lv.level <= currentLvl;
                        return (
                          <div key={lv.level} className={`nx-illegal-level-box ${unlocked ? 'is-unlocked' : ''}`}>
                            <div className="nx-illegal-lvl-top">
                              <span className="nx-illegal-lvl-badge">{fa ? `لول ${formatMoney(lv.level, true)}` : `LVL ${lv.level}`}</span>
                              <span className="nx-illegal-risk">
                                {fa ? `ریسک دستگیری: ${formatMoney(lv.riskPercent, true)}٪` : `Arrest risk: ${lv.riskPercent}%`}
                              </span>
                            </div>
                            <h4>{fa ? lv.titleFa : lv.titleEn}</h4>
                            <p className="nx-illegal-reward">{fa ? lv.rewardFa : lv.rewardEn}</p>
                          </div>
                        );
                      })}
                    </div>

                    {illegalNotice && (
                      <div className={`nx-job-notice ${illegalNotice.type === 'success' ? 'is-ok' : 'is-err'}`} role="status">
                        {illegalNotice.text}
                      </div>
                    )}

                    <footer className="nx-job-footer">
                      <label className="nx-job-terms-check">
                        <input
                          type="checkbox"
                          checked={acceptedIllegalTerms}
                          onChange={(e) => setAcceptedIllegalTerms(e.target.checked)}
                        />
                        <span>{fa ? 'موارد بالا را قبول دارم' : 'I accept the terms above'}</span>
                      </label>
                      <button
                        type="button"
                        className="nx-job-confirm-btn nx-illegal-confirm"
                        disabled={!canSubmit}
                        onClick={handleConfirmIllegalJob}
                      >
                        {illegalConfirmBusy
                          ? (fa ? 'در حال ثبت…' : 'SUBMITTING…')
                          : (fa ? 'تأیید' : 'CONFIRM')}
                      </button>
                    </footer>
                  </div>
                ) : (
                  <div className="nx-illegal-empty">
                    {illegalLoading
                      ? (fa ? 'در حال بررسی وضعیت شغل غیرقانونی…' : 'Loading status…')
                      : (fa ? 'یکی از مشاغل بالا را انتخاب کنید تا قوانین و سطوح آن نمایش داده شود.' : 'Select a job above to view its rules and levels.')}
                  </div>
                )}
              </div>
            );
          })() : (() => {
            const isSignedIn = Boolean(chatSession?.user?.id);
            const units = realtorInquiry?.realtorUnits || [];
            const hasUnit = units.length > 0;
            const walletBal = Number(realtorInquiry?.walletBalance ?? economySnapshot?.wallet_balance ?? 0);
            const capitalOk = walletBal >= REALTOR_JOB_CONFIG.minCapital;
            const isAgent = Boolean(realtorInquiry?.profile);
            const prof = realtorInquiry?.profile || null;
            const canSubmit = isSignedIn && !isAgent && acceptedRealtorTerms && !realtorConfirmBusy && hasUnit && capitalOk;

            return (
              <div className="nx-store-tab nx-realtor-tab">
                <div className="nx-realtor-subtabs">
                  <button type="button" className={realtorSubTab === 'office' ? 'active' : ''} onClick={() => setRealtorSubTab('office')}>
                    {isAgent ? (fa ? 'دفتر مشاور املاک من' : 'My Realtor Office') : (fa ? 'استخدام مشاور املاک' : 'Become a Realtor')}
                  </button>
                  <button type="button" className={realtorSubTab === 'market' ? 'active' : ''} onClick={() => { setRealtorSubTab('market'); if (chatSession?.user?.id) refreshRealtorAll(); }}>
                    {fa ? `بازار املاک مشاوران (${formatMoney(realtorMarket.activeListings.length, true)})` : `Listings (${realtorMarket.activeListings.length})`}
                  </button>
                </div>

                {realtorSubTab === 'office' ? (
                  isAgent && prof ? (
                    <div className="nx-store-form-card nx-realtor-dashboard">
                      <div className="nx-realtor-hero-row">
                        <img src={REALTOR_JOB_CONFIG.image} alt={fa ? 'مشاور املاک' : 'Realtor'} className="nx-realtor-hero-img" />
                        <div className="nx-realtor-hero-copy">
                          <div className="nx-illegal-title-row">
                            <h3>{fa ? 'مشاور املاک' : 'Real Estate Agent'}</h3>
                            <span className="nx-job-current-badge">{fa ? 'فعال' : 'ACTIVE'}</span>
                          </div>
                          <p className="nx-realtor-subline">
                            {fa ? 'کمیسیون فروش هر ملک: ۱۰٪ ارزش واقعی ملک (پرداخت پس از خرید موفق توسط خریدار).' : 'Commission: 10% of property value, paid upon completed sale.'}
                          </p>
                        </div>
                      </div>

                      <div className="nx-realtor-kpis">
                        <div className="nx-realtor-kpi">
                          <small>{fa ? 'املاک در حال فروش' : 'Active Listings'}</small>
                          <b>{formatMoney(realtorInquiry?.activeListingsCount ?? 0, fa)}</b>
                        </div>
                        <div className="nx-realtor-kpi">
                          <small>{fa ? 'معاملات موفق' : 'Completed Deals'}</small>
                          <b>{formatMoney(prof.successful_deals ?? 0, fa)}</b>
                        </div>
                        <div className="nx-realtor-kpi">
                          <small>{fa ? 'ارزش فروخته‌شده' : 'Total Volume'}</small>
                          <b>${Number(prof.total_sold_value ?? 0).toLocaleString('en-US')}</b>
                        </div>
                        <div className="nx-realtor-kpi">
                          <small>{fa ? 'مجموع کارمزد دریافتی' : 'Total Commission'}</small>
                          <b>${Number(prof.total_commission_earned ?? 0).toLocaleString('en-US')}</b>
                        </div>
                        <div className="nx-realtor-kpi is-rating">
                          <small>{fa ? 'امتیاز مشاور' : 'Agent Rating'}</small>
                          <b><span className="nx-star-row">{formatStarString(prof.rating_avg)}</span> {Number(prof.rating_avg || 0).toFixed(1)} / 5</b>
                        </div>
                      </div>

                      {realtorMarket.myAgentListings?.length > 0 ? (
                        <div className="nx-realtor-list-wrap">
                          <div className="nx-taxi-req-title">{fa ? 'املاک سپرده‌شده به شما' : 'Properties Assigned to You'}</div>
                          {realtorMarket.myAgentListings.map((l) => (
                            <div className="nx-realtor-list-row" key={l.id}>
                              <div>
                                <b>{l.buildingName} · {fa ? `واحد ${l.unitNumber}` : `Unit ${l.unitNumber}`}</b>
                                <small>{fa ? `ارزش: $${Number(l.property_value).toLocaleString('en-US')} · قیمت فروش: $${Number(l.sale_price).toLocaleString('en-US')}` : `Value: $${Number(l.property_value).toLocaleString('en-US')}`}</small>
                              </div>
                              <span className="nx-realtor-comm-pill">
                                {fa ? `کمیسیون: $${Number(l.commission_amount).toLocaleString('en-US')}` : `Fee: $${Number(l.commission_amount).toLocaleString('en-US')}`}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="nx-illegal-empty">{fa ? 'هنوز ملکی برای فروش به شما سپرده نشده است.' : 'No active listings assigned yet.'}</div>
                      )}
                    </div>
                  ) : (
                    <div className="nx-store-form-card nx-realtor-hire">
                      <img src={REALTOR_JOB_CONFIG.image} alt={fa ? 'مشاور املاک' : 'Real Estate Agent'} className="nx-realtor-banner-img" />
                      <div className="nx-realtor-head-meta">
                        <h3>{fa ? 'مشاور املاک' : 'Real Estate Agent'}</h3>
                        <span className="nx-job-secondary-pill">{fa ? 'نام شغل: مشاور املاک' : 'Role: Real Estate Agent'}</span>
                      </div>

                      <div className="nx-job-reqs nx-store-reqs">
                        <div className="nx-job-req-row">
                          <span>• {fa ? 'واحد ملکی در ساختمان مشاور املاک' : 'Owned unit in Realtor building'}</span>
                          {!isSignedIn ? (
                            <em className="is-pending">{fa ? 'نیاز به ورود' : 'Sign in'}</em>
                          ) : realtorLoading ? (
                            <em className="is-pending">{fa ? 'در حال استعلام…' : 'Checking…'}</em>
                          ) : hasUnit ? (
                            <em className="is-ok">{fa ? `تایید شده (${formatMoney(units.length, true)} واحد) ✓` : `Verified (${units.length}) ✓`}</em>
                          ) : (
                            <em className="is-missing">{fa ? 'واحد خالی یافت نشد ✕' : 'No vacant unit ✕'}</em>
                          )}
                        </div>

                        {hasUnit && (
                          <label className="nx-store-unit-select">
                            <span>{fa ? 'انتخاب واحد:' : 'Select unit:'}</span>
                            <select value={selectedRealtorUnitId} onChange={(e) => setSelectedRealtorUnitId(e.target.value)}>
                              {units.map((u) => (
                                <option key={u.id} value={u.id}>{fa ? u.label : u.labelEn}</option>
                              ))}
                            </select>
                          </label>
                        )}

                        <div className="nx-job-req-row">
                          <span>• {fa ? 'سرمایه اولیه: ۱۰٬۰۰۰ دلار (کسر نمی‌شود)' : 'Initial capital: $10,000 (not deducted)'}</span>
                          {!isSignedIn ? (
                            <em className="is-pending">{fa ? 'نیاز به ورود' : 'Sign in'}</em>
                          ) : capitalOk ? (
                            <em className="is-ok">{fa ? `تایید شده ($${walletBal.toLocaleString('en-US')}) ✓` : `Verified ✓`}</em>
                          ) : (
                            <em className="is-missing">{fa ? `کمتر از ۱۰٬۰۰۰ دلار ($${walletBal.toLocaleString('en-US')}) ✕` : `Insufficient ✕`}</em>
                          )}
                        </div>

                        <div className="nx-job-req-row">
                          <span>• {fa ? 'کارمزد ثبت شغل: ۱٬۰۰۰ دلار (هنگام تأیید نهایی کسر می‌شود)' : 'Registration fee: $1,000 (deducted on confirm)'}</span>
                          {!isSignedIn ? (
                            <em className="is-pending">{fa ? 'نیاز به ورود' : 'Sign in'}</em>
                          ) : walletBal >= REALTOR_JOB_CONFIG.licenseFee ? (
                            <em className="is-ok">{fa ? 'موجودی کافی ✓' : 'Sufficient ✓'}</em>
                          ) : (
                            <em className="is-missing">{fa ? 'موجودی ناکافی ✕' : 'Insufficient ✕'}</em>
                          )}
                        </div>
                      </div>

                      {realtorNotice && (
                        <div className={`nx-job-notice ${realtorNotice.type === 'success' ? 'is-ok' : 'is-err'}`} role="status">
                          {realtorNotice.text}
                        </div>
                      )}

                      <footer className="nx-job-footer">
                        <label className="nx-job-terms-check">
                          <input
                            type="checkbox"
                            checked={acceptedRealtorTerms}
                            onChange={(e) => setAcceptedRealtorTerms(e.target.checked)}
                          />
                          <span>{fa ? 'شرایط و قوانین فعالیت به‌عنوان مشاور املاک را قبول دارم.' : 'I accept the terms and rules to work as a Real Estate Agent.'}</span>
                        </label>
                        <button
                          type="button"
                          className="nx-job-confirm-btn"
                          disabled={!canSubmit}
                          onClick={handleConfirmRealtorJob}
                        >
                          {realtorConfirmBusy
                            ? (fa ? 'در حال ثبت…' : 'SUBMITTING…')
                            : (fa ? 'تأیید نهایی' : 'CONFIRM')}
                        </button>
                      </footer>
                    </div>
                  )
                ) : (
                  <div className="nx-store-form-card nx-realtor-market">
                    {realtorNotice && (
                      <div className={`nx-job-notice ${realtorNotice.type === 'success' ? 'is-ok' : 'is-err'}`} role="status">
                        {realtorNotice.text}
                      </div>
                    )}

                    {realtorMarket.unratedPurchases?.length > 0 && (
                      <div className="nx-realtor-pending-rate">
                        <span>{fa ? `شما ${formatMoney(realtorMarket.unratedPurchases.length, true)} معامله بدون امتیاز دارید.` : `${realtorMarket.unratedPurchases.length} unrated purchase(s).`}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const p = realtorMarket.unratedPurchases[0];
                            setRatingValue(5);
                            setRatingModal({ listingId: p.id, realtorName: p.realtorName, buildingName: p.buildingName });
                          }}
                        >
                          {fa ? 'ثبت امتیاز ★' : 'Rate ★'}
                        </button>
                      </div>
                    )}

                    {realtorMarketLoading ? (
                      <div className="nx-illegal-empty">{fa ? 'در حال دریافت فهرست املاک مشاوران…' : 'Loading listings…'}</div>
                    ) : !realtorMarket.tableReady ? (
                      <div className="nx-illegal-empty">{fa ? 'اطلاعات بازار املاک از سرور دریافت نشد؛ اتصال، دسترسی جدول آگهی‌ها و تابع فهرست مشاوران را بررسی کنید.' : 'The realtor marketplace could not load from the server. Check the connection, listing-table access, and realtor-directory RPC.'}</div>
                    ) : realtorMarket.activeListings.length === 0 ? (
                      <div className="nx-illegal-empty">{fa ? 'در حال حاضر ملکی برای فروش توسط مشاوران ثبت نشده است.' : 'No active listings right now.'}</div>
                    ) : (
                      <div className="nx-realtor-market-grid">
                        {realtorMarket.activeListings.map((l) => {
                          const myId = chatSession?.user?.id;
                          const isSeller = myId === l.seller_id;
                          const isAgentSelf = myId === l.realtor_id;
                          const canBuy = Boolean(myId) && !isSeller && !isAgentSelf && walletBal >= Number(l.sale_price);
                          return (
                            <article className="nx-realtor-listing-card" key={l.id}>
                              <div className="nx-realtor-listing-top">
                                <b>{l.buildingName} · {fa ? `واحد ${l.unitNumber}` : `Unit ${l.unitNumber}`}</b>
                                <span className="mf-use-badge">{propertyUseLabel(l.propertyUse, fa)}</span>
                              </div>
                              <div className="nx-realtor-listing-meta">
                                <span>{fa ? `مشاور: ${l.realtorName}` : `Agent: ${l.realtorName}`}</span>
                                <span className="nx-star-inline"><span className="nx-star-row">{formatStarString(l.realtorRating)}</span> {l.realtorRating.toFixed(1)}</span>
                              </div>
                              <div className="nx-realtor-listing-price">
                                <small>{fa ? `ارزش پایه: $${Number(l.property_value).toLocaleString('en-US')}` : `Value: $${Number(l.property_value).toLocaleString('en-US')}`}</small>
                                <strong>{fa ? `قیمت فروش (۹۰٪): $${Number(l.sale_price).toLocaleString('en-US')}` : `Price (90%): $${Number(l.sale_price).toLocaleString('en-US')}`}</strong>
                              </div>
                              <div className="nx-realtor-listing-actions">
                                {isSeller ? (
                                  <button type="button" className="is-cancel" disabled={buyBusyId === l.id} onClick={() => handleCancelListing(l.id)}>
                                    {buyBusyId === l.id ? '…' : (fa ? 'لغو آگهی' : 'Cancel')}
                                  </button>
                                ) : isAgentSelf ? (
                                  <span className="nx-realtor-comm-pill">{fa ? `کمیسیون شما: $${Number(l.commission_amount).toLocaleString('en-US')}` : `Your fee: $${Number(l.commission_amount).toLocaleString('en-US')}`}</span>
                                ) : (
                                  <button type="button" disabled={!canBuy || buyBusyId === l.id} onClick={() => handleBuyListing(l)}>
                                    {buyBusyId === l.id ? (fa ? 'در حال خرید…' : 'Buying…') : (fa ? 'تأیید و خرید ملک' : 'BUY PROPERTY')}
                                  </button>
                                )}
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}
          </>
          )}
        </section>
      </div>}

      {myPropertiesOpen && <div className="mf-management-overlay mf-glass-backdrop mf-properties-overlay" onMouseDown={e=>{if(e.target===e.currentTarget){setMyPropertiesOpen(false);setPropertyAction(null);}}}>
        <section className="mf-management-panel mf-properties-panel mf-glass-panel" role="dialog" aria-modal="true" aria-label={fa?'املاک من':'My properties'} dir={fa?'rtl':'ltr'}>
          <header className="mf-management-header">
            <div>
              <span className="mf-management-kicker">NEXORA CITY · REAL ESTATE</span>
              <h2>{fa?`املاک من (${ownedProperties.length})`:`MY PROPERTIES (${ownedProperties.length})`}</h2>
            </div>
            <div className="mf-header-btn-group">
              <button
                type="button"
                className="nx-open-market-btn"
                onClick={() => {
                  setMyPropertiesOpen(false);
                  setPropertyAction(null);
                  setJobPortalTab('realtor');
                  setRealtorSubTab('market');
                  setMyJobOpen(true);
                }}
              >
                {fa ? 'بازار املاک' : 'Market'}
              </button>
              <button type="button" className="mf-management-close" onClick={()=>{setMyPropertiesOpen(false);setPropertyAction(null);setManagementSection('home');setManagementOpen(true);}} aria-label={fa?'بازگشت':'Back'}>↶</button>
              <button type="button" className="mf-management-close" onClick={()=>{setMyPropertiesOpen(false);setPropertyAction(null);}} aria-label={fa?'بستن':'Close'}>×</button>
            </div>
          </header>
          {propertiesLoading ? (
            <div className="mf-properties-empty" role="status">{fa?'در حال بارگذاری املاک…':'Loading your properties…'}</div>
          ) : propertiesError ? (
            <div className="mf-properties-empty" role="alert">{fa?'خطا در بارگذاری املاک: ':'Failed to load properties: '}{propertiesError}</div>
          ) : ownedProperties.length > 0 ? (
            <div className="mf-properties-list">
              {ownedProperties.map(item => {
                const alreadyListed = realtorMarket.myListedUnitIds?.includes(item.id);
                return (
                <article className="mf-property-row" key={item.id}>
                  <img className="mf-property-image" src={item.image} alt={item.use}/>
                  <div className="mf-property-info">
                    <div className="mf-row-title-line">
                      <h3>{fa ? item.name : item.nameEn}</h3>
                      <span className="mf-use-badge">{propertyUseLabel(item.use, fa)}</span>
                      {alreadyListed && <span className="nx-listed-pill">{fa ? 'در حال فروش' : 'LISTED'}</span>}
                    </div>
                    <div className="mf-property-values">
                      <span>{fa?'ارزش / قیمت':'Value'}: <b>$ {formatMoney(item.price, fa)}</b></span>
                    </div>
                    <p className="mf-property-address">{fa?'آدرس':'Address'}: {fa ? item.address : item.addressEn}</p>
                    <div className="mf-property-actions">
                      <button
                        type="button"
                        className="mf-property-sell"
                        disabled={alreadyListed}
                        onClick={() => handleOpenSellViaRealtor(item)}
                      >
                        {alreadyListed ? (fa ? 'آگهی فعال است' : 'ACTIVE LISTING') : (fa ? 'فروش توسط مشاور املاک' : 'SELL VIA REALTOR')}
                      </button>
                      <button type="button" className="mf-property-transfer" onClick={()=>{setTransferUsername('');setPropertyAction({kind:'transfer',item});}}>{fa?'انتقال سند':'TRANSFER DEED'}</button>
                    </div>
                  </div>
                </article>);
              })}
            </div>
          ) : (
            <div className="mf-properties-empty" role="status">
              {!chatSession
                ? (fa?'برای مشاهده املاک خریداری‌شده وارد حساب شوید.':'Sign in to see your purchased properties.')
                : (fa?'هنوز ملکی خریداری نکرده‌اید. املاک خریداری‌شده شما در این بخش نمایش داده می‌شوند.':'You have not purchased any properties yet.')}
            </div>
          )}
        </section>
      </div>}
      {myParkingOpen && <div className="mf-management-overlay mf-glass-backdrop mf-properties-overlay mf-parking-overlay" onMouseDown={e=>{if(e.target===e.currentTarget){setMyParkingOpen(false);setVehicleAction(null);setParkingDealerView(null);setSelectedParkingDealer(null);}}}>
        <section className="mf-management-panel mf-properties-panel mf-parking-panel mf-glass-panel" role="dialog" aria-modal="true" aria-label={fa?'پارکینگ من':'My parking'} dir={fa?'rtl':'ltr'}>
          <header className="mf-management-header">
            <div>
              <span className="mf-management-kicker">NEXORA CITY · VEHICLE GARAGE</span>
              <h2>{fa?`پارکینگ من (${ownedVehicles.length})`:`MY PARKING (${ownedVehicles.length})`}</h2>
            </div>
            <div className="mf-header-btn-group">
              <button type="button" className="mf-management-close" onClick={()=>{setMyParkingOpen(false);setVehicleAction(null);setParkingDealerView(null);setSelectedParkingDealer(null);setManagementSection('home');setManagementOpen(true);}} aria-label={fa?'بازگشت':'Back'}>↶</button>
              <button type="button" className="mf-management-close" onClick={()=>{setMyParkingOpen(false);setVehicleAction(null);setParkingDealerView(null);setSelectedParkingDealer(null);}} aria-label={fa?'بستن':'Close'}>×</button>
            </div>
          </header>
          {parkingDealerView === 'showroom' && selectedParkingDealer ? (
            <>
              <button type="button" className="mf-vehicle-transfer" onClick={() => { setSelectedParkingDealer(null); setParkingDealerView('list'); }} style={{ margin: 12, padding: '9px 14px' }}>{fa ? '← بازگشت به نمایشگاه‌ها' : '← Back to dealerships'}</button>
              <CarDealerShowroom store={selectedParkingDealer} fa={fa} onRefreshParent={refreshOwnedVehicles} />
            </>
          ) : parkingDealerView === 'list' ? (
            <>
              <button type="button" className="mf-vehicle-transfer" onClick={() => setParkingDealerView(null)} style={{ margin: 12, padding: '9px 14px' }}>{fa ? '← بازگشت به پارکینگ من' : '← Back to my parking'}</button>
              {parkingDealersLoading ? (
                <div className="mf-vehicles-empty" role="status">{fa ? 'در حال دریافت نمایشگاه‌های فعال…' : 'Loading active dealerships…'}</div>
              ) : parkingDealers.length === 0 ? (
                <div className="mf-vehicles-empty" role="status">{fa ? 'در حال حاضر نمایشگاه خودروی فعالی ثبت نشده است.' : 'There are no active car dealerships yet.'}</div>
              ) : (
                <div className="nx-row-list" style={{ padding: 12 }}>
                  {parkingDealers.map((store) => (
                    <div className="nx-list-row" key={store.id}>
                      <span><b>{store.store_name || (fa ? 'نمایشگاه خودرو' : 'Car Dealership')}</b><small>{store.owner_name || ''}</small></span>
                      <button type="button" className="nx-bldg-btn" onClick={() => { setSelectedParkingDealer(store); setParkingDealerView('showroom'); }}>{fa ? 'ورود' : 'ENTER'}</button>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              <button type="button" className="mf-vehicle-transfer" onClick={openParkingDealerDirectory} style={{ display: 'block', width: 'calc(100% - 28px)', margin: '12px 14px', padding: '12px 16px', border: '1px solid rgba(56,189,248,.42)', borderRadius: 12, background: 'linear-gradient(135deg, rgba(14,165,233,.22), rgba(15,23,42,.72))', color: '#e0f2fe', fontWeight: 800, cursor: 'pointer' }}>🚗 {fa ? 'نمایشگاه خودرو' : 'CAR DEALERSHIPS'}</button>
              {vehiclesLoading ? (
            <div className="mf-vehicles-empty" role="status">{fa?'در حال بارگذاری خودروها…':'Loading your vehicles…'}</div>
          ) : vehiclesError ? (
            <div className="mf-vehicles-empty" role="alert">{fa?'خطا در بارگذاری خودروها: ':'Failed to load vehicles: '}{vehiclesError}</div>
          ) : ownedVehicles.length > 0 ? (
            <div className="mf-vehicles-list">
              {ownedVehicles.map(item=><article className="mf-vehicle-row" key={item.id}>
                <img className="mf-vehicle-image" src={item.image} alt={item.model}/>
                <div className="mf-vehicle-info">
                  <div className="mf-row-title-line">
                    <h3>{item.model}</h3>
                    <span className="mf-use-badge">{vehicleStatusLabel(item.status, fa)}</span>
                  </div>
                  <div className="mf-vehicle-values">
                    <span>{fa?'پلاک':'Plate'}: <b>{item.plate}</b></span>
                    <span>{fa?'ارزش':'Value'}: <b>$ {formatMoney(item.price, fa)}</b></span>
                    {item.condition != null && <span>{fa?'سلامت':'Condition'}: <b>{item.condition}%</b></span>}
                  </div>
                  <div className="mf-vehicle-actions">
                    <button type="button" className="mf-vehicle-sell" onClick={()=>setVehicleAction({kind:'sell',item})}>{fa?'فروش در نمایشگاه':'SELL VIA DEALERSHIP'}</button>
                    <button type="button" className="mf-vehicle-transfer" onClick={()=>{setVehicleRecipient('');setVehicleAction({kind:'transfer',item});}}>{fa?'انتقال سند':'TRANSFER OWNERSHIP'}</button>
                  </div>
                </div>
              </article>)}
            </div>
          ) : (
            <div className="mf-vehicles-empty" role="status">
              {!chatSession
                ? (fa?'برای مشاهده خودروهای خود وارد حساب شوید.':'Sign in to see your vehicles.')
                : (fa?'هنوز وسیله نقلیه‌ای خریداری نکرده‌اید. وسایل نقلیه خریداری‌شده شما در این بخش نمایش داده می‌شوند.':'You have not purchased any vehicles yet.')}
            </div>
          )}
            </>
          )}
        </section>
      </div>}
      {vehicleAction && <div className="mf-management-overlay mf-property-action-overlay mf-vehicle-action-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setVehicleAction(null);}}>
        <section className="mf-property-action-modal mf-vehicle-action-modal" role="dialog" aria-modal="true">
          <button type="button" className="mf-management-close" onClick={()=>setVehicleAction(null)}>×</button>
          <h3>{vehicleAction.kind==='sell'?(fa?'ثبت درخواست فروش در نمایشگاه':'LIST VEHICLE AT DEALERSHIP'):(fa?'انتقال سند به بازیکن':'TRANSFER VEHICLE OWNERSHIP')}</h3>
          <p>{vehicleAction.item.model}</p>
          {vehicleAction.kind==='sell'?<><p>{fa?'در نسخه پیش‌نمایش، درخواست فروش فقط نمایشی است و هنوز به نمایشگاه یا سرور بازی ارسال نمی‌شود.':'Preview only: this request is not yet sent to a dealership or the live game server.'}</p><button type="button" onClick={()=>setVehicleAction(null)}>{fa?'متوجه شدم':'GOT IT'}</button></>:<><label>{fa?'نام کاربری بازیکن مقصد':'Recipient player username'}</label><input value={vehicleRecipient} onChange={e=>setVehicleRecipient(e.target.value)} placeholder={fa?'نام کاربری دقیق را وارد کنید':'Enter exact username'}/><p>{fa?'انتقال مالکیت پس از بررسی بازیکن، تأیید دو طرف و اتصال به سرور بازی انجام می‌شود.':'Ownership transfer requires player verification, both players’ confirmation, and live game-server integration.'}</p><button type="button" disabled={!vehicleRecipient.trim()} onClick={()=>setVehicleAction(null)}>{fa?'بررسی بازیکن (پیش‌نمایش)':'CHECK PLAYER (PREVIEW)'}</button></>}
        </section>
      </div>}
      {propertyAction && <div className="mf-management-overlay mf-property-action-overlay" onMouseDown={e=>{if(e.target===e.currentTarget){setPropertyAction(null);setPickedRealtor(null);setListingNotice(null);}}}>
        <section className={`mf-property-action-modal ${propertyAction.kind === 'sell' ? 'nx-realtor-pick-modal' : ''}`} role="dialog" aria-modal="true" dir={fa?'rtl':'ltr'}>
          <button type="button" className="mf-management-close" onClick={()=>{setPropertyAction(null);setPickedRealtor(null);setListingNotice(null);}}>×</button>
          <h3>{propertyAction.kind==='sell'?(fa?'فروش توسط مشاور املاک':'SELL VIA REALTOR'):(fa?'انتقال سند به بازیکن':'TRANSFER PROPERTY DEED')}</h3>
          <p className="nx-pick-subtitle">{fa ? propertyAction.item.name : propertyAction.item.nameEn}</p>
          {propertyAction.kind==='sell' ? (() => {
            const val = Number(propertyAction.item.price || 0);
            const salePrice = Math.round(val * REALTOR_JOB_CONFIG.saleRatio);
            const commission = Math.round(val * REALTOR_JOB_CONFIG.commissionRatio);
            return (
              <div className="nx-sell-realtor-body">
                <div className="nx-pricing-strip">
                  <div><small>{fa ? 'ارزش فعلی ملک' : 'Property Value'}</small><b>${val.toLocaleString('en-US')}</b></div>
                  <div><small>{fa ? 'قیمت فروش / دریافتی مالک (۹۰٪)' : 'Sale / Owner (90%)'}</small><b className="is-green">${salePrice.toLocaleString('en-US')}</b></div>
                  <div><small>{fa ? 'کارمزد مشاور (۱۰٪)' : 'Realtor Fee (10%)'}</small><b className="is-gold">${commission.toLocaleString('en-US')}</b></div>
                </div>

                {listingNotice && (
                  <div className={`nx-job-notice ${listingNotice.type === 'success' ? 'is-ok' : 'is-err'}`} role="status">
                    {listingNotice.text}
                  </div>
                )}

                {pickedRealtor ? (
                  <div className="nx-realtor-confirm-card">
                    <h4>{fa ? 'تأیید انتخاب مشاور املاک' : 'Confirm Selected Realtor'}</h4>
                    <div className="nx-realtor-dir-info">
                      <b>{fa ? `نام: ${pickedRealtor.display_name}` : pickedRealtor.display_name}</b>
                      <span>{fa ? `املاک در حال فروش: ${formatMoney(pickedRealtor.active_listings_count, true)}` : `Active listings: ${pickedRealtor.active_listings_count}`}</span>
                      <span>{fa ? 'امتیاز: ' : 'Rating: '}<em className="nx-star-row">{formatStarString(pickedRealtor.rating_avg)}</em> {Number(pickedRealtor.rating_avg || 0).toFixed(1)} {fa ? 'از ۵' : '/ 5'}</span>
                    </div>
                    <p className="nx-no-pay-note">
                      {fa
                        ? 'هنگام ثبت آگهی هیچ مبلغی پرداخت نمی‌شود. پرداخت فقط پس از خرید ملک توسط بازیکن دیگر و به‌صورت اتمیک انجام خواهد شد.'
                        : 'No payment occurs upon listing. Settlement happens atomically when another player buys.'}
                    </p>
                    <div className="nx-confirm-row">
                      <button type="button" className="is-ghost" onClick={() => setPickedRealtor(null)}>{fa ? 'بازگشت به فهرست' : 'Back'}</button>
                      <button type="button" className="nx-job-confirm-btn" disabled={listingConfirmBusy} onClick={handleConfirmListing}>
                        {listingConfirmBusy ? (fa ? 'در حال ثبت…' : 'Listing…') : (fa ? 'تأیید و ثبت آگهی' : 'CONFIRM LISTING')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="nx-dir-top-bar">
                      <button type="button" className="nx-random-realtor-btn" onClick={handlePickRandomRealtor} disabled={realtorDirLoading || !realtorDir.length}>
                        {fa ? '🎲 انتخاب تصادفی' : '🎲 Random Pick'}
                      </button>
                      <small>{fa ? `${formatMoney(realtorDir.length, true)} مشاور فعال` : `${realtorDir.length} active`}</small>
                    </div>

                    {realtorDirLoading ? (
                      <div className="nx-illegal-empty">{fa ? 'در حال دریافت فهرست مشاوران فعال…' : 'Loading realtors…'}</div>
                    ) : realtorDir.length === 0 ? (
                      <div className="nx-illegal-empty">{fa ? 'هیچ مشاور املاک فعال دیگری برای انتخاب وجود ندارد.' : 'No other active realtors available.'}</div>
                    ) : (
                      <div className="nx-realtor-dir-list">
                        {realtorDir.map((r) => (
                          <button type="button" className="nx-realtor-dir-row" key={r.user_id} onClick={() => { setPickedRealtor(r); setListingNotice(null); }}>
                            <div className="nx-realtor-dir-info">
                              <b>{fa ? `نام: ${r.display_name}` : r.display_name}</b>
                              <span>{fa ? `املاک در حال فروش: ${formatMoney(r.active_listings_count, true)}` : `Active listings: ${r.active_listings_count}`}</span>
                            </div>
                            <div className="nx-realtor-dir-rating">
                              <span className="nx-star-row">{formatStarString(r.rating_avg)}</span>
                              <small>{fa ? `${Number(r.rating_avg || 0).toFixed(1)} از ۵` : `${Number(r.rating_avg || 0).toFixed(1)} / 5`}</small>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })() : <><label>{fa?'نام کاربری بازیکن مقصد':'Recipient player username'}</label><input value={transferUsername} onChange={e=>setTransferUsername(e.target.value)} placeholder={fa?'نام کاربری دقیق را وارد کنید':'Enter exact username'}/><p>{fa?'انتقال سند فقط پس از تأیید دو بازیکن و اتصال به سرور بازی انجام خواهد شد.':'A deed transfer requires both players’ confirmation and the live game server.'}</p><button type="button" disabled={!transferUsername.trim()} onClick={()=>setPropertyAction(null)}>{fa?'بررسی بازیکن (پیش‌نمایش)':'CHECK PLAYER (PREVIEW)'}</button></>}
        </section>
      </div>}

      {ratingModal && <div className="mf-management-overlay mf-property-action-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setRatingModal(null);}}>
        <section className="mf-property-action-modal nx-rating-modal" role="dialog" aria-modal="true" dir={fa?'rtl':'ltr'}>
          <button type="button" className="mf-management-close" onClick={()=>setRatingModal(null)}>×</button>
          <h3>{fa ? 'امتیازدهی به مشاور املاک' : 'Rate Real Estate Agent'}</h3>
          <p>{fa ? `معامله ملک «${ratingModal.buildingName}» با مشاور «${ratingModal.realtorName}» تکمیل شد.` : `Deal completed with ${ratingModal.realtorName}.`}</p>
          <div className="nx-star-picker">
            {[1, 2, 3, 4, 5].map((st) => (
              <button key={st} type="button" className={st <= ratingValue ? 'is-on' : ''} onClick={() => setRatingValue(st)} aria-label={`${st} stars`}>
                ★
              </button>
            ))}
          </div>
          <small className="nx-rating-caption">{fa ? `امتیاز انتخابی: ${formatMoney(ratingValue, true)} از ۵` : `Selected: ${ratingValue} / 5`}</small>
          <button type="button" className="nx-job-confirm-btn" disabled={ratingBusy} onClick={handleSubmitRating}>
            {ratingBusy ? (fa ? 'در حال ثبت…' : 'Saving…') : (fa ? 'ثبت امتیاز' : 'SUBMIT RATING')}
          </button>
        </section>
      </div>}
      {chatOpen && <div className="mf-chat-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setChatOpen(false); }}>
        <aside className="mf-preview-chat-drawer" role="dialog" aria-modal="true" aria-label={fa?'پنل چت':'Chat panel'} dir={fa?'rtl':'ltr'}>
          <header className="mf-preview-chat-head">
            <div className="mf-chat-head-title">
              <h2>{fa?'گفت‌وگو':'CHAT'}</h2>
              <small>LIVE</small>
            </div>
            <div className="mf-chat-head-right">
              {chatSession && (
                <div className="mf-chat-head-account">
                  <span>{chatProfile?.username || chatSession.user.email}</span>
                  <button type="button" onClick={async()=>{await supabase.auth.signOut();setChatError('');}}>{fa?'خروج':'OUT'}</button>
                </div>
              )}
              <button type="button" className="mf-chat-close-btn" onClick={() => setChatOpen(false)} aria-label={fa?'بستن':'Close'}>×</button>
            </div>
          </header>
          <button
            type="button"
            className="nx-chat-family-btn"
            onClick={() => setFamilyPanelOpen(true)}
          >
            <span>
              {chatFamily?.name
                ? (fa ? `فمیلی (${chatFamily.name})` : `Family (${chatFamily.name})`)
                : (fa ? 'فمیلی (بدون فمیلی)' : 'Family (None)')}
            </span>
            <small>{fa ? 'باز کردن پنل ←' : 'Open →'}</small>
          </button>
          {chatTab === 'global' && (
            <div className="nx-social-chat-row">
              <button
                type="button"
                className="nx-social-chat-btn"
                onClick={() => setFamiliesHubOpen(true)}
              >
                <span aria-hidden="true">🛡️</span>
                <span>{fa ? 'فمیلی‌ها' : 'Families'}</span>
              </button>
              <button
                type="button"
                className="nx-social-chat-btn is-wealth"
                onClick={() => setWealthHubOpen(true)}
              >
                <span aria-hidden="true">👑</span>
                <span>{fa ? 'ثروتمندان' : 'Richest'}</span>
              </button>
            </div>
          )}
          <div className="mf-preview-chat-tabs">
            <button type="button" className={chatTab==='family'?'active':''} onClick={() => setChatTab('family')}>{fa?'چت فمیلی':'FAMILY CHAT'}</button>
            <button type="button" className={chatTab==='global'?'active':''} onClick={() => setChatTab('global')}>{fa?'چت گلوبال':'GLOBAL CHAT'}</button>
          </div>
          {!chatSession ? (
            <form className="mf-preview-chat-auth" onSubmit={signInForChat}>
              <p>{fa?'برای ارسال و دریافت پیام، وارد حساب بازیکن خودت شو.':'Sign in to your player account to send and receive messages.'}</p>
              <input type="email" autoComplete="email" value={chatEmail} onChange={e=>setChatEmail(e.target.value)} placeholder={fa?'ایمیل حساب':'Account email'} required />
              <input type="password" autoComplete="current-password" value={chatPassword} onChange={e=>setChatPassword(e.target.value)} placeholder={fa?'رمز عبور':'Password'} required />
              <button type="submit" disabled={chatAuthBusy || !chatEmail.trim() || !chatPassword}>{chatAuthBusy?(fa?'در حال ورود…':'SIGNING IN…'):(fa?'ورود به چت':'SIGN IN TO CHAT')}</button>
              {chatError && <small role="alert">{chatError}</small>}
            </form>
          ) : (
            <>
              <div className="mf-preview-chat-messages" ref={chatMessagesRef}>
                {chatTab === 'family' && familyJoinRequests.map((req) => (
                  <div className="nx-chat-join-req-card" key={req.id}>
                    <button
                      type="button"
                      className="nx-chat-join-req-head nx-chat-join-req-head-btn"
                      onClick={() => openPlayerProfile(req.user_id || req.requester_id)}
                      title={fa ? 'مشاهده پروفایل' : 'View Profile'}
                    >
                      <span className="nx-chat-join-req-avatar">
                        {req.avatar_url ? <img src={req.avatar_url} alt={req.username} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 7 }} /> : '👤'}
                      </span>
                      <div className="nx-chat-join-req-copy">
                        <strong>{fa ? `درخواست عضویت: ${req.username}` : `Join Request: ${req.username}`}</strong>
                        <small>
                          {req.family_name} · {new Date(req.created_at).toLocaleString(fa ? 'fa-IR' : undefined, { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' })}
                        </small>
                      </div>
                    </button>
                    <div className="nx-chat-join-req-actions">
                      <button
                        type="button"
                        disabled={familyJoinBusyId === req.id}
                        onClick={async () => {
                          setFamilyJoinBusyId(req.id);
                          setChatError('');
                          const res = await reviewFamilyJoinRequest(req.id, true, fa);
                          setFamilyJoinBusyId('');
                          if (!res.ok) { setChatError(res.error); return; }
                          setFamilyJoinRequests((prev) => prev.filter((x) => x.id !== req.id));
                          setFamilyRefreshKey((k) => k + 1);
                        }}
                      >
                        {fa ? 'قبول درخواست' : 'Accept'}
                      </button>
                      <button
                        type="button"
                        className="is-reject"
                        disabled={familyJoinBusyId === req.id}
                        onClick={async () => {
                          setFamilyJoinBusyId(req.id);
                          setChatError('');
                          const res = await reviewFamilyJoinRequest(req.id, false, fa);
                          setFamilyJoinBusyId('');
                          if (!res.ok) { setChatError(res.error); return; }
                          setFamilyJoinRequests((prev) => prev.filter((x) => x.id !== req.id));
                        }}
                      >
                        {fa ? 'رد درخواست' : 'Reject'}
                      </button>
                    </div>
                  </div>
                ))}
                {familyInvites.map((inv) => (
                  <div className="nx-chat-invite-card" key={inv.id}>
                    <span>
                      {fa
                        ? `📨 دعوت به فمیلی «${inv.family_name}» از طرف ${inv.inviter_name}`
                        : `📨 Invite to ${inv.family_name} from ${inv.inviter_name}`}
                    </span>
                    <div className="nx-chat-invite-actions">
                      <button
                        type="button"
                        disabled={familyInviteBusyId === inv.id}
                        onClick={async () => {
                          setFamilyInviteBusyId(inv.id);
                          const res = await respondFamilyInvite(inv.id, true, fa);
                          setFamilyInviteBusyId('');
                          if (!res.ok) { setChatError(res.error); return; }
                          setFamilyRefreshKey((k) => k + 1);
                          setChatTab('family');
                        }}
                      >
                        {fa ? 'پذیرش' : 'Accept'}
                      </button>
                      <button
                        type="button"
                        className="is-decline"
                        disabled={familyInviteBusyId === inv.id}
                        onClick={async () => {
                          setFamilyInviteBusyId(inv.id);
                          const res = await respondFamilyInvite(inv.id, false, fa);
                          setFamilyInviteBusyId('');
                          if (!res.ok) { setChatError(res.error); return; }
                          setFamilyRefreshKey((k) => k + 1);
                        }}
                      >
                        {fa ? 'رد' : 'Decline'}
                      </button>
                    </div>
                  </div>
                ))}
                {chatTab==='family' && !chatFamily ? (
                  <p className="mf-preview-chat-unavailable">{fa?'برای استفاده از چت فمیلی باید عضو یک خانواده باشی.':'Join a family to unlock Family Chat.'}</p>
                ) : chatLoading && !chatMessages.length ? (
                  <p className="mf-preview-chat-unavailable">{fa?'در حال دریافت پیام‌ها…':'Loading messages…'}</p>
                ) : chatMessages.length ? chatMessages.map(message => (
                  <article className={'mf-preview-chat-message '+(message.sender_id===chatSession.user.id?'mine':'')} key={message.id}>
                    <div className="mf-chat-msg-line">
                      <b>
                        <button
                          type="button"
                          className="mf-chat-user-btn"
                          onClick={() => openPlayerProfile(message.sender_id)}
                          title={fa ? 'مشاهده پروفایل' : 'View Profile'}
                        >
                          {message.username}:
                        </button>
                      </b>
                      <p>{message.body}</p>
                      <time>{new Date(message.created_at).toLocaleTimeString(fa?'fa-IR':undefined,{hour:'2-digit',minute:'2-digit'})}</time>
                    </div>
                  </article>
                )) : (
                  <p className="mf-preview-chat-unavailable">{fa?'هنوز پیامی وجود ندارد. اولین پیام را بفرست.':'No messages yet. Start the conversation.'}</p>
                )}
              </div>
              {chatError && <p className="mf-preview-chat-error" role="alert">{chatError}</p>}
              <form className="mf-preview-chat-compose" onSubmit={sendChatMessage}>
                <input value={chatDraft} onChange={e=>setChatDraft(e.target.value)} maxLength={1000} placeholder={fa?'پیامت را بنویس…':'Write a message…'} disabled={chatTab==='family'&&!chatFamily} />
                <button type="submit" disabled={chatBusy || !chatDraft.trim() || (chatTab==='family'&&!chatFamily)}>{chatBusy?'…':(fa?'ارسال':'SEND')}</button>
              </form>
            </>
          )}
        </aside>
      </div>}

      {settingsOpen && <div className="mf-settings-overlay" onMouseDown={e => { if (e.target === e.currentTarget) setSettingsOpen(false); }}>
        <section className="mf-settings-modal" role="dialog" aria-modal="true" aria-labelledby="mf-settings-title">
          <header className="mf-settings-head"><div className="mf-settings-title-wrap"><span className="mf-settings-gear">⚙</span><h2 id="mf-settings-title">{fa?'تنظیمات':'SETTINGS'}</h2></div><button type="button" className="mf-settings-close" onClick={() => setSettingsOpen(false)} aria-label="Close settings">×</button></header>
          <div className="mf-settings-main-grid">
          <div className="mf-settings-section">
            <div className="mf-settings-label"><span className="mf-settings-symbol">◐</span><b>{fa?'حالت نمایش':'DISPLAY MODE'}</b></div>
            <div className="mf-settings-choice-row">
              {[['auto','◷',fa?'اتوماتیک':'AUTO'],['day','☀',fa?'روز':'DAY'],['night','☾',fa?'شب':'NIGHT']].map(([mode,icon,label]) => <button type="button" key={mode} className={'mf-settings-choice '+(themeMode===mode?'active':'')} onClick={() => setThemeMode(mode)}><span>{icon}</span>{label}</button>)}
            </div>
            <p className="mf-settings-hint">{fa?'حالت اتوماتیک بر اساس ساعت ایران (تهران) تغییر می‌کند.':'Automatic mode follows Iran time (Tehran).'}</p>
          </div>
          <div className="mf-settings-section mf-audio-section">
            <div className="mf-settings-label"><span className="mf-settings-symbol">♫</span><b>{fa?'تنظیمات صدا':'SOUND SETTINGS'}</b><button type="button" className={'mf-sound-toggle '+(soundEnabled?'enabled':'')} onClick={() => { const next = !soundEnabled; setSoundEnabled(next); window.dispatchEvent(new CustomEvent('mf-audio-settings-change', { detail: { enabled: next, levels: soundLevels } })); }}><i/>{soundEnabled?(fa?'فعال':'ON'):(fa?'خاموش':'OFF')}</button></div>
            {[['master','🔊',fa?'صدای کلی':'Master volume'],['city','🏙',fa?'صدای شهر':'City ambience'],['music','♫',fa?'موزیک بازی':'Game music']].map(([key,icon,label]) => <label className="mf-volume-row" key={key}><span className="mf-volume-icon">{icon}</span><span className="mf-volume-name">{label}</span><input type="range" min="0" max="100" value={soundLevels[key]} onChange={e=>setSoundLevels(v=>({...v,[key]:Number(e.target.value)}))}/><output>{soundLevels[key]}٪</output></label>)}
          </div>
          </div>
          <div className="mf-settings-bottom-grid">
          <div className="mf-settings-section mf-language-section">
            <div className="mf-settings-label"><span className="mf-settings-symbol">文</span><b>{fa?'زبان بازی':'GAME LANGUAGE'}</b></div>
            <div className="mf-settings-choice-row mf-language-choices"><button type="button" className={'mf-settings-choice '+(language==='fa'?'active':'')} onClick={()=>setLanguage('fa')}>🇮🇷 فارسی</button><button type="button" className={'mf-settings-choice '+(language==='en'?'active':'')} onClick={()=>setLanguage('en')}>🇬🇧 English</button></div>
          </div>
          <footer className="mf-settings-footer">
            <button type="button" onClick={()=>{setSettingsOpen(false);window.dispatchEvent(new CustomEvent('mf-open-contact'));}}>✉<span>{fa?'پیام به ما':'CONTACT'}</span></button>
            <button type="button" onClick={()=>setInfoModal('about')}>ⓘ<span>{fa?'درباره ما':'ABOUT'}</span></button>
            <button type="button" onClick={()=>setInfoModal('terms')}>§<span>{fa?'قوانین و مقررات':'TERMS'}</span></button>
          </footer>
          </div>
          <div className="mf-settings-version">Nexora City · v1.0.0</div>
        </section>
      </div>}

      {infoModal && <div className="mf-management-overlay mf-property-action-overlay" onMouseDown={e => { if (e.target === e.currentTarget) setInfoModal(null); }}>
        <section className="mf-property-action-modal" role="dialog" aria-modal="true" dir={fa?'rtl':'ltr'}>
          <button type="button" className="mf-management-close" onClick={() => setInfoModal(null)} aria-label={fa?'بستن':'Close'}>×</button>
          <h3>{infoModal === 'about' ? (fa?'درباره Nexora City':'About Nexora City') : (fa?'قوانین و مقررات':'Terms & Rules')}</h3>
          <p>{infoModal === 'about'
            ? (fa?'Nexora City — نسخه سه‌بعدی Three.js آماده برای توسعه و خروجی اندروید.':'Nexora City — Three.js 3D edition prepared for active development and Android builds.')
            : (fa?'قوانین و مقررات رسمی بازی پیش از انتشار عمومی در این بخش قرار می‌گیرد.':'Official game terms and rules will be published here prior to public release.')}
          </p>
          <button type="button" onClick={() => setInfoModal(null)}>{fa?'بستن':'CLOSE'}</button>
        </section>
      </div>}
      {profileOpen && (
        <ProfilePanel
          session={chatSession}
          fa={fa}
          onClose={() => setProfileOpen(false)}
          onSignOut={async () => {
            if (supabase) await supabase.auth.signOut();
            setProfileOpen(false);
          }}
          onProfileUpdated={(patch) => {
            setChatProfile((prev) => ({ ...(prev || {}), ...patch }));
          }}
        />
      )}
      {viewedProfileUserId && (
        <ProfilePanel
          session={chatSession}
          viewedUserId={viewedProfileUserId}
          fa={fa}
          onClose={() => setViewedProfileUserId(null)}
        />
      )}
      {adminOpen && (
        <AdminCenter
          session={chatSession}
          onClose={() => setAdminOpen(false)}
        />
      )}
      <NexoraMobile
        open={nexoraMobileOpen}
        initialApp={nexoraMobileApp}
        session={chatSession}
        playerLevel={Number(chatProfile?.level ?? chatSession?.user?.user_metadata?.level ?? 1)}
        unreadNotifications={mobileUnreadCount}
        ownedProperties={ownedProperties}
        ownedVehicles={ownedVehicles}
        fa={fa}
        onClose={() => setNexoraMobileOpen(false)}
        onOpenProfile={openPlayerProfile}
        onUnreadChange={setMobileUnreadCount}
        onRefreshGame={async () => {
          await Promise.all([
            refreshEconomyAndJobs(),
            refreshOwnedProperties(),
            refreshOwnedVehicles(),
            refreshOwnedJobs(false),
          ]);
          setFamilyRefreshKey((k) => k + 1);
        }}
      />
      <FamilyPanel
        open={familyPanelOpen}
        onClose={() => setFamilyPanelOpen(false)}
        session={chatSession}
        fa={fa}
        onFamilyChanged={() => setFamilyRefreshKey((k) => k + 1)}
        onOpenPlayerProfile={openPlayerProfile}
      />
      <FamiliesHubModal
        open={familiesHubOpen}
        fa={fa}
        onClose={() => setFamiliesHubOpen(false)}
        onFamilyUpdated={() => setFamilyRefreshKey((k) => k + 1)}
        onOpenPlayerProfile={openPlayerProfile}
      />
      <WealthLeaderboardModal
        open={wealthHubOpen}
        fa={fa}
        onClose={() => setWealthHubOpen(false)}
        onOpenPlayerProfile={openPlayerProfile}
      />
      <CityBuildingModal
        buildingType={activeBuildingPanel}
        session={chatSession}
        fa={fa}
        onClose={() => setActiveBuildingPanel(null)}
        onOpenMobileBank={() => openNexoraMobile('bank')}
        onRefreshParent={async () => {
          const uid = chatSession?.user?.id;
          await Promise.all([
            refreshEconomyAndJobs(),
            refreshOwnedProperties(),
            refreshOwnedVehicles(),
            refreshOwnedJobs(false),
            uid ? loadOwnedMobilesAndJewelry(uid).then((r) => { setOwnedMobiles(r.mobiles || []); setOwnedJewelry(r.jewelry || []); }) : null,
          ]);
        }}
      />
    </main>
  );
}
