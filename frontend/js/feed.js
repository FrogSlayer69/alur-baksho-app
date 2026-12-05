// Alur Baksho V2 — Complete Feed, Boxes, Realtime Chat, Reactions, Nested/Anonymous Comments, & Rizz Modal

const DEFAULT_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🔥'];

const BOX_ENVIRONMENTS = [
  { key: 'regular', emoji: '🥔', label: 'Regular (Adda)', roles: [] },
  {
    key: 'versity',
    emoji: '🎓',
    label: 'University / Versity',
    roles: ['VC', 'Dean', 'Head Sir', 'Professor', 'Lecturer', 'Teacher', 'TA', 'CR', 'ACR', 'PR', 'Senior', 'Junior', 'Fresher', 'Student', 'Lab Rep', 'Alumni']
  },
  {
    key: 'college',
    emoji: '🏫',
    label: 'College',
    roles: ['Principal', 'Head Sir', 'Lecturer', 'Teacher', 'Captain', 'CR', 'PR', '1st Year', '2nd Year', 'Science', 'Commerce', 'Arts', 'Student']
  },
  {
    key: 'school',
    emoji: '🎒',
    label: 'School',
    roles: ['Head Sir', 'Class Teacher', 'Teacher', 'Class Captain', 'Monitor', 'Prefect', 'Backbencher', 'Topper', 'Student', 'Batch Rep']
  },
  {
    key: 'bd_office',
    emoji: '🏢',
    label: 'Bangladesh Office',
    roles: ['MD', 'CEO', 'Director', 'GM', 'AGM', 'Boss', 'Manager', 'HR', 'Team Lead', 'Senior Executive', 'Executive', 'Colleague', 'Developer', 'Designer', 'Accountant', 'Intern']
  },
  {
    key: 'family',
    emoji: '🏡',
    label: 'Family',
    roles: ['Dadu', 'Dadi', 'Nanu', 'Nani', 'Dad (Abbu)', 'Mom (Ammu)', 'Boro Bhai', 'Boro Apu', 'Brother', 'Sister', 'Cousin', 'Chacha', 'Chachi', 'Mama', 'Mami', 'Khala', 'Khalu', 'Fupu', 'Bhabi', 'Dulabhai']
  },
  {
    key: 'gaming',
    emoji: '🎮',
    label: 'Gaming Squad',
    roles: ['IGL', 'Sniper', 'Assaulter', 'Support', 'Entry Fragger', 'Carry', 'Tank', 'Healer', 'Coach', 'Streamer', 'Noob', 'MVP']
  },
  {
    key: 'shop',
    emoji: '🏪',
    label: 'Shop / Dokan',
    roles: ['Owner (Mohajon)', 'Manager', 'Cashier', 'Salesman', 'Supplier', 'Delivery Hero', 'Regular Customer', 'VIP Customer']
  },
  {
    key: 'mess_hostel',
    emoji: '🛏️',
    label: 'Mess / Hostel',
    roles: ['Mess Manager', 'Bazar Officer', 'Roommate', 'Chef / Khala', 'Night Owl', 'Accountant', 'Senior Bhai', 'Border']
  },
  {
    key: 'cricket_football',
    emoji: '⚽',
    label: 'Sports Club',
    roles: ['Captain', 'Vice Captain', 'Coach', 'Striker', 'Midfielder', 'Defender', 'Goalkeeper', 'All-Rounder', 'Batsman', 'Pace Bowler', 'Spinner', 'Wicketkeeper']
  },
  {
    key: 'music_band',
    emoji: '🎸',
    label: 'Music / Band',
    roles: ['Lead Vocal', 'Lead Guitarist', 'Rhythm Guitarist', 'Bassist', 'Drummer', 'Keyboardist', 'Producer', 'Lyricist', 'Sound Engineer', 'Manager']
  },
  {
    key: 'tech_startup',
    emoji: '💻',
    label: 'Tech / Startup',
    roles: ['Founder', 'CTO', 'Product Manager', 'Tech Lead', 'Frontend Dev', 'Backend Dev', 'Fullstack', 'DevOps', 'QA / Pentester', 'UI/UX Designer', 'AI Engineer']
  },
  {
    key: 'study_coaching',
    emoji: '📚',
    label: 'Coaching / Batch',
    roles: ['Mentor', 'Bhaiya / Tutor', 'Coordinator', 'Note Dropper', 'Exam Topper', 'Examinee', 'Admission Fighter']
  },
  {
    key: 'anime_movie',
    emoji: '🎬',
    label: 'Anime & Movies',
    roles: ['Sensei', 'Hokage', 'Nakama', 'Cinephile', 'Critic', 'Manga Reader', 'Spoiler Guard', 'Binge Watcher']
  },
  {
    key: 'foodies',
    emoji: '🍛',
    label: 'Foodies / Kacchi Crew',
    roles: ['Head Chef', 'Kacchi Lover', 'Alu Critic', 'Chai Connoisseur', 'Sponsor', 'Street Food Scout', 'Dessert Hunter']
  },
  {
    key: 'travel_tour',
    emoji: '🧳',
    label: 'Tour / Travel',
    roles: ['Tour Leader', 'Treasurer', 'Navigator', 'Photographer', 'Playlist DJ', 'Snack Keeper', 'Backpacker']
  },
  {
    key: 'freelance_agency',
    emoji: '🚀',
    label: 'Freelance / Agency',
    roles: ['Agency Lead', 'Project Manager', 'Video Editor', 'Motion Designer', 'Copywriter', 'SEO Specialist', 'Client Manager', 'Freelancer']
  },
  {
    key: 'neighborhood',
    emoji: '🏘️',
    label: 'Area / Para',
    roles: ['Elder Bhai', 'Committee Lead', 'Rooftop Host', 'Cha-Stall Regular', 'Neighbor', 'Event Organizer']
  },
  {
    key: 'wedding_event',
    emoji: '🎊',
    label: 'Biye / Event',
    roles: ['Bride Side', 'Groom Side', 'Event Planner', 'Stage Crew', 'Photographer', 'Dance Squad', 'VIP Guest']
  },
  {
    key: 'gym_fitness',
    emoji: '🏋️',
    label: 'Gym / Fitness',
    roles: ['Coach / Trainer', 'Powerlifter', 'Calisthenics', 'Spotter', 'Cardio Runner', 'Bulk Season', 'Beginner']
  }
];

function getBoxEnvironment(envKey) {
  return BOX_ENVIRONMENTS.find((e) => e.key === envKey) || BOX_ENVIRONMENTS[0];
}

const GENTLE_REMINDER_QUOTES = [
  'Small moments are still worth remembering.',
  'Even a quiet afternoon tea with friends becomes a golden memory.',
  'Cook slowly, laugh loudly, and keep your favorite people close.',
  'Not every thought needs to be loud — some belong only in your Baksho.',
  'Good stories, warm potatoes, and honest company never go out of season.'
];

document.addEventListener('DOMContentLoaded', async () => {
  wireLogoutButtons();

  const currentUser = await protectPage();
  if (!currentUser) return;

  populateUserChrome(currentUser);

  // =========================================================================
  // APPLICATION STATE
  // =========================================================================
  let activeMainView = 'home'; // 'home' | 'boxes' | 'single-box' | 'notifications'
  let homeFilterMode = 'all';  // 'all' | 'saved' | 'mine'
  let homeSortMode = 'algo';   // 'algo' | 'recent'
  let boxHubFilter = 'all';    // 'all' | 'recent'

  let activeBoxId = null;
  let activeBoxSubtab = 'stories'; // 'stories' | 'chat' | 'members'
  let activeChatChannel = null;
  let notifChannel = null;
  let reactionChannel = null;
  let presenceChannel = null;
  let heartbeatInterval = null;

  const onlinePresenceUserIds = new Set([currentUser.id]);
  let allChatReadsByBox = new Map(); // boxId -> Array<{ box_id, user_id, last_read_message_id, last_read_at }>
  let unseenChatCountByBox = new Map(); // boxId -> count

  let allProfilesById = new Map();
  let allBoxesById = new Map();
  let allBoxMembers = []; // { box_id, user_id, role, joined_at, profile }
  let myBoxIds = new Set();
  let myRoleByBoxId = new Map();
  let friendUserIds = new Set(); // Users sharing >= 1 Box with currentUser
  let recentBoxVisits = []; // { box_id, visited_at }
  let savedPostIds = new Set();
  let notifications = [];
  let pendingInvites = [];
  let allPosts = [];
  // Feed ranking may update automatically, but never rearranges cards mid-scroll.
  let homeFeedOrderIds = null;
  let homeFeedScrollActive = false;
  let homeFeedNeedsResort = false;
  let homeFeedNeedsDataRefresh = false;
  let homeFeedScrollTimer = null;
  let reactionRefreshTimer = null;

  window.addEventListener('scroll', () => {
    homeFeedScrollActive = true;
    window.clearTimeout(homeFeedScrollTimer);
    homeFeedScrollTimer = window.setTimeout(async () => {
      homeFeedScrollActive = false;
      if (homeFeedNeedsDataRefresh) {
        homeFeedNeedsDataRefresh = false;
        schedulePostReactionRefresh();
      } else if (homeFeedNeedsResort && activeMainView === 'home' && homeFilterMode === 'all' && homeSortMode === 'algo') {
        homeFeedNeedsResort = false;
        renderHomeFeed();
      }
    }, 550);
  }, { passive: true });

  // UI transient states
  const expandedCommentThreads = new Set(); // Collapsed by default (#1)
  const expandedPostComments = new Set();   // Show max 2 top-level comments by default
  let openReactionTrayPostId = null;
  let openNotifMenuId = null;
  let activeReplyTarget = null; // { postId, commentId, authorName }
  let editingPostId = null;
  let editRemoveCurrentImage = false;
  let profileModalTargetUserId = null;
  let crispsController = null;
  let alurDomController = null;
  let modNoticeChannel = null;
  let activeModNoticeId = null;
  let managingMemberTarget = null; // { userId, username, role, custom_role }
  let lightboxCurrentPost = null;
  let lightboxZoomed = false;
  let boxAdminPendingApprovals = [];

  let homeDraftFile = null;
  let homeImageFocus = { x: 50, y: 50, zoom: 1 };
  let boxDraftFile = null;
  let boxImageFocus = { x: 50, y: 50, zoom: 1 };
  let editDraftFile = null;
  let editImageFocus = { x: 50, y: 50, zoom: 1 };
  let profileDraftFile = null;

  let homePreviewObjectUrl = null;
  let boxPreviewObjectUrl = null;
  let editPreviewObjectUrl = null;
  let profileEditPreviewUrl = null;

  function readFeedPrefCookie(name) {
    const match = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    if (match) return decodeURIComponent(match[1]);
    try {
      return localStorage.getItem(name);
    } catch (_) {
      return null;
    }
  }

  function writeFeedPrefCookie(name, value) {
    const encoded = encodeURIComponent(String(value));
    document.cookie = `${name}=${encoded}; path=/; max-age=31536000; SameSite=Lax`;
    try {
      localStorage.setItem(name, String(value));
    } catch (_) {}
  }

  // Compact "Let me cook" bar preference (1-year cookie; ON by default so Home shows posts first)
  let compactCookEnabled = readFeedPrefCookie('ab_v2_compact_cook') !== '0';
  let homeComposerExpanded = !compactCookEnabled;
  let boxComposerExpanded = false;

  // Tenor GIF & Sticker picker state inside Box Chat
  let activeGifTab = 'gif'; // 'gif' | 'sticker'
  let gifSearchAbort = null;
  let gifDebounceTimer = null;
  let hasLoadedInitialTenor = false;

  function formatRichText(raw = '') {
    return typeof window.renderDiscordMarkdown === 'function'
      ? window.renderDiscordMarkdown(raw)
      : escapeHtml(raw);
  }

  function isStandaloneMediaMessage(raw = '') {
    const trimmed = String(raw || '').trim();
    return (
      /^\[(sticker|gif)\]\(https?:\/\/[^\s)]+\)$/i.test(trimmed) ||
      /^https?:\/\/media1?\.tenor\.com\/[^\s]+\.(gif|webp)$/i.test(trimmed)
    );
  }

  // =========================================================================
  // DOM REFERENCES
  // =========================================================================
  const topbarTitle = document.getElementById('topbar-title');
  const notifBadge = document.getElementById('notif-badge');
  const toastEl = document.getElementById('toast');

  const viewHome = document.getElementById('view-home');
  const viewBoxes = document.getElementById('view-boxes');
  const viewSingleBox = document.getElementById('view-single-box');
  const viewNotifications = document.getElementById('view-notifications');
  const viewSettings = document.getElementById('view-settings');

  const ytChipsScroll = document.getElementById('yt-chips-scroll');
  const homeComposerCard = document.getElementById('home-composer-card');
  const letMeCookBar = document.getElementById('let-me-cook-bar');
  const homeComposerShell = document.getElementById('home-composer-shell');
  const boxLetMeCookBar = document.getElementById('box-let-me-cook-bar');
  const boxComposerShell = document.getElementById('box-composer-shell');
  const boxComposerCard = document.getElementById('box-composer-card');
  const settingsCompactCookToggle = document.getElementById('settings-compact-cook-toggle');
  if (settingsCompactCookToggle) {
    settingsCompactCookToggle.checked = compactCookEnabled;
  }
  const settingsReadReceiptsToggle = document.getElementById('settings-read-receipts-toggle');
  if (settingsReadReceiptsToggle) {
    settingsReadReceiptsToggle.checked = currentUser.readReceiptsEnabled !== false;
  }

  // Left Sidebar "A GENTLE REMINDER" Quote Rotation + Smart Height/Zoom Fit Check
  const sidebarEl = document.getElementById('app-sidebar');
  const sidebarQuoteWrap = document.getElementById('sidebar-quote-wrap');
  const sidebarQuoteText = document.getElementById('sidebar-quote-text');
  if (sidebarQuoteText) {
    const qIdx = Math.floor((Date.now() / 60000) % GENTLE_REMINDER_QUOTES.length);
    sidebarQuoteText.textContent = GENTLE_REMINDER_QUOTES[qIdx];
  }

  function syncSidebarQuoteFit() {
    if (!sidebarEl || !sidebarQuoteWrap) return;
    if (window.matchMedia('(max-width: 820px), (max-height: 750px)').matches) {
      sidebarQuoteWrap.classList.add('is-cramped');
      return;
    }
    sidebarQuoteWrap.classList.remove('is-cramped');
    const bottomBlock = document.getElementById('sidebar-bottom-block');
    const cookBtn = document.getElementById('sidebar-cook-btn');
    if (bottomBlock && cookBtn) {
      const availableGap = bottomBlock.getBoundingClientRect().top - cookBtn.getBoundingClientRect().bottom;
      const quoteHeight = sidebarQuoteWrap.offsetHeight || 120;
      if (sidebarEl.scrollHeight > sidebarEl.clientHeight + 2 || availableGap < quoteHeight - 10) {
        sidebarQuoteWrap.classList.add('is-cramped');
      }
    }
  }
  window.addEventListener('resize', syncSidebarQuoteFit);
  window.visualViewport?.addEventListener('resize', syncSidebarQuoteFit);
  requestAnimationFrame(syncSidebarQuoteFit);

  const MAX_BOXES_PER_USER = 10;
  const RECENT_CHEFS_KEY = `ab_v2_recent_chefs_${currentUser.id}`;
  const lastActionAtByKey = new Map();
  let recentChatSendTimes = [];

  function getMyCreatedBoxesCount() {
    let count = 0;
    allBoxesById.forEach((box) => {
      if (box.created_by === currentUser.id) count++;
    });
    return count;
  }

  function checkClientShieldCooldown(actionKey, cooldownMs, friendlyMsg) {
    const now = Date.now();
    const prev = lastActionAtByKey.get(actionKey) || 0;
    if (now - prev < cooldownMs) {
      const waitSec = Math.max(1, Math.ceil((cooldownMs - (now - prev)) / 1000));
      return `${friendlyMsg} (${waitSec}s)`;
    }
    return null;
  }

  function markClientShieldAction(actionKey) {
    lastActionAtByKey.set(actionKey, Date.now());
  }

  function getRecentChefIds() {
    let raw = null;
    try {
      raw = localStorage.getItem(RECENT_CHEFS_KEY);
    } catch (_) {}
    if (!raw) {
      raw = readFeedPrefCookie(RECENT_CHEFS_KEY);
    }
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .map((id) => String(id || '').trim())
        .filter((id) => id && id !== currentUser.id)
        .slice(0, 12);
    } catch (_) {
      return [];
    }
  }

  function recordRecentChefId(targetUserId) {
    const uid = String(targetUserId || '').trim();
    if (!uid || uid === currentUser.id) return;
    const existing = getRecentChefIds().filter((id) => id !== uid);
    const updated = [uid, ...existing].slice(0, 12);
    const serialized = JSON.stringify(updated);
    try {
      localStorage.setItem(RECENT_CHEFS_KEY, serialized);
    } catch (_) {}
    writeFeedPrefCookie(RECENT_CHEFS_KEY, serialized);
  }

  const chatGifPicker = document.getElementById('chat-gif-picker');
  const toggleGifPickerBtn = document.getElementById('toggle-gif-picker-btn');
  const gifSearchInput = document.getElementById('gif-search-input');
  const gifResultsGrid = document.getElementById('gif-results-grid');

  const homeFeedList = document.getElementById('home-feed-list');
  const feedModeEyebrow = document.getElementById('feed-mode-eyebrow');
  const feedModeHeading = document.getElementById('feed-mode-heading');
  const homeSortPills = document.getElementById('home-sort-pills');

  function syncMobileChatBodyClass() {
    document.body.classList.toggle(
      'mobile-chat-active',
      activeMainView === 'single-box' && activeBoxSubtab === 'chat'
    );
  }

  function syncHomeComposerVisibility() {
    if (homeFilterMode === 'saved') {
      if (letMeCookBar) letMeCookBar.hidden = true;
      if (homeComposerShell) {
        homeComposerShell.classList.remove('is-open');
        homeComposerShell.hidden = true;
      }
      return;
    }

    if (homeComposerCard) homeComposerCard.hidden = false;
    if (homeComposerShell) homeComposerShell.hidden = false;

    if (!compactCookEnabled) {
      if (letMeCookBar) letMeCookBar.hidden = true;
      homeComposerShell?.classList.add('is-open');
    } else if (homeComposerExpanded) {
      if (letMeCookBar) letMeCookBar.hidden = true;
      homeComposerShell?.classList.add('is-open');
    } else {
      if (letMeCookBar) letMeCookBar.hidden = false;
      homeComposerShell?.classList.remove('is-open');
    }
  }

  function setHomeComposerExpanded(open, focusInput = false) {
    homeComposerExpanded = Boolean(open);
    syncHomeComposerVisibility();
    if (homeComposerExpanded && focusInput) {
      const isPhone = window.matchMedia('(max-width: 820px)').matches;
      setTimeout(
        () => document.getElementById('post-content')?.focus(),
        isPhone ? 15 : 180
      );
    }
  }

  function setBoxComposerExpanded(open, focusInput = false) {
    boxComposerExpanded = Boolean(open);
    if (boxLetMeCookBar) boxLetMeCookBar.hidden = boxComposerExpanded;
    boxComposerShell?.classList.toggle('is-open', boxComposerExpanded);
    if (boxComposerExpanded && focusInput) {
      const isPhone = window.matchMedia('(max-width: 820px)').matches;
      setTimeout(
        () => document.getElementById('box-post-content')?.focus(),
        isPhone ? 15 : 180
      );
    }
  }

  // Toast helper
  let toastTimer = null;
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove('show'), 2800);
  }

  // Extract custom emojis cleanly (#2)
  function parseCustomEmojis(rawText = '') {
    const cleaned = String(rawText || '').trim();
    if (!cleaned) return [];

    let segments = [];
    if (typeof Intl !== 'undefined' && Intl.Segmenter) {
      const seg = new Intl.Segmenter('en', { granularity: 'grapheme' });
      segments = Array.from(seg.segment(cleaned), (s) => s.segment.trim()).filter(Boolean);
    } else {
      segments = Array.from(cleaned).map((c) => c.trim()).filter(Boolean);
    }

    const emojiRegex = /\p{Extended_Pictographic}/u;
    const unique = [];
    for (const token of segments) {
      if (emojiRegex.test(token) && !DEFAULT_REACTIONS.includes(token) && !unique.includes(token)) {
        unique.push(token);
      }
      if (unique.length >= 6) break;
    }
    return unique;
  }

  function shortBoxName(name = '') {
    const trimmed = String(name || '').trim();
    if (!trimmed) return 'Box';
    const firstWord = trimmed.split(/\s+/)[0];
    if (firstWord.length <= 13) return firstWord;
    return firstWord.slice(0, 12) + '…';
  }

  function isUserActive(userId) {
    if (!userId) return false;
    if (userId === currentUser.id) return true;
    if (onlinePresenceUserIds.has(userId)) return true;
    const prof = allProfilesById.get(userId);
    return Boolean(prof?.last_seen_at && isTimestampRecentlyActive(prof.last_seen_at));
  }

  function refreshPresenceIndicatorsInDom() {
    document.querySelectorAll('[data-presence-user]').forEach((dot) => {
      const uid = dot.dataset.presenceUser;
      dot.classList.toggle('is-online', isUserActive(uid));
    });
    updateSingleBoxOnlineBadge();
    renderRailActiveBoxMates();
  }

  function updateSingleBoxOnlineBadge() {
    if (!activeBoxId) return;
    const countEl = document.getElementById('single-box-online-count');
    if (!countEl) return;
    const activeInBox = allBoxMembers.filter((m) => m.box_id === activeBoxId && isUserActive(m.user_id)).length;
    countEl.textContent = `${Math.max(1, activeInBox)} active`;
  }

  // =========================================================================
  // DATA LOADING (SUPABASE V2 TABLES — BOX CHAT IS LAZY-LOADED PER BOX!)
  // =========================================================================
  async function loadSocialGraphAndNotifications() {
    const client = ensureSupabaseReady();

    // Box chat messages & read receipts are intentionally NOT fetched on initial site load;
    // they load on-demand only when the user clicks into a specific Box.
    const [profilesRes, boxesRes, membersRes, recentRes, savedRes, notifRes, invitesRes] = await Promise.all([
      client.from('v2_profiles').select('id, username, avatar_url, rizz, read_receipts_enabled, last_seen_at, created_at'),
      client.from('v2_boxes').select('id, name, description, accent_emoji, environment, require_admin_approval, show_join_leave_msgs, created_by, created_at').order('created_at', { ascending: false }),
      client.from('v2_box_members').select('box_id, user_id, role, custom_role, joined_at'),
      client.from('v2_recent_boxes').select('box_id, visited_at').eq('user_id', currentUser.id).order('visited_at', { ascending: false }).limit(12),
      client.from('v2_saved_posts').select('post_id').eq('user_id', currentUser.id),
      client.from('v2_notifications').select('id, recipient_id, actor_id, type, subtype, post_id, box_id, invite_id, summary, is_read, created_at').eq('recipient_id', currentUser.id).order('created_at', { ascending: false }).limit(50),
      client.from('v2_box_invites').select('id, box_id, inviter_id, invitee_id, status, awaiting_admin_approval, created_at').eq('invitee_id', currentUser.id).eq('status', 'pending').order('created_at', { ascending: false })
    ]);

    allProfilesById = new Map();
    (profilesRes.data || []).forEach((p) => allProfilesById.set(p.id, p));

    allBoxesById = new Map();
    (boxesRes.data || []).forEach((b) => allBoxesById.set(b.id, b));

    allBoxMembers = (membersRes.data || []).map((m) => ({
      box_id: m.box_id,
      user_id: m.user_id,
      role: m.role,
      custom_role: m.custom_role || null,
      joined_at: m.joined_at,
      profile: allProfilesById.get(m.user_id) || null
    }));

    myBoxIds = new Set();
    myRoleByBoxId = new Map();
    allBoxMembers.forEach((m) => {
      if (m.user_id === currentUser.id) {
        myBoxIds.add(m.box_id);
        myRoleByBoxId.set(m.box_id, m.role);
      }
    });

    friendUserIds = new Set();
    allBoxMembers.forEach((m) => {
      if (myBoxIds.has(m.box_id) && m.user_id !== currentUser.id) {
        friendUserIds.add(m.user_id);
      }
    });

    recentBoxVisits = (recentRes.data || []).filter((r) => myBoxIds.has(r.box_id) && allBoxesById.has(r.box_id));
    savedPostIds = new Set((savedRes.data || []).map((s) => s.post_id));
    notifications = notifRes.data || [];
    pendingInvites = invitesRes.data || [];

    updateNotificationBadge();
    updateRailStats();
    renderHomeChips();
    renderRailRecentBoxes();
    renderRailActiveBoxMates();
    refreshPresenceIndicatorsInDom();
  }

  async function loadAllPosts() {
    const client = ensureSupabaseReady();

    const [postsRes, reactionsRes, commentsRes, commentLikesRes, profilesRes] = await Promise.all([
      client
        .from('v2_posts')
        .select('id, user_id, box_id, content, image_url, protect_media, image_focus, custom_emojis, created_at, updated_at')
        .order('created_at', { ascending: false })
        .limit(150),
      client.from('v2_post_reactions').select('post_id, user_id, emoji'),
      client
        .from('v2_comments_feed')
        .select('id, post_id, parent_comment_id, content, is_anonymous, created_at, public_user_id, author_username, author_avatar, is_mine')
        .order('created_at', { ascending: true }),
      client.from('v2_comment_likes').select('comment_id, user_id'),
      client.from('v2_profiles').select('id, username, avatar_url, rizz, read_receipts_enabled, last_seen_at, created_at')
    ]);

    if (postsRes.error) {
      throw new Error(postsRes.error.message || 'Unable to load potato stories.');
    }

    if (profilesRes.data) {
      profilesRes.data.forEach((p) => allProfilesById.set(p.id, p));
    }

    const reactionsByPost = new Map();
    (reactionsRes.data || []).forEach((r) => {
      if (!reactionsByPost.has(r.post_id)) reactionsByPost.set(r.post_id, []);
      reactionsByPost.get(r.post_id).push(r);
    });

    const likeCountByComment = new Map();
    const myLikedCommentIds = new Set();
    (commentLikesRes.data || []).forEach((lk) => {
      likeCountByComment.set(lk.comment_id, (likeCountByComment.get(lk.comment_id) || 0) + 1);
      if (lk.user_id === currentUser.id) myLikedCommentIds.add(lk.comment_id);
    });

    const commentsByPost = new Map();
    (commentsRes.data || []).forEach((c) => {
      const enriched = {
        ...c,
        likeCount: likeCountByComment.get(c.id) || 0,
        likedByMe: myLikedCommentIds.has(c.id)
      };
      if (!commentsByPost.has(c.post_id)) commentsByPost.set(c.post_id, []);
      commentsByPost.get(c.post_id).push(enriched);
    });

    allPosts = (postsRes.data || []).map((row) => {
      const author = allProfilesById.get(row.user_id) || null;
      const box = row.box_id ? allBoxesById.get(row.box_id) : null;
      const postReactions = reactionsByPost.get(row.id) || [];
      const postComments = commentsByPost.get(row.id) || [];

      const countsByEmoji = new Map();
      let myReaction = null;
      postReactions.forEach((r) => {
        countsByEmoji.set(r.emoji, (countsByEmoji.get(r.emoji) || 0) + 1);
        if (r.user_id === currentUser.id) myReaction = r.emoji;
      });

      return {
        id: row.id,
        user_id: row.user_id,
        box_id: row.box_id,
        content: row.content,
        image_url: row.image_url || null,
        protect_media: Boolean(row.protect_media),
        image_focus: row.image_focus && typeof row.image_focus === 'object' ? row.image_focus : { x: 50, y: 50, zoom: 1 },
        custom_emojis: Array.isArray(row.custom_emojis) ? row.custom_emojis : [],
        created_at: row.created_at,
        updated_at: row.updated_at,
        username: author?.username || 'Chef',
        userImageUrl: author?.avatar_url || null,
        boxName: box?.name || null,
        boxEmoji: box?.accent_emoji || '🥔',
        reactions: postReactions,
        reactionCounts: Array.from(countsByEmoji.entries()).map(([emoji, count]) => ({ emoji, count })),
        myReaction,
        comments: postComments
      };
    });

    updateRailStats();
  }

  function updateRailStats() {
    const statPosts = document.getElementById('rail-stat-posts');
    if (statPosts) {
      const myCount = allPosts.filter((p) => p.user_id === currentUser.id).length;
      statPosts.textContent = String(myCount);
    }
    const statBoxes = document.getElementById('rail-stat-boxes');
    if (statBoxes) {
      statBoxes.textContent = String(myBoxIds.size);
    }
  }

  function updateNotificationBadge() {
    if (!notifBadge) return;
    const unreadCount = notifications.filter((n) => !n.is_read).length;
    if (unreadCount > 0) {
      notifBadge.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
      notifBadge.hidden = false;
    } else {
      notifBadge.hidden = true;
    }
  }

  // =========================================================================
  // #13 FACEBOOK-STYLE FEED RANKING ALGORITHM (FRIENDS FIRST + TOP REACTIONS)
  // =========================================================================
  function computeHomeAlgorithmScore(post) {
    const ageMs = Math.max(0, Date.now() - new Date(post.created_at).getTime());
    const ageHours = ageMs / 3600000;

    // Newly cooked posts by the current user stay pinned near top for immediate feedback
    const freshSelfBoost = post.user_id === currentUser.id && ageHours < 0.35 ? 45 : 0;
    // Priority 1: Box-mates ("friends") receive strong affinity boost
    const friendBoost = friendUserIds.has(post.user_id) ? 30 : 0;
    // Priority 2: Viral / top-reaction global posts & lively threads
    const reactionWeight = post.reactions.length * 4.5;
    const commentWeight = post.comments.length * 2.4;

    const rawSignal = 16 + freshSelfBoost + friendBoost + reactionWeight + commentWeight;
    return rawSignal / Math.pow(ageHours + 2, 1.12);
  }

  // =========================================================================
  // NAVIGATION & VIEW SWITCHING (#4: Home -> Box -> Notifications)
  // =========================================================================
  function setActiveSidebarButton(navKey) {
    document.querySelectorAll('.side-nav-item[data-nav]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.nav === navKey);
    });
  }

  function cleanupBoxRealtimeChat() {
    if (activeChatChannel && supabaseClient) {
      supabaseClient.removeChannel(activeChatChannel);
      activeChatChannel = null;
    }
  }

  function switchMainView(targetView, options = {}) {
    if (targetView !== 'single-box') {
      cleanupBoxRealtimeChat();
    }

    activeMainView = targetView;
    viewHome.hidden = targetView !== 'home';
    viewBoxes.hidden = targetView !== 'boxes';
    viewSingleBox.hidden = targetView !== 'single-box';
    viewNotifications.hidden = targetView !== 'notifications';
    if (viewSettings) viewSettings.hidden = targetView !== 'settings';

    if (targetView === 'home') {
      homeFilterMode = options.filter || 'all';
      if (homeFilterMode === 'saved') {
        setActiveSidebarButton('saved');
        topbarTitle.textContent = 'SAVED POTATOES';
        homeSortPills.hidden = true;
        feedModeEyebrow.textContent = 'BOOKMARKED';
        feedModeHeading.textContent = 'Your Saved Potatoes';
      } else if (homeFilterMode === 'mine') {
        setActiveSidebarButton('mine');
        topbarTitle.textContent = 'MY POTATOES';
        homeSortPills.hidden = true;
        feedModeEyebrow.textContent = 'YOUR ARCHIVE';
        feedModeHeading.textContent = 'Potatoes You Cooked';
      } else {
        setActiveSidebarButton('home');
        topbarTitle.textContent = 'HOME KITCHEN';
        homeSortPills.hidden = false;
        feedModeEyebrow.textContent = 'GLOBAL HOME';
        feedModeHeading.textContent =
          homeSortMode === 'algo' ? 'Box-Mates & Top Roasted Stories' : 'Latest Global Stories';
      }
      syncHomeComposerVisibility();
      crispsController?.setVisible(homeFilterMode === 'all');
      renderHomeChips();
      renderHomeFeed();
    } else {
      crispsController?.setVisible(false);
      if (targetView === 'boxes') {
        setActiveSidebarButton('boxes');
        topbarTitle.textContent = 'YOUR BAKSHOS';
        if (options.hubFilter) {
          boxHubFilter = options.hubFilter;
        }
        renderBoxesHub();
      } else if (targetView === 'single-box') {
        setActiveSidebarButton('boxes');
        const box = allBoxesById.get(activeBoxId);
        topbarTitle.textContent = box ? `BOX · ${box.name.toUpperCase()}` : 'BOX WORKSPACE';
      } else if (targetView === 'notifications') {
        setActiveSidebarButton('notifications');
        topbarTitle.textContent = 'NOTIFICATIONS';
        renderNotificationsView();
      } else if (targetView === 'settings') {
        setActiveSidebarButton('settings');
        topbarTitle.textContent = 'SETTINGS & THEMES';
        if (settingsCompactCookToggle) {
          settingsCompactCookToggle.checked = compactCookEnabled;
        }
        if (typeof window.renderSettingsThemeGrid === 'function') {
          window.renderSettingsThemeGrid();
        }
      }
    }

    syncMobileChatBodyClass();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // =========================================================================
  // #5 YOUTUBE-STYLE CHIPS ON HOME + RECENT BOXES WIDGET
  // =========================================================================
  function renderHomeChips() {
    if (!ytChipsScroll) return;

    const myBoxes = Array.from(myBoxIds)
      .map((id) => allBoxesById.get(id))
      .filter(Boolean);

    let html = `
      <button type="button" class="yt-chip ${homeFilterMode === 'all' && activeMainView === 'home' ? 'active' : ''}" data-chip="all">
        🥔 All
      </button>
    `;

    myBoxes.forEach((box) => {
      const compact = shortBoxName(box.name);
      const unseen = unseenChatCountByBox.get(box.id) || 0;
      html += `
        <button type="button" class="yt-chip" data-chip-box="${escapeHtml(box.id)}" title="Open ${escapeHtml(box.name)}">
          <span>${escapeHtml(box.accent_emoji || '🥔')}</span>
          <span>${escapeHtml(compact)}</span>
          ${unseen > 0 ? `<span class="unseen-chat-badge">${unseen}</span>` : ''}
        </button>
      `;
    });

    html += `
      <button type="button" class="yt-chip" data-chip="new-box" title="Create a new Box">
        + New Box
      </button>
    `;

    ytChipsScroll.innerHTML = html;
  }

  function renderRailRecentBoxes() {
    const container = document.getElementById('rail-recent-boxes-list');
    if (!container) return;

    if (!recentBoxVisits.length) {
      container.innerHTML = `<p style="margin:0;color:var(--text-faint);font-size:12px;">Enter any Box to pin it here for instant access.</p>`;
      return;
    }

    container.innerHTML = recentBoxVisits
      .slice(0, 3)
      .map((visit) => {
        const box = allBoxesById.get(visit.box_id);
        if (!box) return '';
        return `
          <button type="button" class="sheet-menu-btn" style="height:35px;padding:0 11px;font-size:12px;" data-open-box="${escapeHtml(box.id)}">
            <span>${escapeHtml(box.accent_emoji || '🥔')}</span>
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(box.name)}</span>
          </button>
        `;
      })
      .join('');
  }

  function getFirstSharedBoxWith(targetUserId) {
    for (const m of allBoxMembers) {
      if (m.user_id === targetUserId && myBoxIds.has(m.box_id)) {
        return allBoxesById.get(m.box_id) || null;
      }
    }
    return null;
  }

  function renderRailActiveBoxMates() {
    const listEl = document.getElementById('rail-active-chefs-list');
    const countPill = document.getElementById('rail-active-count-pill');
    if (!listEl) return;

    if (myBoxIds.size === 0) {
      if (countPill) countPill.textContent = '0 online';
      listEl.innerHTML = `<p style="margin:0;color:var(--text-faint);font-size:12px;line-height:1.45;">Create or join a Box to see which crew members are online right here.</p>`;
      return;
    }

    const activeFriends = Array.from(friendUserIds)
      .filter((uid) => isUserActive(uid))
      .map((uid) => {
        const prof = allProfilesById.get(uid);
        const sharedBox = getFirstSharedBoxWith(uid);
        return prof ? { prof, sharedBox } : null;
      })
      .filter(Boolean);

    if (countPill) {
      countPill.textContent = `${activeFriends.length} active`;
    }

    if (!activeFriends.length) {
      listEl.innerHTML = `<p style="margin:0;color:var(--text-faint);font-size:12px;line-height:1.45;">No other box-mates active right now — invite friends or toss an Alu!</p>`;
      return;
    }

    listEl.innerHTML = activeFriends
      .map(({ prof, sharedBox }) => {
        const boxTag = sharedBox ? `${sharedBox.accent_emoji || '🥔'} ${sharedBox.name}` : 'Box-mate';
        return `
          <div class="rail-active-row">
            <div class="rail-active-user clickable-user" data-user-card="${escapeHtml(prof.id)}">
              ${renderAvatarMarkup(prof.username, prof.avatar_url, 'comment-avatar', prof.id)}
              <div style="min-width:0;">
                <strong>${escapeHtml(prof.username)}</strong>
                <small>${escapeHtml(boxTag)}</small>
              </div>
            </div>
            <button type="button" class="rail-poke-mini-btn" data-throw-alu="${escapeHtml(prof.id)}" data-alu-box="${escapeHtml(sharedBox?.id || '')}" data-alu-name="${escapeHtml(prof.username)}" title="Throw a hot Alu at ${escapeHtml(prof.username)}">
              🥔 Toss
            </button>
          </div>
        `;
      })
      .join('');
  }

  // =========================================================================
  // RENDER POST CARDS (#1 Nested Comments, #2 Custom Reactions, #3 4-Buttons, #9 Hidden Anon)
  // =========================================================================
  function renderAvatarMarkup(username, imageUrl, extraClass = '', userId = null) {
    const initials = escapeHtml(getInitials(username));
    const cls = `avatar ${extraClass}`.trim();
    const inner = imageUrl
      ? `<div class="${cls}"><img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(username)} avatar" loading="lazy"></div>`
      : `<div class="${cls}">${initials}</div>`;

    if (!userId) return inner;
    const smClass = extraClass.includes('comment-avatar') ? 'avatar-presence-sm' : '';
    const onlineCls = isUserActive(userId) ? 'is-online' : '';
    return `<span class="avatar-presence-wrap ${smClass}">${inner}<span class="presence-dot ${onlineCls}" data-presence-user="${escapeHtml(userId)}" title="Active now"></span></span>`;
  }

  function buildNestedCommentsMarkup(post) {
    const comments = post.comments || [];
    if (!comments.length) {
      return `<p class="no-comments">No comments yet — be the first to taste-test this potato.</p>`;
    }

    const commentById = new Map(comments.map((c) => [c.id, c]));
    const topLevel = [];
    const childrenByParentId = new Map();
    const descendantCountByRoot = new Map();

    const findRootId = (c) => {
      let curr = c;
      let guard = 0;
      while (curr?.parent_comment_id && commentById.has(curr.parent_comment_id) && guard < 16) {
        curr = commentById.get(curr.parent_comment_id);
        guard++;
      }
      return curr ? curr.id : c.id;
    };

    comments.forEach((c) => {
      if (!c.parent_comment_id || !commentById.has(c.parent_comment_id)) {
        topLevel.push(c);
      } else {
        const pid = c.parent_comment_id;
        if (!childrenByParentId.has(pid)) childrenByParentId.set(pid, []);
        childrenByParentId.get(pid).push(c);
        const rootId = findRootId(c);
        descendantCountByRoot.set(rootId, (descendantCountByRoot.get(rootId) || 0) + 1);
      }
    });

    const maxVisualDepth = window.matchMedia('(max-width: 640px)').matches ? 3 : 4;

    const renderSingleCommentNode = (c, rootId, depth = 0) => {
      const isAnon = Boolean(c.is_anonymous);
      const authorAttr = !isAnon && c.public_user_id ? `data-user-card="${escapeHtml(c.public_user_id)}"` : '';
      const clickableCls = !isAnon && c.public_user_id ? 'clickable-user' : '';

      const avatarHtml = isAnon
        ? `<div class="avatar comment-avatar anon-avatar" title="Anonymous Potato">🕵️</div>`
        : `<div class="${clickableCls}" ${authorAttr}>${renderAvatarMarkup(c.author_username, c.author_avatar, 'comment-avatar', c.public_user_id)}</div>`;

      const isReplyingHere =
        activeReplyTarget &&
        activeReplyTarget.postId === post.id &&
        activeReplyTarget.triggerId === c.id;

      const parentObj = c.parent_comment_id ? commentById.get(c.parent_comment_id) : null;
      const deepReplyPrefix =
        depth > maxVisualDepth && parentObj
          ? `<span class="reply-to-tag">@${escapeHtml(parentObj.author_username)}</span> `
          : '';

      const directChildren = childrenByParentId.get(c.id) || [];
      let childMarkup = '';
      if (depth >= 1 && directChildren.length > 0) {
        const nextDepth = depth + 1;
        const nestClass =
          nextDepth <= maxVisualDepth
            ? `comment-replies-nest depth-${Math.min(4, nextDepth)}`
            : 'comment-replies-nest-flat';
        childMarkup = `
          <div class="${nestClass}" style="display:grid;gap:8px;margin-top:6px;">
            ${directChildren.map((ch) => renderSingleCommentNode(ch, rootId, nextDepth)).join('')}
          </div>
        `;
      }

      return `
        <div class="comment-item" data-comment-id="${escapeHtml(c.id)}" data-comment-depth="${depth}">
          <div class="comment-row">
            ${avatarHtml}
            <div class="comment-body-wrap">
              <div class="comment-body">
                <div class="comment-meta">
                  <strong class="${clickableCls}" ${authorAttr}>${escapeHtml(c.author_username)}</strong>
                  ${isAnon ? '<span class="anon-tag">ANON</span>' : ''}
                  <span class="comment-time">${escapeHtml(calculateTimeDifference(c.created_at))}</span>
                </div>
                <div class="comment-text md-rich-body">${deepReplyPrefix}${formatRichText(c.content)}</div>
              </div>
              <div class="comment-underbar">
                <button type="button" class="comment-link-btn comment-like-btn ${c.likedByMe ? 'liked' : ''}" data-like-comment="${escapeHtml(c.id)}">
                  ${c.likedByMe ? '❤️' : '♡'} ${c.likeCount > 0 ? c.likeCount : 'Like'}
                </button>
                <button type="button" class="comment-link-btn" data-reply-btn="${escapeHtml(post.id)}" data-root-comment="${escapeHtml(rootId)}" data-trigger-comment="${escapeHtml(c.id)}" data-reply-author="${escapeHtml(c.author_username)}">
                  Reply
                </button>
                ${
                  c.is_mine
                    ? `<button type="button" class="comment-link-btn danger" data-delete-comment="${escapeHtml(c.id)}">Delete</button>`
                    : ''
                }
              </div>
            </div>
          </div>
          ${
            isReplyingHere
              ? buildCommentComposerMarkup(post.id, c.id, `Reply to ${c.author_username}...`, true, rootId)
              : ''
          }
          ${childMarkup}
        </div>
      `;
    };

    // Show at most 2 top-level comments by default (either most reacted/engaged or most recent!)
    const showAllTopLevel = expandedPostComments.has(post.id) || topLevel.length <= 2;
    let visibleTopLevel = topLevel;
    if (!showAllTopLevel) {
      const hasEngagement = topLevel.some(
        (c) => (c.likeCount || 0) > 0 || (descendantCountByRoot.get(c.id) || 0) > 0
      );
      if (hasEngagement) {
        const picked = [...topLevel]
          .sort((a, b) => {
            const scoreA = (a.likeCount || 0) * 3 + (descendantCountByRoot.get(a.id) || 0);
            const scoreB = (b.likeCount || 0) * 3 + (descendantCountByRoot.get(b.id) || 0);
            if (scoreB !== scoreA) return scoreB - scoreA;
            return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
          })
          .slice(0, 2);
        const pickedIds = new Set(picked.map((p) => p.id));
        visibleTopLevel = topLevel.filter((c) => pickedIds.has(c.id));
      } else {
        visibleTopLevel = topLevel.slice(-2);
      }
    }

    const hiddenTopCount = Math.max(0, topLevel.length - visibleTopLevel.length);
    const moreCommentsBtnHtml =
      topLevel.length > 2
        ? `<button type="button" class="comments-more-toggle-btn" data-toggle-post-comments="${escapeHtml(post.id)}">
             ${
               showAllTopLevel
                 ? '▴ Show fewer comments'
                 : `▾ View ${hiddenTopCount} more ${hiddenTopCount === 1 ? 'comment' : 'comments'}`
             }
           </button>`
        : '';

    return `
      <div class="comments-list">
        ${visibleTopLevel
          .map((root) => {
            const directReplies = childrenByParentId.get(root.id) || [];
            const replyCount = descendantCountByRoot.get(root.id) || 0;
            const isExpanded = expandedCommentThreads.has(root.id);

            let repliesSection = '';
            if (replyCount > 0) {
              const toggleLabel = isExpanded
                ? `▴ Hide ${replyCount} ${replyCount === 1 ? 'reply' : 'replies'}`
                : `↳ View ${replyCount} ${replyCount === 1 ? 'reply' : 'replies'}`;

              repliesSection = `
                <button type="button" class="replies-toggle-btn" data-toggle-replies="${escapeHtml(root.id)}">
                  ${toggleLabel}
                </button>
                ${
                  isExpanded
                    ? `<div class="replies-container">${directReplies.map((rep) => renderSingleCommentNode(rep, root.id, 1)).join('')}</div>`
                    : ''
                }
              `;
            }

            return `
              <div class="comment-thread">
                ${renderSingleCommentNode(root, root.id, 0)}
                ${repliesSection}
              </div>
            `;
          })
          .join('')}
      </div>
      ${moreCommentsBtnHtml}
    `;
  }

  // #9 Hidden Anonymous Commenting Drawer inside comment composer
  function buildCommentComposerMarkup(postId, parentCommentId = '', placeholder = 'Write a comment...', isInlineReply = false, rootCommentId = '') {
    const wrapClass = isInlineReply ? 'comment-composer-wrap inline-reply-wrap' : 'comment-composer-wrap';
    return `
      <div class="${wrapClass}" data-composer-shell>
        <form class="comment-form" data-comment-form="${escapeHtml(postId)}" data-parent-comment="${escapeHtml(parentCommentId)}" data-root-thread="${escapeHtml(rootCommentId || parentCommentId)}">
          <div class="comment-input-shell">
            <input type="text" name="comment" placeholder="${escapeHtml(placeholder)}" maxlength="1000" autocomplete="off" required>
            <input type="checkbox" name="is_anonymous" class="visually-hidden" data-anon-checkbox>
            <button type="button" class="comment-secret-dots" data-toggle-anon-drawer title="Comment options">⋯</button>
          </div>
          <button type="submit" class="comment-submit-btn">${isInlineReply ? 'Reply' : 'Post'}</button>
        </form>
        <div class="comment-anon-drawer" data-anon-drawer hidden>
          <label>
            <input type="checkbox" data-anon-mirror>
            <span>🕵️ Comment anonymously</span>
          </label>
          <span>Use only when sensitive</span>
        </div>
      </div>
    `;
  }

  function renderPostCardMarkup(post, showBoxBadge = false) {
    const isOwner = post.user_id === currentUser.id;
    const isFriend = friendUserIds.has(post.user_id);
    const isSaved = savedPostIds.has(post.id);
    const trayEmojis = [...DEFAULT_REACTIONS];
    (post.custom_emojis || []).forEach((em) => {
      if (!trayEmojis.includes(em)) trayEmojis.push(em);
    });

    const isTrayOpen = openReactionTrayPostId === post.id;
    const totalReactions = post.reactions.length;
    const totalComments = post.comments.length;

    return `
      <article class="post-card" id="post-${escapeHtml(post.id)}" data-post-id="${escapeHtml(post.id)}">
        <div class="post-head">
          <div class="post-author">
            <div class="clickable-user" data-user-card="${escapeHtml(post.user_id)}">
              ${renderAvatarMarkup(post.username, post.userImageUrl, '', post.user_id)}
            </div>
            <div class="post-author-info">
              <div class="post-author-row">
                <strong class="post-author-name clickable-user" data-user-card="${escapeHtml(post.user_id)}">
                  ${escapeHtml(post.username)}
                </strong>
                ${
                  showBoxBadge && post.box_id && post.boxName
                    ? `<button type="button" class="post-box-pill" data-open-box="${escapeHtml(post.box_id)}">${escapeHtml(post.boxEmoji)} ${escapeHtml(post.boxName)}</button>`
                    : ''
                }
                ${
                  !post.box_id && isFriend
                    ? `<span class="post-friend-badge">🥔 Box-mate</span>`
                    : ''
                }
              </div>
              <time class="post-time">${escapeHtml(calculateTimeDifference(post.created_at))}</time>
            </div>
          </div>

          ${
            isOwner
              ? `<div class="post-owner-actions">
                  <button type="button" class="post-action" data-edit-post="${escapeHtml(post.id)}">Edit</button>
                  <button type="button" class="post-action delete" data-delete-post="${escapeHtml(post.id)}">Delete</button>
                </div>`
              : ''
          }
        </div>

        <div class="post-copy md-rich-body">${formatRichText(post.content)}</div>

        ${
          post.image_url
            ? (() => {
                const fx = Math.min(100, Math.max(0, Number(post.image_focus?.x ?? 50)));
                const fy = Math.min(100, Math.max(0, Number(post.image_focus?.y ?? 50)));
                const protCls = post.protect_media ? 'is-protected' : '';
                return `
                  <div class="post-image-wrap ${protCls}" data-open-lightbox="${escapeHtml(post.id)}" title="Click to view full image">
                    <img class="post-image" src="${escapeHtml(post.image_url)}" style="object-position:${fx}% ${fy}%;" alt="Photo cooked by ${escapeHtml(post.username)}" loading="lazy" draggable="false">
                    ${post.protect_media ? '<div class="post-protected-shield"></div><span class="post-protected-pill">🛡️ Protected</span>' : ''}
                  </div>
                `;
              })()
            : ''
        }

        ${
          totalReactions > 0 || totalComments > 0
            ? `<div class="post-stats-strip">
                <div class="reaction-summary-pills">
                  ${post.reactionCounts
                    .map(
                      (rc) => `
                      <button type="button" class="reaction-chip-count ${post.myReaction === rc.emoji ? 'mine' : ''}" data-quick-react="${escapeHtml(post.id)}" data-emoji="${escapeHtml(rc.emoji)}">
                        <span>${escapeHtml(rc.emoji)}</span>
                        <span>${rc.count}</span>
                      </button>
                    `
                    )
                    .join('')}
                </div>
                <span>${totalComments} ${totalComments === 1 ? 'comment' : 'comments'}</span>
              </div>`
            : ''
        }

        <!-- #3 Four-Button Action Bar: React | Comment | Share | Save -->
        <div class="post-actions-bar">
          <div class="reaction-control">
            <button type="button" class="action-bar-btn ${post.myReaction ? 'is-active' : ''}" data-open-tray="${escapeHtml(post.id)}">
              <span class="action-emoji-glyph">${escapeHtml(post.myReaction || '👍')}</span>
              <span>${post.myReaction ? 'Reacted' : 'React'}</span>
            </button>

            <div class="reaction-tray" data-tray-for="${escapeHtml(post.id)}" ${isTrayOpen ? '' : 'hidden'}>
              ${trayEmojis
                .map(
                  (em) => `
                  <button type="button" class="tray-emoji-btn ${post.myReaction === em ? 'selected' : ''}" data-pick-reaction="${escapeHtml(post.id)}" data-emoji="${escapeHtml(em)}" title="React ${escapeHtml(em)}">
                    ${escapeHtml(em)}
                  </button>
                `
                )
                .join('')}
            </div>
          </div>

          <button type="button" class="action-bar-btn" data-focus-comment="${escapeHtml(post.id)}">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M21 12a8 8 0 0 1-8 8H7l-4 3v-6.5A8 8 0 1 1 21 12Z"></path>
            </svg>
            <span>Comment</span>
          </button>

          <button type="button" class="action-bar-btn" data-share-post="${escapeHtml(post.id)}">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="18" cy="5" r="3"></circle>
              <circle cx="6" cy="12" r="3"></circle>
              <circle cx="18" cy="19" r="3"></circle>
              <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"></path>
            </svg>
            <span>Share</span>
          </button>

          <button type="button" class="action-bar-btn ${isSaved ? 'is-active' : ''}" data-save-post="${escapeHtml(post.id)}">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z"></path>
            </svg>
            <span>${isSaved ? 'Saved' : 'Save'}</span>
          </button>
        </div>

        <div class="post-comments">
          ${buildNestedCommentsMarkup(post)}
          ${buildCommentComposerMarkup(post.id, '', 'Add a comment...')}
        </div>
      </article>
    `;
  }

  function renderHomeFeed() {
    if (!homeFeedList) return;

    let visible = [];
    let showBoxPill = false;

    if (homeFilterMode === 'saved') {
      visible = allPosts.filter((p) => savedPostIds.has(p.id));
      showBoxPill = true;
    } else if (homeFilterMode === 'mine') {
      visible = allPosts.filter((p) => p.user_id === currentUser.id);
      showBoxPill = true;
    } else {
      // #13 Home is clean & global (Box stories stay strictly inside their own Box sections)
      visible = allPosts.filter((p) => !p.box_id);
      if (homeSortMode === 'algo') {
        const ranked = [...visible].sort((a, b) => computeHomeAlgorithmScore(b) - computeHomeAlgorithmScore(a));
        if (homeFeedScrollActive && homeFeedOrderIds) {
          // Keep the order the reader is looking at while their finger/mouse scrolls.
          const byId = new Map(ranked.map((post) => [post.id, post]));
          const stableOrder = homeFeedOrderIds.map((id) => byId.get(id)).filter(Boolean);
          const alreadyShown = new Set(stableOrder.map((post) => post.id));
          const rankedIds = ranked.map((post) => post.id);
          const stableIds = stableOrder.map((post) => post.id);
          if (rankedIds.some((id, index) => id !== stableIds[index]) || rankedIds.length !== stableIds.length) {
            homeFeedNeedsResort = true;
          }
          visible = [...stableOrder, ...ranked.filter((post) => !alreadyShown.has(post.id))];
          homeFeedOrderIds = visible.map((post) => post.id);
        } else {
          // While idle, immediately apply the latest engagement score—no page refresh needed.
          visible = ranked;
          homeFeedOrderIds = visible.map((post) => post.id);
          homeFeedNeedsResort = false;
        }
      } else {
        visible = [...visible].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      }
    }

    if (!visible.length) {
      const emptyTitle =
        homeFilterMode === 'saved'
          ? 'No saved potatoes yet'
          : homeFilterMode === 'mine'
          ? 'You have not cooked a potato yet'
          : 'The Home kitchen is waiting';
      const emptyCopy =
        homeFilterMode === 'saved'
          ? 'Tap Save on any story to bookmark it in your personal stash.'
          : 'Cook your first potato above and add custom reaction emojis!';

      homeFeedList.innerHTML = `
        <div class="empty-state">
          <div style="font-size:32px;">🥔</div>
          <h3>${escapeHtml(emptyTitle)}</h3>
          <p>${escapeHtml(emptyCopy)}</p>
        </div>
      `;
      return;
    }

    // Keep the same post at the same viewport position when content is refreshed.
    const firstVisiblePost = Array.from(homeFeedList.querySelectorAll('[data-post-id]'))
      .find((node) => node.getBoundingClientRect().bottom > 0);
    const anchorId = firstVisiblePost?.dataset.postId || null;
    const anchorTop = firstVisiblePost?.getBoundingClientRect().top ?? null;

    homeFeedList.innerHTML = visible.map((p) => renderPostCardMarkup(p, showBoxPill)).join('');

    if (anchorId && anchorTop !== null) {
      const nextAnchor = homeFeedList.querySelector(`[data-post-id="${CSS.escape(anchorId)}"]`);
      if (nextAnchor) {
        const shift = nextAnchor.getBoundingClientRect().top - anchorTop;
        if (Math.abs(shift) > 1) window.scrollBy({ top: shift, behavior: 'instant' });
      }
    }
  }

  // =========================================================================
  // #5 & #16 BOXES HUB + RECENTLY NAVIGATED BOXES + SINGLE BOX WORKSPACE
  // =========================================================================
  function renderBoxCardMarkup(box) {
    const memberCount = allBoxMembers.filter((m) => m.box_id === box.id).length;
    const onlineCount = allBoxMembers.filter((m) => m.box_id === box.id && isUserActive(m.user_id)).length;
    const unseenCount = unseenChatCountByBox.get(box.id) || 0;
    const myRole = myRoleByBoxId.get(box.id) || 'member';
    const envMeta = getBoxEnvironment(box.environment);
    return `
      <article class="box-card" data-open-box="${escapeHtml(box.id)}">
        <div class="box-card-top">
          <span class="box-emoji-badge">${escapeHtml(box.accent_emoji || '🥔')}</span>
          <div style="min-width:0;flex:1;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <h3>${escapeHtml(box.name)}</h3>
              ${unseenCount > 0 ? `<span class="unseen-chat-badge" title="${unseenCount} unseen chat messages">${unseenCount} new</span>` : ''}
            </div>
            <span class="env-genre-pill" style="margin-top:4px;">${escapeHtml(envMeta.emoji)} ${escapeHtml(envMeta.label)}</span>
          </div>
        </div>
        <p>${escapeHtml(box.description || 'Private crew baksho for stories and live group chat.')}</p>
        <div class="box-card-meta">
          <span>${memberCount} ${memberCount === 1 ? 'chef' : 'chefs'}${onlineCount > 0 ? ` · 🟢 ${onlineCount} active` : ''}</span>
          <span class="role-pill">${myRole === 'admin' ? '👑 ADMIN' : 'MEMBER'}</span>
        </div>
      </article>
    `;
  }

  function renderBoxesHub() {
    document.querySelectorAll('[data-box-hub-filter]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.boxHubFilter === boxHubFilter);
    });

    const pendingBlock = document.getElementById('boxes-pending-invites-block');
    const pendingList = document.getElementById('boxes-pending-invites-list');
    if (pendingInvites.length > 0) {
      pendingBlock.hidden = false;
      pendingList.innerHTML = pendingInvites
        .map((inv) => {
          const box = allBoxesById.get(inv.box_id);
          const boxLabel = box ? `${box.accent_emoji || '🥔'} ${box.name}` : 'a Baksho';
          if (inv.awaiting_admin_approval) {
            return `
              <div class="notif-card">
                <div class="notif-main">
                  <div class="notif-text">
                    <p>Join request sent for <strong>${escapeHtml(boxLabel)}</strong></p>
                    <span>⏳ Waiting for Box Admin approval</span>
                  </div>
                </div>
                <div class="notif-actions">
                  <button type="button" class="button button-outline" style="min-height:34px;padding:0 12px;" data-decline-invite="${escapeHtml(inv.id)}">Cancel</button>
                </div>
              </div>
            `;
          }
          return `
            <div class="notif-card unread">
              <div class="notif-main">
                <div class="notif-text">
                  <p>You were invited to join <strong>${escapeHtml(boxLabel)}</strong></p>
                  <span>Accept to view Box stories and join the live chat</span>
                </div>
              </div>
              <div class="notif-actions">
                <button type="button" class="button button-dark" style="min-height:34px;padding:0 12px;" data-accept-invite="${escapeHtml(inv.id)}" data-invite-box="${escapeHtml(inv.box_id)}" data-inviter="${escapeHtml(inv.inviter_id)}">Accept</button>
                <button type="button" class="button button-outline" style="min-height:34px;padding:0 12px;" data-decline-invite="${escapeHtml(inv.id)}">Decline</button>
              </div>
            </div>
          `;
        })
        .join('');
    } else {
      pendingBlock.hidden = true;
    }

    const recentBlock = document.getElementById('recent-boxes-block');
    const allBlock = document.getElementById('all-boxes-block');
    const recentGrid = document.getElementById('recent-boxes-grid');
    const joinedGrid = document.getElementById('joined-boxes-grid');

    const recentBoxes = recentBoxVisits.map((r) => allBoxesById.get(r.box_id)).filter(Boolean);
    const joinedBoxes = Array.from(myBoxIds).map((id) => allBoxesById.get(id)).filter(Boolean);

    if (boxHubFilter === 'recent') {
      recentBlock.hidden = false;
      allBlock.hidden = true;
    } else {
      recentBlock.hidden = recentBoxes.length === 0;
      allBlock.hidden = false;
    }

    if (recentBoxes.length === 0) {
      recentGrid.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1;padding:26px;">
          <h3>No recently navigated Boxes yet</h3>
          <p>Once you enter a Box, it stays pinned here so you never have to scroll through tabs.</p>
        </div>
      `;
    } else {
      recentGrid.innerHTML = recentBoxes.map(renderBoxCardMarkup).join('');
    }

    if (joinedBoxes.length === 0) {
      joinedGrid.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1;">
          <div style="font-size:32px;">📦</div>
          <h3>Create your first Baksho</h3>
          <p>Start a private Box for your friends, share stories only with members, and chat in real time.</p>
          <button type="button" class="button button-dark" data-trigger-create-box>+ Create Box</button>
        </div>
      `;
    } else {
      joinedGrid.innerHTML = joinedBoxes.map(renderBoxCardMarkup).join('');
    }
  }

  async function openSingleBox(boxId, initialSubtab = 'stories') {
    const box = allBoxesById.get(boxId);
    if (!box || !myBoxIds.has(boxId)) {
      showToast('Join this Box first to view its stories and chat.');
      return;
    }

    const enterStartedAt = performance.now();
    showPotatoLoader(`Opening ${box.name}...`);

    activeBoxId = boxId;
    activeBoxSubtab = initialSubtab;
    cancelChatEditMode();
    closeChatActionPopover();

    document.getElementById('single-box-emoji').textContent = box.accent_emoji || '🥔';
    document.getElementById('single-box-name').textContent = box.name;
    document.getElementById('single-box-desc').textContent =
      box.description || 'Private stories & live group chat exclusively for members of this Box.';

    const envMeta = getBoxEnvironment(box.environment);
    const envPillEl = document.getElementById('single-box-env-pill');
    if (envPillEl) {
      envPillEl.textContent = `${envMeta.emoji} ${envMeta.label}`;
    }

    const leftDropdown = document.getElementById('box-left-dropdown');
    if (leftDropdown) leftDropdown.hidden = true;

    const myRole = myRoleByBoxId.get(boxId) || 'member';
    const myMemberRow = allBoxMembers.find((m) => m.box_id === boxId && m.user_id === currentUser.id);
    document.getElementById('single-box-role').textContent =
      myRole === 'admin'
        ? `👑 ADMIN${myMemberRow?.custom_role ? ` · ${myMemberRow.custom_role}` : ''}`
        : myMemberRow?.custom_role
        ? `${myMemberRow.custom_role}`
        : 'MEMBER';

    syncSingleBoxAdminQuickSettings(box, myRole === 'admin');
    alurDomController?.watchBox(boxId);

    document.getElementById('box-composer-heading').textContent = `Cook a potato in ${box.name}`;
    document.getElementById('box-composer-badge').textContent = `${box.accent_emoji || '🥔'} ${box.name}`;

    const memberCount = allBoxMembers.filter((m) => m.box_id === boxId).length;
    document.getElementById('single-box-members-tab-label').textContent = `Members (${memberCount})`;
    updateSingleBoxOnlineBadge();
    updateSingleBoxChatUnreadPill(boxId);
    setBoxComposerExpanded(false, false);

    switchMainView('single-box');
    setSingleBoxSubtab(initialSubtab);

    // Record visit in v2_recent_boxes (#5)
    const client = ensureSupabaseReady();
    const nowIso = new Date().toISOString();
    recentBoxVisits = [
      { box_id: boxId, visited_at: nowIso },
      ...recentBoxVisits.filter((r) => r.box_id !== boxId)
    ].slice(0, 12);
    renderRailRecentBoxes();

    client
      .from('v2_recent_boxes')
      .upsert({ user_id: currentUser.id, box_id: boxId, visited_at: nowIso }, { onConflict: 'user_id,box_id' })
      .then(() => {});

    try {
      await setupBoxChatAndLoadMessages(boxId);
    } finally {
      const elapsed = performance.now() - enterStartedAt;
      window.setTimeout(() => hidePotatoLoader(0), Math.max(0, 240 - elapsed));
    }
  }

  function updateSingleBoxChatUnreadPill(boxId) {
    const unreadPill = document.getElementById('single-box-chat-unread');
    if (!unreadPill) return;
    const count = unseenChatCountByBox.get(boxId) || 0;
    if (count > 0) {
      unreadPill.textContent = count > 99 ? '99+' : String(count);
      unreadPill.hidden = false;
    } else {
      unreadPill.hidden = true;
    }
  }

  function setSingleBoxSubtab(tab) {
    activeBoxSubtab = tab;
    document.querySelectorAll('[data-box-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.boxTab === tab);
    });

    document.getElementById('box-panel-stories').hidden = tab !== 'stories';
    document.getElementById('box-panel-chat').hidden = tab !== 'chat';
    document.getElementById('box-panel-members').hidden = tab !== 'members';

    if (tab !== 'chat') {
      if (chatGifPicker) {
        chatGifPicker.hidden = true;
        toggleGifPickerBtn?.classList.remove('active');
      }
      closeChatActionPopover();
    }

    syncMobileChatBodyClass();

    if (tab === 'stories') {
      renderSingleBoxStories();
    } else if (tab === 'chat') {
      const chatList = document.getElementById('box-chat-messages');
      if (chatList && chatBelowFoldUnread === 0) {
        chatList.scrollTop = chatList.scrollHeight;
        markActiveBoxChatSeen();
      }
      syncChatJumpBottomButton();
    } else if (tab === 'members') {
      renderSingleBoxMembers();
    }
  }

  function renderSingleBoxStories() {
    const container = document.getElementById('box-feed-list');
    if (!container || !activeBoxId) return;

    const boxPosts = allPosts.filter((p) => p.box_id === activeBoxId);
    if (!boxPosts.length) {
      container.innerHTML = `
        <div class="empty-state">
          <div style="font-size:30px;">🥔</div>
          <h3>No potatoes cooked in this Box yet</h3>
          <p>Share the first private story with everyone inside this Box!</p>
        </div>
      `;
      return;
    }

    container.innerHTML = boxPosts.map((p) => renderPostCardMarkup(p, false)).join('');
  }

  // =========================================================================
  // #16 REALTIME GROUP CHAT + LAZY LOAD + JUMP-TO-BOTTOM + HOLD EDIT/DELETE/BUMP
  // =========================================================================
  let boxChatMessages = [];
  let activeBoxReadRows = []; // { box_id, user_id, last_read_message_id, last_read_at }
  let chatBelowFoldUnread = 0;
  let editingChatMsgId = null;
  let heldActionMsgId = null;

  const chatJumpBottomBtn = document.getElementById('chat-jump-bottom-btn');
  const chatJumpUnreadBadge = document.getElementById('chat-jump-unread-badge');
  const chatActionPopover = document.getElementById('chat-msg-action-popover');
  const chatActionBumpBtn = document.getElementById('chat-action-bump-btn');
  const chatActionEditBtn = document.getElementById('chat-action-edit-btn');
  const chatActionDeleteBtn = document.getElementById('chat-action-delete-btn');
  const chatEditBanner = document.getElementById('chat-edit-banner');
  const boxChatInputEl = document.getElementById('box-chat-input');
  const boxChatSendBtn = document.getElementById('box-chat-send-btn');

  function isChatScrolledNearBottom(container) {
    if (!container) return true;
    return container.scrollHeight - container.scrollTop - container.clientHeight <= 56;
  }

  function syncChatJumpBottomButton() {
    if (!chatJumpBottomBtn) return;
    const container = document.getElementById('box-chat-messages');
    if (activeMainView !== 'single-box' || activeBoxSubtab !== 'chat' || !container) {
      chatJumpBottomBtn.hidden = true;
      return;
    }

    const unreadTotal = Math.max(chatBelowFoldUnread, unseenChatCountByBox.get(activeBoxId) || 0);
    const nearBottom = isChatScrolledNearBottom(container);

    if (!nearBottom || unreadTotal > 0) {
      chatJumpBottomBtn.hidden = false;
      if (chatJumpUnreadBadge) {
        if (unreadTotal > 0) {
          chatJumpUnreadBadge.textContent = `${unreadTotal > 99 ? '99+' : unreadTotal} unread`;
          chatJumpUnreadBadge.hidden = false;
        } else {
          chatJumpUnreadBadge.hidden = true;
        }
      }
    } else {
      chatJumpBottomBtn.hidden = true;
    }
  }

  function closeChatActionPopover() {
    heldActionMsgId = null;
    if (chatActionPopover) chatActionPopover.hidden = true;
    document.querySelectorAll('.chat-bubble.is-held').forEach((el) => el.classList.remove('is-held'));
  }

  function cancelChatEditMode() {
    editingChatMsgId = null;
    if (chatEditBanner) chatEditBanner.hidden = true;
    if (boxChatSendBtn) boxChatSendBtn.textContent = 'Send';
  }

  async function markActiveBoxChatSeen() {
    if (!activeBoxId || activeMainView !== 'single-box' || activeBoxSubtab !== 'chat') return;
    if (document.visibilityState === 'hidden') return;
    if (!boxChatMessages.length) return;

    const latestMsg = boxChatMessages[boxChatMessages.length - 1];
    const nowIso = new Date(Math.max(Date.now(), new Date(latestMsg.created_at).getTime())).toISOString();

    chatBelowFoldUnread = 0;
    unseenChatCountByBox.set(activeBoxId, 0);
    updateSingleBoxChatUnreadPill(activeBoxId);
    renderHomeChips();
    syncChatJumpBottomButton();

    const client = ensureSupabaseReady();
    const { data } = await client
      .from('v2_box_chat_reads')
      .upsert(
        {
          box_id: activeBoxId,
          user_id: currentUser.id,
          last_read_message_id: latestMsg.id,
          last_read_at: nowIso
        },
        { onConflict: 'box_id,user_id' }
      )
      .select('box_id, user_id, last_read_message_id, last_read_at')
      .maybeSingle();

    if (data) {
      activeBoxReadRows = [
        ...activeBoxReadRows.filter((r) => r.user_id !== currentUser.id),
        data
      ];
      allChatReadsByBox.set(activeBoxId, activeBoxReadRows);
    }
  }

  function renderSeenMiniAvatar(profile, username) {
    const initials = escapeHtml(getInitials(username));
    if (profile?.avatar_url) {
      return `<span class="seen-mini-avatar" title="Seen by ${escapeHtml(username)}"><img src="${escapeHtml(profile.avatar_url)}" alt="${escapeHtml(username)}"></span>`;
    }
    return `<span class="seen-mini-avatar" title="Seen by ${escapeHtml(username)}">${initials}</span>`;
  }

  function renderChatMessages(options = {}) {
    const { preserveScroll = false } = options;
    const container = document.getElementById('box-chat-messages');
    if (!container) return;

    const prevScrollTop = container.scrollTop;
    const wasNearBottom = isChatScrolledNearBottom(container);

    if (!boxChatMessages.length) {
      container.innerHTML = `
        <div class="empty-state" style="margin:auto;border:0;background:transparent;">
          <div style="font-size:28px;">💬</div>
          <h3>Start the Box conversation</h3>
          <p>Messages update live — hold any message to Bump, Edit, or Delete!</p>
        </div>
      `;
      syncChatJumpBottomButton();
      return;
    }

    // Map each other member (who has read receipts enabled) to the furthest message they've seen
    const seenReadersByMsgId = new Map();
    const otherVisibleReads = activeBoxReadRows.filter((r) => {
      if (r.user_id === currentUser.id) return false;
      const prof = allProfilesById.get(r.user_id);
      return prof ? prof.read_receipts_enabled !== false : true;
    });

    otherVisibleReads.forEach((readRow) => {
      const readMs = new Date(readRow.last_read_at).getTime();
      let furthestMsg = null;
      for (let i = boxChatMessages.length - 1; i >= 0; i--) {
        const m = boxChatMessages[i];
        if (new Date(m.created_at).getTime() <= readMs) {
          furthestMsg = m;
          break;
        }
      }
      if (furthestMsg) {
        if (!seenReadersByMsgId.has(furthestMsg.id)) seenReadersByMsgId.set(furthestMsg.id, []);
        seenReadersByMsgId.get(furthestMsg.id).push(readRow.user_id);
      }
    });

    // Find currentUser's latest sent message in this Box
    let myLatestMsg = null;
    for (let i = boxChatMessages.length - 1; i >= 0; i--) {
      if (boxChatMessages[i].user_id === currentUser.id && boxChatMessages[i].msg_type !== 'system') {
        myLatestMsg = boxChatMessages[i];
        break;
      }
    }

    const customRoleByUser = new Map();
    allBoxMembers.forEach((m) => {
      if (m.box_id === activeBoxId && m.custom_role) {
        customRoleByUser.set(m.user_id, m.custom_role);
      }
    });

    container.innerHTML = boxChatMessages
      .map((msg) => {
        if (msg.msg_type === 'system') {
          return `<div class="chat-system-msg">${escapeHtml(msg.content)}</div>`;
        }

        const isMine = msg.user_id === currentUser.id;
        const username = msg.profile?.username || allProfilesById.get(msg.user_id)?.username || 'Chef';
        const senderRoleTag = customRoleByUser.get(msg.user_id);
        const avatarUrl = msg.profile?.avatar_url || allProfilesById.get(msg.user_id)?.avatar_url || null;
        const readersHere = seenReadersByMsgId.get(msg.id) || [];
        const isMyLatest = myLatestMsg && myLatestMsg.id === msg.id;

        let receiptHtml = '';
        if (currentUser.readReceiptsEnabled === false) {
          if (isMyLatest) {
            receiptHtml = `<div class="chat-receipt-row"><span class="chat-receipt-label">✓ Sent · Read receipts off</span></div>`;
          }
        } else if (readersHere.length > 0) {
          const avatarsMarkup = readersHere
            .slice(0, 5)
            .map((uid) => {
              const p = allProfilesById.get(uid);
              return renderSeenMiniAvatar(p, p?.username || 'Chef');
            })
            .join('');
          const seenNames = readersHere
            .map((uid) => allProfilesById.get(uid)?.username || 'Chef')
            .join(', ');
          receiptHtml = `
            <div class="chat-receipt-row" title="Seen by ${escapeHtml(seenNames)}">
              <div class="seen-avatars-stack">${avatarsMarkup}</div>
              ${isMine ? `<span class="chat-receipt-label is-seen">Seen</span>` : ''}
            </div>
          `;
        } else if (isMyLatest) {
          const anyoneSeenMyLatest = otherVisibleReads.some(
            (r) => new Date(r.last_read_at).getTime() >= new Date(msg.created_at).getTime()
          );
          receiptHtml = anyoneSeenMyLatest
            ? `<div class="chat-receipt-row"><span class="chat-receipt-label is-seen">✓✓ Seen</span></div>`
            : `<div class="chat-receipt-row"><span class="chat-receipt-label">✓ Sent · Unseen</span></div>`;
        }

        const mediaOnly = isStandaloneMediaMessage(msg.content) && !msg.bumped_from_id;

        return `
          <div class="chat-msg ${isMine ? 'mine' : ''}">
            <div class="clickable-user" data-user-card="${escapeHtml(msg.user_id)}">
              ${renderAvatarMarkup(username, avatarUrl, 'comment-avatar', msg.user_id)}
            </div>
            <div class="chat-msg-col">
              <div class="chat-bubble ${mediaOnly ? 'media-only-bubble' : ''}" data-chat-msg-id="${escapeHtml(msg.id)}" data-chat-msg-mine="${isMine ? '1' : '0'}" title="Hold to Bump, Edit, or Delete">
                ${msg.bumped_from_id ? '<span class="chat-bumped-tag">🚀 Bumped</span>' : ''}
                <span class="chat-sender" data-user-card="${escapeHtml(msg.user_id)}">${escapeHtml(username)}${senderRoleTag ? ` · ${escapeHtml(senderRoleTag)}` : ''}</span>
                <div class="chat-bubble-body md-rich-body">${formatRichText(msg.content)}</div>
                <span class="chat-time">${escapeHtml(calculateTimeDifference(msg.created_at))}${msg.edited_at ? '<span class="chat-edited-tag">(edited)</span>' : ''}</span>
              </div>
              ${receiptHtml}
            </div>
          </div>
        `;
      })
      .join('');

    if (preserveScroll && !wasNearBottom) {
      container.scrollTop = prevScrollTop;
    } else {
      container.scrollTop = container.scrollHeight;
    }
    syncChatJumpBottomButton();
  }

  async function setupBoxChatAndLoadMessages(boxId) {
    cleanupBoxRealtimeChat();
    closeChatActionPopover();
    cancelChatEditMode();

    const chatContainer = document.getElementById('box-chat-messages');
    if (chatContainer) {
      chatContainer.innerHTML = `
        <div class="chat-inline-loader" role="status">
          <svg viewBox="0 0 120 100" aria-hidden="true">
            <polygon points="18,42 32,26 88,26 102,42" fill="#b80000"></polygon>
            <ellipse cx="44" cy="40" rx="13" ry="10" fill="#DD9220"></ellipse>
            <ellipse cx="64" cy="36" rx="14" ry="11" fill="#DD9220"></ellipse>
            <ellipse cx="80" cy="41" rx="12" ry="9.5" fill="#DD9220"></ellipse>
            <rect x="20" y="42" width="80" height="44" rx="7" fill="#ff0000"></rect>
          </svg>
          <span>Loading Box chat...</span>
        </div>
      `;
    }

    const client = ensureSupabaseReady();

    const [msgRes, readsRes] = await Promise.all([
      client
        .from('v2_box_messages')
        .select('id, box_id, user_id, content, msg_type, edited_at, bumped_from_id, created_at')
        .eq('box_id', boxId)
        .order('created_at', { ascending: true })
        .limit(120),
      client
        .from('v2_box_chat_reads')
        .select('box_id, user_id, last_read_message_id, last_read_at')
        .eq('box_id', boxId)
    ]);

    if (activeBoxId !== boxId) return;

    activeBoxReadRows = readsRes.data || [];
    allChatReadsByBox.set(boxId, activeBoxReadRows);

    const myReadRow = activeBoxReadRows.find((r) => r.user_id === currentUser.id);
    const myLastReadMs = myReadRow?.last_read_at ? new Date(myReadRow.last_read_at).getTime() : 0;

    boxChatMessages = (msgRes.data || []).map((row) => ({
      id: row.id,
      box_id: row.box_id,
      user_id: row.user_id,
      content: row.content,
      msg_type: row.msg_type || 'user',
      edited_at: row.edited_at || null,
      bumped_from_id: row.bumped_from_id || null,
      created_at: row.created_at,
      profile: allProfilesById.get(row.user_id) || null
    }));

    const initialUnseen = boxChatMessages.filter(
      (m) => m.msg_type !== 'system' && m.user_id !== currentUser.id && new Date(m.created_at).getTime() > myLastReadMs
    ).length;

    chatBelowFoldUnread = initialUnseen;
    unseenChatCountByBox.set(boxId, initialUnseen);
    updateSingleBoxChatUnreadPill(boxId);

    renderChatMessages({ preserveScroll: false });

    if (activeBoxSubtab === 'chat' && initialUnseen === 0) {
      await markActiveBoxChatSeen();
    } else {
      syncChatJumpBottomButton();
    }

    activeChatChannel = client
      .channel(`v2-box-chat-${boxId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'v2_box_messages', filter: `box_id=eq.${boxId}` },
        async (payload) => {
          const incoming = payload.new;
          if (!incoming || boxChatMessages.some((m) => m.id === incoming.id)) return;

          let senderProfile = allProfilesById.get(incoming.user_id) || null;
          if (!senderProfile) {
            const { data: prof } = await client
              .from('v2_profiles')
              .select('id, username, avatar_url, rizz, read_receipts_enabled, last_seen_at, created_at')
              .eq('id', incoming.user_id)
              .maybeSingle();
            if (prof) {
              allProfilesById.set(prof.id, prof);
              senderProfile = prof;
            }
          }

          const chatEl = document.getElementById('box-chat-messages');
          const wasAtBottom = isChatScrolledNearBottom(chatEl);

          boxChatMessages.push({
            ...incoming,
            profile: senderProfile || { username: 'Chef', avatar_url: null }
          });

          if (
            activeMainView === 'single-box' &&
            activeBoxSubtab === 'chat' &&
            document.visibilityState !== 'hidden' &&
            (wasAtBottom || incoming.user_id === currentUser.id)
          ) {
            renderChatMessages({ preserveScroll: false });
            await markActiveBoxChatSeen();
          } else {
            if (incoming.user_id !== currentUser.id) {
              chatBelowFoldUnread += 1;
              unseenChatCountByBox.set(boxId, (unseenChatCountByBox.get(boxId) || 0) + 1);
              updateSingleBoxChatUnreadPill(boxId);
            }
            renderChatMessages({ preserveScroll: true });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'v2_box_messages', filter: `box_id=eq.${boxId}` },
        (payload) => {
          const updated = payload.new;
          if (!updated) return;
          const idx = boxChatMessages.findIndex((m) => m.id === updated.id);
          if (idx !== -1) {
            boxChatMessages[idx] = { ...boxChatMessages[idx], ...updated };
            renderChatMessages({ preserveScroll: true });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'v2_box_messages' },
        (payload) => {
          const deletedId = payload.old?.id;
          if (!deletedId) return;
          const beforeLen = boxChatMessages.length;
          boxChatMessages = boxChatMessages.filter((m) => m.id !== deletedId);
          if (boxChatMessages.length !== beforeLen) {
            renderChatMessages({ preserveScroll: true });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'v2_box_chat_reads', filter: `box_id=eq.${boxId}` },
        async () => {
          const { data: freshReads } = await client
            .from('v2_box_chat_reads')
            .select('box_id, user_id, last_read_message_id, last_read_at')
            .eq('box_id', boxId);
          if (freshReads) {
            activeBoxReadRows = freshReads;
            allChatReadsByBox.set(boxId, freshReads);
            renderChatMessages({ preserveScroll: true });
          }
        }
      )
      .subscribe();
  }

  // =========================================================================
  // #16 SINGLE BOX MEMBERS + ADMIN INVITE APPROVALS + WHATSAPP-STYLE ROLE MODAL
  // =========================================================================
  function syncSingleBoxAdminQuickSettings(box, isAdmin) {
    const adminBlock = document.getElementById('box-admin-quick-settings');
    const approvalBtn = document.getElementById('toggle-box-approval-setting-btn');
    const joinMsgBtn = document.getElementById('toggle-box-joinmsg-setting-btn');
    if (!adminBlock || !box) return;
    adminBlock.hidden = !isAdmin;
    if (approvalBtn) {
      approvalBtn.textContent = `🛡️ Invite Approval: ${box.require_admin_approval ? 'ON' : 'OFF'}`;
    }
    if (joinMsgBtn) {
      joinMsgBtn.textContent = `👋 Join/Leave Msgs: ${box.show_join_leave_msgs !== false ? 'ON' : 'OFF'}`;
    }
  }

  async function loadAndRenderBoxAdminApprovals(boxId, amIAdmin) {
    const block = document.getElementById('box-admin-approvals-block');
    const list = document.getElementById('box-admin-approvals-list');
    if (!block || !list) return;
    if (!amIAdmin || !boxId) {
      block.hidden = true;
      return;
    }

    const client = ensureSupabaseReady();
    const { data: reqs } = await client
      .from('v2_box_invites')
      .select('id, box_id, inviter_id, invitee_id, status, awaiting_admin_approval, created_at')
      .eq('box_id', boxId)
      .eq('status', 'pending')
      .eq('awaiting_admin_approval', true)
      .order('created_at', { ascending: true });

    boxAdminPendingApprovals = reqs || [];
    if (!boxAdminPendingApprovals.length) {
      block.hidden = true;
      list.innerHTML = '';
      return;
    }

    block.hidden = false;
    list.innerHTML = boxAdminPendingApprovals
      .map((req) => {
        const invitee = allProfilesById.get(req.invitee_id);
        const inviter = allProfilesById.get(req.inviter_id);
        const inviteeName = invitee?.username || 'Chef';
        const inviterName = inviter?.username || 'Member';
        return `
          <div class="member-row">
            <div class="member-info clickable-user" data-user-card="${escapeHtml(req.invitee_id)}">
              ${renderAvatarMarkup(inviteeName, invitee?.avatar_url || null, 'comment-avatar', req.invitee_id)}
              <div>
                <strong>${escapeHtml(inviteeName)}</strong>
                <span style="display:block;font-size:11.5px;color:var(--text-muted);">Invited by ${escapeHtml(inviterName)} · awaiting your approval</span>
              </div>
            </div>
            <div class="member-actions">
              <button type="button" class="button button-dark" style="min-height:32px;padding:0 11px;font-size:11.5px;" data-approve-box-req="${escapeHtml(req.id)}">Approve</button>
              <button type="button" class="button button-outline" style="min-height:32px;padding:0 11px;font-size:11.5px;" data-reject-box-req="${escapeHtml(req.id)}">Decline</button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function renderSingleBoxMembers() {
    const listEl = document.getElementById('box-members-list');
    if (!listEl || !activeBoxId) return;

    const box = allBoxesById.get(activeBoxId);
    const members = allBoxMembers
      .filter((m) => m.box_id === activeBoxId)
      .sort((a, b) => (a.role === 'admin' ? -1 : b.role === 'admin' ? 1 : 0));

    const amIAdmin = myRoleByBoxId.get(activeBoxId) === 'admin';
    const myMemberRow = members.find((m) => m.user_id === currentUser.id);
    document.getElementById('single-box-role').textContent = amIAdmin
      ? `👑 ADMIN${myMemberRow?.custom_role ? ` · ${myMemberRow.custom_role}` : ''}`
      : myMemberRow?.custom_role || 'MEMBER';

    const crewHeading = document.getElementById('box-crew-heading');
    if (crewHeading) {
      const envMeta = getBoxEnvironment(box?.environment);
      crewHeading.textContent = `Box Crew (${members.length} · ${envMeta.emoji} ${envMeta.label})`;
    }

    loadAndRenderBoxAdminApprovals(activeBoxId, amIAdmin);

    listEl.innerHTML = members
      .map((m) => {
        const username = m.profile?.username || 'Chef';
        const avatarUrl = m.profile?.avatar_url || null;
        const isTargetAdmin = m.role === 'admin';
        const activeNow = isUserActive(m.user_id);
        const canOpenRoleMenu = amIAdmin && (box?.environment !== 'regular' || !isTargetAdmin);

        return `
          <div class="member-row">
            <div class="member-info clickable-user" data-user-card="${escapeHtml(m.user_id)}">
              ${renderAvatarMarkup(username, avatarUrl, '', m.user_id)}
              <div>
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <strong>${escapeHtml(username)}</strong>
                  ${m.custom_role ? `<span class="custom-role-badge">${escapeHtml(m.custom_role)}</span>` : ''}
                  ${activeNow ? `<span class="presence-status-pill online" style="padding:2px 7px;font-size:10px;"><span class="presence-inline-dot"></span>Active</span>` : ''}
                </div>
                <span style="display:block;font-size:11.5px;color:var(--text-muted);">
                  ${m.profile?.rizz ? escapeHtml(m.profile.rizz.slice(0, 60)) : 'Tap to view Rizz card'}
                </span>
              </div>
            </div>
            <div class="member-actions">
              ${
                m.user_id !== currentUser.id
                  ? `<button type="button" class="post-action" data-throw-alu="${escapeHtml(m.user_id)}" data-alu-box="${escapeHtml(activeBoxId)}" data-alu-name="${escapeHtml(username)}" title="Throw a hot Alu (Poke)">🥔 Throw Alu</button>`
                  : ''
              }
              <span class="role-pill">${isTargetAdmin ? '👑 ADMIN' : 'MEMBER'}</span>
              ${
                canOpenRoleMenu
                  ? `<button type="button" class="member-dots-btn" data-open-member-manage="${escapeHtml(m.user_id)}" title="Manage ${escapeHtml(username)} role &amp; options" aria-label="Member options">⋮</button>`
                  : ''
              }
            </div>
          </div>
        `;
      })
      .join('');
  }

  // =========================================================================
  // #16 FLOATING BLURRED PROFILE CARD (RIZZ + LIVE MUTUAL CHEFS & BOXES + INVITE)
  // =========================================================================
  async function openUserProfileCard(targetUserId) {
    if (!targetUserId) return;
    const dialog = document.getElementById('profile-card-dialog');
    if (!dialog) return;

    profileModalTargetUserId = targetUserId;
    const client = ensureSupabaseReady();

    // Fetch fresh profile + live Box memberships so Mutual Chefs & Boxes are never stale!
    const [profileRes, freshMembersRes, freshBoxesRes, allProfsRes] = await Promise.all([
      client
        .from('v2_profiles')
        .select('id, username, avatar_url, rizz, read_receipts_enabled, last_seen_at, created_at')
        .eq('id', targetUserId)
        .maybeSingle(),
      client.from('v2_box_members').select('box_id, user_id, role, custom_role, joined_at'),
      client.from('v2_boxes').select('id, name, description, accent_emoji, environment, require_admin_approval, show_join_leave_msgs, created_by, created_at'),
      client.from('v2_profiles').select('id, username, avatar_url, rizz, read_receipts_enabled, last_seen_at, created_at')
    ]);

    const profile = profileRes.data;
    if (profileRes.error || !profile) {
      showToast('Could not load chef profile.');
      return;
    }

    if (allProfsRes.data) {
      allProfsRes.data.forEach((p) => allProfilesById.set(p.id, p));
    }
    allProfilesById.set(profile.id, profile);

    if (freshBoxesRes.data) {
      allBoxesById = new Map();
      freshBoxesRes.data.forEach((b) => allBoxesById.set(b.id, b));
    }

    if (freshMembersRes.data) {
      allBoxMembers = freshMembersRes.data.map((m) => ({
        box_id: m.box_id,
        user_id: m.user_id,
        role: m.role,
        custom_role: m.custom_role || null,
        joined_at: m.joined_at,
        profile: allProfilesById.get(m.user_id) || null
      }));
      myBoxIds = new Set();
      myRoleByBoxId = new Map();
      allBoxMembers.forEach((m) => {
        if (m.user_id === currentUser.id) {
          myBoxIds.add(m.box_id);
          myRoleByBoxId.set(m.box_id, m.role);
        }
      });
      friendUserIds = new Set();
      allBoxMembers.forEach((m) => {
        if (myBoxIds.has(m.box_id) && m.user_id !== currentUser.id) {
          friendUserIds.add(m.user_id);
        }
      });
    }

    if (profile.id !== currentUser.id) {
      recordRecentChefId(profile.id);
    }

    renderAvatarElement(document.getElementById('profile-modal-avatar'), profile.username, profile.avatar_url);
    document.getElementById('profile-modal-name').textContent = profile.username;

    const joinedDate = new Date(profile.created_at);
    document.getElementById('profile-modal-joined').textContent = !Number.isNaN(joinedDate.getTime())
      ? `Chef since ${joinedDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`
      : 'Alur Baksho Chef';

    const onlineNow = isUserActive(profile.id);
    const modalDot = document.getElementById('profile-modal-presence-dot');
    const modalPill = document.getElementById('profile-modal-presence-pill');
    const modalPresenceText = document.getElementById('profile-modal-presence-text');
    modalDot?.classList.toggle('is-online', onlineNow);
    modalPill?.classList.toggle('online', onlineNow);
    if (modalPresenceText) {
      modalPresenceText.textContent = onlineNow
        ? 'Active now'
        : profile.last_seen_at
        ? `Active ${calculateTimeDifference(profile.last_seen_at)}`
        : 'Offline';
    }

    document.getElementById('profile-modal-rizz').textContent =
      profile.rizz && profile.rizz.trim()
        ? profile.rizz
        : 'Still cooking up their rizz...';

    const mutualWrap = document.getElementById('profile-modal-mutual-wrap');
    const mutualLabel = document.getElementById('profile-modal-mutual-label');
    const mutualList = document.getElementById('profile-modal-mutual-list');
    const inviteRow = document.getElementById('profile-modal-invite-row');
    const pokeRow = document.getElementById('profile-modal-poke-row');
    const pokeBtn = document.getElementById('profile-throw-alu-btn');
    const selfRow = document.getElementById('profile-modal-self-row');
    const inviteSelect = document.getElementById('profile-invite-box-select');
    const inviteBtn = document.getElementById('profile-invite-send-btn');

    if (targetUserId === currentUser.id) {
      mutualWrap.hidden = true;
      inviteRow.hidden = true;
      if (pokeRow) pokeRow.hidden = true;
      selfRow.hidden = false;
    } else {
      selfRow.hidden = true;
      mutualWrap.hidden = false;
      const isBoxMate = friendUserIds.has(targetUserId);
      if (pokeRow) {
        pokeRow.hidden = !isBoxMate;
        if (pokeBtn) {
          pokeBtn.textContent = `🥔 Throw Hot Alu at ${profile.username}!`;
        }
      }

      // Compute Mutual Chefs (Box-mates in common) + Mutual Boxes
      const targetBoxIds = new Set(
        allBoxMembers.filter((m) => m.user_id === targetUserId).map((m) => m.box_id)
      );
      const targetFriendProfiles = new Map();
      allBoxMembers.forEach((m) => {
        if (targetBoxIds.has(m.box_id) && m.user_id !== targetUserId && m.user_id !== currentUser.id) {
          if (friendUserIds.has(m.user_id) && m.profile) {
            targetFriendProfiles.set(m.user_id, m.profile);
          }
        }
      });

      const sharedBoxes = Array.from(myBoxIds)
        .filter((bId) => targetBoxIds.has(bId))
        .map((bId) => allBoxesById.get(bId))
        .filter(Boolean);

      const mutualBoxEntries = sharedBoxes.map((b) => ({
        kind: 'box',
        id: b.id,
        icon: b.accent_emoji || '🥔',
        label: b.name
      }));
      const mutualChefEntries = Array.from(targetFriendProfiles.values()).map((p) => ({
        kind: 'chef',
        id: p.id,
        icon: '👨‍🍳',
        label: p.username
      }));

      // Show shared Boxes & mutual Chefs together
      const combinedMutuals = [...mutualBoxEntries, ...mutualChefEntries];
      mutualLabel.textContent = `MUTUAL CHEFS & BOXES (${combinedMutuals.length})`;

      if (combinedMutuals.length === 0) {
        mutualList.innerHTML = `<span style="font-size:12px;color:var(--text-faint);">No mutual chefs or boxes yet — invite them below!</span>`;
      } else {
        const shown = combinedMutuals.slice(0, 4);
        const hiddenCount = combinedMutuals.length - 4;
        mutualList.innerHTML =
          shown
            .map((item) => {
              const actionAttr =
                item.kind === 'box'
                  ? `data-open-box="${escapeHtml(item.id)}" title="Open ${escapeHtml(item.label)}"`
                  : `data-user-card="${escapeHtml(item.id)}" title="View ${escapeHtml(item.label)}"`;
              return `<button type="button" class="mutual-pill clickable-user" style="cursor:pointer;" ${actionAttr}><span>${escapeHtml(item.icon)}</span><span>${escapeHtml(item.label)}</span></button>`;
            })
            .join('') +
          (hiddenCount > 0
            ? `<span class="mutual-pill mutual-more-pill">+${hiddenCount} more mutual</span>`
            : '');
      }

      // Populate Boxes where currentUser is a member and targetUser is NOT yet a member
      const invitableBoxes = Array.from(myBoxIds)
        .filter((bId) => !targetBoxIds.has(bId))
        .map((bId) => allBoxesById.get(bId))
        .filter(Boolean);

      if (invitableBoxes.length === 0) {
        inviteRow.hidden = false;
        inviteSelect.innerHTML = myBoxIds.size === 0
          ? `<option value="">Create a Box first to invite chefs</option>`
          : `<option value="">Already in all your Boxes!</option>`;
        inviteBtn.disabled = true;
      } else {
        inviteRow.hidden = false;
        inviteBtn.disabled = false;
        inviteSelect.innerHTML = invitableBoxes
          .map((b) => `<option value="${escapeHtml(b.id)}">${escapeHtml(b.accent_emoji || '🥔')} ${escapeHtml(b.name)}</option>`)
          .join('');
      }
    }

    if (!dialog.open) dialog.showModal();
  }

  // =========================================================================
  // INVITE USER TO BOX & RESPOND TO INVITES (WITH OPTIONAL ADMIN APPROVAL)
  // =========================================================================
  async function sendBoxInvite(targetUserId, targetUsername, boxId) {
    if (!targetUserId || !boxId) {
      showToast('Select a Box first.');
      return;
    }
    if (targetUserId === currentUser.id) return;

    const alreadyMember = allBoxMembers.some((m) => m.box_id === boxId && m.user_id === targetUserId);
    if (alreadyMember) {
      showToast(`${targetUsername} is already a member of this Box.`);
      return;
    }

    const client = ensureSupabaseReady();
    const box = allBoxesById.get(boxId);

    const { data: inviteRow, error } = await client
      .from('v2_box_invites')
      .upsert(
        {
          box_id: boxId,
          inviter_id: currentUser.id,
          invitee_id: targetUserId,
          status: 'pending',
          awaiting_admin_approval: false
        },
        { onConflict: 'box_id,invitee_id' }
      )
      .select('id')
      .single();

    if (error) {
      showToast(error.message || 'Could not send Box invite.');
      return;
    }

    await client.from('v2_notifications').insert({
      recipient_id: targetUserId,
      actor_id: currentUser.id,
      type: 'box_invite',
      box_id: boxId,
      invite_id: inviteRow.id,
      summary: `${currentUser.username} invited you to join "${box?.name || 'a Baksho'}"`
    });

    showToast(`Invited ${targetUsername} to ${box?.name || 'Box'}!`);
  }

  async function respondToInvite(inviteId, boxId, inviterId, accept) {
    const client = ensureSupabaseReady();

    if (accept) {
      const box = allBoxesById.get(boxId);
      const boxAdminRow = allBoxMembers.find((m) => m.box_id === boxId && m.role === 'admin');
      const isInviterAdmin = boxAdminRow && boxAdminRow.user_id === inviterId;

      if (box?.require_admin_approval && !isInviterAdmin) {
        const { error: reqErr } = await client
          .from('v2_box_invites')
          .update({ awaiting_admin_approval: true })
          .eq('id', inviteId);

        if (reqErr) {
          showToast(reqErr.message || 'Could not submit join request.');
          return;
        }

        await client
          .from('v2_notifications')
          .update({ is_read: true })
          .eq('invite_id', inviteId)
          .eq('recipient_id', currentUser.id);

        if (boxAdminRow && boxAdminRow.user_id !== currentUser.id) {
          await client.from('v2_notifications').insert({
            recipient_id: boxAdminRow.user_id,
            actor_id: currentUser.id,
            type: 'box_admin',
            box_id: boxId,
            summary: `🛡️ ${currentUser.username} accepted an invite to "${box.name}" and is waiting for your Admin approval.`
          });
        }

        await loadSocialGraphAndNotifications();
        if (activeMainView === 'notifications') renderNotificationsView();
        if (activeMainView === 'boxes') renderBoxesHub();
        showToast('⏳ Join request sent to Box Admin for approval!');
        return;
      }

      const { error: updErr } = await client
        .from('v2_box_invites')
        .update({ status: 'accepted', awaiting_admin_approval: false })
        .eq('id', inviteId);

      if (updErr) {
        showToast(updErr.message || 'Could not accept invitation.');
        return;
      }

      const { error: joinErr } = await client
        .from('v2_box_members')
        .upsert({ box_id: boxId, user_id: currentUser.id, role: 'member' }, { onConflict: 'box_id,user_id' });

      if (joinErr) {
        showToast(joinErr.message || 'Could not join Box.');
        return;
      }

      await client
        .from('v2_notifications')
        .update({ is_read: true })
        .eq('invite_id', inviteId)
        .eq('recipient_id', currentUser.id);

      if (inviterId && inviterId !== currentUser.id) {
        await client.from('v2_notifications').insert({
          recipient_id: inviterId,
          actor_id: currentUser.id,
          type: 'box_accept',
          box_id: boxId,
          summary: `${currentUser.username} joined "${box?.name || 'your Box'}"!`
        });
      }

      await Promise.all([loadSocialGraphAndNotifications(), loadAllPosts()]);
      crispsController?.refresh();
      showToast(`Joined ${box?.name || 'Box'}!`);
      await openSingleBox(boxId, 'stories');
    } else {
      await client.from('v2_box_invites').update({ status: 'declined', awaiting_admin_approval: false }).eq('id', inviteId);
      await client
        .from('v2_notifications')
        .update({ is_read: true })
        .eq('invite_id', inviteId)
        .eq('recipient_id', currentUser.id);

      await loadSocialGraphAndNotifications();
      if (activeMainView === 'notifications') renderNotificationsView();
      if (activeMainView === 'boxes') renderBoxesHub();
      showToast('Invitation declined.');
    }
  }

  // =========================================================================
  // POTATO-THEMED POKE ("🥔 THROW HOT ALU") + NOTIFICATIONS VIEW & 3-DOT MENU
  // =========================================================================
  async function throwHotAlu(targetUserId, targetUsername, preferredBoxId = null) {
    if (!targetUserId || targetUserId === currentUser.id) return;
    if (!friendUserIds.has(targetUserId)) {
      showToast('Share at least one Box together to throw hot Alus at each other!');
      return;
    }

    const cooldownMsg = checkClientShieldCooldown(
      `throw-alu-${targetUserId}`,
      15000,
      `Baksho Shield: Let the last Alu cool down before tossing another at ${targetUsername || 'them'}`
    );
    if (cooldownMsg) {
      showToast(cooldownMsg);
      return;
    }

    const sharedBox =
      (preferredBoxId && myBoxIds.has(preferredBoxId) ? allBoxesById.get(preferredBoxId) : null) ||
      getFirstSharedBoxWith(targetUserId);

    const resolvedName =
      targetUsername || allProfilesById.get(targetUserId)?.username || 'your box-mate';

    const client = ensureSupabaseReady();
    const { error } = await client.from('v2_notifications').insert({
      recipient_id: targetUserId,
      actor_id: currentUser.id,
      type: 'reaction',
      subtype: 'alu_poke',
      box_id: sharedBox?.id || null,
      summary: sharedBox
        ? `🥔🔥 ${currentUser.username} threw a sizzling hot Alu at you in "${sharedBox.name}"!`
        : `🥔🔥 ${currentUser.username} threw a sizzling hot Alu at you!`
    });

    if (error) {
      showToast(error.message || 'Could not throw Alu right now.');
      return;
    }

    markClientShieldAction(`throw-alu-${targetUserId}`);
    showToast(`🥔🔥 Threw a hot Alu at ${resolvedName}!`);
  }

  function syncChromeNotifBanner(autoAskOnFirstVisit = false) {
    const banner = document.getElementById('chrome-notif-perm-banner');
    if (!banner) return;
    if (!('Notification' in window)) {
      banner.hidden = true;
      return;
    }

    if (Notification.permission === 'granted' || Notification.permission === 'denied') {
      banner.hidden = true;
      return;
    }

    banner.hidden = false;
    if (autoAskOnFirstVisit) {
      let askedBefore = false;
      try {
        askedBefore = localStorage.getItem('ab_v2_chrome_notif_asked') === '1';
      } catch (_) {}
      if (!askedBefore) {
        try {
          localStorage.setItem('ab_v2_chrome_notif_asked', '1');
        } catch (_) {}
        Notification.requestPermission()
          .then((perm) => {
            banner.hidden = perm === 'granted' || perm === 'denied';
            if (perm === 'granted') {
              showToast('🔔 Chrome alerts enabled for Alur Baksho!');
            }
          })
          .catch(() => {});
      }
    }
  }

  document.getElementById('enable-chrome-notif-btn')?.addEventListener('click', async () => {
    if (!('Notification' in window)) return;
    try {
      localStorage.setItem('ab_v2_chrome_notif_asked', '1');
      const perm = await Notification.requestPermission();
      syncChromeNotifBanner(false);
      if (perm === 'granted') {
        showToast('🔔 Browser notifications enabled!');
      } else if (perm === 'denied') {
        showToast('Notifications blocked in browser settings.');
      }
    } catch (_) {}
  });

  function renderNotificationsView() {
    syncChromeNotifBanner(false);
    const listEl = document.getElementById('notifications-list');
    if (!listEl) return;

    if (!notifications.length) {
      listEl.innerHTML = `
        <div class="empty-state">
          <div style="font-size:30px;">🔔</div>
          <h3>All caught up</h3>
          <p>Reactions, replies, hot Alu tosses, and Box invitations will appear right here.</p>
        </div>
      `;
      return;
    }

    const pendingInviteById = new Map(pendingInvites.map((i) => [i.id, i]));

    listEl.innerHTML = notifications
      .map((n) => {
        const pendingObj = n.invite_id ? pendingInviteById.get(n.invite_id) : null;
        const isPendingBoxInvite = n.type === 'box_invite' && Boolean(pendingObj);
        const iconMap = {
          reaction: '🔥',
          comment: '💬',
          reply: '↩️',
          box_invite: '📦',
          box_accept: '🎉',
          box_admin: '👑'
        };
        const subtypeIconMap = {
          alu_poke: '🥔',
          crisp_react: '✨',
          chat_bump: '🚀'
        };
        const icon = (n.subtype && subtypeIconMap[n.subtype]) || iconMap[n.type] || '🥔';
        const isMenuOpen = openNotifMenuId === n.id;
        const actorName = n.actor_id ? allProfilesById.get(n.actor_id)?.username || 'Chef' : 'Chef';

        return `
          <div class="notif-card ${n.is_read ? '' : 'unread'}" data-notif-id="${escapeHtml(n.id)}">
            <div class="notif-main">
              <span class="box-emoji-badge" style="width:38px;height:38px;font-size:18px;">${icon}</span>
              <div class="notif-text">
                <p>${escapeHtml(n.summary)}</p>
                <span>${escapeHtml(calculateTimeDifference(n.created_at))}</span>
              </div>
            </div>
            <div class="notif-actions">
              ${
                isPendingBoxInvite && pendingObj?.awaiting_admin_approval
                  ? `<span class="env-genre-pill">⏳ Waiting for Admin</span>`
                  : isPendingBoxInvite
                  ? `<button type="button" class="button button-dark" style="min-height:34px;padding:0 12px;" data-accept-invite="${escapeHtml(n.invite_id)}" data-invite-box="${escapeHtml(n.box_id || '')}" data-inviter="${escapeHtml(n.actor_id || '')}">Accept</button>
                     <button type="button" class="button button-outline" style="min-height:34px;padding:0 12px;" data-decline-invite="${escapeHtml(n.invite_id)}">Decline</button>`
                  : n.subtype === 'alu_poke' && n.actor_id && friendUserIds.has(n.actor_id)
                  ? `<button type="button" class="button button-outline" style="min-height:34px;padding:0 12px;" data-throw-alu="${escapeHtml(n.actor_id)}" data-alu-box="${escapeHtml(n.box_id || '')}" data-alu-name="${escapeHtml(actorName)}">🥔 Throw Alu Back</button>`
                  : n.box_id && myBoxIds.has(n.box_id)
                  ? `<button type="button" class="button button-outline" style="min-height:34px;padding:0 12px;" data-open-box="${escapeHtml(n.box_id)}">Open Box</button>`
                  : n.post_id
                  ? `<button type="button" class="button button-outline" style="min-height:34px;padding:0 12px;" data-jump-post="${escapeHtml(n.post_id)}">View Story</button>`
                  : ''
              }
              <div class="notif-more-wrap">
                <button type="button" class="notif-dots-btn ${isMenuOpen ? 'is-open' : ''}" data-notif-menu-btn="${escapeHtml(n.id)}" title="Notification options" aria-label="Notification options">⋯</button>
                <div class="notif-dropdown-menu" data-notif-menu="${escapeHtml(n.id)}" ${isMenuOpen ? '' : 'hidden'}>
                  <button type="button" class="notif-dropdown-item" data-notif-mark-read="${escapeHtml(n.id)}">
                    ✓ ${n.is_read ? 'Marked read' : 'Mark as read'}
                  </button>
                  <button type="button" class="notif-dropdown-item danger" data-notif-delete="${escapeHtml(n.id)}">
                    🗑️ Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function schedulePostReactionRefresh() {
    window.clearTimeout(reactionRefreshTimer);
    if (homeFeedScrollActive) {
      homeFeedNeedsDataRefresh = true;
      return;
    }
    reactionRefreshTimer = window.setTimeout(async () => {
      if (homeFeedScrollActive) {
        homeFeedNeedsDataRefresh = true;
        return;
      }
      try {
        await loadAllPosts();
        if (activeMainView === 'home' && homeFilterMode === 'all') renderHomeFeed();
      } catch (error) {
        console.warn('Could not refresh Home ranking after a reaction change.', error);
      }
    }, 280);
  }

  function setupPostReactionsRealtime() {
    if (!supabaseClient) return;
    reactionChannel = supabaseClient
      .channel('v2-home-post-reactions')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'v2_post_reactions' },
        () => schedulePostReactionRefresh()
      )
      .subscribe();
  }

  function setupNotificationsRealtime() {
    if (!supabaseClient) return;
    notifChannel = supabaseClient
      .channel(`v2-notifs-${currentUser.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'v2_notifications', filter: `recipient_id=eq.${currentUser.id}` },
        async (payload) => {
          const incomingNotif = payload?.new;
          if (incomingNotif?.summary && 'Notification' in window && Notification.permission === 'granted') {
            try {
              const nativeNotif = new Notification('Alur Baksho 🥔', {
                body: incomingNotif.summary,
                tag: `ab-notif-${incomingNotif.id || Date.now()}`
              });
              nativeNotif.onclick = () => {
                window.focus();
                switchMainView('notifications');
              };
            } catch (_) {}
          }
          await loadSocialGraphAndNotifications();
          if (activeMainView === 'notifications') renderNotificationsView();
          if (activeMainView === 'boxes') renderBoxesHub();
          if (activeMainView === 'single-box' && activeBoxSubtab === 'members') {
            renderSingleBoxMembers();
          }
        }
      )
      .subscribe();
  }

  // =========================================================================
  // COMPOSER & IMAGE PREVIEW BINDINGS (HOME + BOX + FOCUS POINT + PHOTO SHIELD)
  // =========================================================================
  function bindMediaInput(
    fileInputId,
    previewBoxId,
    previewImgId,
    removeBtnId,
    focusBtnId,
    protectCheckId,
    statusId,
    getUrlRef,
    setUrlRef,
    getDraftFile,
    setDraftFile,
    setFocusState
  ) {
    const fileInput = document.getElementById(fileInputId);
    const previewBox = document.getElementById(previewBoxId);
    const previewImg = document.getElementById(previewImgId);
    const removeBtn = document.getElementById(removeBtnId);
    const focusBtn = document.getElementById(focusBtnId);
    const protectCheck = document.getElementById(protectCheckId);
    const statusEl = document.getElementById(statusId);

    function applyPreviewFile(file, focusObj = { x: 50, y: 50, zoom: 1 }) {
      const prev = getUrlRef();
      if (prev) URL.revokeObjectURL(prev);
      const nextUrl = URL.createObjectURL(file);
      setUrlRef(nextUrl);
      setDraftFile(file);
      setFocusState(focusObj || { x: 50, y: 50, zoom: 1 });
      if (previewImg) {
        previewImg.src = nextUrl;
        previewImg.style.objectPosition = `${focusObj?.x ?? 50}% ${focusObj?.y ?? 50}%`;
      }
      if (previewBox) previewBox.hidden = false;
      if (statusEl) statusEl.textContent = file.name;
    }

    function clear() {
      const prev = getUrlRef();
      if (prev) URL.revokeObjectURL(prev);
      setUrlRef(null);
      setDraftFile(null);
      setFocusState({ x: 50, y: 50, zoom: 1 });
      if (fileInput) fileInput.value = '';
      if (protectCheck) protectCheck.checked = false;
      if (previewBox) previewBox.hidden = true;
      if (previewImg) {
        previewImg.removeAttribute('src');
        previewImg.style.objectPosition = '50% 50%';
      }
      if (statusEl) statusEl.textContent = '';
    }

    fileInput?.addEventListener('change', async () => {
      const rawFile = fileInput.files?.[0];
      if (!rawFile) {
        clear();
        return;
      }
      try {
        validateImageFile(rawFile);
        if (typeof window.openImageFocusEditor === 'function') {
          const result = await window.openImageFocusEditor(rawFile, { mode: 'post', forceOpen: false });
          applyPreviewFile(result.file || rawFile, result.focus);
        } else {
          applyPreviewFile(rawFile, { x: 50, y: 50, zoom: 1 });
        }
      } catch (err) {
        clear();
        showToast(err.message);
      }
    });

    focusBtn?.addEventListener('click', async () => {
      const currentFile = getDraftFile() || fileInput?.files?.[0];
      if (!currentFile || typeof window.openImageFocusEditor !== 'function') return;
      try {
        const result = await window.openImageFocusEditor(currentFile, { mode: 'post', forceOpen: true });
        applyPreviewFile(result.file || currentFile, result.focus);
      } catch (err) {
        showToast(err.message);
      }
    });

    removeBtn?.addEventListener('click', clear);
    return clear;
  }

  const clearHomeMedia = bindMediaInput(
    'post-image-file',
    'composer-media-preview',
    'composer-preview-img',
    'composer-preview-remove',
    'composer-preview-focus',
    'post-protect-media',
    'composer-file-status',
    () => homePreviewObjectUrl,
    (v) => { homePreviewObjectUrl = v; },
    () => homeDraftFile,
    (f) => { homeDraftFile = f; },
    (fc) => { homeImageFocus = fc; }
  );

  const clearBoxMedia = bindMediaInput(
    'box-post-image-file',
    'box-media-preview',
    'box-preview-img',
    'box-preview-remove',
    'box-preview-focus',
    'box-post-protect-media',
    'box-file-status',
    () => boxPreviewObjectUrl,
    (v) => { boxPreviewObjectUrl = v; },
    () => boxDraftFile,
    (f) => { boxDraftFile = f; },
    (fc) => { boxImageFocus = fc; }
  );

  // Character counter on Home composer (4000 Security Gate limit)
  const postContentInput = document.getElementById('post-content');
  const charCounter = document.getElementById('char-counter');
  postContentInput?.addEventListener('input', () => {
    if (charCounter) charCounter.textContent = `${postContentInput.value.length} / 4000`;
  });

  // Preset emoji buttons
  document.addEventListener('click', (event) => {
    const presetBtn = event.target.closest('[data-emoji-target]');
    if (presetBtn) {
      const input = document.getElementById(presetBtn.dataset.emojiTarget);
      const em = presetBtn.dataset.emoji;
      if (input && em && !input.value.includes(em)) {
        input.value = `${input.value.trim()} ${em}`.trim();
      }
    }

    const boxPreset = event.target.closest('[data-box-icon-preset]');
    if (boxPreset) {
      const boxEmojiInput = document.getElementById('box-emoji-input');
      if (boxEmojiInput) boxEmojiInput.value = boxPreset.dataset.boxIconPreset;
    }
  });

  // Submit Global Home Potato (#7 & #2)
  document.getElementById('create-post-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('composer-error');
    const submitBtn = document.getElementById('post-submit-btn');
    const submitText = submitBtn?.querySelector('span');
    errEl.hidden = true;

    const content = postContentInput.value.trim();
    const customEmojis = parseCustomEmojis(document.getElementById('post-custom-emojis').value);
    const file = homeDraftFile || document.getElementById('post-image-file')?.files?.[0] || null;
    const protectMedia = Boolean(document.getElementById('post-protect-media')?.checked && file);

    if (!content) {
      errEl.textContent = 'Cook a few words before serving your potato!';
      errEl.hidden = false;
      return;
    }

    const secErr =
      typeof window.validateTextSecurityGate === 'function'
        ? window.validateTextSecurityGate(content, 4000, 'Post')
        : null;
    if (secErr) {
      errEl.textContent = secErr;
      errEl.hidden = false;
      return;
    }

    const postCooldownErr = checkClientShieldCooldown(
      'cook-post',
      8000,
      'Baksho Shield: Slow down! Wait before cooking another potato'
    );
    if (postCooldownErr) {
      errEl.textContent = postCooldownErr;
      errEl.hidden = false;
      return;
    }

    submitBtn.disabled = true;
    if (submitText) submitText.textContent = file ? 'Uploading...' : 'Cooking...';

    try {
      const client = ensureSupabaseReady();
      let imageUrl = null;
      if (file) {
        imageUrl = await uploadImageToBaksho(file, currentUser.id, 'potato');
      }

      const { error } = await client.from('v2_posts').insert({
        user_id: currentUser.id,
        box_id: null,
        content,
        image_url: imageUrl,
        protect_media: protectMedia,
        image_focus: homeImageFocus || { x: 50, y: 50, zoom: 1 },
        custom_emojis: customEmojis
      });

      if (error) throw new Error(error.message);
      markClientShieldAction('cook-post');
      trackBakshoAnalytics?.('post_cook', 'feed.html', currentUser.id);

      postContentInput.value = '';
      document.getElementById('post-custom-emojis').value = '';
      if (charCounter) charCounter.textContent = '0 / 4000';
      clearHomeMedia();
      if (compactCookEnabled) {
        setHomeComposerExpanded(false, false);
      }

      await loadAllPosts();
      renderHomeFeed();
      showToast('Fresh potato cooked on Global Home!');
    } catch (err) {
      errEl.textContent = err.message || 'Could not cook potato.';
      errEl.hidden = false;
    } finally {
      submitBtn.disabled = false;
      if (submitText) submitText.textContent = 'Cook your potato';
    }
  });

  // Submit Box-Only Potato (#13)
  document.getElementById('box-post-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!activeBoxId) return;

    const contentEl = document.getElementById('box-post-content');
    const customEl = document.getElementById('box-post-custom-emojis');
    const errEl = document.getElementById('box-composer-error');
    const submitBtn = document.getElementById('box-post-submit-btn');
    errEl.hidden = true;

    const content = contentEl.value.trim();
    const customEmojis = parseCustomEmojis(customEl.value);
    const file = boxDraftFile || document.getElementById('box-post-image-file')?.files?.[0] || null;
    const protectMedia = Boolean(document.getElementById('box-post-protect-media')?.checked && file);

    if (!content) {
      errEl.textContent = 'Write something for your Box crew first.';
      errEl.hidden = false;
      return;
    }

    const secErr =
      typeof window.validateTextSecurityGate === 'function'
        ? window.validateTextSecurityGate(content, 4000, 'Box story')
        : null;
    if (secErr) {
      errEl.textContent = secErr;
      errEl.hidden = false;
      return;
    }

    const boxPostCooldownErr = checkClientShieldCooldown(
      'cook-post',
      8000,
      'Baksho Shield: Slow down! Wait before cooking another potato'
    );
    if (boxPostCooldownErr) {
      errEl.textContent = boxPostCooldownErr;
      errEl.hidden = false;
      return;
    }

    submitBtn.disabled = true;
    try {
      const client = ensureSupabaseReady();
      let imageUrl = null;
      if (file) {
        imageUrl = await uploadImageToBaksho(file, currentUser.id, 'box-potato');
      }

      const { error } = await client.from('v2_posts').insert({
        user_id: currentUser.id,
        box_id: activeBoxId,
        content,
        image_url: imageUrl,
        protect_media: protectMedia,
        image_focus: boxImageFocus || { x: 50, y: 50, zoom: 1 },
        custom_emojis: customEmojis
      });

      if (error) throw new Error(error.message);
      markClientShieldAction('cook-post');
      trackBakshoAnalytics?.('post_cook', 'feed.html', currentUser.id);

      contentEl.value = '';
      customEl.value = '';
      clearBoxMedia();
      setBoxComposerExpanded(false, false);

      await loadAllPosts();
      renderSingleBoxStories();
      showToast('Cooked inside this Box!');
    } catch (err) {
      errEl.textContent = err.message || 'Could not post to Box.';
      errEl.hidden = false;
    } finally {
      submitBtn.disabled = false;
    }
  });

  // Send Realtime Box Chat Message + Multiline Ctrl+Enter + Long-Press Edit/Delete/Bump + Unread Jump (#16)
  function autoResizeChatInput() {
    if (!boxChatInputEl) return;
    boxChatInputEl.style.height = 'auto';
    boxChatInputEl.style.height = `${Math.min(112, Math.max(40, boxChatInputEl.scrollHeight))}px`;
  }

  async function sendBoxChatMessageContent(rawText, options = {}) {
    if (!activeBoxId) return false;
    const { bumpedFromId = null } = options;
    const text = String(rawText || '').trim();
    if (!text) return false;

    const secErr =
      typeof window.validateTextSecurityGate === 'function'
        ? window.validateTextSecurityGate(text, 2000, 'Chat message')
        : null;
    if (secErr) {
      showToast(secErr);
      return false;
    }

    const now = Date.now();
    recentChatSendTimes = recentChatSendTimes.filter((ts) => now - ts < 8000);
    if (recentChatSendTimes.length >= 6) {
      showToast('Baksho Shield: Chat flood protection — slow down a bit!');
      return false;
    }

    const client = ensureSupabaseReady();
    const { data, error } = await client
      .from('v2_box_messages')
      .insert({
        box_id: activeBoxId,
        user_id: currentUser.id,
        content: text,
        msg_type: 'user',
        bumped_from_id: bumpedFromId
      })
      .select('id, box_id, user_id, content, msg_type, edited_at, bumped_from_id, created_at')
      .single();

    if (error) {
      showToast(error.message || 'Could not send chat message.');
      return false;
    }

    recentChatSendTimes.push(Date.now());
    chatBelowFoldUnread = 0;
    trackBakshoAnalytics?.('box_chat', 'feed.html', currentUser.id);

    if (data && !boxChatMessages.some((m) => m.id === data.id)) {
      boxChatMessages.push({
        ...data,
        profile: {
          id: currentUser.id,
          username: currentUser.username,
          avatar_url: currentUser.userImageUrl
        }
      });
      renderChatMessages({ preserveScroll: false });
    }
    await markActiveBoxChatSeen();
    return true;
  }

  boxChatInputEl?.addEventListener('input', autoResizeChatInput);

  boxChatInputEl?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      const start =
        typeof boxChatInputEl.selectionStart === 'number'
          ? boxChatInputEl.selectionStart
          : boxChatInputEl.value.length;
      const end =
        typeof boxChatInputEl.selectionEnd === 'number'
          ? boxChatInputEl.selectionEnd
          : boxChatInputEl.value.length;
      boxChatInputEl.value = `${boxChatInputEl.value.slice(0, start)}\n${boxChatInputEl.value.slice(end)}`;
      boxChatInputEl.selectionStart = boxChatInputEl.selectionEnd = start + 1;
      autoResizeChatInput();
      boxChatInputEl.scrollTop = boxChatInputEl.scrollHeight;
    } else if (e.key === 'Enter' && e.shiftKey) {
      requestAnimationFrame(autoResizeChatInput);
    } else if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      document.getElementById('box-chat-form')?.requestSubmit();
    } else if (e.key === 'Escape' && editingChatMsgId) {
      e.preventDefault();
      cancelChatEditMode();
      boxChatInputEl.value = '';
      autoResizeChatInput();
    }
  });

  document.getElementById('chat-cancel-edit-btn')?.addEventListener('click', () => {
    cancelChatEditMode();
    if (boxChatInputEl) {
      boxChatInputEl.value = '';
      autoResizeChatInput();
    }
  });

  document.getElementById('box-chat-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!activeBoxId || !boxChatInputEl) return;
    const text = boxChatInputEl.value.trim();
    if (!text) return;

    if (editingChatMsgId) {
      const targetMsgId = editingChatMsgId;
      const editedIso = new Date().toISOString();
      const client = ensureSupabaseReady();
      const { data, error } = await client
        .from('v2_box_messages')
        .update({ content: text, edited_at: editedIso })
        .eq('id', targetMsgId)
        .eq('user_id', currentUser.id)
        .select('id, content, edited_at')
        .maybeSingle();

      if (error) {
        showToast(error.message || 'Could not edit message.');
        return;
      }

      const idx = boxChatMessages.findIndex((m) => m.id === targetMsgId);
      if (idx !== -1) {
        boxChatMessages[idx] = {
          ...boxChatMessages[idx],
          content: data?.content || text,
          edited_at: data?.edited_at || editedIso
        };
      }
      cancelChatEditMode();
      boxChatInputEl.value = '';
      autoResizeChatInput();
      renderChatMessages({ preserveScroll: true });
      showToast('Message updated.');
      return;
    }

    boxChatInputEl.value = '';
    autoResizeChatInput();
    const ok = await sendBoxChatMessageContent(text);
    if (!ok) {
      boxChatInputEl.value = text;
      autoResizeChatInput();
    }
  });

  const chatMessagesScrollEl = document.getElementById('box-chat-messages');
  chatMessagesScrollEl?.addEventListener('scroll', () => {
    closeChatActionPopover();
    if (
      activeMainView === 'single-box' &&
      activeBoxSubtab === 'chat' &&
      isChatScrolledNearBottom(chatMessagesScrollEl)
    ) {
      if (chatBelowFoldUnread > 0 || (unseenChatCountByBox.get(activeBoxId) || 0) > 0) {
        markActiveBoxChatSeen();
      } else {
        syncChatJumpBottomButton();
      }
    } else {
      syncChatJumpBottomButton();
    }
  });

  chatJumpBottomBtn?.addEventListener('click', () => {
    if (!chatMessagesScrollEl) return;
    chatMessagesScrollEl.scrollTo({ top: chatMessagesScrollEl.scrollHeight, behavior: 'smooth' });
    markActiveBoxChatSeen();
  });

  function openChatActionPopoverForBubble(bubbleEl) {
    if (!bubbleEl || !chatActionPopover) return;
    const msgId = bubbleEl.dataset.chatMsgId;
    const targetMsg = boxChatMessages.find((m) => m.id === msgId);
    const shellEl = bubbleEl.closest('.box-chat-shell');
    if (!targetMsg || targetMsg.msg_type === 'system' || !shellEl) return;

    closeChatActionPopover();
    heldActionMsgId = targetMsg.id;
    bubbleEl.classList.add('is-held');

    const isMine = targetMsg.user_id === currentUser.id;
    if (chatActionBumpBtn) chatActionBumpBtn.hidden = false;
    if (chatActionEditBtn) {
      chatActionEditBtn.hidden = !isMine || isStandaloneMediaMessage(targetMsg.content);
    }
    if (chatActionDeleteBtn) chatActionDeleteBtn.hidden = !isMine;

    chatActionPopover.hidden = false;

    const shellRect = shellEl.getBoundingClientRect();
    const bubbleRect = bubbleEl.getBoundingClientRect();
    const popRect = chatActionPopover.getBoundingClientRect();

    let topPx = bubbleRect.top - shellRect.top - popRect.height - 6;
    if (topPx < 8) {
      topPx = Math.min(
        shellRect.height - popRect.height - 64,
        Math.max(8, bubbleRect.bottom - shellRect.top + 6)
      );
    }

    let leftPx = isMine
      ? bubbleRect.right - shellRect.left - popRect.width
      : bubbleRect.left - shellRect.left;
    leftPx = Math.max(10, Math.min(shellRect.width - popRect.width - 10, leftPx));

    chatActionPopover.style.top = `${Math.round(topPx)}px`;
    chatActionPopover.style.left = `${Math.round(leftPx)}px`;
  }

  let chatHoldTimer = null;
  let chatHoldStartX = 0;
  let chatHoldStartY = 0;
  let chatDidTriggerHold = false;

  chatMessagesScrollEl?.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest('a')) return;
    const bubble = e.target.closest('.chat-bubble[data-chat-msg-id]');
    if (!bubble) return;

    chatDidTriggerHold = false;
    chatHoldStartX = e.clientX;
    chatHoldStartY = e.clientY;
    window.clearTimeout(chatHoldTimer);
    chatHoldTimer = window.setTimeout(() => {
      chatDidTriggerHold = true;
      openChatActionPopoverForBubble(bubble);
    }, 420);
  });

  chatMessagesScrollEl?.addEventListener('pointermove', (e) => {
    if (!chatHoldTimer) return;
    if (Math.hypot(e.clientX - chatHoldStartX, e.clientY - chatHoldStartY) > 12) {
      window.clearTimeout(chatHoldTimer);
      chatHoldTimer = null;
    }
  });

  ['pointerup', 'pointercancel', 'pointerleave'].forEach((evtName) => {
    chatMessagesScrollEl?.addEventListener(evtName, () => {
      window.clearTimeout(chatHoldTimer);
      chatHoldTimer = null;
    });
  });

  chatMessagesScrollEl?.addEventListener(
    'click',
    (e) => {
      if (chatDidTriggerHold) {
        e.preventDefault();
        e.stopPropagation();
        chatDidTriggerHold = false;
      }
    },
    true
  );

  chatMessagesScrollEl?.addEventListener('contextmenu', (e) => {
    const bubble = e.target.closest('.chat-bubble[data-chat-msg-id]');
    if (!bubble) return;
    e.preventDefault();
    openChatActionPopoverForBubble(bubble);
  });

  chatActionBumpBtn?.addEventListener('click', async () => {
    const targetMsg = boxChatMessages.find((m) => m.id === heldActionMsgId);
    closeChatActionPopover();
    if (!targetMsg || !activeBoxId) return;

    const ok = await sendBoxChatMessageContent(targetMsg.content, { bumpedFromId: targetMsg.id });
    if (!ok) return;

    if (targetMsg.user_id !== currentUser.id) {
      const box = allBoxesById.get(activeBoxId);
      await ensureSupabaseReady().from('v2_notifications').insert({
        recipient_id: targetMsg.user_id,
        actor_id: currentUser.id,
        type: 'comment',
        subtype: 'chat_bump',
        box_id: activeBoxId,
        summary: `🚀 ${currentUser.username} bumped your message in "${box?.name || 'Box chat'}"!`
      });
    }
    showToast('🚀 Message bumped to bottom!');
  });

  chatActionEditBtn?.addEventListener('click', () => {
    const targetMsg = boxChatMessages.find((m) => m.id === heldActionMsgId);
    closeChatActionPopover();
    if (!targetMsg || targetMsg.user_id !== currentUser.id || !boxChatInputEl) return;

    editingChatMsgId = targetMsg.id;
    if (chatEditBanner) chatEditBanner.hidden = false;
    if (boxChatSendBtn) boxChatSendBtn.textContent = 'Save';
    boxChatInputEl.value = targetMsg.content;
    autoResizeChatInput();
    boxChatInputEl.focus();
    boxChatInputEl.selectionStart = boxChatInputEl.selectionEnd = boxChatInputEl.value.length;
  });

  chatActionDeleteBtn?.addEventListener('click', async () => {
    const targetMsg = boxChatMessages.find((m) => m.id === heldActionMsgId);
    closeChatActionPopover();
    if (!targetMsg || targetMsg.user_id !== currentUser.id) return;

    const client = ensureSupabaseReady();
    const { error } = await client
      .from('v2_box_messages')
      .delete()
      .eq('id', targetMsg.id)
      .eq('user_id', currentUser.id);

    if (error) {
      showToast(error.message || 'Could not delete message.');
      return;
    }

    boxChatMessages = boxChatMessages.filter((m) => m.id !== targetMsg.id);
    if (editingChatMsgId === targetMsg.id) {
      cancelChatEditMode();
      if (boxChatInputEl) {
        boxChatInputEl.value = '';
        autoResizeChatInput();
      }
    }
    renderChatMessages({ preserveScroll: true });
    showToast('Message deleted.');
  });

  async function fetchTenorMedia(queryText = '') {
    if (!gifResultsGrid || !supabaseConfig?.url) return;

    if (gifSearchAbort) {
      gifSearchAbort.abort();
    }
    const controller = new AbortController();
    gifSearchAbort = controller;

    gifResultsGrid.innerHTML = `<div style="grid-column:1/-1;padding:18px;text-align:center;color:var(--text-faint);font-size:12px;font-weight:700;">Finding ${activeGifTab === 'sticker' ? 'stickers' : 'GIFs'}...</div>`;

    try {
      const endpoint = `${supabaseConfig.url}/functions/v1/tenor-v2?q=${encodeURIComponent(
        queryText.trim()
      )}&type=${encodeURIComponent(activeGifTab)}`;
      const res = await fetch(endpoint, { signal: controller.signal });
      if (!res.ok) throw new Error('Could not reach Tenor service.');
      const payload = await res.json();
      const items = Array.isArray(payload?.results) ? payload.results : [];

      if (!items.length) {
        gifResultsGrid.innerHTML = `<div style="grid-column:1/-1;padding:18px;text-align:center;color:var(--text-faint);font-size:12px;">No ${activeGifTab}s found — try another vibe!</div>`;
        return;
      }

      const stickerCls = activeGifTab === 'sticker' ? 'is-sticker' : '';
      gifResultsGrid.innerHTML = items
        .map(
          (item) => `
            <button type="button" class="gif-item-btn ${stickerCls}" data-send-tenor-url="${escapeHtml(item.url)}" data-send-tenor-kind="${escapeHtml(activeGifTab)}" title="${escapeHtml(item.title || 'Send')}">
              <img src="${escapeHtml(item.url)}" alt="${escapeHtml(item.title || activeGifTab)}" loading="lazy">
            </button>
          `
        )
        .join('');
    } catch (err) {
      if (err?.name === 'AbortError') return;
      gifResultsGrid.innerHTML = `<div style="grid-column:1/-1;padding:18px;text-align:center;color:var(--danger-text);font-size:12px;">Could not load Tenor media right now.</div>`;
    }
  }

  function closeGifPicker() {
    if (chatGifPicker) chatGifPicker.hidden = true;
    toggleGifPickerBtn?.classList.remove('active');
  }

  toggleGifPickerBtn?.addEventListener('click', () => {
    if (!chatGifPicker) return;
    const opening = chatGifPicker.hidden;
    chatGifPicker.hidden = !opening;
    toggleGifPickerBtn.classList.toggle('active', opening);
    if (opening) {
      if (!hasLoadedInitialTenor || !gifResultsGrid?.children.length) {
        hasLoadedInitialTenor = true;
        fetchTenorMedia(gifSearchInput?.value || '');
      }
      if (!window.matchMedia('(max-width: 820px)').matches) {
        setTimeout(() => gifSearchInput?.focus(), 40);
      }
    }
  });

  document.getElementById('close-gif-picker-btn')?.addEventListener('click', closeGifPicker);

  document.querySelectorAll('[data-gif-tab]').forEach((tabBtn) => {
    tabBtn.addEventListener('click', () => {
      activeGifTab = tabBtn.dataset.gifTab === 'sticker' ? 'sticker' : 'gif';
      document.querySelectorAll('[data-gif-tab]').forEach((b) => {
        b.classList.toggle('active', b === tabBtn);
      });
      if (gifSearchInput) {
        gifSearchInput.placeholder =
          activeGifTab === 'sticker'
            ? 'Search Tenor Stickers & vibes...'
            : 'Search Tenor GIFs & vibes...';
      }
      fetchTenorMedia(gifSearchInput?.value || '');
    });
  });

  document.querySelectorAll('[data-gif-vibe]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const vibe = chip.dataset.gifVibe || '';
      if (gifSearchInput) {
        gifSearchInput.value = vibe === 'trending' ? '' : vibe;
      }
      fetchTenorMedia(vibe === 'trending' ? '' : vibe);
    });
  });

  gifSearchInput?.addEventListener('input', () => {
    clearTimeout(gifDebounceTimer);
    gifDebounceTimer = setTimeout(() => {
      fetchTenorMedia(gifSearchInput.value);
    }, 240);
  });

  gifResultsGrid?.addEventListener('click', async (e) => {
    const itemBtn = e.target.closest('[data-send-tenor-url]');
    if (!itemBtn) return;
    const mediaUrl = itemBtn.dataset.sendTenorUrl;
    const kind = itemBtn.dataset.sendTenorKind === 'sticker' ? 'sticker' : 'gif';
    if (!mediaUrl) return;
    closeGifPicker();
    await sendBoxChatMessageContent(`[${kind}](${mediaUrl})`);
  });

  // =========================================================================
  // CREATE BOX, EDIT PROFILE & RIZZ, USERNAME SEARCH, & EDIT POST MODALS
  // =========================================================================
  // Close any dialog via [data-close-dialog] or backdrop click
  document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dlg = document.getElementById(btn.dataset.closeDialog);
      if (dlg?.open) dlg.close();
    });
  });

  document.querySelectorAll('dialog.app-dialog').forEach((dlg) => {
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
  });

  // Create Box Modal (#5 — Max 10 Created Boxes + 20 Searchable Environments + Approval/Join-Leave Toggles)
  const createBoxDialog = document.getElementById('create-box-dialog');
  const boxEnvSearchInput = document.getElementById('box-env-search-input');
  const boxEnvGrid = document.getElementById('box-env-grid');
  const boxEnvValueInput = document.getElementById('box-environment-value');
  const boxSelectedEnvLabel = document.getElementById('box-selected-env-label');
  const boxEnvRolesPreview = document.getElementById('box-env-roles-preview');

  function renderCreateBoxEnvironments(queryText = '') {
    if (!boxEnvGrid) return;
    const selectedKey = boxEnvValueInput?.value || 'regular';
    const q = String(queryText || '').trim().toLowerCase();

    const filtered = BOX_ENVIRONMENTS.filter((env) => {
      if (!q) return true;
      return (
        env.label.toLowerCase().includes(q) ||
        env.key.toLowerCase().includes(q) ||
        env.roles.some((r) => r.toLowerCase().includes(q))
      );
    });

    if (!filtered.length) {
      boxEnvGrid.innerHTML = `<div style="grid-column:1/-1;padding:8px;color:var(--text-faint);font-size:11.5px;text-align:center;">No matching genre — try Versity, BD Office, Family, Gaming, School...</div>`;
    } else {
      boxEnvGrid.innerHTML = filtered
        .map(
          (env) => `
            <button type="button" class="box-env-option ${env.key === selectedKey ? 'active' : ''}" data-select-box-env="${escapeHtml(env.key)}" role="option" aria-selected="${env.key === selectedKey}">
              <b>${escapeHtml(env.emoji)}</b>
              <span>${escapeHtml(env.label)}</span>
            </button>
          `
        )
        .join('');
    }

    const activeEnv = getBoxEnvironment(selectedKey);
    if (boxSelectedEnvLabel) {
      boxSelectedEnvLabel.textContent = `${activeEnv.emoji} ${activeEnv.label}`;
    }
    if (boxEnvRolesPreview) {
      if (!activeEnv.roles.length) {
        boxEnvRolesPreview.innerHTML = `Roles: <strong>Admin</strong> &amp; <strong>Member</strong> (Classic Adda mode)`;
      } else {
        const previewRoles = activeEnv.roles.slice(0, 8).map(escapeHtml).join(', ');
        const extra = activeEnv.roles.length > 8 ? ` +${activeEnv.roles.length - 8} more` : '';
        boxEnvRolesPreview.innerHTML = `Assignable roles: <strong>${previewRoles}${extra}</strong>`;
      }
    }
  }

  boxEnvSearchInput?.addEventListener('input', () => {
    renderCreateBoxEnvironments(boxEnvSearchInput.value);
  });

  boxEnvGrid?.addEventListener('click', (e) => {
    const opt = e.target.closest('[data-select-box-env]');
    if (!opt) return;
    const chosenKey = opt.dataset.selectBoxEnv || 'regular';
    if (boxEnvValueInput) boxEnvValueInput.value = chosenKey;
    const chosenEnv = getBoxEnvironment(chosenKey);
    const emojiField = document.getElementById('box-emoji-input');
    if (emojiField && (!emojiField.value.trim() || BOX_ENVIRONMENTS.some((x) => x.emoji === emojiField.value.trim()))) {
      emojiField.value = chosenEnv.emoji;
    }
    renderCreateBoxEnvironments(boxEnvSearchInput?.value || '');
  });

  function openCreateBoxModal() {
    const createdCount = getMyCreatedBoxesCount();
    const badgeEl = document.getElementById('create-box-limit-badge');
    const errEl = document.getElementById('create-box-error');
    const submitBtn = document.getElementById('create-box-submit-btn');

    if (boxEnvValueInput) boxEnvValueInput.value = 'regular';
    if (boxEnvSearchInput) boxEnvSearchInput.value = '';
    const approvalInput = document.getElementById('box-require-approval-input');
    const joinLeaveInput = document.getElementById('box-join-leave-msgs-input');
    if (approvalInput) approvalInput.checked = false; // OFF by default
    if (joinLeaveInput) joinLeaveInput.checked = true; // ON by default
    renderCreateBoxEnvironments('');

    if (badgeEl) {
      badgeEl.textContent = `NEW CREW BAKSHO · ${createdCount} / ${MAX_BOXES_PER_USER} CREATED`;
    }

    if (createdCount >= MAX_BOXES_PER_USER) {
      if (errEl) {
        errEl.textContent = `Box limit reached: Each chef can create up to ${MAX_BOXES_PER_USER} Boxes maximum (${MAX_BOXES_PER_USER}/${MAX_BOXES_PER_USER}).`;
        errEl.hidden = false;
      }
      if (submitBtn) submitBtn.disabled = true;
    } else {
      if (errEl) errEl.hidden = true;
      if (submitBtn) submitBtn.disabled = false;
    }

    createBoxDialog?.showModal();
  }

  document.getElementById('open-create-box-btn')?.addEventListener('click', openCreateBoxModal);

  document.getElementById('create-box-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('box-name-input').value.trim();
    const accentEmoji = document.getElementById('box-emoji-input').value.trim() || '🥔';
    const description = document.getElementById('box-desc-input').value.trim();
    const environment = boxEnvValueInput?.value || 'regular';
    const requireAdminApproval = Boolean(document.getElementById('box-require-approval-input')?.checked);
    const showJoinLeaveMsgs = document.getElementById('box-join-leave-msgs-input')?.checked !== false;
    const errEl = document.getElementById('create-box-error');
    const submitBtn = document.getElementById('create-box-submit-btn');
    errEl.hidden = true;

    const createdCount = getMyCreatedBoxesCount();
    if (createdCount >= MAX_BOXES_PER_USER) {
      errEl.textContent = `Box limit reached: Each chef can create at most ${MAX_BOXES_PER_USER} Boxes (${MAX_BOXES_PER_USER}/${MAX_BOXES_PER_USER}).`;
      errEl.hidden = false;
      return;
    }

    if (name.length < 2) {
      errEl.textContent = 'Box name must be at least 2 characters.';
      errEl.hidden = false;
      return;
    }

    const secErr =
      typeof window.validateTextSecurityGate === 'function'
        ? window.validateTextSecurityGate(`${name} ${description}`, 360, 'Box details')
        : null;
    if (secErr) {
      errEl.textContent = secErr;
      errEl.hidden = false;
      return;
    }

    const boxCooldownErr = checkClientShieldCooldown(
      'create-box',
      10000,
      'Baksho Shield: Please wait before creating another Box'
    );
    if (boxCooldownErr) {
      errEl.textContent = boxCooldownErr;
      errEl.hidden = false;
      return;
    }

    submitBtn.disabled = true;
    try {
      const client = ensureSupabaseReady();
      const { data: newBox, error: boxErr } = await client
        .from('v2_boxes')
        .insert({
          name,
          description,
          accent_emoji: accentEmoji,
          environment,
          require_admin_approval: requireAdminApproval,
          show_join_leave_msgs: showJoinLeaveMsgs,
          created_by: currentUser.id
        })
        .select('id, name, description, accent_emoji, environment, require_admin_approval, show_join_leave_msgs, created_by, created_at')
        .single();

      if (boxErr) throw new Error(boxErr.message);
      markClientShieldAction('create-box');

      // Creator becomes the single initial Admin (#16)
      const { error: memErr } = await client.from('v2_box_members').insert({
        box_id: newBox.id,
        user_id: currentUser.id,
        role: 'admin'
      });

      if (memErr) throw new Error(memErr.message);

      document.getElementById('create-box-form').reset();
      document.getElementById('box-emoji-input').value = '🥔';
      if (boxEnvValueInput) boxEnvValueInput.value = 'regular';
      createBoxDialog.close();

      await loadSocialGraphAndNotifications();
      showToast(`Created Box "${newBox.name}"!`);
      await openSingleBox(newBox.id, 'stories');
    } catch (err) {
      errEl.textContent = err.message || 'Could not create Box.';
      errEl.hidden = false;
    } finally {
      submitBtn.disabled = false;
    }
  });

  // Edit Profile & Rizz Modal (#6 & #16 + Avatar Focus Editor)
  const editProfileDialog = document.getElementById('edit-profile-dialog');
  const editAvatarInput = document.getElementById('edit-profile-avatar-file');
  const editAvatarPreview = document.getElementById('edit-profile-avatar-preview');
  const editAvatarStatus = document.getElementById('edit-profile-file-status');
  const editAvatarFocusBtn = document.getElementById('edit-profile-focus-btn');

  function openEditProfileModal() {
    const mobileSheet = document.getElementById('mobile-profile-dialog');
    if (mobileSheet?.open) mobileSheet.close();
    const profCard = document.getElementById('profile-card-dialog');
    if (profCard?.open) profCard.close();

    profileDraftFile = null;
    document.getElementById('edit-profile-username').value = currentUser.username || '';
    document.getElementById('edit-profile-rizz').value = currentUser.rizz || '';
    const editReceiptsToggle = document.getElementById('edit-profile-read-receipts');
    if (editReceiptsToggle) editReceiptsToggle.checked = currentUser.readReceiptsEnabled !== false;
    document.getElementById('edit-profile-error').hidden = true;
    if (editAvatarInput) editAvatarInput.value = '';
    if (editAvatarStatus) editAvatarStatus.textContent = 'Keep current photo';
    if (editAvatarPreview) editAvatarPreview.hidden = true;
    if (editAvatarFocusBtn) editAvatarFocusBtn.hidden = true;
    editProfileDialog?.showModal();
  }

  editAvatarInput?.addEventListener('change', async () => {
    const rawFile = editAvatarInput.files?.[0];
    if (!rawFile) return;
    try {
      validateImageFile(rawFile);
      let finalFile = rawFile;
      if (typeof window.openImageFocusEditor === 'function') {
        const res = await window.openImageFocusEditor(rawFile, { mode: 'avatar', forceOpen: false });
        finalFile = res.file || rawFile;
      }
      profileDraftFile = finalFile;
      if (profileEditPreviewUrl) URL.revokeObjectURL(profileEditPreviewUrl);
      profileEditPreviewUrl = URL.createObjectURL(finalFile);
      editAvatarPreview.src = profileEditPreviewUrl;
      editAvatarPreview.hidden = false;
      if (editAvatarFocusBtn) editAvatarFocusBtn.hidden = false;
      editAvatarStatus.textContent = finalFile.name;
    } catch (err) {
      profileDraftFile = null;
      editAvatarInput.value = '';
      showToast(err.message);
    }
  });

  editAvatarFocusBtn?.addEventListener('click', async () => {
    const srcFile = profileDraftFile || editAvatarInput?.files?.[0];
    if (!srcFile || typeof window.openImageFocusEditor !== 'function') return;
    try {
      const res = await window.openImageFocusEditor(srcFile, { mode: 'avatar', forceOpen: true });
      profileDraftFile = res.file || srcFile;
      if (profileEditPreviewUrl) URL.revokeObjectURL(profileEditPreviewUrl);
      profileEditPreviewUrl = URL.createObjectURL(profileDraftFile);
      editAvatarPreview.src = profileEditPreviewUrl;
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById('edit-profile-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('edit-profile-username').value.trim();
    const rizz = document.getElementById('edit-profile-rizz').value.trim().slice(0, 280);
    const readReceiptsEnabled = document.getElementById('edit-profile-read-receipts')?.checked !== false;
    const file = profileDraftFile || editAvatarInput?.files?.[0] || null;
    const errEl = document.getElementById('edit-profile-error');
    const saveBtn = document.getElementById('edit-profile-save-btn');
    errEl.hidden = true;

    if (username.length < 2) {
      errEl.textContent = 'Username must be at least 2 characters.';
      errEl.hidden = false;
      return;
    }

    const secErr =
      typeof window.validateTextSecurityGate === 'function'
        ? window.validateTextSecurityGate(`${username} ${rizz}`, 350, 'Profile')
        : null;
    if (secErr) {
      errEl.textContent = secErr;
      errEl.hidden = false;
      return;
    }

    saveBtn.disabled = true;
    try {
      const client = ensureSupabaseReady();
      let avatarUrl = currentUser.userImageUrl || null;
      if (file) {
        avatarUrl = await uploadImageToBaksho(file, currentUser.id, 'avatar');
      }

      const { error } = await client
        .from('v2_profiles')
        .update({ username, rizz, avatar_url: avatarUrl, read_receipts_enabled: readReceiptsEnabled })
        .eq('id', currentUser.id);

      if (error) throw new Error(error.message);

      currentUser.username = username;
      currentUser.rizz = rizz;
      currentUser.userImageUrl = avatarUrl;
      currentUser.readReceiptsEnabled = readReceiptsEnabled;
      setStoredUser(currentUser);
      populateUserChrome(currentUser);

      editProfileDialog.close();
      await Promise.all([loadSocialGraphAndNotifications(), loadAllPosts()]);
      crispsController?.refresh();
      rerenderActiveFeeds();
      if (activeMainView === 'single-box' && activeBoxSubtab === 'chat') {
        renderChatMessages();
      }
      showToast('Chef profile & privacy settings updated!');
    } catch (err) {
      errEl.textContent = err.message || 'Could not update profile.';
      errEl.hidden = false;
    } finally {
      saveBtn.disabled = false;
    }
  });

  // Username Search Modal & Box Member Inline Search (#16)
  const userSearchDialog = document.getElementById('user-search-dialog');
  const globalSearchInput = document.getElementById('global-user-search-input');
  const globalInviteSelect = document.getElementById('global-invite-box-select');
  const globalSearchResults = document.getElementById('global-user-search-results');

  function openGlobalUserSearchModal() {
    const myBoxes = Array.from(myBoxIds).map((id) => allBoxesById.get(id)).filter(Boolean);
    if (myBoxes.length === 0) {
      globalInviteSelect.innerHTML = `<option value="">(Create a Box first to send invites)</option>`;
    } else {
      globalInviteSelect.innerHTML = myBoxes
        .map((b) => `<option value="${escapeHtml(b.id)}">${escapeHtml(b.accent_emoji || '🥔')} ${escapeHtml(b.name)}</option>`)
        .join('');
    }
    globalSearchInput.value = '';
    runUserSearch('', globalSearchResults, () => globalInviteSelect.value);
    userSearchDialog?.showModal();
    setTimeout(() => globalSearchInput.focus(), 60);
  }

  let searchDebounce = null;

  function renderUserSearchRows(usersList, resultsContainer, targetBoxId) {
    resultsContainer.innerHTML = usersList
      .map((u) => {
        allProfilesById.set(u.id, { ...(allProfilesById.get(u.id) || {}), ...u });
        const inTargetBox = targetBoxId && allBoxMembers.some((m) => m.box_id === targetBoxId && m.user_id === u.id);
        return `
          <div class="member-row">
            <div class="member-info clickable-user" data-user-card="${escapeHtml(u.id)}">
              ${renderAvatarMarkup(u.username, u.avatar_url, 'comment-avatar', u.id)}
              <div>
                <strong>${escapeHtml(u.username)}</strong>
                <span style="display:block;font-size:11px;color:var(--text-muted);">
                  ${u.rizz ? escapeHtml(u.rizz.slice(0, 52)) : 'Tap to view Rizz card'}
                </span>
              </div>
            </div>
            <div class="member-actions">
              ${
                !targetBoxId
                  ? `<button type="button" class="post-action" data-user-card="${escapeHtml(u.id)}">View Card</button>`
                  : inTargetBox
                  ? `<span class="role-pill">IN BOX</span>`
                  : `<button type="button" class="button button-dark" style="min-height:32px;padding:0 11px;font-size:11.5px;" data-direct-invite="${escapeHtml(u.id)}" data-invite-username="${escapeHtml(u.username)}" data-target-box="${escapeHtml(targetBoxId)}">Invite</button>`
              }
            </div>
          </div>
        `;
      })
      .join('');
  }

  async function runUserSearch(queryText, resultsContainer, getBoxIdFn) {
    const client = ensureSupabaseReady();
    const q = String(queryText || '').trim();
    const targetBoxId = getBoxIdFn();

    // When search input is empty, do NOT dump all users — show ONLY previously searched & viewed chefs!
    if (!q) {
      const recentIds = getRecentChefIds();
      if (!recentIds.length) {
        resultsContainer.innerHTML = `<p style="color:var(--text-faint);font-size:12.5px;margin:6px 0;">Type a username above to find chefs — profiles you view or invite will stay here.</p>`;
        return;
      }

      const missingIds = recentIds.filter((id) => !allProfilesById.has(id));
      if (missingIds.length) {
        const { data: fetched } = await client
          .from('v2_profiles')
          .select('id, username, avatar_url, rizz, last_seen_at')
          .in('id', missingIds);
        (fetched || []).forEach((u) => {
          allProfilesById.set(u.id, { ...(allProfilesById.get(u.id) || {}), ...u });
        });
      }

      const orderedRecent = recentIds
        .map((id) => allProfilesById.get(id))
        .filter((u) => u && u.id !== currentUser.id);

      if (!orderedRecent.length) {
        resultsContainer.innerHTML = `<p style="color:var(--text-faint);font-size:12.5px;margin:6px 0;">Type a username above to find chefs — profiles you view or invite will stay here.</p>`;
        return;
      }

      renderUserSearchRows(orderedRecent, resultsContainer, targetBoxId);
      return;
    }

    const { data, error } = await client
      .from('v2_profiles')
      .select('id, username, avatar_url, rizz, last_seen_at')
      .neq('id', currentUser.id)
      .ilike('username', `%${q}%`)
      .order('username', { ascending: true })
      .limit(15);

    if (error) {
      resultsContainer.innerHTML = `<p style="color:var(--danger-text);font-size:12.5px;">${escapeHtml(error.message)}</p>`;
      return;
    }

    if (!data?.length) {
      resultsContainer.innerHTML = `<p style="color:var(--text-faint);font-size:12.5px;margin:6px 0;">No chefs found matching "${escapeHtml(q)}".</p>`;
      return;
    }

    renderUserSearchRows(data, resultsContainer, targetBoxId);
  }

  globalSearchInput?.addEventListener('input', () => {
    clearTimeout(searchDebounce);
    searchDebounce = setTimeout(() => {
      runUserSearch(globalSearchInput.value, globalSearchResults, () => globalInviteSelect.value);
    }, 180);
  });

  globalInviteSelect?.addEventListener('change', () => {
    runUserSearch(globalSearchInput.value, globalSearchResults, () => globalInviteSelect.value);
  });

  const boxMemberSearchInput = document.getElementById('box-member-search-input');
  const boxMemberSearchResults = document.getElementById('box-member-search-results');
  boxMemberSearchInput?.addEventListener('focus', () => {
    if (!boxMemberSearchInput.value.trim() && getRecentChefIds().length > 0) {
      runUserSearch('', boxMemberSearchResults, () => activeBoxId);
    }
  });
  boxMemberSearchInput?.addEventListener('input', () => {
    clearTimeout(searchDebounce);
    searchDebounce = setTimeout(() => {
      if (!boxMemberSearchInput.value.trim()) {
        if (getRecentChefIds().length > 0) {
          runUserSearch('', boxMemberSearchResults, () => activeBoxId);
        } else {
          boxMemberSearchResults.innerHTML = '';
        }
        return;
      }
      runUserSearch(boxMemberSearchInput.value, boxMemberSearchResults, () => activeBoxId);
    }, 180);
  });

  // Edit Post Modal (with Focus Editor & Photo Protection Toggle)
  const editPostDialog = document.getElementById('edit-post-dialog');
  const editPostFileInput = document.getElementById('edit-post-image-file');
  const editPreviewBox = document.getElementById('edit-media-preview');
  const editPreviewImg = document.getElementById('edit-preview-img');
  const editProtectCheck = document.getElementById('edit-post-protect-media');

  function openEditPostModal(postId) {
    const post = allPosts.find((p) => p.id === postId);
    if (!post) return;
    editingPostId = post.id;
    editRemoveCurrentImage = false;
    editDraftFile = null;
    editImageFocus = post.image_focus || { x: 50, y: 50, zoom: 1 };
    document.getElementById('edit-post-content').value = post.content;
    document.getElementById('edit-post-custom-emojis').value = (post.custom_emojis || []).join(' ');
    if (editProtectCheck) editProtectCheck.checked = Boolean(post.protect_media);
    document.getElementById('edit-post-error').hidden = true;
    if (editPostFileInput) editPostFileInput.value = '';
    document.getElementById('edit-file-status').textContent = 'JPG, PNG, WebP or GIF';

    if (post.image_url) {
      editPreviewImg.src = post.image_url;
      editPreviewImg.style.objectPosition = `${editImageFocus.x ?? 50}% ${editImageFocus.y ?? 50}%`;
      editPreviewBox.hidden = false;
    } else {
      editPreviewBox.hidden = true;
    }
    editPostDialog?.showModal();
  }

  editPostFileInput?.addEventListener('change', async () => {
    const rawFile = editPostFileInput.files?.[0];
    if (!rawFile) return;
    try {
      validateImageFile(rawFile);
      let finalFile = rawFile;
      let nextFocus = { x: 50, y: 50, zoom: 1 };
      if (typeof window.openImageFocusEditor === 'function') {
        const res = await window.openImageFocusEditor(rawFile, { mode: 'post', forceOpen: false });
        finalFile = res.file || rawFile;
        nextFocus = res.focus || nextFocus;
      }
      editDraftFile = finalFile;
      editImageFocus = nextFocus;
      if (editPreviewObjectUrl) URL.revokeObjectURL(editPreviewObjectUrl);
      editPreviewObjectUrl = URL.createObjectURL(finalFile);
      editPreviewImg.src = editPreviewObjectUrl;
      editPreviewImg.style.objectPosition = `${nextFocus.x ?? 50}% ${nextFocus.y ?? 50}%`;
      editPreviewBox.hidden = false;
      editRemoveCurrentImage = false;
      document.getElementById('edit-file-status').textContent = finalFile.name;
    } catch (err) {
      editDraftFile = null;
      editPostFileInput.value = '';
      showToast(err.message);
    }
  });

  document.getElementById('edit-preview-focus')?.addEventListener('click', async () => {
    const srcFile = editDraftFile || editPostFileInput?.files?.[0];
    if (!srcFile) {
      showToast('Upload a new photo to re-crop or adjust focus.');
      return;
    }
    if (typeof window.openImageFocusEditor !== 'function') return;
    try {
      const res = await window.openImageFocusEditor(srcFile, { mode: 'post', forceOpen: true });
      editDraftFile = res.file || srcFile;
      editImageFocus = res.focus || { x: 50, y: 50, zoom: 1 };
      if (editPreviewObjectUrl) URL.revokeObjectURL(editPreviewObjectUrl);
      editPreviewObjectUrl = URL.createObjectURL(editDraftFile);
      editPreviewImg.src = editPreviewObjectUrl;
      editPreviewImg.style.objectPosition = `${editImageFocus.x ?? 50}% ${editImageFocus.y ?? 50}%`;
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById('edit-preview-remove')?.addEventListener('click', () => {
    editRemoveCurrentImage = true;
    editDraftFile = null;
    if (editPostFileInput) editPostFileInput.value = '';
    if (editProtectCheck) editProtectCheck.checked = false;
    editPreviewBox.hidden = true;
    document.getElementById('edit-file-status').textContent = 'Photo removed';
  });

  document.getElementById('edit-post-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!editingPostId) return;
    const post = allPosts.find((p) => p.id === editingPostId);
    if (!post) return;

    const content = document.getElementById('edit-post-content').value.trim();
    const customEmojis = parseCustomEmojis(document.getElementById('edit-post-custom-emojis').value);
    const newFile = editDraftFile || editPostFileInput?.files?.[0] || null;
    const errEl = document.getElementById('edit-post-error');
    const saveBtn = document.getElementById('edit-save-btn');
    errEl.hidden = true;

    if (!content) {
      errEl.textContent = 'Story cannot be empty.';
      errEl.hidden = false;
      return;
    }

    const secErr =
      typeof window.validateTextSecurityGate === 'function'
        ? window.validateTextSecurityGate(content, 4000, 'Story')
        : null;
    if (secErr) {
      errEl.textContent = secErr;
      errEl.hidden = false;
      return;
    }

    saveBtn.disabled = true;
    try {
      const client = ensureSupabaseReady();
      let nextImageUrl = editRemoveCurrentImage ? null : post.image_url;
      if (newFile) {
        nextImageUrl = await uploadImageToBaksho(newFile, currentUser.id, 'potato');
      }

      const { error } = await client
        .from('v2_posts')
        .update({
          content,
          image_url: nextImageUrl,
          protect_media: Boolean(editProtectCheck?.checked && nextImageUrl),
          image_focus: nextImageUrl ? editImageFocus || { x: 50, y: 50, zoom: 1 } : { x: 50, y: 50, zoom: 1 },
          custom_emojis: customEmojis
        })
        .eq('id', editingPostId)
        .eq('user_id', currentUser.id);

      if (error) throw new Error(error.message);

      editPostDialog.close();
      await loadAllPosts();
      rerenderActiveFeeds();
      showToast('Potato story updated!');
    } catch (err) {
      errEl.textContent = err.message || 'Could not update story.';
      errEl.hidden = false;
    } finally {
      saveBtn.disabled = false;
    }
  });

  function rerenderActiveFeeds() {
    if (activeMainView === 'home') renderHomeFeed();
    if (activeMainView === 'single-box' && activeBoxSubtab === 'stories') renderSingleBoxStories();
  }

  // =========================================================================
  // GLOBAL EVENT DELEGATION (REACTIONS, COMMENTS, SHARE, SAVE, PROFILE, ADMIN)
  // =========================================================================
  // Sidebar navigation clicks
  document.querySelectorAll('.side-nav-item[data-nav]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const nav = btn.dataset.nav;
      if (nav === 'home') switchMainView('home', { filter: 'all' });
      else if (nav === 'saved') switchMainView('home', { filter: 'saved' });
      else if (nav === 'mine') switchMainView('home', { filter: 'mine' });
      else if (nav === 'boxes') switchMainView('boxes', { hubFilter: 'all' });
      else if (nav === 'settings') switchMainView('settings');
      else if (nav === 'notifications') {
        switchMainView('notifications');
        syncChromeNotifBanner(true);
        // Mark unread non-invite notifications read subtly
        const unreadIds = notifications.filter((n) => !n.is_read && n.type !== 'box_invite').map((n) => n.id);
        if (unreadIds.length && supabaseClient) {
          await supabaseClient.from('v2_notifications').update({ is_read: true }).in('id', unreadIds);
          notifications.forEach((n) => {
            if (unreadIds.includes(n.id)) n.is_read = true;
          });
          updateNotificationBadge();
        }
      }
    });
  });

  // Compact "Let me cook" bar buttons + auto-collapse on outside click / Escape when empty + Settings toggle
  document.getElementById('let-me-cook-prompt-btn')?.addEventListener('click', () => {
    setHomeComposerExpanded(true, true);
  });
  document.getElementById('let-me-cook-btn')?.addEventListener('click', () => {
    setHomeComposerExpanded(true, true);
  });

  document.getElementById('box-let-me-cook-prompt')?.addEventListener('click', () => {
    setBoxComposerExpanded(true, true);
  });
  document.getElementById('box-let-me-cook-btn')?.addEventListener('click', () => {
    setBoxComposerExpanded(true, true);
  });

  function isHomeComposerEmpty() {
    const hasText = Boolean(postContentInput?.value.trim());
    const hasEmojis = Boolean(document.getElementById('post-custom-emojis')?.value.trim());
    const hasFile = Boolean(document.getElementById('post-image-file')?.files?.length);
    return !hasText && !hasEmojis && !hasFile;
  }

  function isBoxComposerEmpty() {
    const hasText = Boolean(document.getElementById('box-post-content')?.value.trim());
    const hasEmojis = Boolean(document.getElementById('box-post-custom-emojis')?.value.trim());
    const hasFile = Boolean(document.getElementById('box-post-image-file')?.files?.length);
    return !hasText && !hasEmojis && !hasFile;
  }

  document.addEventListener('click', (e) => {
    if (
      compactCookEnabled &&
      homeComposerExpanded &&
      activeMainView === 'home' &&
      isHomeComposerEmpty() &&
      !e.target.closest('#home-composer-card, #let-me-cook-bar, #sidebar-cook-btn, #mobile-cook-btn')
    ) {
      setHomeComposerExpanded(false, false);
    }

    if (
      boxComposerExpanded &&
      activeMainView === 'single-box' &&
      activeBoxSubtab === 'stories' &&
      isBoxComposerEmpty() &&
      !e.target.closest('#box-composer-card, #box-let-me-cook-bar, #sidebar-cook-btn, #mobile-cook-btn')
    ) {
      setBoxComposerExpanded(false, false);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (compactCookEnabled && homeComposerExpanded && activeMainView === 'home' && isHomeComposerEmpty()) {
      setHomeComposerExpanded(false, false);
    }
    if (boxComposerExpanded && activeMainView === 'single-box' && isBoxComposerEmpty()) {
      setBoxComposerExpanded(false, false);
    }
  });

  settingsCompactCookToggle?.addEventListener('change', (e) => {
    compactCookEnabled = Boolean(e.target.checked);
    writeFeedPrefCookie('ab_v2_compact_cook', compactCookEnabled ? '1' : '0');
    homeComposerExpanded = !compactCookEnabled;
    syncHomeComposerVisibility();
    showToast(
      compactCookEnabled
        ? 'Compact "Let me cook" bar enabled on Home.'
        : 'Full Cook composer will stay open on Home.'
    );
  });

  // Cook CTA buttons (Desktop & Mobile #7)
  function triggerCookComposer() {
    if (activeMainView === 'single-box') {
      setSingleBoxSubtab('stories');
      setBoxComposerExpanded(true, true);
      const boxTextarea = document.getElementById('box-post-content');
      boxTextarea?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      switchMainView('home', { filter: 'all' });
      setHomeComposerExpanded(true, true);
    }
  }
  document.getElementById('sidebar-cook-btn')?.addEventListener('click', triggerCookComposer);
  document.getElementById('mobile-cook-btn')?.addEventListener('click', triggerCookComposer);

  // Mobile Profile Sheet (#6) & Topbar/Sidebar Profile Buttons
  document.getElementById('mobile-profile-btn')?.addEventListener('click', () => {
    document.getElementById('mobile-profile-dialog')?.showModal();
  });
  document.getElementById('sheet-edit-profile-btn')?.addEventListener('click', openEditProfileModal);
  document.getElementById('sidebar-edit-profile-btn')?.addEventListener('click', openEditProfileModal);
  document.getElementById('rail-edit-profile-btn')?.addEventListener('click', openEditProfileModal);
  document.getElementById('profile-modal-edit-self-btn')?.addEventListener('click', openEditProfileModal);
  document.getElementById('settings-edit-profile-btn')?.addEventListener('click', openEditProfileModal);

  document.getElementById('topbar-more-themes-btn')?.addEventListener('click', () => {
    switchMainView('settings');
  });
  document.getElementById('mobile-more-themes-btn')?.addEventListener('click', () => {
    document.getElementById('mobile-profile-dialog')?.close();
    switchMainView('settings');
  });
  document.getElementById('sheet-settings-btn')?.addEventListener('click', () => {
    document.getElementById('mobile-profile-dialog')?.close();
    switchMainView('settings');
  });

  document.getElementById('sheet-saved-posts-btn')?.addEventListener('click', () => {
    document.getElementById('mobile-profile-dialog')?.close();
    switchMainView('home', { filter: 'saved' });
  });
  document.getElementById('sheet-my-posts-btn')?.addEventListener('click', () => {
    document.getElementById('mobile-profile-dialog')?.close();
    switchMainView('home', { filter: 'mine' });
  });

  document.getElementById('topbar-avatar')?.addEventListener('click', () => openUserProfileCard(currentUser.id));
  document.getElementById('rail-avatar')?.addEventListener('click', () => openUserProfileCard(currentUser.id));
  document.getElementById('open-search-btn')?.addEventListener('click', openGlobalUserSearchModal);
  document.getElementById('boxes-invite-user-btn')?.addEventListener('click', openGlobalUserSearchModal);

  // Sort pills on Home (#13)
  document.querySelectorAll('[data-sort]').forEach((pill) => {
    pill.addEventListener('click', () => {
      homeSortMode = pill.dataset.sort;
      homeFeedOrderIds = null; // Explicit sort change is allowed to recalculate order.
      document.querySelectorAll('[data-sort]').forEach((p) => p.classList.toggle('active', p === pill));
      feedModeHeading.textContent =
        homeSortMode === 'algo' ? 'Box-Mates & Top Roasted Stories' : 'Latest Global Stories';
      renderHomeFeed();
    });
  });

  // Recent Boxes jump button on Home (#5)
  document.getElementById('yt-recent-boxes-btn')?.addEventListener('click', () => {
    switchMainView('boxes', { hubFilter: 'recent' });
  });

  // Boxes Hub filter pills
  document.querySelectorAll('[data-box-hub-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      boxHubFilter = btn.dataset.boxHubFilter;
      renderBoxesHub();
    });
  });

  // Single Box subtabs & Back button & Leave Box
  document.getElementById('back-to-boxes-btn')?.addEventListener('click', () => {
    switchMainView('boxes', { hubFilter: 'all' });
  });
  document.querySelectorAll('[data-box-tab]').forEach((btn) => {
    btn.addEventListener('click', () => setSingleBoxSubtab(btn.dataset.boxTab));
  });

  document.getElementById('leave-box-btn')?.addEventListener('click', async () => {
    if (!activeBoxId) return;
    const membersInBox = allBoxMembers.filter((m) => m.box_id === activeBoxId);
    const amIAdmin = myRoleByBoxId.get(activeBoxId) === 'admin';
    if (amIAdmin && membersInBox.length > 1) {
      showToast('Assign another member as Admin before leaving this Box!');
      return;
    }
    if (!window.confirm('Leave this Box?')) return;

    const client = ensureSupabaseReady();
    if (amIAdmin && membersInBox.length <= 1) {
      await client.from('v2_boxes').delete().eq('id', activeBoxId);
    } else {
      await client.from('v2_box_members').delete().eq('box_id', activeBoxId).eq('user_id', currentUser.id);
    }

    await Promise.all([loadSocialGraphAndNotifications(), loadAllPosts()]);
    switchMainView('boxes', { hubFilter: 'all' });
    showToast('Left Box.');
  });

  // Mark all notifications read
  document.getElementById('mark-all-read-btn')?.addEventListener('click', async () => {
    const client = ensureSupabaseReady();
    await client.from('v2_notifications').update({ is_read: true }).eq('recipient_id', currentUser.id);
    notifications.forEach((n) => { n.is_read = true; });
    updateNotificationBadge();
    renderNotificationsView();
    showToast('All notifications marked read.');
  });

  // Invite & Throw Hot Alu buttons inside Floating Profile Card (#16)
  document.getElementById('profile-invite-send-btn')?.addEventListener('click', async () => {
    const boxId = document.getElementById('profile-invite-box-select')?.value;
    const name = document.getElementById('profile-modal-name')?.textContent || 'Chef';
    if (!profileModalTargetUserId || !boxId) return;
    await sendBoxInvite(profileModalTargetUserId, name, boxId);
  });

  document.getElementById('profile-throw-alu-btn')?.addEventListener('click', async () => {
    if (!profileModalTargetUserId) return;
    const name = document.getElementById('profile-modal-name')?.textContent || 'Chef';
    await throwHotAlu(profileModalTargetUserId, name, null);
  });

  // Facebook-style desktop hover reaction tray (plus click toggle for touch/mobile)
  let hoverOpenTimer = null;
  let hoverCloseTimer = null;
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse') return;
    const control = e.target.closest('.reaction-control');
    if (!control) return;
    clearTimeout(hoverCloseTimer);
    const btn = control.querySelector('[data-open-tray]');
    const pid = btn?.dataset.openTray;
    if (!pid || openReactionTrayPostId === pid) return;
    clearTimeout(hoverOpenTimer);
    hoverOpenTimer = setTimeout(() => {
      openReactionTrayPostId = pid;
      document.querySelectorAll('.reaction-tray').forEach((tray) => {
        tray.hidden = tray.dataset.trayFor !== pid;
      });
    }, 190);
  });

  document.addEventListener('pointerout', (e) => {
    if (e.pointerType !== 'mouse') return;
    const control = e.target.closest('.reaction-control');
    if (!control) return;
    if (control.contains(e.relatedTarget)) return;
    clearTimeout(hoverOpenTimer);
    hoverCloseTimer = setTimeout(() => {
      if (openReactionTrayPostId) {
        openReactionTrayPostId = null;
        document.querySelectorAll('.reaction-tray').forEach((tray) => { tray.hidden = true; });
      }
    }, 260);
  });

  // =========================================================================
  // SINGLE BOX LEFT 3-DOT MENU (ALUR DOM CALL + QUICK ADMIN SETTINGS)
  // & WHATSAPP-STYLE MEMBER ROLE DIALOG + FULL IMAGE LIGHTBOX & PRIVACY SHIELD
  // =========================================================================
  const boxLeftDotsBtn = document.getElementById('box-left-dots-btn');
  const boxLeftDropdown = document.getElementById('box-left-dropdown');

  boxLeftDotsBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!boxLeftDropdown) return;
    boxLeftDropdown.hidden = !boxLeftDropdown.hidden;
  });

  document.getElementById('start-alur-dom-btn')?.addEventListener('click', () => {
    if (boxLeftDropdown) boxLeftDropdown.hidden = true;
    if (!activeBoxId) return;
    alurDomController?.promptStart(activeBoxId);
  });

  document.getElementById('toggle-box-approval-setting-btn')?.addEventListener('click', async () => {
    if (!activeBoxId) return;
    const box = allBoxesById.get(activeBoxId);
    if (!box || myRoleByBoxId.get(activeBoxId) !== 'admin') return;
    const nextVal = !box.require_admin_approval;
    const client = ensureSupabaseReady();
    const { error } = await client
      .from('v2_boxes')
      .update({ require_admin_approval: nextVal })
      .eq('id', activeBoxId);
    if (error) {
      showToast(error.message || 'Could not update invite approval setting.');
      return;
    }
    box.require_admin_approval = nextVal;
    syncSingleBoxAdminQuickSettings(box, true);
    showToast(
      nextVal
        ? '🛡️ Admin approval is now REQUIRED for member invites.'
        : '🛡️ Member invites no longer require Admin approval.'
    );
  });

  document.getElementById('toggle-box-joinmsg-setting-btn')?.addEventListener('click', async () => {
    if (!activeBoxId) return;
    const box = allBoxesById.get(activeBoxId);
    if (!box || myRoleByBoxId.get(activeBoxId) !== 'admin') return;
    const nextVal = !(box.show_join_leave_msgs !== false);
    const client = ensureSupabaseReady();
    const { error } = await client
      .from('v2_boxes')
      .update({ show_join_leave_msgs: nextVal })
      .eq('id', activeBoxId);
    if (error) {
      showToast(error.message || 'Could not update join/leave message setting.');
      return;
    }
    box.show_join_leave_msgs = nextVal;
    syncSingleBoxAdminQuickSettings(box, true);
    showToast(
      nextVal
        ? '👋 Join & leave alerts enabled in Box Chat.'
        : '👋 Join & leave alerts turned off for this Box.'
    );
  });

  // WhatsApp-Style Member Role & Management Dialog
  const memberRoleDialog = document.getElementById('member-role-dialog');
  const memberRoleSearchInput = document.getElementById('member-role-search-input');
  const memberRoleChipsEl = document.getElementById('member-role-chips');
  const memberCustomRoleSection = document.getElementById('member-custom-role-section');
  const memberMakeAdminBtn = document.getElementById('member-modal-make-admin-btn');
  const memberKickBtn = document.getElementById('member-modal-kick-btn');

  function renderMemberRoleChips(filterText = '') {
    if (!memberRoleChipsEl || !activeBoxId) return;
    const box = allBoxesById.get(activeBoxId);
    const envMeta = getBoxEnvironment(box?.environment);
    const q = String(filterText || '').trim().toLowerCase();
    const filtered = envMeta.roles.filter((r) => !q || r.toLowerCase().includes(q));

    if (!filtered.length) {
      memberRoleChipsEl.innerHTML = `<span style="font-size:11.5px;color:var(--text-faint);">Type any custom title above and click Save Custom Title!</span>`;
      return;
    }

    const currentCustom = managingMemberTarget?.custom_role || '';
    memberRoleChipsEl.innerHTML = filtered
      .map(
        (roleLabel) => `
          <button type="button" class="sort-pill ${currentCustom === roleLabel ? 'active' : ''}" data-pick-member-role="${escapeHtml(roleLabel)}">
            ${escapeHtml(roleLabel)}
          </button>
        `
      )
      .join('');
  }

  function openMemberManageModal(targetUserId) {
    if (!activeBoxId || !memberRoleDialog) return;
    if (myRoleByBoxId.get(activeBoxId) !== 'admin') return;

    const box = allBoxesById.get(activeBoxId);
    const envMeta = getBoxEnvironment(box?.environment);
    const memberRow = allBoxMembers.find((m) => m.box_id === activeBoxId && m.user_id === targetUserId);
    if (!memberRow) return;

    const username = memberRow.profile?.username || 'Chef';
    managingMemberTarget = {
      userId: memberRow.user_id,
      username,
      role: memberRow.role,
      custom_role: memberRow.custom_role || ''
    };

    const eyebrowEl = document.getElementById('member-role-env-eyebrow');
    const titleEl = document.getElementById('member-role-title');
    if (eyebrowEl) eyebrowEl.textContent = `${envMeta.emoji} ${envMeta.label.toUpperCase()}`;
    if (titleEl) titleEl.textContent = `Manage ${username}`;

    if (memberCustomRoleSection) {
      memberCustomRoleSection.hidden = box?.environment === 'regular';
    }
    if (memberRoleSearchInput) {
      memberRoleSearchInput.value = memberRow.custom_role || '';
    }
    renderMemberRoleChips('');

    const isSelf = memberRow.user_id === currentUser.id;
    if (memberMakeAdminBtn) memberMakeAdminBtn.hidden = isSelf || memberRow.role === 'admin';
    if (memberKickBtn) memberKickBtn.hidden = isSelf || memberRow.role === 'admin';

    memberRoleDialog.showModal();
  }

  async function saveMemberCustomRole(newTitle) {
    if (!activeBoxId || !managingMemberTarget) return;
    const cleanTitle = newTitle ? String(newTitle).trim().slice(0, 50) : null;
    const client = ensureSupabaseReady();
    const { error } = await client
      .from('v2_box_members')
      .update({ custom_role: cleanTitle || null })
      .eq('box_id', activeBoxId)
      .eq('user_id', managingMemberTarget.userId);

    if (error) {
      showToast(error.message || 'Could not assign role.');
      return;
    }

    memberRoleDialog?.close();
    await loadSocialGraphAndNotifications();
    renderSingleBoxMembers();
    if (activeBoxSubtab === 'chat') renderChatMessages({ preserveScroll: true });
    showToast(
      cleanTitle
        ? `Assigned "${cleanTitle}" to ${managingMemberTarget.username}!`
        : `Cleared custom role for ${managingMemberTarget.username}.`
    );
  }

  memberRoleSearchInput?.addEventListener('input', () => {
    renderMemberRoleChips(memberRoleSearchInput.value);
  });

  memberRoleChipsEl?.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-pick-member-role]');
    if (!chip) return;
    saveMemberCustomRole(chip.dataset.pickMemberRole);
  });

  document.getElementById('member-save-custom-role-btn')?.addEventListener('click', () => {
    const typed = memberRoleSearchInput?.value.trim() || '';
    if (!typed) {
      showToast('Pick a role chip or type a custom title first.');
      return;
    }
    saveMemberCustomRole(typed);
  });

  document.getElementById('member-clear-role-btn')?.addEventListener('click', () => {
    saveMemberCustomRole(null);
  });

  memberMakeAdminBtn?.addEventListener('click', async () => {
    if (!activeBoxId || !managingMemberTarget) return;
    const { userId: targetUid, username: memberName } = managingMemberTarget;
    if (!window.confirm(`Transfer Box Admin crown to ${memberName}? Each Box has one Admin.`)) return;

    const client = ensureSupabaseReady();
    const { error } = await client.rpc('v2_assign_box_admin', {
      target_box_id: activeBoxId,
      new_admin_user_id: targetUid
    });
    if (error) {
      showToast(error.message || 'Could not assign Admin.');
      return;
    }

    const box = allBoxesById.get(activeBoxId);
    await client.from('v2_notifications').insert({
      recipient_id: targetUid,
      actor_id: currentUser.id,
      type: 'box_admin',
      box_id: activeBoxId,
      summary: `👑 ${currentUser.username} made you Admin of "${box?.name || 'the Box'}"!`
    });

    memberRoleDialog?.close();
    await loadSocialGraphAndNotifications();
    syncSingleBoxAdminQuickSettings(box, false);
    renderSingleBoxMembers();
    showToast(`${memberName} is now the Box Admin!`);
  });

  memberKickBtn?.addEventListener('click', async () => {
    if (!activeBoxId || !managingMemberTarget) return;
    const { userId: targetUid, username: memberName } = managingMemberTarget;
    if (!window.confirm(`Remove ${memberName} from this Box?`)) return;

    const client = ensureSupabaseReady();
    const { error } = await client
      .from('v2_box_members')
      .delete()
      .eq('box_id', activeBoxId)
      .eq('user_id', targetUid);

    if (error) {
      showToast(error.message || 'Could not remove member.');
      return;
    }

    memberRoleDialog?.close();
    await loadSocialGraphAndNotifications();
    renderSingleBoxMembers();
    showToast(`Removed ${memberName} from Box.`);
  });

  // Facebook-Style Full Image Lightbox + Save Image + Author Photo Protection Shield
  const imageLightboxDialog = document.getElementById('image-lightbox-dialog');
  const lightboxStage = document.getElementById('lightbox-stage');
  const lightboxFullImg = document.getElementById('lightbox-full-img');
  const lightboxAuthorName = document.getElementById('lightbox-author-name');
  const lightboxProtectedBadge = document.getElementById('lightbox-protected-badge');
  const lightboxSaveBtn = document.getElementById('lightbox-save-img-btn');
  const lightboxZoomBtn = document.getElementById('lightbox-zoom-btn');
  const lightboxShieldLayer = document.getElementById('lightbox-shield-layer');
  const screenshotShieldCurtain = document.getElementById('screenshot-shield-curtain');

  function openImageLightbox(postId) {
    const post = allPosts.find((p) => p.id === postId);
    if (!post?.image_url || !imageLightboxDialog) return;

    lightboxCurrentPost = post;
    lightboxZoomed = false;
    lightboxStage?.classList.remove('is-zoomed');
    if (lightboxZoomBtn) lightboxZoomBtn.textContent = '🔍 Zoom';
    if (lightboxAuthorName) lightboxAuthorName.textContent = `Cooked by ${post.username}`;
    if (lightboxFullImg) lightboxFullImg.src = post.image_url;

    const isProtected = Boolean(post.protect_media);
    imageLightboxDialog.classList.toggle('is-protected', isProtected);
    if (lightboxProtectedBadge) lightboxProtectedBadge.hidden = !isProtected;
    if (lightboxSaveBtn) lightboxSaveBtn.hidden = isProtected;
    if (lightboxShieldLayer) lightboxShieldLayer.hidden = !isProtected;

    imageLightboxDialog.showModal();
  }

  imageLightboxDialog?.addEventListener('close', () => {
    lightboxCurrentPost = null;
    lightboxZoomed = false;
    lightboxStage?.classList.remove('is-zoomed');
  });

  lightboxZoomBtn?.addEventListener('click', () => {
    lightboxZoomed = !lightboxZoomed;
    lightboxStage?.classList.toggle('is-zoomed', lightboxZoomed);
    lightboxZoomBtn.textContent = lightboxZoomed ? '🗕 Fit' : '🔍 Zoom';
  });

  lightboxSaveBtn?.addEventListener('click', async () => {
    if (!lightboxCurrentPost?.image_url || lightboxCurrentPost.protect_media) return;
    try {
      const res = await fetch(lightboxCurrentPost.image_url);
      const blob = await res.blob();
      const dlUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = dlUrl;
      a.download = `alur-baksho-${lightboxCurrentPost.id.slice(0, 8)}.jpg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(dlUrl), 1500);
      showToast('⬇ Photo saved to your device!');
    } catch (_) {
      window.open(lightboxCurrentPost.image_url, '_blank', 'noopener');
    }
  });

  // Block right-click / drag on protected photos + activate Anti-Screenshot Curtain on capture/blur
  document.addEventListener('contextmenu', (e) => {
    if (
      e.target.closest('.post-image-wrap.is-protected') ||
      (imageLightboxDialog?.open && lightboxCurrentPost?.protect_media && e.target.closest('#image-lightbox-dialog'))
    ) {
      e.preventDefault();
      showToast('🛡️ This photo is protected by its Chef.');
    }
  });

  document.addEventListener('dragstart', (e) => {
    if (e.target.closest('.post-image-wrap.is-protected, #image-lightbox-dialog.is-protected')) {
      e.preventDefault();
    }
  });

  function hasProtectedMediaOnScreen() {
    if (imageLightboxDialog?.open && lightboxCurrentPost?.protect_media) return true;
    const protectedCards = document.querySelectorAll('.post-image-wrap.is-protected');
    for (const el of protectedCards) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight) {
        return true;
      }
    }
    return false;
  }

  let shieldTimer = null;
  function flashScreenshotShield(durationMs = 2200) {
    if (!screenshotShieldCurtain || !hasProtectedMediaOnScreen()) return;
    screenshotShieldCurtain.hidden = false;
    window.clearTimeout(shieldTimer);
    shieldTimer = window.setTimeout(() => {
      if (document.hasFocus()) {
        screenshotShieldCurtain.hidden = true;
      }
    }, durationMs);
  }

  window.addEventListener('keyup', (e) => {
    if (e.key === 'PrintScreen') {
      flashScreenshotShield(2600);
      showToast('🛡️ Screenshot shield triggered for protected photo.');
    }
  });

  window.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.shiftKey && (e.key === 'S' || e.key === 's' || e.key === '4')) {
      flashScreenshotShield(2600);
    }
    // Super Admin Quick Shortcut: Ctrl+Shift+A -> Command Center
    if (currentUser.isSuperAdmin && e.ctrlKey && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
      e.preventDefault();
      window.location.href = 'admin.html';
    }
  });

  window.addEventListener('blur', () => {
    if (imageLightboxDialog?.open && lightboxCurrentPost?.protect_media && screenshotShieldCurtain) {
      screenshotShieldCurtain.hidden = false;
    }
  });

  window.addEventListener('focus', () => {
    if (screenshotShieldCurtain) {
      screenshotShieldCurtain.hidden = true;
    }
  });

  // Delegated clicks across dynamic cards, trays, nested comments, invites, & user avatars
  document.addEventListener('click', async (e) => {
    // Close Single Box left 3-dot dropdown if clicking outside
    if (boxLeftDropdown && !boxLeftDropdown.hidden && !e.target.closest('.box-left-menu-wrap')) {
      boxLeftDropdown.hidden = true;
    }

    // Open Full Image Lightbox
    const lightboxTrigger = e.target.closest('[data-open-lightbox]');
    if (lightboxTrigger) {
      openImageLightbox(lightboxTrigger.dataset.openLightbox);
      return;
    }

    // Open WhatsApp-style Member Role & Options Modal
    const manageMemBtn = e.target.closest('[data-open-member-manage]');
    if (manageMemBtn) {
      openMemberManageModal(manageMemBtn.dataset.openMemberManage);
      return;
    }

    // Admin Approve / Reject Pending Join Request (`v2_approve_box_invite`)
    const approveReqBtn = e.target.closest('[data-approve-box-req]');
    if (approveReqBtn) {
      const invId = approveReqBtn.dataset.approveBoxReq;
      const client = ensureSupabaseReady();
      const { error } = await client.rpc('v2_approve_box_invite', {
        target_invite_id: invId,
        approve: true
      });
      if (error) {
        showToast(error.message || 'Could not approve request.');
        return;
      }
      await loadSocialGraphAndNotifications();
      renderSingleBoxMembers();
      showToast('✅ Approved member into the Box!');
      return;
    }

    const rejectReqBtn = e.target.closest('[data-reject-box-req]');
    if (rejectReqBtn) {
      const invId = rejectReqBtn.dataset.rejectBoxReq;
      const client = ensureSupabaseReady();
      const { error } = await client.rpc('v2_approve_box_invite', {
        target_invite_id: invId,
        approve: false
      });
      if (error) {
        showToast(error.message || 'Could not decline request.');
        return;
      }
      await loadSocialGraphAndNotifications();
      renderSingleBoxMembers();
      showToast('Join request declined.');
      return;
    }
    // Close held chat message popover if clicking outside
    if (heldActionMsgId && !e.target.closest('#chat-msg-action-popover')) {
      closeChatActionPopover();
    }

    // Close open notification 3-dot dropdown if clicking outside
    if (openNotifMenuId && !e.target.closest('.notif-more-wrap')) {
      openNotifMenuId = null;
      if (activeMainView === 'notifications') renderNotificationsView();
    }

    // Close open reaction tray if clicking outside
    if (openReactionTrayPostId && !e.target.closest('.reaction-control')) {
      openReactionTrayPostId = null;
      document.querySelectorAll('.reaction-tray').forEach((t) => { t.hidden = true; });
    }

    // Notification 3-dot ("⋯") menu toggle & actions
    const notifMenuBtn = e.target.closest('[data-notif-menu-btn]');
    if (notifMenuBtn) {
      const nid = notifMenuBtn.dataset.notifMenuBtn;
      openNotifMenuId = openNotifMenuId === nid ? null : nid;
      renderNotificationsView();
      return;
    }

    const notifMarkReadBtn = e.target.closest('[data-notif-mark-read]');
    if (notifMarkReadBtn) {
      const nid = notifMarkReadBtn.dataset.notifMarkRead;
      const client = ensureSupabaseReady();
      await client
        .from('v2_notifications')
        .update({ is_read: true })
        .eq('id', nid)
        .eq('recipient_id', currentUser.id);
      notifications.forEach((n) => {
        if (n.id === nid) n.is_read = true;
      });
      openNotifMenuId = null;
      updateNotificationBadge();
      renderNotificationsView();
      showToast('Notification marked as read.');
      return;
    }

    const notifDeleteBtn = e.target.closest('[data-notif-delete]');
    if (notifDeleteBtn) {
      const nid = notifDeleteBtn.dataset.notifDelete;
      const client = ensureSupabaseReady();
      const { error } = await client
        .from('v2_notifications')
        .delete()
        .eq('id', nid)
        .eq('recipient_id', currentUser.id);
      if (error) {
        showToast(error.message || 'Could not delete notification.');
        return;
      }
      notifications = notifications.filter((n) => n.id !== nid);
      openNotifMenuId = null;
      updateNotificationBadge();
      renderNotificationsView();
      showToast('Notification deleted.');
      return;
    }

    // Potato-themed Poke ("🥔 Throw Hot Alu")
    const throwAluBtn = e.target.closest('[data-throw-alu]');
    if (throwAluBtn) {
      await throwHotAlu(
        throwAluBtn.dataset.throwAlu,
        throwAluBtn.dataset.aluName || 'Chef',
        throwAluBtn.dataset.aluBox || null
      );
      return;
    }

    // YouTube Home chips
    const chipAll = e.target.closest('[data-chip]');
    if (chipAll) {
      if (chipAll.dataset.chip === 'all') switchMainView('home', { filter: 'all' });
      else if (chipAll.dataset.chip === 'new-box') openCreateBoxModal();
      return;
    }

    const chipBox = e.target.closest('[data-chip-box]');
    if (chipBox) {
      await openSingleBox(chipBox.dataset.chipBox, 'stories');
      return;
    }

    if (e.target.closest('[data-trigger-create-box]')) {
      openCreateBoxModal();
      return;
    }

    // Open a Box
    const openBoxEl = e.target.closest('[data-open-box]');
    if (openBoxEl) {
      const profDialog = document.getElementById('profile-card-dialog');
      if (profDialog?.open) profDialog.close();
      await openSingleBox(openBoxEl.dataset.openBox, 'stories');
      return;
    }

    // Jump to a post from notifications
    const jumpPostEl = e.target.closest('[data-jump-post]');
    if (jumpPostEl) {
      const pid = jumpPostEl.dataset.jumpPost;
      const targetPost = allPosts.find((p) => p.id === pid);
      if (targetPost?.box_id && myBoxIds.has(targetPost.box_id)) {
        await openSingleBox(targetPost.box_id, 'stories');
      } else {
        switchMainView('home', { filter: 'all' });
      }
      setTimeout(() => {
        const card = document.getElementById(`post-${pid}`);
        if (card) {
          card.classList.add('highlight-post');
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 120);
      return;
    }

    // Open Floating Blurred Rizz Profile Card (#16)
    const userCardTrigger = e.target.closest('[data-user-card]');
    if (userCardTrigger) {
      const uid = userCardTrigger.dataset.userCard;
      if (uid) {
        if (userSearchDialog?.open) userSearchDialog.close();
        await openUserProfileCard(uid);
      }
      return;
    }

    // Direct invite button from search results
    const directInvBtn = e.target.closest('[data-direct-invite]');
    if (directInvBtn) {
      recordRecentChefId(directInvBtn.dataset.directInvite);
      await sendBoxInvite(
        directInvBtn.dataset.directInvite,
        directInvBtn.dataset.inviteUsername || 'Chef',
        directInvBtn.dataset.targetBox
      );
      return;
    }

    // Accept / Decline Box Invite
    const acceptBtn = e.target.closest('[data-accept-invite]');
    if (acceptBtn) {
      await respondToInvite(
        acceptBtn.dataset.acceptInvite,
        acceptBtn.dataset.inviteBox,
        acceptBtn.dataset.inviter,
        true
      );
      return;
    }
    const declineBtn = e.target.closest('[data-decline-invite]');
    if (declineBtn) {
      await respondToInvite(declineBtn.dataset.declineInvite, null, null, false);
      return;
    }

    // Make Admin button (#16 Single Admin transfer RPC)
    const makeAdminBtn = e.target.closest('[data-make-admin]');
    if (makeAdminBtn && activeBoxId) {
      const targetUid = makeAdminBtn.dataset.makeAdmin;
      const memberName = makeAdminBtn.dataset.memberName || 'this member';
      if (!window.confirm(`Transfer Box Admin crown to ${memberName}? Each Box has one Admin.`)) return;

      const client = ensureSupabaseReady();
      const { error } = await client.rpc('v2_assign_box_admin', {
        target_box_id: activeBoxId,
        new_admin_user_id: targetUid
      });

      if (error) {
        showToast(error.message || 'Could not assign Admin.');
        return;
      }

      const box = allBoxesById.get(activeBoxId);
      await client.from('v2_notifications').insert({
        recipient_id: targetUid,
        actor_id: currentUser.id,
        type: 'box_admin',
        box_id: activeBoxId,
        summary: `👑 ${currentUser.username} made you Admin of "${box?.name || 'the Box'}"!`
      });

      await loadSocialGraphAndNotifications();
      renderSingleBoxMembers();
      showToast(`${memberName} is now the Box Admin!`);
      return;
    }

    // Toggle Reaction Tray (#2)
    const openTrayBtn = e.target.closest('[data-open-tray]');
    if (openTrayBtn) {
      const pid = openTrayBtn.dataset.openTray;
      openReactionTrayPostId = openReactionTrayPostId === pid ? null : pid;
      document.querySelectorAll('.reaction-tray').forEach((tray) => {
        tray.hidden = tray.dataset.trayFor !== openReactionTrayPostId;
      });
      return;
    }

    // Pick Emoji Reaction (#2)
    const pickReactBtn = e.target.closest('[data-pick-reaction], [data-quick-react]');
    if (pickReactBtn) {
      const pid = pickReactBtn.dataset.pickReaction || pickReactBtn.dataset.quickReact;
      const emoji = pickReactBtn.dataset.emoji;
      openReactionTrayPostId = null;
      await togglePostReaction(pid, emoji);
      return;
    }

    // Focus Comment Input (#3)
    const focusCommentBtn = e.target.closest('[data-focus-comment]');
    if (focusCommentBtn) {
      const card = document.getElementById(`post-${focusCommentBtn.dataset.focusComment}`);
      const input = card?.querySelector('form[data-parent-comment=""] input[name="comment"]');
      input?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      input?.focus();
      return;
    }

    // Share Post (#3)
    const shareBtn = e.target.closest('[data-share-post]');
    if (shareBtn) {
      const pid = shareBtn.dataset.sharePost;
      const shareUrl = `${window.location.origin}${window.location.pathname}?post=${encodeURIComponent(pid)}`;
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast('Story link copied to clipboard!');
      } catch (_) {
        window.prompt('Copy this link to share:', shareUrl);
      }
      return;
    }

    // Save / Bookmark Post (#3)
    const saveBtn = e.target.closest('[data-save-post]');
    if (saveBtn) {
      const pid = saveBtn.dataset.savePost;
      await toggleSavePost(pid);
      return;
    }

    // Edit / Delete Post
    const editPostBtn = e.target.closest('[data-edit-post]');
    if (editPostBtn) {
      openEditPostModal(editPostBtn.dataset.editPost);
      return;
    }

    const deletePostBtn = e.target.closest('[data-delete-post]');
    if (deletePostBtn) {
      const pid = deletePostBtn.dataset.deletePost;
      if (!window.confirm('Delete this cooked potato permanently?')) return;
      const client = ensureSupabaseReady();
      const { error } = await client.from('v2_posts').delete().eq('id', pid).eq('user_id', currentUser.id);
      if (error) {
        showToast(error.message || 'Could not delete story.');
        return;
      }
      await loadAllPosts();
      rerenderActiveFeeds();
      showToast('Potato removed.');
      return;
    }

    // Expand / Collapse Top-Level Comments Beyond 2 Default Preview
    const togglePostCommentsBtn = e.target.closest('[data-toggle-post-comments]');
    if (togglePostCommentsBtn) {
      const pid = togglePostCommentsBtn.dataset.togglePostComments;
      if (expandedPostComments.has(pid)) {
        expandedPostComments.delete(pid);
      } else {
        expandedPostComments.add(pid);
      }
      rerenderActiveFeeds();
      return;
    }

    // Like / Unlike a Comment (Boosts Top-Reacted 2-Comment Preview)
    const likeCommentBtn = e.target.closest('[data-like-comment]');
    if (likeCommentBtn) {
      const cid = likeCommentBtn.dataset.likeComment;
      await toggleCommentLike(cid);
      return;
    }

    // Expand / Collapse Nested Replies (#1)
    const toggleRepliesBtn = e.target.closest('[data-toggle-replies]');
    if (toggleRepliesBtn) {
      const rootId = toggleRepliesBtn.dataset.toggleReplies;
      if (expandedCommentThreads.has(rootId)) {
        expandedCommentThreads.delete(rootId);
      } else {
        expandedCommentThreads.add(rootId);
      }
      rerenderActiveFeeds();
      return;
    }

    // Open Inline Reply Input (#1)
    const replyBtn = e.target.closest('[data-reply-btn]');
    if (replyBtn) {
      const postId = replyBtn.dataset.replyBtn;
      const rootId = replyBtn.dataset.rootComment;
      const triggerId = replyBtn.dataset.triggerComment;
      const authorName = replyBtn.dataset.replyAuthor;

      if (activeReplyTarget && activeReplyTarget.triggerId === triggerId) {
        activeReplyTarget = null;
      } else {
        activeReplyTarget = { postId, commentId: rootId, triggerId, authorName };
      }
      rerenderActiveFeeds();
      setTimeout(() => {
        const inlineInput = document.querySelector('.inline-reply-wrap input[name="comment"]');
        inlineInput?.focus();
      }, 40);
      return;
    }

    // Delete Own Comment — confirm first, then keep a same-height tombstone until refresh.
    const delCommentBtn = e.target.closest('[data-delete-comment]');
    if (delCommentBtn) {
      const cid = delCommentBtn.dataset.deleteComment;
      const commentNode = delCommentBtn.closest('.comment-item');
      if (!window.confirm('Delete this comment? It will disappear completely after the next refresh.')) return;

      const reservedHeight = commentNode?.getBoundingClientRect().height || 0;
      delCommentBtn.disabled = true;
      const client = ensureSupabaseReady();
      const { error } = await client.from('v2_comments').delete().eq('id', cid).eq('user_id', currentUser.id);
      if (error) {
        delCommentBtn.disabled = false;
        showToast(error.message || 'Could not delete comment.');
        return;
      }

      if (commentNode) {
        commentNode.classList.add('comment-deleted-placeholder');
        commentNode.style.minHeight = reservedHeight ? `${Math.ceil(reservedHeight)}px` : '64px';
        commentNode.innerHTML = '<div class="comment-deleted-notice" role="status">✓ Comment deleted · Refresh to clear</div>';
      }
      // Update in-memory data without replacing the whole feed DOM.
      allPosts.forEach((post) => {
        post.comments = (post.comments || []).filter((comment) => comment.id !== cid);
      });
      showToast('Comment deleted.');
      return;
    }

    // Hidden Anonymous Comment Drawer Toggle (#9)
    const anonDotsBtn = e.target.closest('[data-toggle-anon-drawer]');
    if (anonDotsBtn) {
      const shell = anonDotsBtn.closest('[data-composer-shell]');
      const drawer = shell?.querySelector('[data-anon-drawer]');
      if (drawer) {
        drawer.hidden = !drawer.hidden;
      }
      return;
    }
  });

  // Sync hidden anonymous checkbox inside comment drawer (#9)
  document.addEventListener('change', (e) => {
    if (e.target.matches('[data-anon-mirror]')) {
      const shell = e.target.closest('[data-composer-shell]');
      const realCheckbox = shell?.querySelector('[data-anon-checkbox]');
      const dotsBtn = shell?.querySelector('[data-toggle-anon-drawer]');
      const textInput = shell?.querySelector('input[name="comment"]');
      const checked = e.target.checked;
      if (realCheckbox) realCheckbox.checked = checked;
      dotsBtn?.classList.toggle('anon-on', checked);
      if (textInput) {
        textInput.placeholder = checked ? 'Write an anonymous comment...' : 'Add a comment...';
      }
    }
  });

  // Submit Comment or Nested Reply (#1 & #9 — up to 4+ levels)
  document.addEventListener('submit', async (e) => {
    const form = e.target.closest('[data-comment-form]');
    if (!form) return;
    e.preventDefault();

    const postId = form.dataset.commentForm;
    const parentCommentId = form.dataset.parentComment || null;
    const rootThreadId = form.dataset.rootThread || parentCommentId || null;
    const input = form.querySelector('input[name="comment"]');
    const anonBox = form.querySelector('[data-anon-checkbox]');
    const submitBtn = form.querySelector('button[type="submit"]');

    const content = input.value.trim();
    const isAnonymous = Boolean(anonBox?.checked);
    if (!content) return;

    const secErr =
      typeof window.validateTextSecurityGate === 'function'
        ? window.validateTextSecurityGate(content, 1000, 'Comment')
        : null;
    if (secErr) {
      showToast(secErr);
      return;
    }

    const commentCooldownErr = checkClientShieldCooldown(
      'post-comment',
      3000,
      'Baksho Shield: Slow down! Wait before commenting again'
    );
    if (commentCooldownErr) {
      showToast(commentCooldownErr);
      return;
    }

    submitBtn.disabled = true;
    try {
      const client = ensureSupabaseReady();
      const { error } = await client.from('v2_comments').insert({
        post_id: postId,
        user_id: currentUser.id,
        parent_comment_id: parentCommentId || null,
        content,
        is_anonymous: isAnonymous
      });

      if (error) throw new Error(error.message);
      markClientShieldAction('post-comment');

      // Expand root thread automatically so user sees their nested reply at any depth
      if (rootThreadId) {
        expandedCommentThreads.add(rootThreadId);
      }
      if (parentCommentId) {
        expandedCommentThreads.add(parentCommentId);
      }
      activeReplyTarget = null;

      // Notify post author + direct parent comment author (preserving anonymous privacy)
      const post = allPosts.find((p) => p.id === postId);
      const parentComment = parentCommentId
        ? (post?.comments || []).find((c) => c.id === parentCommentId)
        : null;

      if (post && post.user_id !== currentUser.id) {
        await client.from('v2_notifications').insert({
          recipient_id: post.user_id,
          actor_id: isAnonymous ? null : currentUser.id,
          type: parentCommentId ? 'reply' : 'comment',
          post_id: postId,
          box_id: post.box_id || null,
          summary: isAnonymous
            ? `Someone left an anonymous ${parentCommentId ? 'reply' : 'comment'} on your potato`
            : `${currentUser.username} ${parentCommentId ? 'replied' : 'commented'} on your potato`
        });
      }

      if (
        parentComment?.public_user_id &&
        parentComment.public_user_id !== currentUser.id &&
        parentComment.public_user_id !== post?.user_id
      ) {
        await client.from('v2_notifications').insert({
          recipient_id: parentComment.public_user_id,
          actor_id: isAnonymous ? null : currentUser.id,
          type: 'reply',
          post_id: postId,
          box_id: post?.box_id || null,
          summary: isAnonymous
            ? `Someone replied anonymously to your comment`
            : `${currentUser.username} replied to your comment`
        });
      }

      await loadAllPosts();
      rerenderActiveFeeds();
    } catch (err) {
      showToast(err.message || 'Could not post comment.');
      submitBtn.disabled = false;
    }
  });

  async function togglePostReaction(postId, emoji) {
    const post = allPosts.find((p) => p.id === postId);
    if (!post) return;
    const client = ensureSupabaseReady();

    if (post.myReaction === emoji) {
      await client.from('v2_post_reactions').delete().eq('post_id', postId).eq('user_id', currentUser.id);
    } else {
      const { error } = await client
        .from('v2_post_reactions')
        .upsert({ post_id: postId, user_id: currentUser.id, emoji }, { onConflict: 'post_id,user_id' });

      if (error) {
        showToast(error.message || 'Could not react.');
        return;
      }

      if (post.user_id !== currentUser.id) {
        await client.from('v2_notifications').insert({
          recipient_id: post.user_id,
          actor_id: currentUser.id,
          type: 'reaction',
          post_id: postId,
          box_id: post.box_id || null,
          summary: `${currentUser.username} reacted ${emoji} to your potato`
        });
      }
    }

    await loadAllPosts();
    rerenderActiveFeeds();
  }

  async function toggleCommentLike(commentId) {
    if (!commentId) return;
    let targetComment = null;
    for (const p of allPosts) {
      const found = (p.comments || []).find((c) => c.id === commentId);
      if (found) {
        targetComment = found;
        break;
      }
    }
    if (!targetComment) return;

    const client = ensureSupabaseReady();
    if (targetComment.likedByMe) {
      await client
        .from('v2_comment_likes')
        .delete()
        .eq('comment_id', commentId)
        .eq('user_id', currentUser.id);
    } else {
      const { error } = await client
        .from('v2_comment_likes')
        .upsert({ comment_id: commentId, user_id: currentUser.id }, { onConflict: 'comment_id,user_id' });
      if (error) {
        showToast(error.message || 'Could not like comment.');
        return;
      }
    }

    await loadAllPosts();
    rerenderActiveFeeds();
  }

  async function toggleSavePost(postId) {
    const client = ensureSupabaseReady();
    if (savedPostIds.has(postId)) {
      await client.from('v2_saved_posts').delete().eq('user_id', currentUser.id).eq('post_id', postId);
      savedPostIds.delete(postId);
      showToast('Removed from Saved.');
    } else {
      const { error } = await client.from('v2_saved_posts').insert({ user_id: currentUser.id, post_id: postId });
      if (error) {
        showToast(error.message || 'Could not save story.');
        return;
      }
      savedPostIds.add(postId);
      showToast('Saved to your baksho!');
    }
    rerenderActiveFeeds();
  }

  // Settings Read-Receipts Toggle & Change Password Modal
  document.getElementById('settings-read-receipts-toggle')?.addEventListener('change', async (e) => {
    const enabled = Boolean(e.target.checked);
    const client = ensureSupabaseReady();
    const { error } = await client
      .from('v2_profiles')
      .update({ read_receipts_enabled: enabled })
      .eq('id', currentUser.id);

    if (error) {
      e.target.checked = !enabled;
      showToast(error.message || 'Could not update read-receipt preference.');
      return;
    }

    currentUser.readReceiptsEnabled = enabled;
    setStoredUser(currentUser);
    populateUserChrome(currentUser);
    if (allProfilesById.has(currentUser.id)) {
      allProfilesById.get(currentUser.id).read_receipts_enabled = enabled;
    }
    if (activeMainView === 'single-box' && activeBoxSubtab === 'chat') {
      renderChatMessages();
    }
    showToast(enabled ? 'Read receipts turned on.' : 'Read receipts turned off — your Seen status is hidden.');
  });

  const changePasswordDialog = document.getElementById('change-password-dialog');
  const changePasswordFeedback = document.getElementById('change-password-feedback');

  function openChangePasswordModal() {
    if (changePasswordFeedback) changePasswordFeedback.hidden = true;
    document.getElementById('change-password-form')?.reset();
    changePasswordDialog?.showModal();
  }

  document.getElementById('settings-change-password-btn')?.addEventListener('click', openChangePasswordModal);

  document.getElementById('change-password-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const newPass = document.getElementById('feed-new-password')?.value || '';
    const confirmPass = document.getElementById('feed-confirm-password')?.value || '';
    const saveBtn = document.getElementById('change-password-save-btn');
    if (changePasswordFeedback) changePasswordFeedback.hidden = true;

    if (newPass.length < 8) {
      changePasswordFeedback.textContent = 'Choose a password with at least 8 characters.';
      changePasswordFeedback.className = 'form-message form-message-error';
      changePasswordFeedback.hidden = false;
      return;
    }
    if (newPass !== confirmPass) {
      changePasswordFeedback.textContent = 'Passwords do not match.';
      changePasswordFeedback.className = 'form-message form-message-error';
      changePasswordFeedback.hidden = false;
      return;
    }

    saveBtn.disabled = true;
    try {
      const client = ensureSupabaseReady();
      const { error } = await client.auth.updateUser({ password: newPass });
      if (error) throw new Error(error.message);
      changePasswordDialog?.close();
      showToast('Password updated successfully!');
    } catch (err) {
      changePasswordFeedback.textContent = err.message || 'Could not update password.';
      changePasswordFeedback.className = 'form-message form-message-error';
      changePasswordFeedback.hidden = false;
    } finally {
      saveBtn.disabled = false;
    }
  });

  // Realtime Global Online Presence (`v2-global-presence`) + `last_seen_at` Heartbeat
  function setupGlobalPresenceAndHeartbeat() {
    if (!supabaseClient) return;

    presenceChannel = supabaseClient.channel('v2-global-presence', {
      config: { presence: { key: currentUser.id } }
    });

    const syncPresenceSet = () => {
      const state = presenceChannel.presenceState() || {};
      onlinePresenceUserIds.clear();
      onlinePresenceUserIds.add(currentUser.id);
      Object.keys(state).forEach((uid) => {
        if (uid) onlinePresenceUserIds.add(uid);
      });
      refreshPresenceIndicatorsInDom();
    };

    presenceChannel
      .on('presence', { event: 'sync' }, syncPresenceSet)
      .on('presence', { event: 'join' }, syncPresenceSet)
      .on('presence', { event: 'leave' }, syncPresenceSet)
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await presenceChannel.track({
            user_id: currentUser.id,
            online_at: new Date().toISOString()
          });
        }
      });

    const sendHeartbeat = () => {
      if (document.visibilityState === 'hidden') return;
      const nowIso = new Date().toISOString();
      supabaseClient
        .from('v2_profiles')
        .update({ last_seen_at: nowIso })
        .eq('id', currentUser.id)
        .then(() => {});
    };

    heartbeatInterval = window.setInterval(sendHeartbeat, 45000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        sendHeartbeat();
        if (activeMainView === 'single-box' && activeBoxSubtab === 'chat') {
          markActiveBoxChatSeen();
        }
      }
    });
  }

  // Official Platform Moderation Notices (`v2_moderation_notices`)
  const modWarningDialog = document.getElementById('moderation-warning-dialog');
  const modWarnTitleEl = document.getElementById('mod-warn-title');
  const modWarnBodyEl = document.getElementById('mod-warn-body');

  function presentModerationNotice(notice) {
    if (!notice || !modWarningDialog) return;
    activeModNoticeId = notice.id;
    if (modWarnTitleEl) modWarnTitleEl.textContent = notice.title || 'Community Warning';
    if (modWarnBodyEl) modWarnBodyEl.textContent = notice.message || 'Please follow community guidelines.';
    if (!modWarningDialog.open) modWarningDialog.showModal();
  }

  async function checkAndSubscribeModerationNotices() {
    if (!supabaseClient) return;
    const { data } = await supabaseClient
      .from('v2_moderation_notices')
      .select('id, severity, title, message, created_at')
      .eq('recipient_id', currentUser.id)
      .is('acknowledged_at', null)
      .order('created_at', { ascending: false })
      .limit(1);

    if (data?.length) {
      presentModerationNotice(data[0]);
    }

    modNoticeChannel = supabaseClient
      .channel(`v2-mod-notices-${currentUser.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'v2_moderation_notices', filter: `recipient_id=eq.${currentUser.id}` },
        (payload) => {
          if (payload?.new && !payload.new.acknowledged_at) {
            presentModerationNotice(payload.new);
          }
        }
      )
      .subscribe();
  }

  document.getElementById('mod-warn-ack-btn')?.addEventListener('click', async () => {
    const noticeId = activeModNoticeId;
    activeModNoticeId = null;
    modWarningDialog?.close();
    if (noticeId && supabaseClient) {
      await supabaseClient
        .from('v2_moderation_notices')
        .update({ acknowledged_at: new Date().toISOString() })
        .eq('id', noticeId)
        .eq('recipient_id', currentUser.id);
    }
  });

  // =========================================================================
  // INITIAL BOOT & DEEP-LINK HANDLING (`?post=<uuid>`)
  // =========================================================================
  try {
    crispsController =
      typeof window.initBakshoCrisps === 'function'
        ? window.initBakshoCrisps({
            currentUser,
            getProfileById: (id) => allProfilesById.get(id),
            isFriendUser: (id) => friendUserIds.has(id),
            openUserProfileCard,
            showToast
          })
        : null;

    alurDomController =
      typeof window.initAlurDomCalls === 'function'
        ? window.initAlurDomCalls({
            currentUser,
            getBoxById: (id) => allBoxesById.get(id),
            showToast
          })
        : null;

    await Promise.all([loadSocialGraphAndNotifications(), loadAllPosts()]);
    await crispsController?.refresh();
    setupNotificationsRealtime();
    setupPostReactionsRealtime();
    setupGlobalPresenceAndHeartbeat();
    checkAndSubscribeModerationNotices();
    syncSidebarQuoteFit();

    if (typeof isPasswordRecoveryUrl === 'function' && isPasswordRecoveryUrl()) {
      openChangePasswordModal();
    }

    const params = new URLSearchParams(window.location.search);
    const sharedPostId = params.get('post');
    if (sharedPostId) {
      const targetPost = allPosts.find((p) => p.id === sharedPostId);
      if (targetPost?.box_id && myBoxIds.has(targetPost.box_id)) {
        await openSingleBox(targetPost.box_id, 'stories');
      } else {
        switchMainView('home', { filter: 'all' });
      }
      setTimeout(() => {
        const card = document.getElementById(`post-${sharedPostId}`);
        if (card) {
          card.classList.add('highlight-post');
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 250);
    } else {
      switchMainView('home', { filter: 'all' });
    }
  } catch (err) {
    console.error(err);
    showToast(err.message || 'Error warming up Alur Baksho.');
  } finally {
    hidePotatoLoader(500);
  }
});
