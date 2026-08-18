import React, { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Chip, ColorChip } from '../ui/Chip';
import { Button } from '../ui/Button';

const THEMES = [
  { id: 'idul-fitri',   label: 'Idul Fitri',    icon: '🌙' },
  { id: 'idul-adha',    label: 'Idul Adha',     icon: '🕋' },
  { id: 'christmas',    label: 'Natal',         icon: '🎄' },
  { id: 'imlek',        label: 'Imlek',         icon: '🏮' },
  { id: 'birthday',     label: 'Birthday',      icon: '🎂' },
  { id: 'wedding',      label: 'Wedding',       icon: '💒' },
  { id: 'graduation',   label: 'Graduation',    icon: '🎓' },
  { id: 'y2k-cyber',    label: 'Y2K Cyber',     icon: '🛼' },
  { id: 'vintage-film', label: 'Vintage Film', icon: '🎞️' },
  { id: 'pop-art',      label: 'Pop Art',       icon: '🎨' },
];

const STYLES = [
  { id: 'cinematic',    label: 'Cinematic',    icon: '🎬' },
  { id: 'retro',        label: 'Retro',        icon: '📼' },
  { id: 'neon',         label: 'Neon',         icon: '💡' },
  { id: 'dark-mode',    label: 'Dark Mode',    icon: '🌙' },
  { id: 'comic-book',   label: 'Comic Book',   icon: '📚' },
  { id: 'minimalist',   label: 'Minimalist',   icon: '◻️' },
  { id: 'fantasy',      label: 'Fantasy',      icon: '🧙' },
  { id: 'watercolor',   label: 'Watercolor',   icon: '🎨' },
  { id: '3d-render',    label: '3D Render',    icon: '🧊' },
  { id: 'pixel-art',    label: 'Pixel Art',    icon: '👾' },
];

const COLORS = [
  { id: 'c-gold',       val: '#d4a017' },
  { id: 'c-royal-blue', val: '#1e3a8a' },
  { id: 'c-hot-pink',   val: '#ec4899' },
  { id: 'c-electric',   val: '#3b82f6' },
  { id: 'c-emerald',    val: '#059669' },
  { id: 'c-sunset',     val: '#f97316' },
  { id: 'c-crimson',    val: '#dc2626' },
  { id: 'c-midnight',   val: '#0f172a' },
  { id: 'c-lavender',   val: '#a78bfa' },
  { id: 'c-mint',       val: '#6ee7b7' },
  { id: 'c-coral',      val: '#fb7185' },
  { id: 'c-amber',      val: '#f59e0b' },
];

const DECORATIONS = [
  { id: 'web-effects',    label: 'Web Effects',    icon: '🕸️' },
  { id: 'lightning',      label: 'Lightning',      icon: '⚡' },
  { id: 'galaxy',         label: 'Galaxy',         icon: '🌌' },
  { id: 'vinyl-records',  label: 'Vinyl Records',  icon: '💿' },
  { id: 'neon-signs',     label: 'Neon Signs',     icon: '💡' },
  { id: 'film-grain',     label: 'Film Grain',     icon: '🎞️' },
  { id: 'clouds',         label: 'Clouds',         icon: '☁️' },
  { id: 'fairy-lights',   label: 'Fairy Lights',   icon: '✨' },
  { id: 'leaves',         label: 'Leaves',         icon: '🍃' },
  { id: 'hearts',         label: 'Hearts',         icon: '❤️' },
  { id: 'photo-props',    label: 'Photo Props',    icon: '📸' },
  { id: 'confetti',       label: 'Confetti',       icon: '🎉' },
  { id: 'sparkles',       label: 'Sparkles',       icon: '💎' },
  { id: 'geometric',      label: 'Geometric',      icon: '⬡' },
  { id: 'floral',         label: 'Floral',         icon: '🌸' },
];

const MOODS = [
  { id: 'epic',        label: 'Epic',        icon: '⚔️' },
  { id: 'mysterious',  label: 'Mysterious',  icon: '🔮' },
  { id: 'energetic',   label: 'Energetic',   icon: '⚡' },
  { id: 'dreamy',      label: 'Dreamy',      icon: '💭' },
  { id: 'dark',        label: 'Dark',        icon: '🌑' },
  { id: 'nostalgic',   label: 'Nostalgic',   icon: '📻' },
  { id: 'elegant',     label: 'Elegant',     icon: '👑' },
  { id: 'playful',     label: 'Playful',     icon: '🎪' },
];

export function PromptBuilderModal({ isOpen, onClose, onApply, photoSlots, width = 1200, height = 1800 }) {
  const [theme, setTheme]             = useState(null);
  const [style, setStyle]             = useState(null);
  const [color, setColor]             = useState(null);
  const [decos, setDecos]             = useState([]);
  const [mood, setMood]               = useState(null);
  const [extra, setExtra]             = useState('');
  const [customColor, setCustomColor] = useState(null);

  const toggle = (id, setter) => setter(prev => prev === id ? null : id);
  const toggleDeco = id => setDecos(p => p.includes(id) ? p.filter(d => d !== id) : [...p, id]);

  const clearAll = () => {
    setTheme(null); setStyle(null); setColor(null); setDecos([]); setMood(null); setExtra(''); setCustomColor(null);
  };

  const apply = () => {
    const opts = { width, height };
    if (theme) opts.theme = theme;
    if (style) opts.style = style;

    if (color) {
      const c = COLORS.find(x => x.id === color);
      opts.colors = c ? [c.val] : null;
    } else if (customColor) {
      opts.colors = [customColor];
    }

    if (mood) opts.mood = mood;
    if (decos.length) opts.decorations = decos;

    onApply(extra.trim(), opts);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Prompt Builder" subtitle="Build your idea step by step. Semakin detail, semakin bagus hasilnya.">
      <div className="space-y-7">
        <Section title="Theme Event & Occasion">
          <div className="flex flex-wrap gap-2">
            {THEMES.map(t => <Chip key={t.id} selected={theme === t.id} onClick={() => toggle(t.id, setTheme)} icon={t.icon}>{t.label}</Chip>)}
          </div>
        </Section>

        <Section title="Style">
          <div className="flex flex-wrap gap-2">
            {STYLES.map(s => <Chip key={s.id} selected={style === s.id} onClick={() => toggle(s.id, setStyle)} icon={s.icon}>{s.label}</Chip>)}
          </div>
        </Section>

        <Section title="Color Palette">
          <div className="flex flex-wrap items-center gap-3">
            {COLORS.map(c => <ColorChip key={c.id} color={c.val} selected={color === c.id} onClick={() => { setColor(c.id); setCustomColor(null); }} />)}
            <button onClick={() => { setCustomColor(customColor ? null : '#3b82f6'); setColor(null); }}
              className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${customColor ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-gray-300 text-gray-600 hover:border-gray-400'}`}>
              🖌️ Custom
            </button>
            {customColor !== null && (
              <input type="color" value={customColor} onChange={e => setCustomColor(e.target.value)} className="w-8 h-8 rounded cursor-pointer border-0" />
            )}
          </div>
        </Section>

        <Section title={<span>Decorations <span className="text-gray-400 font-normal">(pilih beberapa)</span></span>}>
          <div className="flex flex-wrap gap-2">
            {DECORATIONS.map(d => <Chip key={d.id} selected={decos.includes(d.id)} onClick={() => toggleDeco(d.id)} icon={d.icon}>{d.label}</Chip>)}
          </div>
        </Section>

        <Section title="Mood">
          <div className="flex flex-wrap gap-2">
            {MOODS.map(m => <Chip key={m.id} selected={mood === m.id} onClick={() => toggle(m.id, setMood)} icon={m.icon}>{m.label}</Chip>)}
          </div>
        </Section>

        <Section title={<span>Additional Details <span className="text-gray-400 font-normal">(opsional - deskripsi bebas)</span></span>}>
          <textarea value={extra} onChange={e => setExtra(e.target.value)} placeholder="Contoh: berikan warna box nya hijau, tambahkan aksen pita emas..."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0D7592] resize-none h-24" />
        </Section>
      </div>

      <div className="flex items-center justify-between mt-8 pt-5 border-t border-gray-100">
        <Button variant="outline" onClick={clearAll}>↺ Clear All</Button>
        <Button onClick={apply}>✨ Apply to Prompt</Button>
      </div>
    </Modal>
  );
}

function Section({ title, children }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-gray-800 mb-3">{title}</h3>
      {children}
    </div>
  );
}