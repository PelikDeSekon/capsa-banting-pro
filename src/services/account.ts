export interface TableTheme {
  id: string;
  name: string;
  price: number;
  desc: string;
  previewBg: string;
  previewBorder: string;
}

export interface CardDeckTheme {
  id: string;
  name: string;
  price: number;
  desc: string;
  previewCardBg: string;
  previewCardColor: string;
  previewBackBg: string;
}

export const TABLE_THEMES: TableTheme[] = [
  {
    id: 'emerald',
    name: 'Zamrud Nusantara',
    price: 0,
    desc: 'Hijau kasino klasik dengan bingkai mahoni & emas.',
    previewBg: 'radial-gradient(circle, #176246, #072419)',
    previewBorder: '#d4af37'
  },
  {
    id: 'royal-red',
    name: 'Kasino Royal Merah',
    price: 600,
    desc: 'Beludru merah marun VIP dengan kilau emas kerajaan.',
    previewBg: 'radial-gradient(circle, #7f1d2d, #2b0710)',
    previewBorder: '#f5c857'
  },
  {
    id: 'ocean-midnight',
    name: 'Samudra Midnight',
    price: 900,
    desc: 'Biru safir malam yang tenang dengan aksen perak-cyan.',
    previewBg: 'radial-gradient(circle, #134e6f, #061826)',
    previewBorder: '#38bdf8'
  },
  {
    id: 'cyber-neon',
    name: 'Cyberpunk Neon',
    price: 1400,
    desc: 'Ungu futuristik dengan cahaya neon magenta & cyan.',
    previewBg: 'radial-gradient(circle, #3b1363, #110621)',
    previewBorder: '#e879f9'
  },
  {
    id: 'sakura-zen',
    name: 'Sakura Zen',
    price: 1800,
    desc: 'Indigo malam estetik berpadu sentuhan rose-gold lembut.',
    previewBg: 'radial-gradient(circle, #4c2348, #190c1c)',
    previewBorder: '#f9a8d4'
  },
  {
    id: 'sultan-gold',
    name: 'Istana Emas Sultan',
    price: 2200,
    desc: 'Hitam obsidian mewah berlapis ornamen emas 24K.',
    previewBg: 'radial-gradient(circle, #3d2f12, #0d0a04)',
    previewBorder: '#fbbf24'
  },
  {
    id: 'jade-dragon',
    name: 'Hutan Giok Naga',
    price: 1600,
    desc: 'Hijau giok mistis berkilau zamrud terang dengan bingkai perunggu.',
    previewBg: 'radial-gradient(circle, #0d7a5f, #04241c)',
    previewBorder: '#34d399'
  },
  {
    id: 'arctic-ice',
    name: 'Es Arktik Kristal',
    price: 2000,
    desc: 'Biru glasial dingin dengan bingkai es bercahaya tajam.',
    previewBg: 'radial-gradient(circle, #0e608a, #061c2e)',
    previewBorder: '#7dd3fc'
  },
  {
    id: 'galaxy-nebula',
    name: 'Galaksi Nebula',
    price: 2400,
    desc: 'Ruang angkasa indigo-violet dengan cincin kosmik berkilau.',
    previewBg: 'radial-gradient(circle, #3b1d78, #090418)',
    previewBorder: '#a78bfa'
  },
  {
    id: 'volcanic-lava',
    name: 'Lava Vulkanik',
    price: 2600,
    desc: 'Batu basal gelap membara dengan pendar magma merah-oranye.',
    previewBg: 'radial-gradient(circle, #7c2d12, #180604)',
    previewBorder: '#fb923c'
  },
  {
    id: 'samurai-bamboo',
    name: 'Taman Bambu Samurai',
    price: 2300,
    desc: 'Hijau zaitun zen berbingkai merah vermilion & bilah emas.',
    previewBg: 'radial-gradient(circle, #2d4728, #0c170b)',
    previewBorder: '#ef4444'
  },
  {
    id: 'monaco-ivory',
    name: 'Monako Marmer Emas',
    price: 2500,
    desc: 'Nuansa marmer espresso-gading mewah ala VIP Eropa.',
    previewBg: 'radial-gradient(circle, #3f3830, #14110e)',
    previewBorder: '#f5d08a'
  },
  {
    id: 'celestial-dome',
    name: 'Kubah Bintang Emas',
    price: 3200,
    desc: 'Langit malam astronomi bertabur orbit emas berkilau.',
    previewBg: 'radial-gradient(circle, #172554, #050a1f)',
    previewBorder: '#fbbf24'
  }
];

export const CARD_DECKS: CardDeckTheme[] = [
  {
    id: 'classic',
    name: 'Klasik Turnamen',
    price: 0,
    desc: 'Kartu putih tajam standar kasino dengan punggung marun.',
    previewCardBg: 'linear-gradient(165deg, #ffffff, #f1f5f9)',
    previewCardColor: '#0f172a',
    previewBackBg: 'linear-gradient(135deg, #8b1e2b, #5c101a)'
  },
  {
    id: 'obsidian',
    name: 'Obsidian Dark',
    price: 700,
    desc: 'Kartu gelap elegan dengan angka terang & bingkai perak.',
    previewCardBg: 'linear-gradient(165deg, #1e293b, #0f172a)',
    previewCardColor: '#f8fafc',
    previewBackBg: 'linear-gradient(135deg, #0f172a, #334155)'
  },
  {
    id: 'batik',
    name: 'Batik Nusantara',
    price: 1000,
    desc: 'Krem hangat klasik dengan punggung pola Batik Sogan emas.',
    previewCardBg: 'linear-gradient(165deg, #fef9ef, #f3e5c8)',
    previewCardColor: '#3b1f0e',
    previewBackBg: 'repeating-linear-gradient(45deg, #5c3317 0 6px, #3b1f0e 6px 12px)'
  },
  {
    id: 'neon-cyber',
    name: 'Neon Cyber',
    price: 1200,
    desc: 'Kartu hitam-ungu futuristik dengan bingkai cyan menyala.',
    previewCardBg: 'linear-gradient(165deg, #170b2b, #090414)',
    previewCardColor: '#22d3ee',
    previewBackBg: 'linear-gradient(135deg, #701a75, #0e7490)'
  },
  {
    id: 'crimson-dragon',
    name: 'Naga Merah',
    price: 1400,
    desc: 'Kartu hitam-merah garang berbingkai bara api & emas.',
    previewCardBg: 'linear-gradient(165deg, #2b090e, #120306)',
    previewCardColor: '#fca5a5',
    previewBackBg: 'linear-gradient(135deg, #991b1b, #450a0a)'
  },
  {
    id: 'sultan-foil',
    name: 'Emas Sultan 24K',
    price: 1500,
    desc: 'Permukaan emas berkilau mewah dengan bingkai ganda 24K.',
    previewCardBg: 'linear-gradient(160deg, #fef9c3, #eab308)',
    previewCardColor: '#1c1202',
    previewBackBg: 'linear-gradient(135deg, #b45309, #451a03)'
  },
  {
    id: 'frost-crystal',
    name: 'Kristal Es',
    price: 1600,
    desc: 'Permukaan biru es bening segar dengan punggung kristal safir.',
    previewCardBg: 'linear-gradient(160deg, #f0f9ff, #bae6fd)',
    previewCardColor: '#0c4a6e',
    previewBackBg: 'linear-gradient(135deg, #0369a1, #1e3a8a)'
  },
  {
    id: 'jade-imperial',
    name: 'Giok Kaisar',
    price: 1700,
    desc: 'Permukaan giok hijau lembut dengan bingkai emas kekaisaran.',
    previewCardBg: 'linear-gradient(160deg, #ecfdf5, #6ee7b7)',
    previewCardColor: '#064e3b',
    previewBackBg: 'linear-gradient(135deg, #047857, #022c22)'
  },
  {
    id: 'cosmic-galaxy',
    name: 'Galaksi Kosmik',
    price: 1900,
    desc: 'Kartu indigo kosmik bertabur pendar bintang perak-ungu.',
    previewCardBg: 'linear-gradient(160deg, #1e1b4b, #09051f)',
    previewCardColor: '#c4b5fd',
    previewBackBg: 'linear-gradient(135deg, #4c1d95, #1e1b4b)'
  },
  {
    id: 'samurai-katana',
    name: 'Katana Samurai',
    price: 2100,
    desc: 'Kartu gading-hitam tajam beraksen merah vermilion khas samurai.',
    previewCardBg: 'linear-gradient(160deg, #faf7f2, #e7dfd5)',
    previewCardColor: '#1c1917',
    previewBackBg: 'linear-gradient(135deg, #b91c1c, #1c1917)'
  },
  {
    id: 'emerald-royal',
    name: 'Zamrud Royal',
    price: 2300,
    desc: 'Kartu hijau zamrud gelap elegan dengan cetakan emas berkilau.',
    previewCardBg: 'linear-gradient(160deg, #064e3b, #022c22)',
    previewCardColor: '#fde68a',
    previewBackBg: 'linear-gradient(135deg, #059669, #022c22)'
  },
  {
    id: 'holo-prism',
    name: 'Hologram Prismatik',
    price: 2800,
    desc: 'Kartu metalik iridescent berkilau pelangi animasi penuh!',
    previewCardBg: 'linear-gradient(135deg, #fce7f3, #dbeafe, #fef9c3)',
    previewCardColor: '#1e1b4b',
    previewBackBg: 'linear-gradient(135deg, #ec4899, #8b5cf6, #06b6d4)'
  },
  {
    id: 'cyber-gold',
    name: 'Cyber Gold Carbon',
    price: 3000,
    desc: 'Kartu serat karbon hitam dengan garis neon emas berteknologi tinggi.',
    previewCardBg: 'linear-gradient(160deg, #18181b, #09090b)',
    previewCardColor: '#facc15',
    previewBackBg: 'linear-gradient(135deg, #ca8a04, #18181b)'
  }
];

export interface VisualEffectTheme {
  id: string;
  name: string;
  price: number;
  desc: string;
  previewBg: string;
  previewIcon: string;
}

export const VISUAL_EFFECTS: VisualEffectTheme[] = [
  {
    id: 'classic',
    name: 'Efek Klasik',
    price: 0,
    desc: 'Percikan api saat BOM kartu 2 dan konfeti saat menang ronde.',
    previewBg: 'linear-gradient(135deg, #1e293b, #0f172a)',
    previewIcon: '✨'
  },
  {
    id: 'gold-aura',
    name: 'Hujan Emas Sultan',
    price: 1100,
    desc: 'Debu emas melayang + gelombang kejut & gong hujan koin emas!',
    previewBg: 'linear-gradient(135deg, #78350f, #eab308)',
    previewIcon: '🪙'
  },
  {
    id: 'lightning',
    name: 'Petir Siber',
    price: 1500,
    desc: 'Sambaran kilat petir asli di layar + guntur listrik menyala!',
    previewBg: 'linear-gradient(135deg, #0c4a6e, #22d3ee)',
    previewIcon: '⚡'
  },
  {
    id: 'sakura-storm',
    name: 'Badai Sakura',
    price: 1700,
    desc: 'Kelopak sakura melayang + pusaran kelopak & genderang Taiko!',
    previewBg: 'linear-gradient(135deg, #831843, #f472b6)',
    previewIcon: '🌸'
  },
  {
    id: 'dragon-fire',
    name: 'Api Naga Nusantara',
    price: 1900,
    desc: 'Bara api naik terus + raungan naga & ledakan gelombang magma!',
    previewBg: 'linear-gradient(135deg, #7f1d1d, #f97316)',
    previewIcon: '🔥'
  },
  {
    id: 'ice-blizzard',
    name: 'Badai Es Arktik',
    price: 2100,
    desc: 'Salju kristal turun + ledakan serpihan es & pecahan gletser!',
    previewBg: 'linear-gradient(135deg, #0369a1, #7dd3fc)',
    previewIcon: '❄️'
  },
  {
    id: 'katana-slash',
    name: 'Tebasan Katana',
    price: 2400,
    desc: 'Sabetan cahaya bilah pedang melintang di layar + percikan baja!',
    previewBg: 'linear-gradient(135deg, #7f1d1d, #dc2626, #fef08a)',
    previewIcon: '⚔️'
  },
  {
    id: 'rainbow-holo',
    name: 'Pelangi Hologram',
    price: 2500,
    desc: 'Aura prismatik pelangi berputar + laser arcade warna-warni!',
    previewBg: 'linear-gradient(135deg, #ec4899, #8b5cf6, #06b6d4)',
    previewIcon: '🌈'
  },
  {
    id: 'galaxy-nova',
    name: 'Supernova Galaksi',
    price: 2800,
    desc: 'Bintang kosmik melayang + implosi vakum & gelombang supernova!',
    previewBg: 'linear-gradient(135deg, #312e81, #a855f7, #22d3ee)',
    previewIcon: '🌌'
  },
  {
    id: 'diamond-burst',
    name: 'Ledakan Berlian',
    price: 3000,
    desc: 'Kilau kristal berlian putih-biru + gelombang kejut permata!',
    previewBg: 'linear-gradient(135deg, #0ea5e9, #e0f2fe, #6366f1)',
    previewIcon: '💎'
  }
];

export interface AccountProgress {
  coins: number;
  xp: number;
  gamesPlayed: number;
  wins: number;
  winStreak: number;
  bestStreak: number;
  bombsLanded: number;
  dragonsHit: number;
  ownedTables: string[];
  ownedDecks: string[];
  ownedEffects: string[];
  activeTable: string;
  activeDeck: string;
  activeEffect: string;
  storyCompletedChapters: number[];
  storyStars: Record<number, number>;
  lastDailyClaim: string | null; // YYYY-MM-DD
}

export interface StoredAccount {
  username: string;
  usernameLower: string;
  avatar: string;
  salt: string;
  passwordHash: string;
  isAdmin?: boolean;
  createdAt: number;
  updatedAt: number;
  progress: AccountProgress;
}

export interface ActiveUser {
  isGuest: boolean;
  isAdmin: boolean;
  username: string;
  avatar: string;
  progress: AccountProgress;
}

const ACCOUNTS_KEY = 'cb_pro_accounts_v1';
const SESSION_KEY = 'cb_pro_session_v1';
const GUEST_KEY = 'cb_pro_guest_v1';

export const ADMIN_USERNAME = 'admin';
export const ADMIN_DEFAULT_PASS = 'admin123';

export function createDefaultProgress(startingCoins = 1000): AccountProgress {
  return {
    coins: startingCoins,
    xp: 0,
    gamesPlayed: 0,
    wins: 0,
    winStreak: 0,
    bestStreak: 0,
    bombsLanded: 0,
    dragonsHit: 0,
    ownedTables: ['emerald'],
    ownedDecks: ['classic'],
    ownedEffects: ['classic'],
    activeTable: 'emerald',
    activeDeck: 'classic',
    activeEffect: 'classic',
    storyCompletedChapters: [],
    storyStars: {},
    lastDailyClaim: null
  };
}

export function createAdminProgress(existing?: Partial<AccountProgress>): AccountProgress {
  const base = createDefaultProgress(999999);
  const allChapters = Array.from({ length: 15 }, (_, i) => i + 1);
  const allStars: Record<number, number> = {};
  allChapters.forEach(id => (allStars[id] = 3));
  return {
    ...base,
    ...existing,
    coins: Math.max(999999, existing?.coins ?? 999999),
    xp: Math.max(99999, existing?.xp ?? 99999),
    ownedTables: TABLE_THEMES.map(t => t.id),
    ownedDecks: CARD_DECKS.map(d => d.id),
    ownedEffects: VISUAL_EFFECTS.map(e => e.id),
    storyCompletedChapters: existing?.storyCompletedChapters?.length ? existing.storyCompletedChapters : allChapters,
    storyStars: existing?.storyStars && Object.keys(existing.storyStars).length ? existing.storyStars : allStars,
    activeTable: existing?.activeTable || 'sultan-gold',
    activeDeck: existing?.activeDeck || 'sultan-foil',
    activeEffect: existing?.activeEffect || 'rainbow-holo'
  };
}

function randomSalt(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const enc = new TextEncoder().encode(`${salt}:${password}`);
  const buf = await crypto.subtle.digest('SHA-256', enc);
  return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
}

function loadAccounts(): Record<string, StoredAccount> {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, StoredAccount>) : {};
  } catch {
    return {};
  }
}

function saveAccounts(accounts: Record<string, StoredAccount>) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getLevelFromXp(xp: number): { level: number; currentXp: number; nextLevelXp: number } {
  let level = 1;
  let rem = xp;
  let need = 100;
  while (rem >= need && level < 99) {
    rem -= need;
    level++;
    need = 100 + (level - 1) * 40;
  }
  return { level, currentXp: rem, nextLevelXp: need };
}

export function getRankTitle(wins: number, coins: number, isAdmin = false): string {
  if (isAdmin) return '👑 ADMIN VIP';
  if (wins >= 15 || coins >= 5000) return 'Legenda Nusantara';
  if (wins >= 8 || coins >= 3000) return 'Dewa Capsa';
  if (wins >= 4 || coins >= 2000) return 'Master Meja';
  if (wins >= 1 || coins >= 1300) return 'Jagoan';
  return 'Pemula';
}

export class AccountManager {
  private current: ActiveUser;

  constructor() {
    this.current = this.restoreSession();
  }

  private restoreSession(): ActiveUser {
    const sessionUser = localStorage.getItem(SESSION_KEY);
    if (sessionUser) {
      const key = sessionUser.toLowerCase();
      const accounts = loadAccounts();
      const acc = accounts[key];
      if (acc) {
        const isAdmin = Boolean(acc.isAdmin || key === ADMIN_USERNAME);
        return {
          isGuest: false,
          isAdmin,
          username: acc.username,
          avatar: acc.avatar,
          progress: isAdmin
            ? createAdminProgress(acc.progress)
            : { ...createDefaultProgress(), ...acc.progress }
        };
      }
    }
    try {
      const raw = localStorage.getItem(GUEST_KEY);
      if (raw) {
        const g = JSON.parse(raw) as ActiveUser;
        return {
          isGuest: true,
          isAdmin: false,
          username: g.username || localStorage.getItem('cb_nickname') || 'Tamu',
          avatar: g.avatar || localStorage.getItem('cb_avatar') || '😎',
          progress: { ...createDefaultProgress(800), ...g.progress }
        };
      }
    } catch { /* ignore */ }

    return {
      isGuest: true,
      isAdmin: false,
      username: localStorage.getItem('cb_nickname') || 'Tamu',
      avatar: localStorage.getItem('cb_avatar') || '😎',
      progress: createDefaultProgress(800)
    };
  }

  getUser(): ActiveUser {
    return this.current;
  }

  save() {
    if (this.current.isGuest) {
      localStorage.setItem(GUEST_KEY, JSON.stringify(this.current));
      localStorage.setItem('cb_nickname', this.current.username);
      localStorage.setItem('cb_avatar', this.current.avatar);
    } else {
      const accounts = loadAccounts();
      const key = this.current.username.toLowerCase();
      const existing = accounts[key];
      if (existing) {
        existing.avatar = this.current.avatar;
        existing.isAdmin = this.current.isAdmin;
        existing.progress = this.current.isAdmin
          ? createAdminProgress(this.current.progress)
          : { ...this.current.progress };
        existing.updatedAt = Date.now();
        saveAccounts(accounts);
      }
    }
  }

  updateGuestIdentity(name: string, avatar: string) {
    if (this.current.isGuest) {
      this.current.username = name.trim().slice(0, 16) || 'Tamu';
    }
    this.current.avatar = avatar;
    this.save();
  }

  async register(usernameRaw: string, password: string, avatar: string, inheritGuestProgress = true): Promise<{ ok: boolean; error?: string }> {
    const username = usernameRaw.trim();
    if (username.length < 3 || username.length > 16) {
      return { ok: false, error: 'Username harus 3–16 karakter.' };
    }
    if (!/^[a-zA-Z0-9_ .-]+$/.test(username)) {
      return { ok: false, error: 'Username hanya boleh huruf, angka, spasi, _ atau -.' };
    }
    if (password.length < 4) {
      return { ok: false, error: 'Password minimal 4 karakter.' };
    }

    const key = username.toLowerCase();
    if (key === ADMIN_USERNAME) {
      return { ok: false, error: 'Username "admin" sudah tersedia sebagai akun VIP bawaan. Silakan langsung Masuk (Login).' };
    }

    const accounts = loadAccounts();
    if (accounts[key]) {
      return { ok: false, error: `Username "${username}" sudah terdaftar. Silakan masuk atau pilih nama lain.` };
    }

    const salt = randomSalt();
    const passwordHash = await hashPassword(password, salt);

    const progress: AccountProgress = inheritGuestProgress && this.current.isGuest
      ? {
          ...createDefaultProgress(1500),
          ...this.current.progress,
          coins: Math.max(1500, this.current.progress.coins + 500)
        }
      : createDefaultProgress(1500);

    const record: StoredAccount = {
      username,
      usernameLower: key,
      avatar,
      salt,
      passwordHash,
      isAdmin: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      progress
    };

    accounts[key] = record;
    saveAccounts(accounts);
    localStorage.setItem(SESSION_KEY, key);

    this.current = {
      isGuest: false,
      isAdmin: false,
      username,
      avatar,
      progress: { ...progress }
    };
    return { ok: true };
  }

  async login(usernameRaw: string, password: string): Promise<{ ok: boolean; error?: string }> {
    const key = usernameRaw.trim().toLowerCase();
    if (!key || !password) return { ok: false, error: 'Isi username dan password.' };

    const accounts = loadAccounts();

    // Built-in VIP Admin Account (admin / admin123) — unlocks ALL tables, decks & visual effects!
    if (key === ADMIN_USERNAME) {
      let acc = accounts[ADMIN_USERNAME];
      if (!acc) {
        if (password !== ADMIN_DEFAULT_PASS) {
          return { ok: false, error: 'Password admin salah.' };
        }
        const salt = randomSalt();
        const passwordHash = await hashPassword(ADMIN_DEFAULT_PASS, salt);
        acc = {
          username: 'Admin',
          usernameLower: ADMIN_USERNAME,
          avatar: '👑',
          salt,
          passwordHash,
          isAdmin: true,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          progress: createAdminProgress()
        };
        accounts[ADMIN_USERNAME] = acc;
        saveAccounts(accounts);
      } else {
        const hash = await hashPassword(password, acc.salt);
        if (hash !== acc.passwordHash) {
          return { ok: false, error: 'Password admin salah.' };
        }
        acc.isAdmin = true;
        acc.progress = createAdminProgress(acc.progress);
        saveAccounts(accounts);
      }

      localStorage.setItem(SESSION_KEY, ADMIN_USERNAME);
      this.current = {
        isGuest: false,
        isAdmin: true,
        username: acc.username,
        avatar: acc.avatar,
        progress: createAdminProgress(acc.progress)
      };
      return { ok: true };
    }

    const acc = accounts[key];
    if (!acc) return { ok: false, error: 'Akun tidak ditemukan. Silakan buat akun terlebih dahulu.' };

    const hash = await hashPassword(password, acc.salt);
    if (hash !== acc.passwordHash) {
      return { ok: false, error: 'Password salah. Coba lagi.' };
    }

    localStorage.setItem(SESSION_KEY, key);
    this.current = {
      isGuest: false,
      isAdmin: Boolean(acc.isAdmin),
      username: acc.username,
      avatar: acc.avatar,
      progress: acc.isAdmin
        ? createAdminProgress(acc.progress)
        : { ...createDefaultProgress(), ...acc.progress }
    };
    return { ok: true };
  }

  logoutToGuest() {
    localStorage.removeItem(SESSION_KEY);
    this.current = this.restoreSession();
  }

  canClaimDailyBonus(): boolean {
    return this.current.progress.lastDailyClaim !== getTodayStr();
  }

  claimDailyBonus(): { ok: boolean; amount: number } {
    if (!this.canClaimDailyBonus()) return { ok: false, amount: 0 };
    const amount = 250;
    this.current.progress.coins += amount;
    this.current.progress.lastDailyClaim = getTodayStr();
    this.save();
    return { ok: true, amount };
  }

  addCoins(amount: number) {
    this.current.progress.coins = Math.max(0, this.current.progress.coins + amount);
    this.save();
  }

  recordRoundResult(opts: { won: boolean; isDragon: boolean; chipDelta: number }) {
    const p = this.current.progress;
    p.gamesPlayed++;
    let coinReward = 25;
    let xpReward = 25;

    if (opts.won) {
      p.wins++;
      p.winStreak++;
      if (p.winStreak > p.bestStreak) p.bestStreak = p.winStreak;
      coinReward = Math.max(120, Math.round(opts.chipDelta * 0.65));
      if (opts.isDragon) {
        p.dragonsHit++;
        coinReward += 300;
      }
      xpReward = 75 + (p.winStreak >= 3 ? 25 : 0);
    } else {
      p.winStreak = 0;
    }

    p.coins += coinReward;
    p.xp += xpReward;
    this.save();
    return { coinReward, xpReward };
  }

  recordBombBonus() {
    this.current.progress.bombsLanded++;
    this.current.progress.coins += 75;
    this.current.progress.xp += 30;
    this.save();
  }

  completeStoryChapter(
    chapterId: number,
    rewardCoins: number,
    rewardXp: number,
    earnedStars = 3
  ): { firstClear: boolean; bonusCoins: number; bonusXp: number; stars: number } {
    const p = this.current.progress;
    if (!p.storyCompletedChapters) p.storyCompletedChapters = [];
    if (!p.storyStars) p.storyStars = {};
    const firstClear = !p.storyCompletedChapters.includes(chapterId);
    if (firstClear) {
      p.storyCompletedChapters.push(chapterId);
    }
    const prevStars = p.storyStars[chapterId] || 0;
    const bestStars = Math.max(prevStars, Math.min(3, Math.max(1, earnedStars)));
    p.storyStars[chapterId] = bestStars;

    const bonusCoins = firstClear ? rewardCoins : Math.round(rewardCoins * 0.4);
    const bonusXp = firstClear ? rewardXp : Math.round(rewardXp * 0.4);
    p.coins += bonusCoins;
    p.xp += bonusXp;
    this.save();
    return { firstClear, bonusCoins, bonusXp, stars: bestStars };
  }

  buyOrEquipTable(tableId: string): { ok: boolean; action: 'equipped' | 'bought' | 'insufficient'; item?: TableTheme } {
    const item = TABLE_THEMES.find(t => t.id === tableId);
    if (!item) return { ok: false, action: 'insufficient' };
    const p = this.current.progress;

    if (this.current.isAdmin || p.ownedTables.includes(tableId)) {
      if (!p.ownedTables.includes(tableId)) p.ownedTables.push(tableId);
      p.activeTable = tableId;
      this.save();
      return { ok: true, action: 'equipped', item };
    }

    if (p.coins < item.price) {
      return { ok: false, action: 'insufficient', item };
    }

    p.coins -= item.price;
    p.ownedTables.push(tableId);
    p.activeTable = tableId;
    this.save();
    return { ok: true, action: 'bought', item };
  }

  buyOrEquipDeck(deckId: string): { ok: boolean; action: 'equipped' | 'bought' | 'insufficient'; item?: CardDeckTheme } {
    const item = CARD_DECKS.find(d => d.id === deckId);
    if (!item) return { ok: false, action: 'insufficient' };
    const p = this.current.progress;

    if (this.current.isAdmin || p.ownedDecks.includes(deckId)) {
      if (!p.ownedDecks.includes(deckId)) p.ownedDecks.push(deckId);
      p.activeDeck = deckId;
      this.save();
      return { ok: true, action: 'equipped', item };
    }

    if (p.coins < item.price) {
      return { ok: false, action: 'insufficient', item };
    }

    p.coins -= item.price;
    p.ownedDecks.push(deckId);
    p.activeDeck = deckId;
    this.save();
    return { ok: true, action: 'bought', item };
  }

  buyOrEquipEffect(effectId: string): { ok: boolean; action: 'equipped' | 'bought' | 'insufficient'; item?: VisualEffectTheme } {
    const item = VISUAL_EFFECTS.find(e => e.id === effectId);
    if (!item) return { ok: false, action: 'insufficient' };
    const p = this.current.progress;
    if (!p.ownedEffects) p.ownedEffects = ['classic'];

    if (this.current.isAdmin || p.ownedEffects.includes(effectId)) {
      if (!p.ownedEffects.includes(effectId)) p.ownedEffects.push(effectId);
      p.activeEffect = effectId;
      this.save();
      return { ok: true, action: 'equipped', item };
    }

    if (p.coins < item.price) {
      return { ok: false, action: 'insufficient', item };
    }

    p.coins -= item.price;
    p.ownedEffects.push(effectId);
    p.activeEffect = effectId;
    this.save();
    return { ok: true, action: 'bought', item };
  }

  exportSaveCode(): string {
    const payload = {
      v: 1,
      username: this.current.username,
      avatar: this.current.avatar,
      progress: this.current.progress
    };
    return btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
  }

  importSaveCode(code: string): { ok: boolean; error?: string } {
    try {
      const json = decodeURIComponent(escape(atob(code.trim())));
      const data = JSON.parse(json) as { v?: number; avatar?: string; progress?: Partial<AccountProgress> };
      if (!data || data.v !== 1 || !data.progress) {
        return { ok: false, error: 'Kode Save tidak valid.' };
      }
      this.current.progress = this.current.isAdmin
        ? createAdminProgress(data.progress)
        : { ...createDefaultProgress(), ...data.progress };
      if (data.avatar) this.current.avatar = data.avatar;
      this.save();
      return { ok: true };
    } catch {
      return { ok: false, error: 'Gagal membaca Kode Save. Pastikan teks lengkap.' };
    }
  }
}

export const accountManager = new AccountManager();

