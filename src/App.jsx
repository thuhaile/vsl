import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, CalendarDays, Check, ChevronDown,
  ChevronLeft, ChevronRight, CircleHelp, Clock3, Crown, Ellipsis, FileText, Flag,
  Goal, LayoutDashboard, Menu, Plus, Search, Settings2, Shield, ShieldCheck,
  SlidersHorizontal, Trophy, Upload, Users, X,
} from 'lucide-react';
import { checkLeagueAdmin, fetchLeagueState, isSupabaseConfigured, saveLeagueState, subscribeToLeagueState, supabase, uploadPlayerPortrait, uploadTeamLogo } from './supabase.js';

const RulesPage = lazy(() => import('./RulesPage.jsx'));

const STORAGE_KEY = 'vlss-league-v1';
const LEGACY_STORAGE_KEY = 'touchline-league-v1';
const DEFAULT_RULES = '<h2>VLSS League Rules</h2><p>Welcome to the league rules page. League administrators can edit and publish the official rules here.</p><h3>Match format</h3><ul><li>Teams should arrive ready to play at the scheduled kickoff time.</li><li>Match duration, substitutions, and tie-break procedures are set by league administrators before the season.</li></ul><h3>Player conduct</h3><ul><li>Players, coaches, and supporters are expected to show respect to opponents and officials.</li><li>Yellow and red cards are recorded by administrators on each match and included in league statistics.</li></ul><h3>Scheduling and results</h3><ul><li>Teams should contact league administrators promptly about a schedule conflict.</li><li>Administrators record match scores and disciplinary cards after each game.</li></ul><h3>League administration</h3><p>For questions, disputes, or proposed rule changes, contact the VLSS league administrators.</p>';
const COLORS = ['#c5f277', '#ff9b6a', '#8ea5ff', '#d88cff', '#55c8b6', '#ffcf66', '#f27794'];
const today = new Date();
const dateOffset = (days) => {
  const date = new Date(today);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};
const seedData = {
  league: { name: 'VLSS (Viet League Soccer San Jose)', season: '2025 / 26', start: dateOffset(-45), end: dateOffset(75), matchDay: 'Sunday', defaultKickoff: '14:30' },
  rules: DEFAULT_RULES,
  teams: [
    { id: 't1', name: 'Northside Rovers', short: 'NR', color: '#c5f277', coach: 'Marcus Reed', venue: 'Riverside Park', roster: [
      { id: 'p11', name: 'Elliot Ward', number: 1, position: 'Goalkeeper', image: 'https://randomuser.me/api/portraits/men/32.jpg' },
      { id: 'p12', name: 'Leo Bennett', number: 9, position: 'Forward', image: 'https://randomuser.me/api/portraits/men/46.jpg' },
      { id: 'p13', name: 'Noah Ellis', number: 8, position: 'Midfielder', image: 'https://randomuser.me/api/portraits/men/11.jpg' },
    ] },
    { id: 't2', name: 'Harbor Athletic', short: 'HA', color: '#ff9b6a', coach: 'Andre Silva', venue: 'Harbor Ground', roster: [
      { id: 'p21', name: 'Mateo Cruz', number: 10, position: 'Forward', image: 'https://randomuser.me/api/portraits/men/75.jpg' },
      { id: 'p22', name: 'Finn Murphy', number: 4, position: 'Defender', image: 'https://randomuser.me/api/portraits/men/23.jpg' },
    ] },
    { id: 't3', name: 'Kingsway FC', short: 'KF', color: '#8ea5ff', coach: 'Jamie Cole', venue: 'Kingsway Field', roster: [
      { id: 'p31', name: 'Theo James', number: 7, position: 'Midfielder', image: 'https://randomuser.me/api/portraits/men/15.jpg' },
      { id: 'p32', name: 'Owen Price', number: 5, position: 'Defender', image: 'https://randomuser.me/api/portraits/men/53.jpg' },
    ] },
    { id: 't4', name: 'Eastfield United', short: 'EU', color: '#d88cff', coach: 'Rory Hayes', venue: 'Eastfield Common', roster: [
      { id: 'p41', name: 'Arlo Scott', number: 11, position: 'Forward', image: 'https://randomuser.me/api/portraits/men/18.jpg' },
      { id: 'p42', name: 'Sam Foster', number: 6, position: 'Defender', image: 'https://randomuser.me/api/portraits/men/34.jpg' },
    ] },
    { id: 't5', name: 'West End City', short: 'WC', color: '#55c8b6', coach: 'Dylan Moore', venue: 'West End Stadium', roster: [
      { id: 'p51', name: 'Max Turner', number: 9, position: 'Forward', image: 'https://randomuser.me/api/portraits/men/60.jpg' },
      { id: 'p52', name: 'Jude Palmer', number: 3, position: 'Defender', image: 'https://randomuser.me/api/portraits/men/45.jpg' },
    ] },
    { id: 't6', name: 'Old Town Wanderers', short: 'OT', color: '#ffcf66', coach: 'Alex Morgan', venue: 'Old Town Rec', roster: [
      { id: 'p61', name: 'Kai Lewis', number: 8, position: 'Midfielder', image: 'https://randomuser.me/api/portraits/men/77.jpg' },
      { id: 'p62', name: 'Ben Clarke', number: 1, position: 'Goalkeeper', image: 'https://randomuser.me/api/portraits/men/50.jpg' },
    ] },
  ],
  games: [
    { id: 'g1', homeId: 't1', awayId: 't2', date: dateOffset(-14), time: '14:30', venue: 'Riverside Park', status: 'complete', homeScore: 2, awayScore: 1 },
    { id: 'g2', homeId: 't3', awayId: 't4', date: dateOffset(-14), time: '14:30', venue: 'Kingsway Field', status: 'complete', homeScore: 1, awayScore: 1 },
    { id: 'g3', homeId: 't5', awayId: 't6', date: dateOffset(-7), time: '14:30', venue: 'West End Stadium', status: 'complete', homeScore: 0, awayScore: 2 },
    { id: 'g4', homeId: 't2', awayId: 't3', date: dateOffset(-7), time: '16:00', venue: 'Harbor Ground', status: 'complete', homeScore: 3, awayScore: 1 },
    { id: 'g5', homeId: 't4', awayId: 't1', date: dateOffset(0), time: '14:30', venue: 'Eastfield Common', status: 'live', homeScore: 1, awayScore: 1 },
    { id: 'g6', homeId: 't6', awayId: 't2', date: dateOffset(0), time: '14:30', venue: 'Old Town Rec', status: 'upcoming' },
    { id: 'g7', homeId: 't3', awayId: 't5', date: dateOffset(7), time: '14:30', venue: 'Kingsway Field', status: 'upcoming' },
    { id: 'g8', homeId: 't1', awayId: 't6', date: dateOffset(7), time: '16:00', venue: 'Riverside Park', status: 'upcoming' },
    { id: 'g9', homeId: 't2', awayId: 't4', date: dateOffset(14), time: '14:30', venue: 'Harbor Ground', status: 'upcoming' },
    { id: 'g10', homeId: 't5', awayId: 't1', date: dateOffset(14), time: '16:00', venue: 'West End Stadium', status: 'upcoming' },
  ],
};

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!saved) return seedData;
    const parsed = JSON.parse(saved);
    if (parsed.league?.name === 'Northside Sunday League') parsed.league.name = 'VLSS (Viet League Soccer San Jose)';
    if (typeof parsed.rules !== 'string') parsed.rules = DEFAULT_RULES;
    return parsed;
  } catch {
    return seedData;
  }
}
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const formatDate = (value, options = { weekday: 'short', month: 'short', day: 'numeric' }) => value ? new Date(`${value}T12:00:00`).toLocaleDateString('en-US', options) : 'Date TBD';
const initials = (name = '') => name.split(/\s+/).map((word) => word[0]).join('').slice(0, 2).toUpperCase();
function youtubeEmbedUrl(value) {
  if (!value?.trim()) return '';
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:') return '';
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    let videoId = '';
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (url.pathname === '/watch') videoId = url.searchParams.get('v') || '';
      else videoId = url.pathname.match(/^\/(?:live|embed|shorts)\/([\w-]{11})\/?$/)?.[1] || '';
    } else if (host === 'youtu.be') {
      videoId = url.pathname.match(/^\/([\w-]{11})\/?$/)?.[1] || '';
    }
    return /^[\w-]{11}$/.test(videoId) ? `https://www.youtube-nocookie.com/embed/${videoId}` : '';
  } catch {
    return '';
  }
}

function TeamMark({ team, size = 'normal' }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [team?.logo]);
  return team?.logo && !failed
    ? <img className={`team-mark ${size}`} src={team.logo} alt={`${team.name || 'Team'} logo`} onError={() => setFailed(true)} />
    : <span className={`team-mark ${size}`} style={{ '--team-color': team?.color || '#c5f277' }} aria-label={`${team?.name || 'Team'} logo`}><ShieldCheck /></span>;
}
function Avatar({ player, size = '' }) {
  const [failed, setFailed] = useState(false);
  return player?.image && !failed ? <img className={`avatar ${size}`} src={player.image} alt={player.name} onError={() => setFailed(true)} /> : <span className={`avatar avatar-fallback ${size}`}>{initials(player?.name)}</span>;
}
function StatusPill({ status }) {
  const label = status === 'complete' ? 'Full time' : status === 'live' ? 'Live now' : 'Upcoming';
  return <span className={`status-pill ${status}`}>{status === 'live' && <i />}{label}</span>;
}
function MatchLine({ game, home, away, compact = false, onClick }) {
  const content = <><span className="match-date">{compact ? formatDate(game.date, { month: 'short', day: 'numeric' }) : game.time}</span>
    <span className="match-team"><TeamMark team={home} size="small" /><span>{home?.name || 'Home team'}</span></span>
    <span className="match-score">{game.status === 'upcoming' ? <small>vs</small> : `${game.homeScore} : ${game.awayScore}`}</span>
    <span className="match-team away"><TeamMark team={away} size="small" /><span>{away?.name || 'Away team'}</span></span>
    <span className="match-status"><StatusPill status={game.status} /></span>
    {!compact && <ChevronRight className="match-arrow" size={16} />}</>;
  return onClick ? <button type="button" className={`match-line ${compact ? 'compact' : ''}`} onClick={onClick}>{content}</button> : <div className={`match-line ${compact ? 'compact' : ''}`}>{content}</div>;
}

function calculateStandings(teams, games) {
  const rows = teams.map((team) => {
    const cards = getCardTotals(games, { teamId: team.id });
    return { team, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, points: 0, red: cards.red, yellow: cards.yellow };
  });
  const byId = new Map(rows.map((row) => [row.team.id, row]));
  games.filter((game) => game.status === 'complete' && Number.isFinite(Number(game.homeScore)) && Number.isFinite(Number(game.awayScore))).forEach((game) => {
    const home = byId.get(game.homeId); const away = byId.get(game.awayId);
    if (!home || !away) return;
    const hs = Number(game.homeScore); const as = Number(game.awayScore);
    home.played += 1; away.played += 1; home.gf += hs; home.ga += as; away.gf += as; away.ga += hs;
    if (hs > as) { home.won += 1; home.points += 3; away.lost += 1; }
    else if (hs < as) { away.won += 1; away.points += 3; home.lost += 1; }
    else { home.drawn += 1; away.drawn += 1; home.points += 1; away.points += 1; }
  });

  const completeGames = games.filter((game) =>
    game.status === 'complete' && Number.isFinite(Number(game.homeScore)) && Number.isFinite(Number(game.awayScore))
  );
  const pointGroups = new Map();
  rows.forEach((row) => {
    if (!pointGroups.has(row.points)) pointGroups.set(row.points, []);
    pointGroups.get(row.points).push(row);
  });

  const headToHeadPoints = new Map();
  pointGroups.forEach((group) => {
    const tiedIds = new Set(group.map((row) => row.team.id));
    group.forEach((row) => headToHeadPoints.set(row.team.id, 0));
    completeGames.forEach((game) => {
      if (!tiedIds.has(game.homeId) || !tiedIds.has(game.awayId)) return;
      const home = byId.get(game.homeId); const away = byId.get(game.awayId);
      if (!home || !away) return;
      const hs = Number(game.homeScore); const as = Number(game.awayScore);
      if (hs > as) headToHeadPoints.set(home.team.id, (headToHeadPoints.get(home.team.id) || 0) + 3);
      else if (hs < as) headToHeadPoints.set(away.team.id, (headToHeadPoints.get(away.team.id) || 0) + 3);
      else {
        headToHeadPoints.set(home.team.id, (headToHeadPoints.get(home.team.id) || 0) + 1);
        headToHeadPoints.set(away.team.id, (headToHeadPoints.get(away.team.id) || 0) + 1);
      }
    });
  });

  return rows.sort((a, b) => {
    // League points rank first; subsequent comparisons are the tie-break order.
    if (b.points !== a.points) return b.points - a.points;
    // Head-to-head points among teams tied on league points.
    if ((headToHeadPoints.get(b.team.id) || 0) !== (headToHeadPoints.get(a.team.id) || 0)) {
      return (headToHeadPoints.get(b.team.id) || 0) - (headToHeadPoints.get(a.team.id) || 0);
    }
    const goalDifferenceA = a.gf - a.ga;
    const goalDifferenceB = b.gf - b.ga;
    // Final goal difference, then total goals scored.
    if (goalDifferenceB !== goalDifferenceA) return goalDifferenceB - goalDifferenceA;
    if (b.gf !== a.gf) return b.gf - a.gf;
    // Fewer disciplinary cards rank higher.
    if (a.red !== b.red) return a.red - b.red;
    if (a.yellow !== b.yellow) return a.yellow - b.yellow;
    return a.team.name.localeCompare(b.team.name);
  }).map((row, index) => ({ ...row, rank: index + 1, gd: row.gf - row.ga }));
}
function getCardTotals(games, { teamId, playerId } = {}) {
  return games.reduce((totals, game) => {
    (game.cards || []).forEach((card) => {
      if (teamId && card.teamId !== teamId) return;
      if (playerId && card.playerId !== playerId) return;
      totals.yellow += Math.max(0, Number(card.yellow) || 0);
      totals.red += Math.max(0, Number(card.red) || 0);
    });
    return totals;
  }, { yellow: 0, red: 0 });
}

const PAGE_ROUTES = {
  'Overview': '/',
  'Scoreboard': '/scoreboard',
  'Fixtures': '/fixtures',
  'Standings': '/standings',
  'Statistics': '/statistics',
  'Teams & players': '/teams',
  'League rules': '/rules',
  'League settings': '/settings',
};

const PATH_PAGES = Object.fromEntries(Object.entries(PAGE_ROUTES).map(([page, path]) => [path, page]));

function getPathRoute() {
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  if (pathname.startsWith('/teams/')) {
    const segments = pathname.split('/').filter(Boolean);
    if (segments.length >= 4 && segments[2] === 'players') {
      return { page: 'Player profile', profileSelection: { type: 'player', teamId: segments[1], playerId: segments[3] } };
    }
    if (segments.length >= 2) {
      return { page: 'Team profile', profileSelection: { type: 'team', teamId: segments[1] } };
    }
  }
  return { page: PATH_PAGES[pathname] || 'Overview', profileSelection: null };
}

function navigateTo(path) {
  if (window.location.pathname !== path) window.history.pushState({}, '', path);
}

export default function App() {
  const initialRoute = getPathRoute();
  const [data, setData] = useState(loadData);
  const [page, setPage] = useState(initialRoute.page);
  const [profileSelection, setProfileSelection] = useState(initialRoute.profileSelection);
  const [modal, setModal] = useState(null);
  const [search, setSearch] = useState('');
  const [mobileNav, setMobileNav] = useState(false);
  const [notice, setNotice] = useState('');
  const [gameFilter, setGameFilter] = useState('All fixtures');
  const [settingsDraft, setSettingsDraft] = useState(data.league);
  const [authUser, setAuthUser] = useState(null);
  const [isLeagueAdmin, setIsLeagueAdmin] = useState(false);
  const [passwordRecovery, setPasswordRecovery] = useState(false);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [authModal, setAuthModal] = useState(false);
  const [cloudStatus, setCloudStatus] = useState(isSupabaseConfigured ? 'connecting' : 'local');
  const cloudReady = useRef(false);
  const lastCloudState = useRef('');
  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }, [data]);
  useEffect(() => {
    const syncRoute = () => {
      const route = getPathRoute();
      setPage(route.page);
      setProfileSelection(route.profileSelection);
      setModal(null);
    };
    window.addEventListener('popstate', syncRoute);
    syncRoute();
    return () => window.removeEventListener('popstate', syncRoute);
  }, []);
  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;
    let active = true;
    supabase.auth.getSession().then(({ data: sessionData }) => {
      if (active) { setAuthUser(sessionData.session?.user || null); setAuthReady(true); }
    }).catch(() => { if (active) setAuthReady(true); });
    const { data: authSubscription } = supabase.auth.onAuthStateChange((event, session) => {
      setAuthUser(session?.user || null);
      setAuthReady(true);
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true);
    });
    return () => { active = false; authSubscription.subscription.unsubscribe(); };
  }, []);
  useEffect(() => {
    if (!isSupabaseConfigured || !authReady) return undefined;
    let active = true;
    cloudReady.current = false;
    setCloudStatus('connecting');
    const loadSharedState = async () => {
      let authorizedAdmin = false;
      if (authUser) {
        try {
          authorizedAdmin = await checkLeagueAdmin();
          if (!active) return;
          setIsLeagueAdmin(authorizedAdmin);
        } catch (error) {
          if (!active) return;
          setIsLeagueAdmin(false);
          throw error;
        }
      } else {
        setIsLeagueAdmin(false);
      }
      const remoteState = await fetchLeagueState();
      if (!active) return;
      if (remoteState) {
        lastCloudState.current = JSON.stringify(remoteState);
        setData(remoteState);
      } else if (authUser && authorizedAdmin) {
        const initialState = loadData();
        await saveLeagueState(initialState);
        if (!active) return;
        lastCloudState.current = JSON.stringify(initialState);
        setData(initialState);
      } else {
        lastCloudState.current = '';
      }
      cloudReady.current = true;
      setCloudStatus(remoteState || authorizedAdmin ? 'connected' : 'empty');
    };
    loadSharedState().catch((error) => {
      if (!active) return;
      cloudReady.current = true;
      setCloudStatus('error');
      console.error('Unable to load VLSS cloud data:', error.message);
    });
    const channel = subscribeToLeagueState((remoteState) => {
      if (!active) return;
      lastCloudState.current = JSON.stringify(remoteState);
      setData(remoteState);
    });
    return () => { active = false; supabase.removeChannel(channel); cloudReady.current = false; };
  }, [authReady, authUser]);
  useEffect(() => {
    if (!isSupabaseConfigured || !authUser || !isLeagueAdmin || !cloudReady.current) return undefined;
    const serialized = JSON.stringify(data);
    if (serialized === lastCloudState.current) return undefined;
    const timer = setTimeout(() => {
      saveLeagueState(data).then(() => {
        lastCloudState.current = serialized;
        setCloudStatus('connected');
      }).catch((error) => {
        setCloudStatus('error');
        console.error('Unable to save VLSS cloud data:', error.message);
      });
    }, 350);
    return () => clearTimeout(timer);
  }, [data, authUser, isLeagueAdmin]);
  useEffect(() => { if (!notice) return undefined; const timer = setTimeout(() => setNotice(''), 2600); return () => clearTimeout(timer); }, [notice]);
  const teamById = useMemo(() => Object.fromEntries(data.teams.map((team) => [team.id, team])), [data.teams]);
  const standings = useMemo(() => calculateStandings(data.teams, data.games), [data.teams, data.games]);
  const gamesByDate = useMemo(() => [...data.games].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)), [data.games]);
  const upcomingGame = gamesByDate.find((game) => game.status !== 'complete');
  const liveGame = data.games.find((game) => game.status === 'live');
  const completedGames = data.games.filter((game) => game.status === 'complete');
  const totalGoals = completedGames.reduce((sum, game) => sum + Number(game.homeScore || 0) + Number(game.awayScore || 0), 0);
  const totalPlayers = data.teams.reduce((sum, team) => sum + team.roster.length, 0);
  const navGroups = [
    { label: 'League', items: [{ title: 'Overview', icon: LayoutDashboard }, { title: 'Scoreboard', icon: Goal }, { title: 'Fixtures', icon: CalendarDays }, { title: 'Standings', icon: Trophy }, { title: 'Statistics', icon: Activity }] },
    { label: 'Management', items: [{ title: 'Teams & players', icon: Users }, { title: 'League rules', icon: FileText }, { title: 'League settings', icon: Settings2 }] },
  ];
  const notify = (text) => setNotice(text);
  const isSignedInAdmin = Boolean(isSupabaseConfigured && authUser && isLeagueAdmin);
  const requireAdmin = () => {
    if (isSignedInAdmin) return true;
    if (!isSupabaseConfigured || !authUser) setAuthModal(true);
    notify(!isSupabaseConfigured ? 'Connect Supabase and sign in as an authorized admin to make updates' : authUser ? 'This signed-in account is not authorized to manage the league' : 'Sign in with an authorized league admin account to make updates');
    return false;
  };
  const changePage = (title) => {
    setPage(title);
    setProfileSelection(null);
    setMobileNav(false);
    navigateTo(PAGE_ROUTES[title] || '/');
    if (title === 'League settings') setSettingsDraft(data.league);
  };
  const openTeamProfile = (team) => {
    if (!team) return;
    setProfileSelection({ type: 'team', teamId: team.id });
    setPage('Team profile');
    navigateTo(`/teams/${encodeURIComponent(team.id)}`);
    setMobileNav(false);
  };
  const openPlayerProfile = (team, player) => {
    if (!team || !player) return;
    setProfileSelection({ type: 'player', teamId: team.id, playerId: player.id });
    setPage('Player profile');
    navigateTo(`/teams/${encodeURIComponent(team.id)}/players/${encodeURIComponent(player.id)}`);
    setMobileNav(false);
  };
  const updateRules = (rules) => {
    if (!requireAdmin()) return;
    setData((current) => ({ ...current, rules }));
    notify('League rules published');
  };
  const updateTeam = (team) => {
    if (!requireAdmin()) return;
    setData((current) => ({ ...current, teams: current.teams.some((item) => item.id === team.id) ? current.teams.map((item) => item.id === team.id ? team : item) : [...current.teams, team] }));
    setModal(null); notify('Team details saved');
  };
  const removeTeam = (id) => {
    if (!requireAdmin()) return;
    setData((current) => ({ ...current, teams: current.teams.filter((team) => team.id !== id), games: current.games.filter((game) => game.homeId !== id && game.awayId !== id) }));
    setModal(null); notify('Team and its fixtures removed');
  };
  const updatePlayer = (teamId, player) => {
    if (!requireAdmin()) return;
    setData((current) => ({ ...current, teams: current.teams.map((team) => team.id !== teamId ? team : ({ ...team, roster: team.roster.some((item) => item.id === player.id) ? team.roster.map((item) => item.id === player.id ? player : item) : [...team.roster, player] })) }));
    setModal((current) => current?.type === 'player' ? { type: 'team', team: data.teams.find((team) => team.id === teamId) } : current);
    notify('Roster saved');
  };
  const updateTeamLogo = async (team, file) => {
    if (!requireAdmin()) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      notify('Choose a JPG, PNG, or WebP image under 5 MB.'); return;
    }
    try {
      const logo = await uploadTeamLogo(file);
      if (!requireAdmin()) return;
      setData((current) => ({ ...current, teams: current.teams.map((item) => item.id === team.id ? { ...item, logo } : item) }));
      notify('Team profile image updated');
    } catch (error) { throw new Error(error.message || 'Unable to upload the team image'); }
  };
  const updatePlayerPortrait = async (team, player, file) => {
    if (!requireAdmin()) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      notify('Choose a JPG, PNG, or WebP image under 5 MB.'); return;
    }
    try {
      const image = await uploadPlayerPortrait(file);
      if (!requireAdmin()) return;
      setData((current) => ({ ...current, teams: current.teams.map((item) => item.id !== team.id ? item : ({ ...item, roster: item.roster.map((member) => member.id === player.id ? { ...member, image } : member) })) }));
      notify('Player profile image updated');
    } catch (error) { throw new Error(error.message || 'Unable to upload the player image'); }
  };
  const removePlayer = (teamId, playerId) => {
    if (!requireAdmin()) return;
    setData((current) => ({ ...current, teams: current.teams.map((team) => team.id === teamId ? { ...team, roster: team.roster.filter((player) => player.id !== playerId) } : team) }));
    setModal((current) => ({ type: 'team', team: data.teams.find((team) => team.id === teamId) }));
    notify('Player removed from roster');
  };
  const updateGame = (game) => {
    if (!requireAdmin()) return;
    setData((current) => ({ ...current, games: current.games.some((item) => item.id === game.id) ? current.games.map((item) => item.id === game.id ? game : item) : [...current.games, game] }));
    setModal(null); notify('Fixture saved');
  };
  const updateScore = (game, homeScore, awayScore, status = 'complete', streamUrl = game.streamUrl || '', cards = game.cards || [], goals = game.goals || []) => {
    updateGame({ ...game, homeScore: Number(homeScore), awayScore: Number(awayScore), status, streamUrl, cards, goals });
  };
  const deleteGame = (gameId) => {
    if (!requireAdmin()) return;
    setData((current) => ({ ...current, games: current.games.filter((game) => game.id !== gameId) }));
    setModal(null); notify('Fixture removed');
  };
  const filteredTeams = data.teams.filter((team) => `${team.name} ${team.coach}`.toLowerCase().includes(search.toLowerCase()));
  const filteredGames = gamesByDate.filter((game) => gameFilter === 'All fixtures' || (gameFilter === 'Upcoming' ? game.status === 'upcoming' : gameFilter === 'Completed' ? game.status === 'complete' : game.status === 'live'));
  const profileTeam = data.teams.find((team) => team.id === profileSelection?.teamId);
  const profilePlayer = profileTeam?.roster.find((player) => player.id === profileSelection?.playerId);

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? 'open' : ''}`}>
      <div className="brand"><img className="brand-logo" src="/vlss-logo.png" alt="VLSS Viet League Soccer crest" /><span>VLSS<small>Viet League Soccer</small></span><button className="mobile-close icon-button" onClick={() => setMobileNav(false)} aria-label="Close menu"><X size={18} /></button></div>
      <div className="league-switcher"><span className="league-avatar">NS</span><span className="league-meta"><strong>{data.league.name}</strong><small>{data.league.season} season</small></span><ChevronDown size={15} /></div>
      <nav className="side-nav">{navGroups.map((group) => <div className="nav-group" key={group.label}><span className="nav-label">{group.label}</span>{group.items.map(({ title, icon: Icon }) => <button key={title} className={`nav-item ${(page === title || (title === 'Teams & players' && (page === 'Team profile' || page === 'Player profile'))) ? 'active' : ''}`} onClick={() => changePage(title)}><Icon size={18} strokeWidth={1.9} /><span>{title}</span>{title === 'Fixtures' && <span className="nav-count">{data.games.filter((game) => game.status !== 'complete').length}</span>}</button>)}</div>)}</nav>
      <div className="sidebar-bottom"><div className="season-card"><div className="season-card-icon"><ShieldCheck size={18} /></div><strong>Season in play</strong><p>Keep your league moving. Your next matchday is just around the corner.</p><button onClick={() => changePage('Fixtures')}>View schedule <ArrowRight size={14} /></button></div><button className="profile-button" onClick={() => authUser ? supabase.auth.signOut() : setAuthModal(true)}><span className="profile-avatar">{authUser ? initials(authUser.email || 'Admin') : <Shield size={18} />}</span><span><strong>{authUser ? authUser.email : 'Sign in'}</strong><small>{isLeagueAdmin ? 'Signed in · League admin' : authUser ? 'Signed in · Read only' : 'Not signed in'}</small></span><Ellipsis size={18} /></button></div>
    </aside>
    {mobileNav && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
    <main className="main-area">
      <header className="topbar"><button className="icon-button menu-button" onClick={() => setMobileNav(true)} aria-label="Open menu"><Menu size={21} /></button><div className="breadcrumb">{data.league.name} <ChevronRight size={14} /> <strong>{page}</strong></div><div className="top-actions"><label className="search-box"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search league..." /></label><button className="help-button" onClick={() => notify('Tip: use the management pages to edit league data.')} aria-label="Help"><CircleHelp size={18} /></button><span className="top-divider" /><button className="top-admin" onClick={() => authUser ? supabase.auth.signOut() : setAuthModal(true)}><span className="top-admin-avatar">{authUser ? initials(authUser.email || 'Admin') : <Shield size={15} />}</span><span>{authUser ? 'Sign out' : 'Sign in'}</span><ChevronDown size={14} /></button></div></header>
      <div className="page-content">
        {page === 'Overview' && <OverviewPage isAdmin={isSignedInAdmin} data={data} standings={standings} teamById={teamById} games={gamesByDate} liveGame={liveGame} upcomingGame={upcomingGame} completedGames={completedGames} totalGoals={totalGoals} totalPlayers={totalPlayers} onNavigate={changePage} onSelectGame={(game) => setModal({ type: 'score', game })} onAddGame={() => setModal({ type: 'game' })} />}
        {page === 'Scoreboard' && <ScoreboardPage isAdmin={isSignedInAdmin} games={gamesByDate} teamById={teamById} onScore={(game) => setModal({ type: 'score', game })} onAddGame={() => setModal({ type: 'game' })} />}
        {page === 'Fixtures' && <FixturesPage isAdmin={isSignedInAdmin} games={filteredGames} teamById={teamById} filter={gameFilter} setFilter={setGameFilter} onAdd={() => setModal({ type: 'game' })} onEdit={(game) => setModal({ type: 'game', game })} onScore={(game) => setModal({ type: 'score', game })} />}
        {page === 'Teams & players' && <TeamsPage isAdmin={isSignedInAdmin} teams={filteredTeams} allTeams={data.teams} games={data.games} search={search} onAdd={() => setModal({ type: 'team' })} onEdit={(team) => setModal({ type: 'team', team })} onOpenTeam={openTeamProfile} />}
        {page === 'Team profile' && profileTeam && <TeamProfilePage team={profileTeam} games={data.games} teamById={teamById} standings={standings} isAdmin={isSignedInAdmin} onBack={() => changePage('Teams & players')} onOpenPlayer={(player) => openPlayerProfile(profileTeam, player)} onUpload={(file) => updateTeamLogo(profileTeam, file)} />}
        {page === 'Player profile' && profileTeam && profilePlayer && <PlayerProfilePage team={profileTeam} player={profilePlayer} games={data.games} isAdmin={isSignedInAdmin} onBack={() => openTeamProfile(profileTeam)} onUpload={(file) => updatePlayerPortrait(profileTeam, profilePlayer, file)} />}
        {page === 'Standings' && <StandingsPage standings={standings} games={data.games} league={data.league} />}
        {page === 'Statistics' && <StatisticsPage teams={data.teams} standings={standings} games={data.games} totalGoals={totalGoals} totalPlayers={totalPlayers} />}
        {page === 'League rules' && <Suspense fallback={<div className="panel rules-loading">Loading league rules…</div>}><RulesPage rules={data.rules || DEFAULT_RULES} isAdmin={isSignedInAdmin} onSave={updateRules} /></Suspense>}
        {page === 'League settings' && <SettingsPage league={settingsDraft} setLeague={setSettingsDraft} isAdmin={isSignedInAdmin} onSave={() => { if (!requireAdmin()) return; setData((current) => ({ ...current, league: settingsDraft })); notify('League settings updated'); }} onReset={() => { if (!requireAdmin()) return; if (window.confirm('Restore all sample teams, players, fixtures, and settings?')) { setData(seedData); setSettingsDraft(seedData.league); notify('Demo league restored'); } }} />}
      </div>
      <footer className="page-footer"><span>© 2026 VLSS League Manager</span><span><span className={`online-dot ${cloudStatus === 'error' ? 'offline' : ''}`} /> {cloudStatus === 'local' ? 'Saved on this device' : cloudStatus === 'connecting' ? 'Connecting to league cloud…' : cloudStatus === 'error' ? 'Cloud sync unavailable' : cloudStatus === 'empty' ? 'Cloud league needs admin setup' : isLeagueAdmin ? 'Synced across league devices' : 'Live league data · read only'}</span></footer>
    </main>
    {modal && <ModalHost modal={modal} teams={data.teams} games={data.games} isAdmin={isSignedInAdmin} onClose={() => setModal(null)} onSaveTeam={updateTeam} onRemoveTeam={removeTeam} onSavePlayer={updatePlayer} onRemovePlayer={removePlayer} onSaveGame={updateGame} onSaveScore={updateScore} onRemoveGame={deleteGame} />}
    {(authModal || passwordRecovery) && <AdminAuthModal recoveryMode={passwordRecovery} onClose={() => { setAuthModal(false); setPasswordRecovery(false); }} onPasswordUpdated={() => { setAuthModal(false); setPasswordRecovery(false); notify('Password updated'); }} onSignedIn={(user) => { setAuthUser(user); setAuthModal(false); notify('Signed in successfully'); }} />}
    {notice && <div className="toast"><span><Check size={16} /></span>{notice}</div>}
  </div>;
}

function PageTitle({ eyebrow, title, subtitle, action }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{subtitle}</p></div>{action && <div className="heading-actions">{action}</div>}</div>;
}
function OverviewPage({ isAdmin, data, standings, teamById, games, liveGame, upcomingGame, completedGames, totalGoals, totalPlayers, onNavigate, onSelectGame, onAddGame }) {
  const nextGames = games.filter((game) => game.status !== 'complete').slice(0, 4);
  const recent = [...completedGames].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const progress = Math.max(6, Math.min(100, (completedGames.length / Math.max(1, data.games.length)) * 100));
  return <>
    <PageTitle eyebrow={`${data.league.season} · league overview`} title={isAdmin ? 'Good afternoon, Hoang' : 'Good afternoon'} subtitle="Here's what's happening across your league this week." action={<><button className="button button-secondary" onClick={() => onNavigate('Fixtures')}><CalendarDays size={16} /> Matchday planner</button>{isAdmin && <button className="button button-primary" onClick={onAddGame}><Plus size={17} /> Schedule a game</button>}</>} />
    <div className="welcome-banner"><div className="banner-text"><span className="banner-tag"><span className="pulse-dot" /> THE SEASON IS UNDERWAY</span><h2>Every match tells<br />a <em>story.</em></h2><p>{data.league.name} · {formatDate(data.league.start, { month: 'long', day: 'numeric' })} — {formatDate(data.league.end, { month: 'long', day: 'numeric', year: 'numeric' })}</p><button onClick={() => onNavigate('Standings')}>Explore the league <ArrowRight size={15} /></button></div><div className="banner-art"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="ball-graphic"><span /><span /><span /><span /><span /><span /></div><div className="banner-stats"><strong>{data.teams.length}</strong><span>teams in play</span></div></div></div>
    <div className="metric-grid"><MetricCard label="League teams" value={data.teams.length} sub="Ready for matchday" icon={Shield} tone="lime" /><MetricCard label="Registered players" value={totalPlayers} sub="Across all squads" icon={Users} tone="lavender" /><MetricCard label="Games played" value={completedGames.length} sub={`of ${data.games.length} scheduled`} icon={Flag} tone="peach" /><MetricCard label="Goals scored" value={totalGoals} sub={completedGames.length ? `${(totalGoals / completedGames.length).toFixed(1)} per game` : 'No results yet'} icon={Goal} tone="blue" /></div>
    <div className="overview-grid"><section className="panel live-panel"><div className="panel-heading"><div><span className="section-kicker">ON THE PITCH</span><h3>{liveGame ? 'Live scoreboard' : 'Matchday focus'}</h3></div><button className="text-button" onClick={() => onNavigate('Fixtures')}>All fixtures <ArrowRight size={14} /></button></div>{liveGame ? <LiveScore game={liveGame} home={teamById[liveGame.homeId]} away={teamById[liveGame.awayId]} onClick={isAdmin ? () => onSelectGame(liveGame) : undefined} /> : upcomingGame ? <div className="focus-card"><div className="focus-card-top"><StatusPill status="upcoming" /><span>{formatDate(upcomingGame.date)}</span></div><div className="focus-teams"><TeamFocus team={teamById[upcomingGame.homeId]} /><span className="versus">VS</span><TeamFocus team={teamById[upcomingGame.awayId]} /></div><div className="focus-info"><span><Clock3 size={14} /> {upcomingGame.time}</span><span><Flag size={14} /> {upcomingGame.venue}</span></div></div> : <EmptyState title="No games on the board" detail="Add a fixture to get the season rolling." action={isAdmin ? 'Schedule a game' : undefined} onClick={onAddGame} />}</section>
      <section className="panel progress-panel"><div className="panel-heading"><div><span className="section-kicker">SEASON SNAPSHOT</span><h3>League progress</h3></div><span className="icon-tile lime"><Trophy size={18} /></span></div><div className="progress-summary"><strong>{Math.round(progress)}<small>%</small></strong><span>season complete</span></div><div className="progress-track"><span style={{ width: `${progress}%` }} /></div><div className="season-dates"><span><i className="date-dot start" />Season kickoff<strong>{formatDate(data.league.start, { month: 'short', day: 'numeric' })}</strong></span><span><i className="date-dot end" />Final whistle<strong>{formatDate(data.league.end, { month: 'short', day: 'numeric' })}</strong></span></div><div className="next-game-callout"><span className="callout-icon"><CalendarDays size={16} /></span><span><strong>{upcomingGame ? 'Next matchday' : 'Set your next matchday'}</strong><small>{upcomingGame ? formatDate(upcomingGame.date, { weekday: 'long', month: 'long', day: 'numeric' }) : 'Add a fixture to your schedule'}</small></span>{upcomingGame && <ArrowRight size={15} />}</div></section></div>
    <div className="overview-grid lower-grid"><section className="panel"><div className="panel-heading"><div><span className="section-kicker">THE TABLE</span><h3>Top of the league</h3></div><button className="text-button" onClick={() => onNavigate('Standings')}>Full standings <ArrowRight size={14} /></button></div><StandingsTable rows={standings.slice(0, 4)} compact /></section><section className="panel fixtures-panel"><div className="panel-heading"><div><span className="section-kicker">COMING UP</span><h3>Fixture list</h3></div><button className="text-button" onClick={() => onNavigate('Fixtures')}>View schedule <ArrowRight size={14} /></button></div>{nextGames.length ? <div className="mini-fixtures">{nextGames.map((game) => <MatchLine key={game.id} game={game} home={teamById[game.homeId]} away={teamById[game.awayId]} compact onClick={isAdmin ? () => onSelectGame(game) : undefined} />)}</div> : <EmptyState title="No upcoming fixtures" detail="Your schedule is ready for the next game." action={isAdmin ? 'Add fixture' : undefined} onClick={onAddGame} />}{recent.length > 0 && <div className="recent-summary"><span>RECENT RESULT</span><strong>{teamById[recent[0].homeId]?.short} {recent[0].homeScore} — {recent[0].awayScore} {teamById[recent[0].awayId]?.short}</strong><small>{formatDate(recent[0].date)}</small></div>}</section></div>
  </>;
}
function MetricCard({ label, value, sub, icon: Icon, tone }) { return <div className="metric-card"><div className={`metric-icon ${tone}`}><Icon size={18} /></div><span className="metric-label">{label}</span><div className="metric-value">{value}</div><span className="metric-sub"><span className="metric-indicator">↗</span> {sub}</span></div>; }
function TeamFocus({ team }) { return <div className="team-focus"><TeamMark team={team} size="large" /><strong>{team?.name || 'Team TBD'}</strong><small>{team?.short || '—'}</small></div>; }
function LiveScore({ game, home, away, onClick }) { const content = <><div className="live-score-top"><StatusPill status="live" /><span><span className="pulse-dot" /> 2ND HALF · 68′</span></div><div className="live-score-teams"><div><TeamMark team={home} size="large" /><strong>{home?.name}</strong></div><b>{game.homeScore} <i>:</i> {game.awayScore}</b><div><TeamMark team={away} size="large" /><strong>{away?.name}</strong></div></div><span className="live-score-bottom">{game.venue} {onClick && <ChevronRight size={14} />}</span></>; return onClick ? <button className="live-score" onClick={onClick}>{content}</button> : <div className="live-score live-score-static">{content}</div>; }
function StandingsTable({ rows, compact = false }) { return <div className={`standings-table-wrap ${compact ? 'compact' : ''}`}><table className="standings-table"><thead><tr><th className="pos-col">#</th><th>Club</th><th>PL</th><th>W</th><th>D</th><th>L</th><th>GF</th><th>GA</th><th>GD</th><th className="points-col">PTS</th></tr></thead><tbody>{rows.map((row) => <tr key={row.team.id}><td className="position">{row.rank < 4 && <span className={`rank-dot rank-${row.rank}`} />}{row.rank}</td><td><span className="club-cell"><TeamMark team={row.team} size="table" /><strong>{row.team.name}</strong></span></td><td>{row.played}</td><td>{row.won}</td><td>{row.drawn}</td><td>{row.lost}</td><td>{row.gf}</td><td>{row.ga}</td><td className={row.gd > 0 ? 'positive' : row.gd < 0 ? 'negative' : ''}>{row.gd > 0 ? `+${row.gd}` : row.gd}</td><td className="points">{row.points}</td></tr>)}</tbody></table></div>; }
function EmptyState({ title, detail, action, onClick }) { return <div className="empty-state"><span className="empty-icon"><CalendarDays size={20} /></span><strong>{title}</strong><p>{detail}</p>{action && <button className="text-button" onClick={onClick}>{action} <ArrowRight size={14} /></button>}</div>; }
function CardTotals({ totals }) { return <span className="card-totals"><span className="yellow-card-count" title="Yellow cards">{totals.yellow} Y</span><span className="red-card-count" title="Red cards">{totals.red} R</span></span>; }
function MatchEventsSummary({ game, home, away }) {
  const teams = [home, away].filter(Boolean);
  const playerName = (teamId, playerId) => teams.find((team) => team.id === teamId)?.roster?.find((player) => player.id === playerId)?.name || 'Unknown player';
  const goals = (game.goals || []).filter((goal) => Number(goal.count) > 0);
  const yellowCards = (game.cards || []).filter((card) => Number(card.yellow) > 0);
  const redCards = (game.cards || []).filter((card) => Number(card.red) > 0);
  if (!goals.length && !yellowCards.length && !redCards.length) return null;
  return <div className="match-events-summary">
    {goals.length > 0 && <span><Goal size={12} /><strong>Goals:</strong> {goals.map((goal) => `${playerName(goal.teamId, goal.playerId)}${Number(goal.count) > 1 ? ` ×${goal.count}` : ''}`).join(', ')}</span>}
    {yellowCards.length > 0 && <span><i className="event-yellow-card" /><strong>Yellow:</strong> {yellowCards.map((card) => `${playerName(card.teamId, card.playerId)}${Number(card.yellow) > 1 ? ` ×${card.yellow}` : ''}`).join(', ')}</span>}
    {redCards.length > 0 && <span><i className="event-red-card" /><strong>Red:</strong> {redCards.map((card) => `${playerName(card.teamId, card.playerId)}${Number(card.red) > 1 ? ` ×${card.red}` : ''}`).join(', ')}</span>}
  </div>;
}

function ScoreboardPage({ isAdmin, games, teamById, onScore, onAddGame }) {
  const liveGames = games.filter((game) => game.status === 'live');
  const todaysGames = games.filter((game) => game.date === dateOffset(0));
  const boardGames = todaysGames.length ? todaysGames : games.filter((game) => game.status !== 'complete').slice(0, 4);
  return <><PageTitle eyebrow="MATCH CENTER" title="Scoreboard" subtitle="Live scores and matchday results." action={isAdmin && <button className="button button-primary" onClick={onAddGame}><Plus size={17} /> Schedule a game</button>} />
    <div className="scoreboard-banner"><div><span className="banner-tag"><span className="pulse-dot" /> LIVE MATCH CENTER</span><h2>{liveGames.length ? `${liveGames.length} game${liveGames.length === 1 ? '' : 's'} in play` : 'The pitch is quiet.'}</h2><p>{liveGames.length ? 'Live match scores and streams.' : 'Live scores will show here when a match kicks off.'}</p></div><div className="scoreboard-banner-icon"><Goal size={43} /></div></div>
    {liveGames.length > 0 && <section className="scoreboard-live-grid">{liveGames.map((game) => <div className="scoreboard-live-card" key={game.id}><LiveScore game={game} home={teamById[game.homeId]} away={teamById[game.awayId]} onClick={isAdmin ? () => onScore(game) : undefined} />{game.streamUrl && youtubeEmbedUrl(game.streamUrl) && <div className="scoreboard-stream"><div className="stream-heading"><span className="stream-live-indicator"><i /> LIVE STREAM</span><span>{teamById[game.homeId]?.short} vs {teamById[game.awayId]?.short}</span></div><div className="stream-frame"><iframe src={youtubeEmbedUrl(game.streamUrl)} title={`${teamById[game.homeId]?.name} vs ${teamById[game.awayId]?.name} live stream`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /></div></div>}</div>)}</section>}
    <section className="panel scoreboard-panel"><div className="panel-heading"><div><span className="section-kicker">{todaysGames.length ? 'TODAY ON THE PITCH' : 'UP NEXT'}</span><h3>{todaysGames.length ? formatDate(dateOffset(0), { weekday: 'long', month: 'long', day: 'numeric' }) : 'Next fixtures'}</h3></div><span className="table-updated"><span className="online-dot" /> Scores update standings</span></div>{boardGames.length ? <div className="scoreboard-list">{boardGames.map((game) => <div className="scoreboard-row" key={game.id}><div className="scoreboard-time"><span>{game.time}</span><small>{game.status === 'live' ? 'LIVE' : game.status === 'complete' ? 'FT' : 'KICKOFF'}</small></div>{isAdmin ? <button className="scoreboard-match" onClick={() => onScore(game)}><span className="scoreboard-team"><TeamMark team={teamById[game.homeId]} size="normal" /><strong>{teamById[game.homeId]?.name || 'Home team'}</strong><b>{game.status === 'upcoming' ? '—' : game.homeScore}</b></span><span className="scoreboard-separator">:</span><span className="scoreboard-team"><TeamMark team={teamById[game.awayId]} size="normal" /><strong>{teamById[game.awayId]?.name || 'Away team'}</strong><b>{game.status === 'upcoming' ? '—' : game.awayScore}</b></span></button> : <div className="scoreboard-match"><span className="scoreboard-team"><TeamMark team={teamById[game.homeId]} size="normal" /><strong>{teamById[game.homeId]?.name || 'Home team'}</strong><b>{game.status === 'upcoming' ? '—' : game.homeScore}</b></span><span className="scoreboard-separator">:</span><span className="scoreboard-team"><TeamMark team={teamById[game.awayId]} size="normal" /><strong>{teamById[game.awayId]?.name || 'Away team'}</strong><b>{game.status === 'upcoming' ? '—' : game.awayScore}</b></span></div>}<div className="scoreboard-venue"><Flag size={13} />{game.venue || 'Venue TBC'}</div>{isAdmin && <button className="button button-secondary scoreboard-action" onClick={() => onScore(game)}>{game.status === 'upcoming' ? 'Start match' : 'Update score'} <ArrowRight size={13} /></button>}</div>)}</div> : <EmptyState title="No matches to show" detail="No scheduled matches to display." action={isAdmin ? 'Schedule a game' : undefined} onClick={onAddGame} />}</section>
    {isAdmin && <div className="scoreboard-hint"><Trophy size={15} /><span>Mark a match <strong>Full time</strong> to update league standings and season statistics.</span></div>}
  </>;
}

function FixturesPage({ isAdmin, games, teamById, filter, setFilter, onAdd, onEdit, onScore }) {
  const filters = ['All fixtures', 'Upcoming', 'Live', 'Completed'];
  const grouped = games.reduce((result, game) => { (result[game.date] ||= []).push(game); return result; }, {});
  return <><PageTitle eyebrow="MATCH CENTER" title="Fixtures & results" subtitle="Every kickoff, result, and game-day detail in one place." action={isAdmin && <button className="button button-primary" onClick={onAdd}><Plus size={17} /> Add fixture</button>} />
    <div className="filter-toolbar"><div className="filter-tabs">{filters.map((item) => <button key={item} className={filter === item ? 'selected' : ''} onClick={() => setFilter(item)}>{item}{item === 'Live' && <span className="filter-live-dot" />}</button>)}</div>{isAdmin && <button className="button button-secondary small-button" onClick={onAdd}><SlidersHorizontal size={15} /> Manage schedule</button>}</div>
    {Object.keys(grouped).length ? <div className="fixture-groups">{Object.entries(grouped).map(([date, dayGames]) => <section className="panel fixture-day" key={date}><div className="fixture-day-heading"><div className="fixture-calendar-icon"><CalendarDays size={17} /></div><div><strong>{formatDate(date, { weekday: 'long', month: 'long', day: 'numeric' })}</strong><small>{dayGames.length} {dayGames.length === 1 ? 'fixture' : 'fixtures'}</small></div><span className="day-rule" /></div><div className="fixture-list">{dayGames.map((game) => <div className="fixture-row-wrap" key={game.id}><MatchLine game={game} home={teamById[game.homeId]} away={teamById[game.awayId]} onClick={isAdmin ? () => game.status === 'upcoming' ? onEdit(game) : onScore(game) : undefined} /><MatchEventsSummary game={game} home={teamById[game.homeId]} away={teamById[game.awayId]} />{isAdmin && <div className="fixture-row-actions"><button onClick={() => onEdit(game)} title="Edit fixture">Edit</button>{game.status !== 'upcoming' && <button onClick={() => onScore(game)} title="Update score">Score</button>}</div>}</div>)}</div></section>)}</div> : <div className="panel"><EmptyState title="No fixtures in this view" detail="Try another filter or add a new game to the schedule." action={isAdmin ? 'Add fixture' : undefined} onClick={onAdd} /></div>}
  </>;
}
function TeamsPage({ isAdmin, teams, allTeams, games, search, onAdd, onEdit, onOpenTeam }) {
  return <><PageTitle eyebrow="CLUB DIRECTORY" title="Teams & players" subtitle="The people, colors, and home grounds that make your league." action={isAdmin && <button className="button button-primary" onClick={onAdd}><Plus size={17} /> Add a team</button>} />
    <div className="teams-summary-row"><div className="summary-chip"><Shield size={16} /><strong>{allTeams.length}</strong> teams registered</div><div className="summary-chip"><Users size={16} /><strong>{allTeams.reduce((sum, team) => sum + team.roster.length, 0)}</strong> players on the books</div><div className="teams-sort"><span>{search ? `Results for “${search}”` : 'All clubs'}</span><ChevronDown size={14} /></div></div>
    {teams.length ? <div className="team-grid">{teams.map((team) => { const cards = getCardTotals(games, { teamId: team.id }); return <article className="team-card" key={team.id}><div className="team-card-head" style={{ '--team-color': team.color }}><div className="team-card-pattern" /><button className="team-logo-open" onClick={() => onOpenTeam(team)} aria-label={`View ${team.name} profile`}><TeamMark team={team} size="club" /></button>{isAdmin && <button className="team-more icon-button" onClick={() => onEdit(team)} aria-label={`Edit ${team.name}`}><Ellipsis size={19} /></button>}<span className="team-card-label">LEAGUE CLUB</span></div><div className="team-card-body"><div className="team-card-title"><div><button className="team-profile-link" onClick={() => onOpenTeam(team)}><h3>{team.name}</h3></button></div><span className="team-roster-count"><Users size={14} /> {team.roster.length}</span></div><div className="team-card-meta"><span><Flag size={14} /> {team.venue || 'Home ground not set'}</span><span><Users size={14} /> Coach: {team.coach || 'Not assigned'}</span></div><div className="team-card-cards"><span>Season cards</span><CardTotals totals={cards} /></div><div className="roster-peek"><div className="avatar-stack">{team.roster.slice(0, 4).map((player) => <button className="profile-avatar-open" key={player.id} onClick={() => onOpenTeam(team)} aria-label={`View ${team.name} profile`}><Avatar player={player} /></button>)}{team.roster.length > 4 && <span className="avatar more-players">+{team.roster.length - 4}</span>}</div><button className="text-button roster-profile-link" onClick={() => onOpenTeam(team)}>{team.roster.length} players <ArrowRight size={12} /></button></div>{isAdmin && <button className="team-manage" onClick={() => onEdit(team)}>Manage squad <ArrowRight size={14} /></button>}</div></article>; })}</div> : <div className="panel"><EmptyState title="No teams found" detail="Try another search or create a team to get started." action={isAdmin ? 'Add a team' : undefined} onClick={onAdd} /></div>}
  </>;
}
function ProfileImageUpload({ label, isAdmin, onUpload }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!isAdmin) return null;
  const selectFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError('Choose a JPG, PNG, or WebP image under 5 MB.'); return;
    }
    setBusy(true);
    try { await onUpload(file); }
    catch (uploadError) { setError(uploadError.message || 'Image upload failed.'); }
    finally { setBusy(false); }
  };
  return <div className="profile-image-control"><label className="button button-secondary small-button"><Upload size={14} /> {busy ? 'Uploading…' : label}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={selectFile} disabled={busy} /></label>{error && <small className="form-error">{error}</small>}</div>;
}
function TeamProfilePage({ team, games, teamById, standings, isAdmin, onBack, onOpenPlayer, onUpload }) {
  const tableRow = standings.find((row) => row.team.id === team.id);
  const cards = getCardTotals(games, { teamId: team.id });
  const teamGames = [...games].filter((game) => game.homeId === team.id || game.awayId === team.id).sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
  return <><PageTitle eyebrow="CLUB PROFILE" title={team.name} subtitle="Team details, roster, results, and season standing." action={<button className="button button-secondary" onClick={onBack}><ChevronLeft size={15} /> All teams</button>} />
    <section className="team-profile-hero" style={{ '--team-color': team.color || '#c5f277' }}><div className="team-profile-art" /><div className="team-profile-brand"><TeamMark team={team} size="profile" /><div><span className="section-kicker">VLSS CLUB</span><h2>{team.name}</h2><p>{team.venue || 'Home ground not set'}{team.coach ? ` · Coach ${team.coach}` : ''}</p></div></div><ProfileImageUpload isAdmin={isAdmin} label="Upload team image" onUpload={onUpload} /></section>
    <div className="profile-stat-grid"><MetricCard label="League position" value={tableRow ? `#${tableRow.rank}` : '—'} sub={`${tableRow?.points || 0} points`} icon={Trophy} tone="lime" /><MetricCard label="Matches played" value={tableRow?.played || 0} sub={`${tableRow?.won || 0} wins · ${tableRow?.drawn || 0} draws`} icon={Flag} tone="lavender" /><MetricCard label="Goal difference" value={tableRow ? (tableRow.gd > 0 ? `+${tableRow.gd}` : tableRow.gd) : '0'} sub={`${tableRow?.gf || 0} scored · ${tableRow?.ga || 0} conceded`} icon={Goal} tone="blue" /><MetricCard label="Season cards" value={`${cards.yellow}Y · ${cards.red}R`} sub={`${team.roster.length} players registered`} icon={Shield} tone="peach" /></div>
    <div className="profile-content-grid"><section className="panel profile-section"><div className="panel-heading"><div><span className="section-kicker">SQUAD</span><h3>Player profiles</h3></div><span className="team-roster-count"><Users size={14} /> {team.roster.length}</span></div>{team.roster.length ? <div className="profile-roster-list">{team.roster.map((player) => { const totals = getCardTotals(games, { teamId: team.id, playerId: player.id }); return <button className="profile-roster-row" key={player.id} onClick={() => onOpenPlayer(player)}><Avatar player={player} size="profile-player-avatar" /><span className="profile-roster-info"><strong>{player.name}</strong><small>{player.position} · #{player.number || '—'}</small></span><CardTotals totals={totals} /><ChevronRight size={16} /></button>; })}</div> : <p className="roster-empty">No players are listed on this roster yet.</p>}</section><section className="panel profile-section"><div className="panel-heading"><div><span className="section-kicker">MATCH HISTORY</span><h3>Fixtures & results</h3></div></div>{teamGames.length ? <div className="profile-match-list">{teamGames.map((game) => { const home = game.homeId === team.id; const opponentId = home ? game.awayId : game.homeId; const goalsFor = home ? game.homeScore : game.awayScore; const goalsAgainst = home ? game.awayScore : game.homeScore; return <div className="profile-match-entry" key={game.id}><div className="profile-match-row"><span className="profile-match-date">{formatDate(game.date, { month: 'short', day: 'numeric' })}</span><span className="profile-match-opponent">vs {teamById[opponentId]?.name || 'Opponent'}</span><span className="profile-match-result">{game.status === 'upcoming' ? game.time : `${goalsFor ?? 0} – ${goalsAgainst ?? 0}`}</span><StatusPill status={game.status} /></div><MatchEventsSummary game={game} home={teamById[game.homeId]} away={teamById[game.awayId]} /></div>; })}</div> : <p className="roster-empty">No fixtures scheduled for this team.</p>}</section></div>
  </>;
}
function PlayerProfilePage({ team, player, games, isAdmin, onBack, onUpload }) {
  const playerGames = games.filter((game) => (game.homeId === team.id || game.awayId === team.id) && game.status !== 'upcoming');
  const cards = getCardTotals(games, { teamId: team.id, playerId: player.id });
  return <><PageTitle eyebrow="PLAYER PROFILE" title={player.name} subtitle={`${team.name} · ${player.position || 'Player'}`} action={<button className="button button-secondary" onClick={onBack}><ChevronLeft size={15} /> Back to team</button>} />
    <section className="player-profile-hero"><div className="player-profile-image-wrap"><Avatar player={player} size="player-profile-image" /></div><div className="player-profile-intro"><span className="section-kicker">SQUAD NUMBER {player.number || '—'}</span><h2>{player.name}</h2><p>{player.position || 'Player'} · <button className="profile-team-link" onClick={onBack}>{team.name}</button></p><ProfileImageUpload isAdmin={isAdmin} label="Upload player image" onUpload={onUpload} /></div></section>
    <div className="profile-stat-grid player-stat-grid"><MetricCard label="Position" value={player.position || '—'} sub={`Squad number ${player.number || '—'}`} icon={Users} tone="lime" /><MetricCard label="Appearances" value={playerGames.length} sub="Matches with recorded results" icon={Flag} tone="lavender" /><MetricCard label="Yellow cards" value={cards.yellow} sub="Recorded this season" icon={Activity} tone="peach" /><MetricCard label="Red cards" value={cards.red} sub="Recorded this season" icon={Shield} tone="blue" /></div>
    <section className="panel profile-section player-team-panel"><div className="panel-heading"><div><span className="section-kicker">CURRENT CLUB</span><h3>{team.name}</h3></div><button className="button button-secondary small-button" onClick={onBack}>View team <ArrowRight size={14} /></button></div><div className="player-club-summary"><TeamMark team={team} size="large" /><span><strong>{team.venue || 'Home ground not set'}</strong><small>{team.coach ? `Coached by ${team.coach}` : 'Coach not assigned'}</small></span></div></section>
  </>;
}
function StandingsPage({ standings, games, league }) {
  const played = games.filter((game) => game.status === 'complete').length;
  return <><PageTitle eyebrow="LEAGUE TABLE" title="The standings" subtitle={`The race for the top spot in the ${league.season} season.`} action={<span className="season-badge"><span className="online-dot" /> Season active</span>} />
    <div className="table-hero"><div><span className="table-hero-kicker"><Trophy size={15} /> {league.name.toUpperCase()}</span><h2>One table.<br /><em>One champion.</em></h2><p>{played} matches played · {standings.length} clubs competing</p></div><div className="trophy-illustration"><div className="trophy-glow" /><Trophy size={76} strokeWidth={1.1} /></div><div className="table-hero-bottom"><span>SEASON {league.season}</span><span>{formatDate(league.start, { month: 'short', day: 'numeric' })} — {formatDate(league.end, { month: 'short', day: 'numeric' })}</span></div></div>
    <section className="panel standings-full"><div className="panel-heading"><div><span className="section-kicker">LIVE TABLE</span><h3>League standings</h3></div><span className="table-updated"><span className="online-dot" /> Updated after every match</span></div><StandingsTable rows={standings} /><div className="table-legend"><span><i className="legend-dot legend-champion" /> Championship places</span><span><i className="legend-dot legend-mid" /> Mid-table</span></div></section>
  </>;
}
function StatisticsPage({ teams, standings, games, totalGoals, totalPlayers }) {
  const completed = games.filter((game) => game.status === 'complete');
  const averageGoals = completed.length ? (totalGoals / completed.length).toFixed(1) : '0.0';
  const highScore = completed.reduce((best, game) => Math.max(best, Number(game.homeScore || 0), Number(game.awayScore || 0)), 0);
  const biggestWin = completed.reduce((best, game) => Math.max(best, Math.abs(game.homeScore - game.awayScore)), 0);
  const mostGoals = [...standings].sort((a, b) => b.gf - a.gf)[0];
  const cleanSheets = teams.map((team) => ({ team, count: completed.reduce((sum, game) => sum + ((game.homeId === team.id && game.awayScore === 0) || (game.awayId === team.id && game.homeScore === 0) ? 1 : 0), 0) })).sort((a, b) => b.count - a.count);
  const bars = [...standings].sort((a, b) => b.gf - a.gf);
  const maxGoals = Math.max(1, ...bars.map((row) => row.gf));
  const cardTeams = teams.map((team) => ({ team, ...getCardTotals(games, { teamId: team.id }) }));
  const cardPlayers = teams.flatMap((team) => (team.roster || []).map((player) => ({ team, player, ...getCardTotals(games, { teamId: team.id, playerId: player.id }) })))
    .filter((entry) => entry.yellow > 0 || entry.red > 0)
    .sort((a, b) => (b.yellow + b.red) - (a.yellow + a.red) || a.player.name.localeCompare(b.player.name));
  const goalsByPlayer = new Map();
  completed.forEach((game) => (game.goals || []).forEach((goal) => {
    const count = Math.max(0, Number(goal.count) || 0);
    const team = teams.find((item) => item.id === goal.teamId);
    const player = team?.roster?.find((item) => item.id === goal.playerId);
    if (!team || !player || count === 0) return;
    const key = `${team.id}:${player.id}`;
    const current = goalsByPlayer.get(key) || { team, player, goals: 0 };
    current.goals += count;
    goalsByPlayer.set(key, current);
  }));
  const topScorers = [...goalsByPlayer.values()]
    .sort((a, b) => b.goals - a.goals || a.player.name.localeCompare(b.player.name) || a.team.name.localeCompare(b.team.name))
    .slice(0, 10);
  return <><PageTitle eyebrow="SEASON DATA" title="League statistics" subtitle="The numbers behind the noise. A closer look at this season so far." action={<span className="season-badge"><Activity size={15} /> Season {new Date().getFullYear()}</span>} />
    <div className="stats-highlight-grid"><div className="stat-highlight lime-highlight"><span>GOALS SCORED</span><strong>{totalGoals}</strong><small>Across {completed.length} completed fixtures</small><div className="highlight-icon"><Goal size={30} /></div></div><div className="stat-highlight dark-highlight"><span>GOALS PER GAME</span><strong>{averageGoals}</strong><small>League average this season</small><div className="highlight-icon"><Activity size={30} /></div></div><div className="stat-highlight lavender-highlight"><span>REGISTERED PLAYERS</span><strong>{totalPlayers}</strong><small>Representing {teams.length} clubs</small><div className="highlight-icon"><Users size={30} /></div></div></div>
    <div className="stats-grid"><section className="panel chart-panel"><div className="panel-heading"><div><span className="section-kicker">ATTACKING FORM</span><h3>Goals by club</h3></div><span className="chart-legend"><i /> Goals scored</span></div>{bars.length ? <div className="bar-chart">{bars.map((row) => <div className="bar-row" key={row.team.id}><div className="bar-club"><TeamMark team={row.team} size="small" /><span>{row.team.name}</span></div><div className="bar-track"><span style={{ width: `${(row.gf / maxGoals) * 100}%`, background: row.team.color }} /></div><strong>{row.gf}</strong></div>)}</div> : <EmptyState title="No match stats yet" detail="Scores will feed team statistics once games are complete." />}</section><section className="panel records-panel"><div className="panel-heading"><div><span className="section-kicker">SEASON RECORDS</span><h3>Standout numbers</h3></div><span className="icon-tile lavender"><Activity size={18} /></span></div><RecordRow icon={<ArrowUpRight size={16} />} label="Top scoring team" value={mostGoals?.team.name || '—'} detail={`${mostGoals?.gf || 0} goals`} /><RecordRow icon={<Goal size={16} />} label="Most goals in a match" value={`${highScore} goals`} detail="By one team in a single fixture" /><RecordRow icon={<ArrowDownRight size={16} />} label="Biggest winning margin" value={`${biggestWin} ${biggestWin === 1 ? 'goal' : 'goals'}`} detail="Largest score difference" /><RecordRow icon={<ShieldCheck size={16} />} label="Clean sheets leader" value={cleanSheets[0]?.team.name || '—'} detail={`${cleanSheets[0]?.count || 0} shutouts`} /></section></div>
    <section className="panel top-scorers-panel"><div className="panel-heading"><div><span className="section-kicker">GOLDEN BOOT RACE</span><h3>Top 10 goals by players</h3></div><span className="chart-legend"><Goal size={13} /> Completed matches</span></div>{topScorers.length ? <div className="top-scorers-list">{topScorers.map(({ team, player, goals }, index) => <div className="top-scorer-row" key={`${team.id}-${player.id}`}><span className={`top-scorer-rank ${index < 3 ? `top-${index + 1}` : ''}`}>{index + 1}</span><Avatar player={player} /><span className="top-scorer-info"><strong>{player.name}</strong><small>{team.name}</small></span><span className="top-scorer-goals">{goals}<small>{goals === 1 ? 'GOAL' : 'GOALS'}</small></span></div>)}</div> : <p className="roster-empty top-scorers-empty">No player goals recorded yet. Record scorers when updating a match score.</p>}</section>
    <section className="panel discipline-panel"><div className="panel-heading"><div><span className="section-kicker">DISCIPLINE</span><h3>Yellow & red cards</h3></div><span className="card-legend"><span className="yellow-card-count">Y</span> Yellow <span className="red-card-count">R</span> Red</span></div><div className="discipline-columns"><div><h4>By team</h4><div className="discipline-list">{cardTeams.map(({ team, yellow, red }) => <div className="discipline-row" key={team.id}><span className="discipline-name"><TeamMark team={team} size="small" />{team.name}</span><CardTotals totals={{ yellow, red }} /></div>)}</div></div><div><h4>By player</h4><div className="discipline-list">{cardPlayers.length ? cardPlayers.map(({ team, player, yellow, red }) => <div className="discipline-row" key={`${team.id}-${player.id}`}><span className="discipline-name"><Avatar player={player} /><span>{player.name}<small>{team.name}</small></span></span><CardTotals totals={{ yellow, red }} /></div>) : <p className="roster-empty">Add players to team rosters to track player card statistics.</p>}</div></div></div></section>
  </>;
}
function RecordRow({ icon, label, value, detail }) { return <div className="record-row"><span className="record-icon">{icon}</span><div><small>{label}</small><strong>{value}</strong><span>{detail}</span></div><ChevronRight size={15} /></div>; }
function SettingsPage({ league, setLeague, isAdmin, onSave, onReset }) {
  const set = (key, value) => setLeague((current) => ({ ...current, [key]: value }));
  return <><PageTitle eyebrow="ADMINISTRATION" title="League settings" subtitle="Set the framework for your season and keep your league running smoothly." action={isAdmin && <button className="button button-primary" onClick={onSave}><Check size={16} /> Save changes</button>} />
    <div className="settings-layout">{!isAdmin && <section className="panel settings-readonly"><span className="section-kicker">CURRENT SEASON</span><h3>{league.name}</h3><p>{league.season} · Matchday {league.matchDay}</p><p>{league.start ? formatDate(league.start, { month: 'long', day: 'numeric', year: 'numeric' }) : 'Start date not set'} – {league.end ? formatDate(league.end, { month: 'long', day: 'numeric', year: 'numeric' }) : 'End date not set'}</p></section>}<fieldset hidden={!isAdmin} disabled={!isAdmin} className="settings-main settings-fieldset"><section className="panel settings-panel"><div className="settings-section-head"><span className="settings-section-icon lime"><Shield size={18} /></span><div><h3>League identity</h3><p>The essentials your players and supporters see.</p></div></div><div className="form-grid"><label className="field full-field"><span>League name</span><input value={league.name} onChange={(event) => set('name', event.target.value)} placeholder="e.g. VLSS (Viet League Soccer San Jose)" required /></label><label className="field"><span>Season label</span><input value={league.season} onChange={(event) => set('season', event.target.value)} placeholder="2025 / 26" /></label><label className="field"><span>Default matchday</span><select value={league.matchDay} onChange={(event) => set('matchDay', event.target.value)}>{['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => <option key={day}>{day}</option>)}</select></label></div></section>
      <section className="panel settings-panel"><div className="settings-section-head"><span className="settings-section-icon lavender"><CalendarDays size={18} /></span><div><h3>Season dates & schedule</h3><p>Choose when your season starts and when the final whistle blows.</p></div></div><div className="form-grid"><label className="field"><span>Season start</span><input type="date" value={league.start} onChange={(event) => set('start', event.target.value)} /></label><label className="field"><span>Season end</span><input type="date" value={league.end} onChange={(event) => set('end', event.target.value)} /></label><label className="field"><span>Default kickoff time</span><input type="time" value={league.defaultKickoff || '14:30'} onChange={(event) => set('defaultKickoff', event.target.value)} /></label></div><div className="settings-note"><span><Clock3 size={15} /></span><p>These dates define the season window. Each game can have its own date and kickoff time from the Fixtures page.</p></div></section>
      <section className="panel settings-panel danger-zone"><div className="settings-section-head"><span className="settings-section-icon peach"><SlidersHorizontal size={18} /></span><div><h3>Demo data</h3><p>Restore the original sample league on this device.</p></div></div><button className="button button-secondary" onClick={onReset}>Reset demo data</button></section></fieldset>
      <aside className="settings-aside"><div className="settings-aside-card"><div className="settings-shield"><ShieldCheck size={26} /></div><span className="section-kicker">YOUR LEAGUE</span><h3>Everything in<br />good order.</h3><p>Changes you make here are saved in this browser and reflected across your league pages.</p><div className="settings-check"><Check size={14} /> Auto-saved locally</div></div><div className="admin-tip"><span><CircleHelp size={17} /></span><div><strong>Quick tip</strong><p>Changes to team rosters and match scores update the standings and statistics automatically.</p></div></div></aside></div>
  </>;
}

function ModalHost({ modal, teams, games, isAdmin, onClose, onSaveTeam, onRemoveTeam, onSavePlayer, onRemovePlayer, onSaveGame, onSaveScore, onRemoveGame }) {
  if (modal.type === 'team') return <TeamModal team={modal.team} games={games} isAdmin={isAdmin} onClose={onClose} onSave={onSaveTeam} onRemove={onRemoveTeam} onPlayer={(player) => window.dispatchEvent(new CustomEvent('vlss-player-modal', { detail: { teamId: modal.team?.id, player } }))} />;
  if (modal.type === 'player') return <PlayerModal teamId={modal.teamId} player={modal.player} isAdmin={isAdmin} onClose={onClose} onSave={onSavePlayer} onRemove={onRemovePlayer} />;
  if (modal.type === 'game') return <GameModal game={modal.game} teams={teams} onClose={onClose} onSave={onSaveGame} onRemove={onRemoveGame} />;
  if (modal.type === 'score') return <ScoreModal game={modal.game} teams={teams} onClose={onClose} onSave={onSaveScore} />;
  return null;
}

function ModalFrame({ title, subtitle, onClose, children, wide = false }) { return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className={`modal-card ${wide ? 'wide-modal' : ''}`} role="dialog" aria-modal="true"><div className="modal-heading"><div><span className="section-kicker">LEAGUE ADMIN</span><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button className="icon-button modal-close" onClick={onClose} aria-label="Close"><X size={19} /></button></div>{children}</section></div>; }
function AdminAuthModal({ onClose, onSignedIn, recoveryMode = false, onPasswordUpdated }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  if (!isSupabaseConfigured) return <ModalFrame title="Connect league cloud" subtitle="Supabase is not configured for this app yet." onClose={onClose}><div className="modal-body"><div className="settings-note"><span><CircleHelp size={15} /></span><p>Copy .env.example to .env.local, add your Supabase project URL and anon key, run supabase/schema.sql in the Supabase SQL Editor, then restart the dev server.</p></div></div><div className="modal-footer"><span /><button className="button button-primary" onClick={onClose}>Got it</button></div></ModalFrame>;
  const signIn = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const { data: result, error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (signInError) { setError(signInError.message); return; }
      onSignedIn(result.user);
    } catch (authError) {
      setError(authError.message || 'Unable to sign in. Please try again.');
    } finally {
      setBusy(false);
    }
  };
  const sendPasswordReset = async () => {
    setError(''); setMessage('');
    if (!email.trim()) { setError('Enter your email address first.'); return; }
    setBusy(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin });
      if (resetError) setError(resetError.message);
      else setMessage('If an account exists for that email, a password reset link has been sent.');
    } catch (authError) {
      setError(authError.message || 'Unable to request a password reset. Please try again.');
    } finally {
      setBusy(false);
    }
  };
  const updatePassword = async (event) => {
    event.preventDefault(); setError(''); setMessage('');
    if (newPassword.length < 8) { setError('Use a password with at least 8 characters.'); return; }
    setBusy(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
      if (updateError) setError(updateError.message);
      else onPasswordUpdated();
    } catch (authError) {
      setError(authError.message || 'Unable to update your password. Please try again.');
    } finally {
      setBusy(false);
    }
  };
  if (recoveryMode) return <ModalFrame title="Set a new password" subtitle="Choose a new password for your VLSS account." onClose={onClose}><form className="modal-body auth-form" onSubmit={updatePassword}><label className="field"><span>New password</span><input type="password" autoComplete="new-password" minLength={8} required value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="At least 8 characters" /></label>{error && <p className="form-error">{error}</p>}<div className="modal-footer auth-footer"><span /><button className="button button-primary" disabled={busy}>{busy ? 'Updating…' : 'Update password'}</button></div></form></ModalFrame>;
  return <ModalFrame title="Admin sign in" subtitle="Sign in to update the shared VLSS league." onClose={onClose}><form className="modal-body auth-form" onSubmit={signIn}><label className="field"><span>Admin email</span><input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="admin@example.com" /></label><label className="field"><span>Password</span><input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Your password" /></label>{error && <p className="form-error">{error}</p>}{message && <p className="form-success" role="status">{message}</p>}<button type="button" className="auth-link" disabled={busy} onClick={sendPasswordReset}>Forgot password?</button><div className="settings-note"><span><ShieldCheck size={15} /></span><p>Admin accounts are created by the project owner in Supabase. Public viewers do not need to sign in.</p></div><div className="modal-footer auth-footer"><span /><button type="button" className="button button-secondary" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button></div></form></ModalFrame>;
}
function TeamModal({ team, games = [], isAdmin, onClose, onSave, onRemove }) {
  const [form, setForm] = useState(team || { id: uid(), name: '', logo: '', short: '', color: COLORS[0], coach: '', venue: '', roster: [] });
  const [playerModal, setPlayerModal] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  useEffect(() => { const handler = (event) => setPlayerModal(event.detail); window.addEventListener('vlss-player-modal', handler); return () => window.removeEventListener('vlss-player-modal', handler); }, []);
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const uploadLogo = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadError('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setUploadError('Choose a JPG, PNG, or WebP image under 5 MB.');
      return;
    }
    setUploading(true);
    try { update('logo', await uploadTeamLogo(file)); }
    catch (error) { setUploadError(error.message || 'Upload failed. Check the Supabase Storage setup.'); }
    finally { setUploading(false); event.target.value = ''; }
  };
  return <><ModalFrame title={team ? 'Manage team' : 'Add a team'} subtitle="Team details and roster information." onClose={onClose} wide><div className="modal-body"><div className="team-form-top"><TeamMark team={form} size="club" /><div className="team-color-picker"><span>Club color</span><div>{COLORS.map((color) => <button key={color} className={`color-swatch ${form.color === color ? 'chosen' : ''}`} style={{ background: color }} onClick={() => update('color', color)} aria-label={`Select ${color}`} />)}</div></div></div><div className="form-grid"><label className="field"><span>Team name *</span><input value={form.name} onChange={(event) => update('name', event.target.value)} placeholder="e.g. Northside Rovers" required /></label><label className="field"><span>Head coach</span><input value={form.coach} onChange={(event) => update('coach', event.target.value)} placeholder="Coach name" /></label><label className="field"><span>Home ground</span><input value={form.venue} onChange={(event) => update('venue', event.target.value)} placeholder="Ground or stadium" /></label><label className="field full-field"><span>Team logo image URL</span><input type="url" value={form.logo || ''} onChange={(event) => update('logo', event.target.value)} placeholder="https://..." /><small className="field-help">Use a direct link to the team logo, or upload an image below.</small></label>{isAdmin && <label className="field portrait-upload full-field"><span>Upload team logo</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadLogo} disabled={uploading} /><small className="field-help">{uploading ? 'Uploading logo…' : 'JPG, PNG, or WebP · max 5 MB'}</small></label>}{uploadError && <p className="form-error full-field">{uploadError}</p>}</div><div className="roster-editor"><div className="roster-editor-heading"><div><h3>Player roster</h3><p>{form.roster.length} registered {form.roster.length === 1 ? 'player' : 'players'}</p></div><button className="button button-secondary small-button" onClick={() => setPlayerModal({ player: null, teamId: form.id })}><Plus size={15} /> Add player</button></div>{form.roster.length ? form.roster.map((player) => <div className="roster-player-row" key={player.id}><Avatar player={player} /><div><strong>{player.name}</strong><small>{player.position} · #{player.number || '—'}</small></div><CardTotals totals={getCardTotals(games, { teamId: form.id, playerId: player.id })} /><button className="player-edit" onClick={() => setPlayerModal({ player, teamId: form.id })}>Edit</button></div>) : <p className="roster-empty">No players yet. Build your squad with the button above.</p>}</div></div><div className="modal-footer">{team && <button className="button button-danger-text" onClick={() => { if (window.confirm(`Remove ${team.name} and its fixtures?`)) onRemove(team.id); }}>Delete team</button>}<span /><button className="button button-secondary" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={uploading} onClick={() => { if (!form.name.trim()) return; onSave({ ...form, name: form.name.trim(), roster: form.roster || [] }); }}>Save team</button></div></ModalFrame>{playerModal && <PlayerModal teamId={playerModal.teamId} player={playerModal.player} isAdmin={isAdmin} onClose={() => setPlayerModal(null)} onSave={(teamId, player) => { setForm((current) => ({ ...current, roster: current.roster.some((item) => item.id === player.id) ? current.roster.map((item) => item.id === player.id ? player : item) : [...current.roster, player] })); setPlayerModal(null); }} onRemove={(teamId, playerId) => { setForm((current) => ({ ...current, roster: current.roster.filter((player) => player.id !== playerId) })); setPlayerModal(null); }} />}</>;
}
function PlayerModal({ teamId, player, isAdmin, onClose, onSave, onRemove }) {
  const [form, setForm] = useState(player || { id: uid(), name: '', number: '', position: 'Midfielder', image: '' });
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const uploadPortrait = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadError('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setUploadError('Choose a JPG, PNG, or WebP image under 5 MB.'); return;
    }
    setUploading(true);
    try { update('image', await uploadPlayerPortrait(file)); }
    catch (error) { setUploadError(error.message || 'Upload failed. Check the Supabase Storage setup.'); }
    finally { setUploading(false); event.target.value = ''; }
  };
  return <ModalFrame title={player ? 'Edit player' : 'Add a player'} subtitle="Player profile and squad details." onClose={onClose}><div className="modal-body"><div className="player-preview"><Avatar player={form} size="player-preview-avatar" /><div><strong>{form.name || 'New player'}</strong><small>{form.position} · #{form.number || '—'}</small></div></div><div className="form-grid single-column"><label className="field"><span>Player name *</span><input value={form.name} onChange={(event) => update('name', event.target.value)} placeholder="Full name" /></label><div className="form-grid"><label className="field"><span>Squad number</span><input type="number" min="1" max="99" value={form.number} onChange={(event) => update('number', event.target.value)} placeholder="10" /></label><label className="field"><span>Position</span><select value={form.position} onChange={(event) => update('position', event.target.value)}>{['Goalkeeper', 'Defender', 'Midfielder', 'Forward'].map((position) => <option key={position}>{position}</option>)}</select></label></div><label className="field"><span>Player image URL</span><input value={form.image} onChange={(event) => update('image', event.target.value)} placeholder="https://..." /><small className="field-help">A direct link to a player portrait. Leave blank to use initials.</small></label>{isAdmin && <label className="field portrait-upload"><span>Or upload portrait to league storage</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadPortrait} disabled={uploading} /><small className="field-help">{uploading ? 'Uploading image…' : 'JPG, PNG, or WebP · max 5 MB'}</small></label>}{uploadError && <p className="form-error">{uploadError}</p>}</div></div><div className="modal-footer">{player && <button className="button button-danger-text" onClick={() => onRemove(teamId, player.id)}>Remove player</button>}<span /><button className="button button-secondary" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={uploading} onClick={() => { if (form.name.trim()) onSave(teamId, { ...form, name: form.name.trim(), number: form.number ? Number(form.number) : '' }); }}>Save player</button></div></ModalFrame>;
}
function GameModal({ game, teams, onClose, onSave, onRemove }) {
  const [form, setForm] = useState(game || { id: uid(), homeId: teams[0]?.id || '', awayId: teams[1]?.id || '', date: dateOffset(7), time: '14:30', venue: '', status: 'upcoming', homeScore: '', awayScore: '' });
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  return <ModalFrame title={game ? 'Edit fixture' : 'Schedule a game'} subtitle="Set the details for this matchday." onClose={onClose}><div className="modal-body"><div className="form-grid single-column"><div className="form-grid"><label className="field"><span>Home team *</span><select value={form.homeId} onChange={(event) => update('homeId', event.target.value)}>{teams.map((team) => <option value={team.id} key={team.id}>{team.name}</option>)}</select></label><label className="field"><span>Away team *</span><select value={form.awayId} onChange={(event) => update('awayId', event.target.value)}>{teams.map((team) => <option value={team.id} key={team.id}>{team.name}</option>)}</select></label></div>{form.homeId === form.awayId && <p className="form-error">Choose two different teams to play this fixture.</p>}<div className="form-grid"><label className="field"><span>Match date *</span><input type="date" value={form.date} onChange={(event) => update('date', event.target.value)} /></label><label className="field"><span>Kickoff time</span><input type="time" value={form.time} onChange={(event) => update('time', event.target.value)} /></label></div><label className="field"><span>Venue</span><input value={form.venue} onChange={(event) => update('venue', event.target.value)} placeholder="Home ground" /></label>{game && <label className="field"><span>Match status</span><select value={form.status} onChange={(event) => update('status', event.target.value)}><option value="upcoming">Upcoming</option><option value="live">Live</option><option value="complete">Full time</option></select></label>}</div></div><div className="modal-footer">{game && <button className="button button-danger-text" onClick={() => { if (window.confirm('Remove this fixture?')) onRemove(game.id); }}>Delete fixture</button>}<span /><button className="button button-secondary" onClick={onClose}>Cancel</button><button className="button button-primary" onClick={() => { if (!form.homeId || !form.awayId || form.homeId === form.awayId || !form.date) return; const home = teams.find((team) => team.id === form.homeId); onSave({ ...form, venue: form.venue || home?.venue || '', ...(form.status === 'upcoming' ? {} : { homeScore: Number(form.homeScore || 0), awayScore: Number(form.awayScore || 0) }) }); }}>Save fixture</button></div></ModalFrame>;
}
function TeamCardEditor({ team, cards, onChange }) {
  if (!team) return null;
  const roster = team.roster || [];
  const valueFor = (playerId, type) => cards.find((card) => card.playerId === playerId && card.teamId === team.id)?.[type] || 0;
  const change = (player, type, rawValue) => {
    const value = Math.max(0, Math.floor(Number(rawValue) || 0));
    const current = cards.find((card) => card.playerId === player.id && card.teamId === team.id) || { playerId: player.id, teamId: team.id, yellow: 0, red: 0 };
    onChange([...cards.filter((card) => !(card.playerId === player.id && card.teamId === team.id)), { ...current, [type]: value }]);
  };
  return <section className="match-card-team"><div className="match-card-team-title"><TeamMark team={team} size="small" /><strong>{team.name}</strong></div>{roster.length ? <div className="match-card-list">{roster.map((player) => <div className="match-card-player" key={player.id}><span className="match-card-player-name"><span>{player.name}</span><small>#{player.number || '—'}</small></span><label className="card-input yellow-input"><span>Y</span><input type="number" min="0" step="1" aria-label={`${player.name} yellow cards`} value={valueFor(player.id, 'yellow')} onChange={(event) => change(player, 'yellow', event.target.value)} /></label><label className="card-input red-input"><span>R</span><input type="number" min="0" step="1" aria-label={`${player.name} red cards`} value={valueFor(player.id, 'red')} onChange={(event) => change(player, 'red', event.target.value)} /></label></div>)}</div> : <p className="roster-empty">Add players to this team roster to record cards.</p>}<div className="match-card-actions"><button className="button button-secondary" onClick={() => onChange(cards.map((card) => ({ ...card, yellow: 0, red: 0 })))}>Reset cards</button></div></section>;
}
function TeamGoalEditor({ team, goals, onChange }) {
  if (!team) return null;
  const roster = team.roster || [];
  const valueFor = (playerId) => goals.find((goal) => goal.playerId === playerId && goal.teamId === team.id)?.count || 0;
  const change = (player, rawValue) => {
    const count = Math.max(0, Math.floor(Number(rawValue) || 0));
    const updated = goals.filter((goal) => !(goal.playerId === player.id && goal.teamId === team.id));
    if (count > 0) updated.push({ teamId: team.id, playerId: player.id, count });
    onChange(updated);
  };
  return <section className="match-card-team"><div className="match-card-team-title"><TeamMark team={team} size="small" /><strong>{team.name}</strong></div>{roster.length ? <div className="match-card-list">{roster.map((player) => <div className="match-goal-player" key={player.id}><span className="match-card-player-name"><span>{player.name}</span><small>#{player.number || '—'}</small></span><label className="goal-input"><span>Goals</span><input type="number" min="0" step="1" aria-label={`${player.name} goals`} value={valueFor(player.id)} onChange={(event) => change(player, event.target.value)} /></label></div>)}</div> : <p className="roster-empty">Add players to this team roster to record scorers.</p>}</section>;
}
function ScoreModal({ game, teams, onClose, onSave }) {
  const home = teams.find((team) => team.id === game.homeId);
  const away = teams.find((team) => team.id === game.awayId);
  const [homeScore, setHomeScore] = useState(game.homeScore ?? 0);
  const [awayScore, setAwayScore] = useState(game.awayScore ?? 0);
  const [status, setStatus] = useState(game.status === 'upcoming' ? 'live' : game.status);
  const [streamUrl, setStreamUrl] = useState(game.streamUrl || '');
  const [cards, setCards] = useState(game.cards || []);
  const [goals, setGoals] = useState(game.goals || []);
  const embedUrl = youtubeEmbedUrl(streamUrl);
  const invalidStreamUrl = Boolean(streamUrl.trim()) && !embedUrl;
  return <ModalFrame title="Update scoreboard" subtitle={`${formatDate(game.date)} · ${game.time} · ${game.venue}`} onClose={onClose}><div className="modal-body"><div className="score-editor"><div className="score-team"><TeamMark team={home} size="large" /><strong>{home?.name}</strong><label className="score-input"><button onClick={() => setHomeScore((value) => Math.max(0, Number(value) - 1))}>−</button><input type="number" min="0" value={homeScore} onChange={(event) => setHomeScore(event.target.value)} /><button onClick={() => setHomeScore((value) => Number(value) + 1)}>+</button></label></div><span className="score-divider">:</span><div className="score-team"><TeamMark team={away} size="large" /><strong>{away?.name}</strong><label className="score-input"><button onClick={() => setAwayScore((value) => Math.max(0, Number(value) - 1))}>−</button><input type="number" min="0" value={awayScore} onChange={(event) => setAwayScore(event.target.value)} /><button onClick={() => setAwayScore((value) => Number(value) + 1)}>+</button></label></div></div><label className="field score-status-field"><span>Match status</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="live">Live now</option><option value="complete">Full time</option><option value="upcoming">Upcoming</option></select></label><section className="match-cards-editor"><div className="match-cards-heading"><div><span className="section-kicker">GOAL SCORERS</span><h3>Goals scored this match</h3></div><span className="field-help">Enter each player’s goal count</span></div><div className="match-card-teams"><TeamGoalEditor team={home} goals={goals} onChange={setGoals} /><TeamGoalEditor team={away} goals={goals} onChange={setGoals} /></div></section><section className="match-cards-editor"><div className="match-cards-heading"><div><span className="section-kicker">DISCIPLINE</span><h3>Cards given this match</h3></div><span className="field-help">Enter each player’s card count</span></div><div className="match-card-teams"><TeamCardEditor team={home} cards={cards} onChange={setCards} /><TeamCardEditor team={away} cards={cards} onChange={setCards} /></div></section><div className="stream-admin-field"><label className="field"><span>YouTube live stream link <small>Optional</small></span><input type="url" value={streamUrl} onChange={(event) => setStreamUrl(event.target.value)} placeholder="https://www.youtube.com/live/JNMjI7CZlfU" aria-invalid={invalidStreamUrl} /></label><p className={invalidStreamUrl ? 'stream-help invalid' : 'stream-help'}>{invalidStreamUrl ? 'Enter a valid YouTube watch, live, or youtu.be link.' : 'Paste a YouTube live or video link. Example: https://www.youtube.com/live/JNMjI7CZlfU?si=ytKrW500r3YfUYWe'}</p>{embedUrl && <div className="stream-preview"><div className="stream-frame"><iframe src={embedUrl} title="YouTube stream preview" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /></div></div>}</div><div className="settings-note"><span><Trophy size={15} /></span><p>Scores, scorers, and card totals are saved to match statistics. Streams appear on the scoreboard while the game is live.</p></div></div><div className="modal-footer"><span /><button className="button button-secondary" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={invalidStreamUrl} onClick={() => onSave(game, homeScore, awayScore, status, streamUrl.trim(), cards, goals)}>Save score</button></div></ModalFrame>;
}
