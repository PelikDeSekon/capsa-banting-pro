import { AIPersona, Difficulty } from '../engine/ai';

export interface StoryOpponent {
  name: string;
  avatar: string;
  persona: AIPersona;
}

export type StoryZoneId = 'bronze' | 'emerald' | 'royal';

export interface StoryZone {
  id: StoryZoneId;
  name: string;
  subtitle: string;
  range: [number, number];
  badgeColor: string;
}

export const STORY_ZONES: StoryZone[] = [
  {
    id: 'bronze',
    name: 'ZONA 1 • BRONZE ROOM',
    subtitle: 'Warung Kopi & Meja Pemula Nusantara',
    range: [1, 5],
    badgeColor: '#f59e0b'
  },
  {
    id: 'emerald',
    name: 'ZONA 2 • EMERALD CLUB',
    subtitle: 'Klub VIP Jakarta & Kapal Pesiar Bali',
    range: [6, 10],
    badgeColor: '#34d399'
  },
  {
    id: 'royal',
    name: 'ZONA 3 • ROYAL LOUNGE',
    subtitle: 'Arena Cyber SCBD & Istana Emas Sultan',
    range: [11, 15],
    badgeColor: '#f43f5e'
  }
];

export interface StoryChapter {
  id: number; // Level 1..15
  zone: StoryZoneId;
  isBoss: boolean;
  title: string;
  location: string;
  difficulty: Difficulty;
  difficultyLabel: string;
  tableTheme: string;
  rewardCoins: number;
  rewardXp: number;
  bossName: string;
  bossAvatar: string;
  bossTitle: string;
  synopsis: string;
  introQuote: string;
  winQuote: string;
  loseQuote: string;
  starRules: [string, string, string];
  opponents: [StoryOpponent, StoryOpponent, StoryOpponent];
}

const DEFAULT_STAR_RULES: [string, string, string] = [
  '★ Menangkan ronde melawan semua lawan',
  '★★ Menang dengan rata-rata sisa kartu lawan ≥ 4',
  '★★★ Menang dominan (sisa lawan ≥ 7) atau sukses BOM / Dragon'
];

export const STORY_CHAPTERS: StoryChapter[] = [
  // === ZONA 1: BRONZE ROOM (Levels 1-5) ===
  {
    id: 1,
    zone: 'bronze',
    isBoss: false,
    title: 'Level 1: Pemanasan Pos Ronda',
    location: 'Bandung • Meja Kayu',
    difficulty: 'easy',
    difficultyLabel: '★☆☆ Santai',
    tableTheme: 'emerald',
    rewardCoins: 150,
    rewardXp: 80,
    bossName: 'Kang Asep',
    bossAvatar: '🎸',
    bossTitle: 'Jagoan Pos Ronda',
    synopsis: 'Langkah pertamamu mengenal ritme 3♦ dan kombinasi Pair di meja santai.',
    introQuote: 'Santai aja bro, baru pemanasan! Coba lihat apakah 3♦ kamu bisa tembus!',
    winQuote: 'Mantap! Cepat juga belajarnya, lanjut ke meja berikutnya!',
    loseQuote: 'Hehe, masih kaku ya? Coba sekali lagi!',
    starRules: DEFAULT_STAR_RULES,
    opponents: [
      { name: 'Kang Asep', avatar: '🎸', persona: 'tactical' },
      { name: 'Teh Lilis', avatar: '🍵', persona: 'aggressive' },
      { name: 'Bang Jali', avatar: '🧢', persona: 'tactical' }
    ]
  },
  {
    id: 2,
    zone: 'bronze',
    isBoss: false,
    title: 'Level 2: Kedai Teh Sore',
    location: 'Bandung • Kedai Teh',
    difficulty: 'easy',
    difficultyLabel: '★☆☆ Santai',
    tableTheme: 'emerald',
    rewardCoins: 180,
    rewardXp: 90,
    bossName: 'Teh Lilis',
    bossAvatar: '🍵',
    bossTitle: 'Ratu Agresif',
    synopsis: 'Teh Lilis suka membuang kombinasi 5 kartu sejak awal ronde!',
    introQuote: 'Jangan lama-lama mikir! Saya suka main cepat dan langsung banting 5 kartu!',
    winQuote: 'Wah, seranganku bisa kamu tahan juga! Hebat!',
    loseQuote: 'Tuh kan, terlalu santai sih! Ayo ulang lagi!',
    starRules: DEFAULT_STAR_RULES,
    opponents: [
      { name: 'Teh Lilis', avatar: '🍵', persona: 'aggressive' },
      { name: 'Pak RT', avatar: '🥸', persona: 'tactical' },
      { name: 'Dodi', avatar: '🎧', persona: 'tactical' }
    ]
  },
  {
    id: 3,
    zone: 'bronze',
    isBoss: false,
    title: 'Level 3: Lapak Pasar Baru',
    location: 'Bandung • Pasar Baru',
    difficulty: 'easy',
    difficultyLabel: '★☆☆ Santai',
    tableTheme: 'jade-dragon',
    rewardCoins: 210,
    rewardXp: 100,
    bossName: 'Koh Alim',
    bossAvatar: '🧮',
    bossTitle: 'Saudagar Licin',
    synopsis: 'Koh Alim sangat hemat kartu 2 dan sabar menunggu kontrol meja.',
    introQuote: 'Hati-hati ya, kartu kecil saya banyak tapi semua rapi jadi Straight!',
    winQuote: 'Aiyaa, kalah hitung saya! Kamu punya bakat besar!',
    loseQuote: 'Belum bisa kalahkan hitungan saya, coba lagi!',
    starRules: DEFAULT_STAR_RULES,
    opponents: [
      { name: 'Koh Alim', avatar: '🧮', persona: 'tactical' },
      { name: 'Bang Jali', avatar: '🧢', persona: 'aggressive' },
      { name: 'Mbak Sari', avatar: '🌸', persona: 'tactical' }
    ]
  },
  {
    id: 4,
    zone: 'bronze',
    isBoss: false,
    title: 'Level 4: Turnamen RT 05',
    location: 'Bandung • Balai Warga',
    difficulty: 'normal',
    difficultyLabel: '★★☆ Menengah',
    tableTheme: 'jade-dragon',
    rewardCoins: 260,
    rewardXp: 120,
    bossName: 'Pak Budi',
    bossAvatar: '👨🏽‍💼',
    bossTitle: 'Taktisi Balai Warga',
    synopsis: 'Ujian terakhir sebelum menghadapi Bos Warung Kopi!',
    introQuote: 'Kalau mau ketemu Mang Udin, lewati dulu strategi saya di meja ini.',
    winQuote: 'Luar biasa! Pintu Warung Kopi Mang Udin resmi terbuka untukmu.',
    loseQuote: 'Kurang sedikit lagi! Atur ulang strategimu.',
    starRules: DEFAULT_STAR_RULES,
    opponents: [
      { name: 'Pak Budi', avatar: '👨🏽‍💼', persona: 'tactical' },
      { name: 'Siti', avatar: '👩🏽', persona: 'aggressive' },
      { name: 'Kang Asep', avatar: '🎸', persona: 'counter' }
    ]
  },
  {
    id: 5,
    zone: 'bronze',
    isBoss: true,
    title: 'BOSS 5: Warung Kopi Mang Udin',
    location: 'Bandung • Bos Zona Bronze',
    difficulty: 'normal',
    difficultyLabel: '👑 BOSS ZONA 1',
    tableTheme: 'royal-red',
    rewardCoins: 450,
    rewardXp: 200,
    bossName: 'Mang Udin',
    bossAvatar: '☕',
    bossTitle: 'Jawara Warung Kopi',
    synopsis: 'Bos Zona Bronze! Kalahkan Mang Udin untuk meraih tiket masuk ke Emerald Club!',
    introQuote: 'Hehe, akhirnya sampai juga di meja saya! Seruput kopi dulu, tapi awas kena banting 2♠ saya!',
    winQuote: 'Waduh, jago bener kamu! Ambil tiket VIP ini — Emerald Club menantimu!',
    loseQuote: 'Hahaha, kopi masih anget nih! Ayo coba tantang saya lagi!',
    starRules: DEFAULT_STAR_RULES,
    opponents: [
      { name: 'Mang Udin', avatar: '☕', persona: 'counter' },
      { name: 'Teh Lilis', avatar: '🍵', persona: 'aggressive' },
      { name: 'Pak Budi', avatar: '👨🏽‍💼', persona: 'tactical' }
    ]
  },

  // === ZONA 2: EMERALD CLUB (Levels 6-10) ===
  {
    id: 6,
    zone: 'emerald',
    isBoss: false,
    title: 'Level 6: Pintu Klub Kemang',
    location: 'Jakarta • Emerald Club',
    difficulty: 'normal',
    difficultyLabel: '★★☆ Menengah',
    tableTheme: 'royal-red',
    rewardCoins: 320,
    rewardXp: 140,
    bossName: 'Vina',
    bossAvatar: '💃',
    bossTitle: 'Bintang Klub Kemang',
    synopsis: 'Selamat datang di Emerald Club! Ritme permainan jauh lebih cepat dan tajam.',
    introQuote: 'Anak baru dari Bandung ya? Di Kemang, yang ragu-ragu langsung habis!',
    winQuote: 'Wow, gaya mainmu keren juga! Bos Hendra pasti penasaran.',
    loseQuote: 'Terlalu cepat buatmu? Ayo coba lagi!',
    starRules: DEFAULT_STAR_RULES,
    opponents: [
      { name: 'Vina', avatar: '💃', persona: 'aggressive' },
      { name: 'Dito', avatar: '🎧', persona: 'counter' },
      { name: 'Rina', avatar: '🍸', persona: 'tactical' }
    ]
  },
  {
    id: 7,
    zone: 'emerald',
    isBoss: false,
    title: 'Level 7: Meja Merah VIP',
    location: 'Jakarta • VIP Lounge',
    difficulty: 'normal',
    difficultyLabel: '★★☆ Menengah',
    tableTheme: 'royal-red',
    rewardCoins: 360,
    rewardXp: 160,
    bossName: 'Bos Hendra',
    bossAvatar: '🕶️',
    bossTitle: 'Raja Full House',
    synopsis: 'Bos Hendra gemar menyimpan Full House untuk membalikkan keadaan di akhir.',
    introQuote: 'Salah buang satu Pair saja di meja ini, kamu langsung kena Double!',
    winQuote: 'Gila... bacaan kartumu tajam banget! Teruskan langkahmu!',
    loseQuote: 'Sudah kubilang, meja Kemang bukan tempat main-main!',
    starRules: DEFAULT_STAR_RULES,
    opponents: [
      { name: 'Bos Hendra', avatar: '🕶️', persona: 'tactical' },
      { name: 'Vina', avatar: '💃', persona: 'aggressive' },
      { name: 'Dito', avatar: '🎧', persona: 'counter' }
    ]
  },
  {
    id: 8,
    zone: 'emerald',
    isBoss: false,
    title: 'Level 8: Taman Bambu Zen',
    location: 'Ubud • Meja Samurai',
    difficulty: 'normal',
    difficultyLabel: '★★☆ Menengah',
    tableTheme: 'samurai-bamboo',
    rewardCoins: 420,
    rewardXp: 180,
    bossName: 'Kenji',
    bossAvatar: '🥷',
    bossTitle: 'Pendekar Kartu Zen',
    synopsis: 'Lawan yang tenang dan presisi — jangan sampai terlena oleh permainan lambat!',
    introQuote: 'Tenang seperti air, tajam seperti katana. Mari kita uji ketenanganmu.',
    winQuote: 'Hormat saya. Ketajaman reaksimu luar biasa.',
    loseQuote: 'Emosimu masih terbaca. Tarik napas dan coba lagi.',
    starRules: DEFAULT_STAR_RULES,
    opponents: [
      { name: 'Kenji', avatar: '🥷', persona: 'counter' },
      { name: 'Putri Ayu', avatar: '🌺', persona: 'aggressive' },
      { name: 'Pak Budi', avatar: '👨🏽‍💼', persona: 'tactical' }
    ]
  },
  {
    id: 9,
    zone: 'emerald',
    isBoss: false,
    title: 'Level 9: Dek Atas Kapal Pesiar',
    location: 'Bali • Laut Lepas',
    difficulty: 'pro',
    difficultyLabel: '★★★ Pro',
    tableTheme: 'ocean-midnight',
    rewardCoins: 480,
    rewardXp: 210,
    bossName: 'Raka',
    bossAvatar: '🃏',
    bossTitle: 'Elit Card Counter',
    synopsis: 'Raka melacak semua kartu 2 dan As yang tersisa di tanganmu!',
    introQuote: 'Aku sudah menghitung sisa kartu 2 di meja ini. Kamu takkan mudah lolos!',
    winQuote: 'Sial, jebakanku berhasil kamu patahkan! Kapten Bima menunggumu di anjungan.',
    loseQuote: 'Hitungan tidak pernah bohong. Coba lagi!',
    starRules: DEFAULT_STAR_RULES,
    opponents: [
      { name: 'Raka', avatar: '🃏', persona: 'counter' },
      { name: 'Putri Ayu', avatar: '🌺', persona: 'aggressive' },
      { name: 'Bos Hendra', avatar: '🕶️', persona: 'tactical' }
    ]
  },
  {
    id: 10,
    zone: 'emerald',
    isBoss: true,
    title: 'BOSS 10: Kapal Pesiar Samudra',
    location: 'Bali • Bos Zona Emerald',
    difficulty: 'pro',
    difficultyLabel: '👑 BOSS ZONA 2',
    tableTheme: 'arctic-ice',
    rewardCoins: 800,
    rewardXp: 320,
    bossName: 'Kapten Bima',
    bossAvatar: '⚓',
    bossTitle: 'Nakhoda Kartu Samudra',
    synopsis: 'Bos Zona Emerald! Kalahkan Kapten Bima untuk membuka gerbang Royal Lounge!',
    introQuote: 'Ombak malam ini tenang, tapi badai Straight Flush siap menyapu siapa saja yang lengah!',
    winQuote: 'Luar biasa! Kamu menaklukkan Samudra dengan gagah. Selamat datang di Royal Lounge!',
    loseQuote: 'Tersapu ombak ya? Nakhoda sejati selalu bangkit lagi!',
    starRules: DEFAULT_STAR_RULES,
    opponents: [
      { name: 'Kapten Bima', avatar: '⚓', persona: 'counter' },
      { name: 'Raka', avatar: '🃏', persona: 'counter' },
      { name: 'Putri Ayu', avatar: '🌺', persona: 'aggressive' }
    ]
  },

  // === ZONA 3: ROYAL LOUNGE (Levels 11-15) ===
  {
    id: 11,
    zone: 'royal',
    isBoss: false,
    title: 'Level 11: Arena Neon SCBD',
    location: 'Cyber Underground • Neon',
    difficulty: 'pro',
    difficultyLabel: '★★★ Pro',
    tableTheme: 'cyber-neon',
    rewardCoins: 600,
    rewardXp: 260,
    bossName: 'Zero',
    bossAvatar: '⚡',
    bossTitle: 'Speedster Cyber',
    synopsis: 'Lawan berkecepatan tinggi di arena bawah tanah penuh cahaya neon!',
    introQuote: 'Kedip sedikit, kartuku sudah habis! Siap adu cepat?',
    winQuote: 'Whoa! Refleksmu lebih cepat dari kilatku!',
    loseQuote: 'Terlalu lambat! Ayo reboot dan coba lagi!',
    starRules: DEFAULT_STAR_RULES,
    opponents: [
      { name: 'Zero', avatar: '⚡', persona: 'aggressive' },
      { name: 'Nova', avatar: '🦊', persona: 'tactical' },
      { name: 'Kira-X', avatar: '🤖', persona: 'counter' }
    ]
  },
  {
    id: 12,
    zone: 'royal',
    isBoss: false,
    title: 'Level 12: Inti Algoritma Kira-X',
    location: 'Cyber Underground • Core',
    difficulty: 'pro',
    difficultyLabel: '★★★ Pro',
    tableTheme: 'galaxy-nebula',
    rewardCoins: 720,
    rewardXp: 300,
    bossName: 'Kira-X',
    bossAvatar: '🤖',
    bossTitle: 'AI Grand Counter',
    synopsis: 'Tiga lawan Pro sekaligus yang selalu memblokir kartu terakhirmu!',
    introQuote: 'Probabilitas kemenanganmu hanya 14,2%. Buktikan intuisi manusia bisa menang!',
    winQuote: 'ERROR... Mustahil! Strategimu melampaui seluruh simulasiku.',
    loseQuote: 'Sesuai kalkulasi. Pelajari polaku dan ulangi simulasi!',
    starRules: DEFAULT_STAR_RULES,
    opponents: [
      { name: 'Kira-X', avatar: '🤖', persona: 'counter' },
      { name: 'Zero', avatar: '⚡', persona: 'aggressive' },
      { name: 'Nova', avatar: '🦊', persona: 'counter' }
    ]
  },
  {
    id: 13,
    zone: 'royal',
    isBoss: false,
    title: 'Level 13: Kawah Vulkanik Naga',
    location: 'Royal Lounge • Ruang Magma',
    difficulty: 'pro',
    difficultyLabel: '★★★ Pro',
    tableTheme: 'volcanic-lava',
    rewardCoins: 850,
    rewardXp: 340,
    bossName: 'Patih Surya',
    bossAvatar: '🦁',
    bossTitle: 'Panglima Istana',
    synopsis: 'Pengawal utama Sultan Wijaya dengan gaya bermain super agresif & penuh jebakan!',
    introQuote: 'Sebelum menghadap Yang Mulia Sultan, hadapi dulu amukan Api Naga milikku!',
    winQuote: 'Tangguh! Hanya sedikit penantang yang mampu melewati kawah ini.',
    loseQuote: 'Terbakar bara ya? Bangkit dan buktikan nyalimu!',
    starRules: DEFAULT_STAR_RULES,
    opponents: [
      { name: 'Patih Surya', avatar: '🦁', persona: 'tactical' },
      { name: 'Ratu Kirana', avatar: '💎', persona: 'aggressive' },
      { name: 'Kira-X', avatar: '🤖', persona: 'counter' }
    ]
  },
  {
    id: 14,
    zone: 'royal',
    isBoss: false,
    title: 'Level 14: Kubah Bintang Ratu',
    location: 'Royal Lounge • Kubah Emas',
    difficulty: 'pro',
    difficultyLabel: '★★★ Pro',
    tableTheme: 'celestial-dome',
    rewardCoins: 1000,
    rewardXp: 380,
    bossName: 'Ratu Kirana',
    bossAvatar: '💎',
    bossTitle: 'Ratu Berlian Royal',
    synopsis: 'Semifinal Istana! Ratu Kirana tak pernah ragu meledakkan BOM kartu 2.',
    introQuote: 'Hanya satu langkah lagi menuju tahta Sultan. Jangan harap aku mengalah!',
    winQuote: 'Sempurna! Pintu ruang tahta Sultan Wijaya kini terbuka lebar untukmu.',
    loseQuote: 'Pesonaku terlalu memikat ya? Coba fokus lagi!',
    starRules: DEFAULT_STAR_RULES,
    opponents: [
      { name: 'Ratu Kirana', avatar: '💎', persona: 'aggressive' },
      { name: 'Patih Surya', avatar: '🦁', persona: 'counter' },
      { name: 'Kapten Bima', avatar: '⚓', persona: 'tactical' }
    ]
  },
  {
    id: 15,
    zone: 'royal',
    isBoss: true,
    title: 'FINAL BOSS 15: Istana Emas Sultan',
    location: 'Grand Finals • Tahta Nusantara',
    difficulty: 'pro',
    difficultyLabel: '👑 FINAL BOSS',
    tableTheme: 'sultan-gold',
    rewardCoins: 2000,
    rewardXp: 650,
    bossName: 'Sultan Wijaya',
    bossAvatar: '👑',
    bossTitle: 'Legenda Tak Terkalahkan',
    synopsis: 'Puncak seluruh perjalananmu! Kalahkan Sultan Wijaya untuk merebut mahkota Legenda Capsa Nusantara!',
    introQuote: 'Akhirnya penantang sejati tiba di tahta Istana Emas. Tunjukkan seluruh nyalimu — mari kita lihat siapa Raja Capsa Banting sebenarnya!',
    winQuote: 'Sungguh luar biasa! Saya akui kehebatanmu. Mulai hari ini, mahkota LEGENDA CAPSA NUSANTARA sah menjadi milikmu!',
    loseQuote: 'Belum saatnya mahkota ini berpindah tangan. Asah strategimu dan tantang saya kembali!',
    starRules: DEFAULT_STAR_RULES,
    opponents: [
      { name: 'Sultan Wijaya', avatar: '👑', persona: 'counter' },
      { name: 'Ratu Kirana', avatar: '💎', persona: 'aggressive' },
      { name: 'Patih Surya', avatar: '🦁', persona: 'counter' }
    ]
  }
];
