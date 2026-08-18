/**
 * Prompt Builder Engine
 * =====================
 * Mengonversi pilihan UI (Theme, Style, Mood, Decoration, Color)
 * menjadi Prompt Bahasa Inggris tingkat lanjut untuk AI Generator.
 */

// ────────────────────────────────────────────
// 1. Peta kata kunci -> hue dasar (0-360°)
// ────────────────────────────────────────────
const THEME_HUE_MAP = {
  merah: 0, red: 0, maroon: 0,
  pink: 330, magenta: 300, fuchsia: 300,
  ungu: 270, purple: 270, violet: 270, lavender: 260,
  biru: 220, blue: 220, navy: 225, indigo: 245,
  tosca: 185, teal: 180, cyan: 190, turquoise: 175,
  hijau: 140, green: 140, forest: 150, mint: 155, lime: 95,
  kuning: 50, yellow: 50, emas: 45, gold: 45, mustard: 48,
  oranye: 25, orange: 25, peach: 20, amber: 38,
  coklat: 20, brown: 20, tan: 30,

  hitam: -1, black: -1, gelap: -1, dark: -1,
  putih: -2, white: -2, cerah: -2,
  abu: -3, grey: -3, gray: -3, silver: -3, perak: -3,

  'idul-fitri': 140,
  'idul-adha': 45,
  christmas: 0,
  imlek: 0,
  birthday: 330,
  wedding: 340,
  graduation: 45,
  'y2k-cyber': -3,
  'vintage-film': 20,
  'pop-art': 50,
};

function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = s / 100;
  l = l / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toHex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

const HUE_NAME_TABLE = [
  [15, 'red'], [40, 'orange'], [65, 'yellow'], [80, 'yellow-green'],
  [160, 'green'], [185, 'teal'], [200, 'cyan'], [250, 'blue'],
  [275, 'indigo'], [305, 'purple'], [335, 'magenta'], [361, 'pink-red'],
];

function hueToName(h) {
  h = ((h % 360) + 360) % 360;
  for (const [max, name] of HUE_NAME_TABLE) if (h < max) return name;
  return 'red';
}

function detectBaseHue(themeColorsStr) {
  for (const key of Object.keys(THEME_HUE_MAP)) {
    if (themeColorsStr.includes(key)) {
      return { hue: THEME_HUE_MAP[key], matchedKeyword: key };
    }
  }
  return { hue: 220, matchedKeyword: null };
}

// Fitur untuk MEMAKSA warna box menjadi Putih Murni (#FFFFFF)
function computeColorScheme(themeColorsStr = '', userPrompt = '') {
  const { hue: baseHue } = detectBaseHue(themeColorsStr);
  const accentHue = (baseHue + 150) % 360;

  return {
    baseName: hueToName(baseHue),
    boxHex: '#FFFFFF',      // <--- Pasti Putih
    boxName: 'pure white',  // <--- Pasti Putih
    accentHex: hslToHex(accentHue, 68, 55),
    accentName: hueToName(accentHue),
  };
}

// ────────────────────────────────────────────
// Kamus Bahasa Inggris untuk AI Prompt
// ────────────────────────────────────────────
const THEME_SHORT = {
  'idul-fitri': 'Islamic Eid Mubarak theme green gold crescent moon ketupat ornaments',
  'idul-adha': 'Eid al-Adha theme elegant Islamic geometry golden lanterns',
  christmas: 'Christmas theme pine trees snow bells red green decorations',
  imlek: 'Chinese New Year theme red lanterns golden dragon patterns',
  birthday: 'birthday celebration balloons confetti festive party decor',
  wedding: 'wedding theme elegant roses romantic gold floral frame',
  graduation: 'graduation theme toga diploma golden tassels',
  'y2k-cyber': 'Y2K aesthetic metallic silver chrome holographic elements',
  'vintage-film': 'vintage 35mm film strip texture warm retro border',
  'pop-art': 'pop art vector illustration colorful halftone dots',
};

const STYLE_SHORT = {
  cinematic: 'cinematic lighting photorealistic studio quality',
  retro: '70s retro vintage aesthetic',
  neon: 'vibrant dark neon glow aesthetic',
  'dark-mode': 'dark mode minimalist high contrast',
  'comic-book': 'pop art vector illustration graphic novel style',
  minimalist: 'clean minimalist border design',
  fantasy: 'magical fantasy glowing aura style',
  watercolor: 'soft artistic watercolor painting texture',
  '3d-render': '3D render smooth graphic style',
  'pixel-art': 'retro 8-bit pixel art style',
};

const DECORATION_SHORT = {
  'web-effects': 'spiderweb patterns',
  lightning: 'electric lightning bolts',
  galaxy: 'cosmic galaxy stars and nebula',
  'vinyl-records': 'retro vinyl music records',
  'neon-signs': 'glowing neon light signs',
  'film-grain': 'vintage film strip noise texture',
  clouds: 'soft fluffy clouds',
  'fairy-lights': 'twinkling fairy string lights',
  leaves: 'green tropical botanical leaves',
  hearts: 'cute floating hearts',
  'photo-props': 'fun photobooth props glasses and hats',
  confetti: 'festive party confetti',
  sparkles: 'shimmering glitter sparkles',
  geometric: 'modern geometric shapes',
  floral: 'beautiful blooming flower bouquet',
};

const MOOD_SHORT = {
  epic: 'epic dramatic cinematic atmosphere',
  mysterious: 'mysterious moody shadowy atmosphere',
  energetic: 'vibrant energetic high-energy vibe',
  dreamy: 'soft dreamy ethereal aesthetic',
  dark: 'dark moody shadowy tone',
  nostalgic: 'warm nostalgic vintage mood',
  elegant: 'luxurious elegant sophisticated mood',
  playful: 'fun cheerful playful vibe',
};

// ────────────────────────────────────────────
// Prompt Builder Utama
// ────────────────────────────────────────────
export function buildEnhancedPrompt(userPrompt = '', photoSlots = 4, orientation = 'portrait', options = {}) {
  const themeColorsStr = `${options.theme || ''} ${(options.colors || []).join(' ')}`.toLowerCase();
  
  // Dapatkan skema warna (box akan selalu putih #FFFFFF)
  const { boxHex, boxName, accentHex, accentName } = computeColorScheme(themeColorsStr, userPrompt);

  const canvasW = options.width || 1200;
  const canvasH = options.height || 1800;
  const aspectRatio = canvasH / canvasW;
  const isNarrowStrip = aspectRatio >= 2.0;

  let canvasFormatDesc = '';
  let layoutShort = '';

  if (isNarrowStrip) {
    canvasFormatDesc = 'tall ultra-narrow vertical photostrip canvas, slim 1:3 aspect ratio';
    layoutShort = `${photoSlots} photo slots stacked in 1 single vertical column from top to bottom`;
  } else {
    canvasFormatDesc = 'standard 4R vertical frame canvas, 2:3 aspect ratio';
    if (photoSlots === 2) layoutShort = '2 stacked vertical photo slots';
    else if (photoSlots === 4) layoutShort = '2x2 grid layout';
    else layoutShort = `${photoSlots} photo slots grid layout`;
  }

  const bits = [];

  // 1. Format Kanvas & Slot Foto (Menginstruksikan AI untuk mewarnai box dengan warna PUTIH MURNI)
  bits.push(
    `Photobooth frame template, ${canvasFormatDesc}, ${photoSlots} empty solid ${boxName} (${boxHex}) blank photo placeholders in ${layoutShort}. ` +
    `The internal photo placeholders MUST BE filled with SOLID FLAT PURE WHITE color (${boxHex}) only, strictly no textures, no gradients, and no shadows inside the white boxes.`
  );

  // 2. Tema Utama
  if (options.theme) {
    bits.push(THEME_SHORT[options.theme] || `${options.theme} theme`);
  }

  // 3. Style Visual
  if (options.style) {
    bits.push(STYLE_SHORT[options.style] || options.style);
  }

  // 4. Mood / Suasana
  if (options.mood) {
    bits.push(MOOD_SHORT[options.mood] || options.mood);
  }

  // 5. Dekorasi Tambahan
  if (options.decorations?.length) {
    const decosEng = options.decorations
      .map(id => DECORATION_SHORT[id] || id)
      .join(', ');
    bits.push(`decorative ${decosEng} strictly on outer frame border only`);
  }

  // 6. Detail Tambahan dari Ketikan User
  if (userPrompt?.trim()) {
    const cleanUserPrompt = userPrompt.replace(/berikan warna box nya \w+/gi, '').trim();
    if (cleanUserPrompt) bits.push(cleanUserPrompt);
  }

  bits.push(`Ensure clear crisp borders around the ${boxName} placeholders.`);
  bits.push('commercial print ready, clean edges, 4k resolution, no human faces, no text, no title typography.');

  const prompt = bits.join(' ');
  const negativePrompt = 'text, letters, words, title, typography, human faces, photos inside frames, blurred boxes, horizontal layout, distorted borders';

  return {
    prompt,
    negativePrompt,
    colorScheme: { boxHex, boxName, accentHex, accentName },
  };
}