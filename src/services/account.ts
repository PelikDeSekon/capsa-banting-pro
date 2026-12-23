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
  activeTable: string;
  activeDeck: string;
  lastDailyClaim: string | null; // YYYY-MM-DD
}

export interface StoredAccount {
  username: string;
  usernameLower: string;
  avatar: string;
  salt: string;
  passwordHash: string;
  createdAt: number;
  updatedAt: number;
  progress: AccountProgress;
}

export interface ActiveUser {
  isGuest: boolean;
  username: string;
  avatar: string;
  progress: AccountProgress;
}

const ACCOUNTS_KEY = 'cb_pro_accounts_v1';
const SESSION_KEY = 'cb_pro_session_v1';
const GUEST_KEY = 'cb_pro_guest_v1';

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
    activeTable: 'emerald',
    activeDeck: 'classic',
    lastDailyClaim: null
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

export function getRankTitle(wins: number, coins: number): string {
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
      const accounts = loadAccounts();
      const acc = accounts[sessionUser.toLowerCase()];
      if (acc) {
        return {
          isGuest: false,
          username: acc.username,
          avatar: acc.avatar,
          progress: { ...createDefaultProgress(), ...acc.progress }
        };
      }
    }
    // Load guest profile if present
    try {
      const raw = localStorage.getItem(GUEST_KEY);
      if (raw) {
        const g = JSON.parse(raw) as ActiveUser;
        return {
          isGuest: true,
          username: g.username || localStorage.getItem('cb_nickname') || 'Tamu',
          avatar: g.avatar || localStorage.getItem('cb_avatar') || '😎',
          progress: { ...createDefaultProgress(800), ...g.progress }
        };
      }
    } catch { /* ignore */ }

    return {
      isGuest: true,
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
        existing.progress = { ...this.current.progress };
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

    const accounts = loadAccounts();
    const key = username.toLowerCase();
    if (accounts[key]) {
      return { ok: false, error: `Username "${username}" sudah terdaftar. Silakan masuk atau pilih nama lain.` };
    }

    const salt = randomSalt();
    const passwordHash = await hashPassword(password, salt);

    // New registered accounts get 1.500 starting coins (or keep guest coins + 500 registration bonus!)
    const progress: AccountProgress = inheritGuestProgress && this.current.isGuest
      ? {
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
      createdAt: Date.now(),
      updatedAt: Date.now(),
      progress
    };

    accounts[key] = record;
    saveAccounts(accounts);
    localStorage.setItem(SESSION_KEY, key);

    this.current = {
      isGuest: false,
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
    const acc = accounts[key];
    if (!acc) return { ok: false, error: 'Akun tidak ditemukan. Silakan buat akun terlebih dahulu.' };

    const hash = await hashPassword(password, acc.salt);
    if (hash !== acc.passwordHash) {
      return { ok: false, error: 'Password salah. Coba lagi.' };
    }

    localStorage.setItem(SESSION_KEY, key);
    this.current = {
      isGuest: false,
      username: acc.username,
      avatar: acc.avatar,
      progress: { ...createDefaultProgress(), ...acc.progress }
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
    let coinReward = 25; // Participation coins so players never get stuck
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

  buyOrEquipTable(tableId: string): { ok: boolean; action: 'equipped' | 'bought' | 'insufficient'; item?: TableTheme } {
    const item = TABLE_THEMES.find(t => t.id === tableId);
    if (!item) return { ok: false, action: 'insufficient' };
    const p = this.current.progress;

    if (p.ownedTables.includes(tableId)) {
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

    if (p.ownedDecks.includes(deckId)) {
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
      this.current.progress = { ...createDefaultProgress(), ...data.progress };
      if (data.avatar) this.current.avatar = data.avatar;
      this.save();
      return { ok: true };
    } catch {
      return { ok: false, error: 'Gagal membaca Kode Save. Pastikan teks lengkap.' };
    }
  }
}

export const accountManager = new AccountManager();
