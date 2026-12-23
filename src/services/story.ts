import { AIPersona, Difficulty } from '../engine/ai';

export interface StoryOpponent {
  name: string;
  avatar: string;
  persona: AIPersona;
}

export interface StoryChapter {
  id: number;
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
  opponents: [StoryOpponent, StoryOpponent, StoryOpponent];
}

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 1,
    title: 'Bab 1: Warung Kopi Mang Udin',
    location: 'Bandung • Meja Kayu Klasik',
    difficulty: 'easy',
    difficultyLabel: '★☆☆ Santai',
    tableTheme: 'emerald',
    rewardCoins: 200,
    rewardXp: 100,
    bossName: 'Mang Udin',
    bossAvatar: '☕',
    bossTitle: 'Jawara Warung Kopi',
    synopsis: 'Langkah pertamamu di dunia Capsa Banting! Tunjukkan kemampuanmu melawan para pemain legendaris warung kopi.',
    introQuote: 'Hehe, anak baru ya? Sini duduk, seruput kopi dulu... tapi jangan kaget kalau kartu 2♠ saya bikin kamu lewat terus!',
    winQuote: 'Waduh, jago juga kamu! Ambil tiket ini, kayaknya kamu sudah siap naik kelas ke Klub Kemang!',
    loseQuote: 'Hahaha, masih kurang panas nih! Ayo coba lagi, kopi masih anget!',
    opponents: [
      { name: 'Mang Udin', avatar: '☕', persona: 'tactical' },
      { name: 'Teh Lilis', avatar: '🍵', persona: 'aggressive' },
      { name: 'Kang Asep', avatar: '🎸', persona: 'tactical' }
    ]
  },
  {
    id: 2,
    title: 'Bab 2: Klub Malam Kemang',
    location: 'Jakarta • Meja Royal Merah',
    difficulty: 'normal',
    difficultyLabel: '★★☆ Menengah',
    tableTheme: 'royal-red',
    rewardCoins: 350,
    rewardXp: 160,
    bossName: 'Bos Hendra',
    bossAvatar: '🕶️',
    bossTitle: 'Raja Full House Kemang',
    synopsis: 'Taruhan memanas di bawah lampu merah Kemang. Bos Hendra terkenal licin dan suka menyimpan 5-kartu hingga akhir.',
    introQuote: 'Jadi kamu yang ngalahin Mang Udin? Di meja merah ini, salah buang satu Pair saja bisa langsung babak belur!',
    winQuote: 'Gila... bacaan kartumu tajam banget! Nama kamu mulai dikenal di Jakarta. Kapal Pesiar Bali menunggumu.',
    loseQuote: 'Sudah kubilang, meja Kemang bukan tempat main-main. Mau balas dendam?',
    opponents: [
      { name: 'Bos Hendra', avatar: '🕶️', persona: 'tactical' },
      { name: 'Vina', avatar: '💃', persona: 'aggressive' },
      { name: 'Dito', avatar: '🎧', persona: 'counter' }
    ]
  },
  {
    id: 3,
    title: 'Bab 3: Kapal Pesiar Samudra',
    location: 'Bali • Meja Samudra Midnight',
    difficulty: 'normal',
    difficultyLabel: '★★☆ Menengah',
    tableTheme: 'ocean-midnight',
    rewardCoins: 500,
    rewardXp: 220,
    bossName: 'Kapten Bima',
    bossAvatar: '⚓',
    bossTitle: 'Nakhoda Kartu Samudra',
    synopsis: 'Di tengah laut lepas Bali, para pemain profesional berkumpul. Hanya yang teliti melacak kartu 2 yang bisa berjaya!',
    introQuote: 'Selamat datang di dek VIP! Ombak malam ini tenang, tapi badai Straight Flush siap menyapu siapa saja yang lengah.',
    winQuote: 'Luar biasa! Kamu menaklukkan ombak Samudra dengan tenang. Undangan rahasia Arena Neon kini milikmu!',
    loseQuote: 'Tersapu ombak ya? Tenang, nakhoda sejati selalu bangkit lagi!',
    opponents: [
      { name: 'Kapten Bima', avatar: '⚓', persona: 'tactical' },
      { name: 'Putri Ayu', avatar: '🌺', persona: 'aggressive' },
      { name: 'Raka', avatar: '🃏', persona: 'counter' }
    ]
  },
  {
    id: 4,
    title: 'Bab 4: Arena Neon SCBD',
    location: 'Cyber Underground • Meja Neon',
    difficulty: 'pro',
    difficultyLabel: '★★★ Pro',
    tableTheme: 'cyber-neon',
    rewardCoins: 750,
    rewardXp: 300,
    bossName: 'Kira-X',
    bossAvatar: '🤖',
    bossTitle: 'Grand Card Counter',
    synopsis: 'Arena bawah tanah para ahli hitung kartu! Mereka akan memblokir langkahmu saat tersisa 1–2 kartu.',
    introQuote: 'Probabilitas kemenanganmu menurut kalkulasiku hanya 14,2%. Buktikan bahwa intuisi manusia bisa mengalahkan algoritma!',
    winQuote: 'ERROR... Mustahil! Strategimu melampaui prediksiku. Gerbang Istana Emas Sultan resmi terbuka untukmu.',
    loseQuote: 'Sesuai kalkulasi. Pelajari pola kartuku dan coba simulasi ulang!',
    opponents: [
      { name: 'Kira-X', avatar: '🤖', persona: 'counter' },
      { name: 'Zero', avatar: '⚡', persona: 'aggressive' },
      { name: 'Nova', avatar: '🦊', persona: 'tactical' }
    ]
  },
  {
    id: 5,
    title: 'Bab 5: Final Istana Emas Sultan',
    location: 'Grand Finals • Istana Emas 24K',
    difficulty: 'pro',
    difficultyLabel: '★★★ FINAL BOSS',
    tableTheme: 'sultan-gold',
    rewardCoins: 1500,
    rewardXp: 500,
    bossName: 'Sultan Wijaya',
    bossAvatar: '👑',
    bossTitle: 'Legenda Tak Terkalahkan',
    synopsis: 'Puncak perjalananmu! Kalahkan Sultan Wijaya dan pengawalnya di Istana Emas untuk menjadi Legenda Capsa Nusantara!',
    introQuote: 'Akhirnya penantang sejati tiba di Istana Emas. Tunjukkan seluruh nyalimu — mari kita lihat siapa raja Capsa Banting sebenarnya!',
    winQuote: 'Sungguh luar biasa! Saya akui kehebatanmu. Mulai hari ini, mahkota LEGENDA CAPSA NUSANTARA sah menjadi milikmu!',
    loseQuote: 'Belum saatnya mahkota ini berpindah tangan. Asah lagi strategimu dan tantang saya kembali!',
    opponents: [
      { name: 'Sultan Wijaya', avatar: '👑', persona: 'counter' },
      { name: 'Ratu Kirana', avatar: '💎', persona: 'aggressive' },
      { name: 'Patih Surya', avatar: '🦁', persona: 'tactical' }
    ]
  }
];
