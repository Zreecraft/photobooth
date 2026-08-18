import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import {
  Plus, Image as ImageIcon, LayoutGrid, Square,
  Sparkles, Upload, Grid3X3, FileText, QrCode,
  RotateCcw, RotateCw, Copy, ArrowUp, ArrowDown, Trash2,
  Loader2, X, ChevronDown, Eraser, RefreshCcw
} from 'lucide-react';
import QRCodeLib from 'qrcode';
import { Header } from '../components/layout/Header';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Textarea } from '../components/ui/Textarea';
import { Select } from '../components/ui/Select';
import { Card } from '../components/ui/Card';
import { StageCanvas } from '../components/canvas/StageCanvas';
import { PromptBuilderModal } from '../components/modals/PromptBuilderModal';
import { AIPreviewModal } from '../components/modals/AIPreviewModal';
import { generateFrameImage } from '../services/ai/aiService';
import { getActiveProviders } from '../services/ai/providerConfig';
import { computeLayout } from '../services/layoutHelper';
import { getTemplates, getTemplateById, saveTemplate, deleteTemplate, getCategories } from '../services/storageService';
import { api } from '../services/apiService';
import { buildEnhancedPrompt } from '../services/ai/promptBuilder';
import { 
  removeColorByTolerance, 
  detectTransparentHoles,
  getPixelColor, 
  getPixelColorFromImageData, 
  removeColorFromImageData 
} from '../utils/pixelUtils';

const PAPER_SIZES = [
  { label: '2R (2.5x3.5 inch) - 600x960 px', w: 600, h: 960 },   // Ubah 350 -> 600
  { label: '4R (4x6 inch) - 1200x1800 px', w: 1200, h: 1800 }, // Ubah 1000 -> 1200
];

const uid = () => 'el-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);


// FIX: helper load HTMLImageElement, dipakai untuk baca pixel dari frameImage
const loadImageElement = (src) =>
  new Promise((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

export function TemplateFramePage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const location = useLocation();
  const isEditor = location.pathname === '/templates/new' || (id && location.pathname.includes('/edit'));
  // FIX: blok isMagicEraserActive/tolerance/handleFrameClick yang sebelumnya ada di sini
  // dihapus - itu nyasar dari EditorView (manggil bgImage/bgImageObj/setBgImage yang
  // tidak ada di scope TemplateFramePage), dan tidak pernah dipakai di mana pun.
  return isEditor ? <EditorView id={id} navigate={navigate} /> : <GalleryView navigate={navigate} />;
}

function GalleryView({ navigate }) {
  const [templates, setTemplates] = useState([]);
  useEffect(() => { loadTemplates(); }, []);

  const loadTemplates = async () => {
    const tpls = await getTemplates();
    setTemplates(tpls);
  };

  const handleDelete = async (e, tpl) => {
    e.stopPropagation();
    if (!confirm(`Hapus template "${tpl.name}"?`)) return;
    await deleteTemplate(tpl.id);
    await loadTemplates();
  };

  const getThumbUrl = (t) => {
    if (!t.thumbnail_path && !t.thumbnail) return null;
    const path = t.thumbnail_path || t.thumbnail;
    if (path.startsWith('data:') || path.startsWith('http')) return path;
    return api.getUrl(path);
  };

  return (
    <div className="h-screen flex flex-col bg-[#f0f4f8]">
      <Header title="Template Frame" />
      <div className="flex-1 overflow-y-auto p-7">
        <div className="flex items-center justify-between mb-7">
          <p className="text-sm text-gray-400 font-medium">{templates.length} template{templates.length !== 1 && 's'} tersimpan</p>
          <Button onClick={() => navigate('/templates/new')}><Plus size={18} className="mr-1.5" /> Add Template Frame</Button>
        </div>
        {templates.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32">
            <div className="w-24 h-24 bg-white rounded-3xl flex items-center justify-center mb-6 shadow-sm border border-gray-100"><LayoutGrid size={40} className="text-gray-300" /></div>
            <p className="text-gray-400 text-center text-sm max-w-xs leading-relaxed">Belum ada template. Klik <span className="font-semibold text-gray-500">+ Add Template Frame</span> untuk membuat yang pertama.</p>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-5 max-[1400px]:grid-cols-3 max-[1024px]:grid-cols-2 max-[640px]:grid-cols-1">
            {templates.map(t => (
              <Card key={t.id} hover className="group" onClick={() => navigate(`/templates/${t.id}/edit`)}>
                <div className="aspect-[2/3] bg-gray-100 relative overflow-hidden">
                  {getThumbUrl(t) ? <img src={getThumbUrl(t)} alt={t.name} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><ImageIcon size={40} className="text-gray-300" /></div>}
                  <button onClick={e => handleDelete(e, t)} className="absolute top-2.5 right-2.5 p-2 bg-white/90 backdrop-blur-sm rounded-xl opacity-0 group-hover:opacity-100 hover:bg-red-50 text-gray-400 hover:text-red-500 transition-all duration-200 shadow-sm"><Trash2 size={15} /></button>
                </div>
                <div className="px-4 py-3.5">
                  <h3 className="font-bold text-gray-900 truncate text-[13px]">{t.name}</h3>
                  <p className="text-[11px] text-gray-400 mt-1 font-medium">{t.paper_width} x {t.paper_height} px</p>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function EditorView({ id, navigate }) {
  const containerRef = useRef(null);
  const stageCanvasRef = useRef(null);
  const componentInputRef = useRef(null);
  const frameInputRef = useRef(null);
  const refInputRef = useRef(null);
  const stageRef = useRef(null);

  const [paperIdx, setPaperIdx] = useState(1);
  const [orient, setOrient] = useState('portrait');
  const [slots, setSlots] = useState(4);
  const [prompt, setPrompt] = useState('');
  const [promptOptions, setPromptOptions] = useState({});
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState('');
  const [bgImage, setBgImage] = useState(null);
  const [frameImage, setFrameImage] = useState(null);
  const [elements, setElements] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [catId, setCatId] = useState('');
  const [cats, setCats] = useState([]);
  const [refImage, setRefImage] = useState(null);
  const [showPB, setShowPB] = useState(false);
  const [errors, setErrors] = useState({});
  const [savedTemplates, setSavedTemplates] = useState([]);
  const [qrInfo, setQrInfo] = useState('');
  const [history, setHistory] = useState([[]]);
  const [historyIdx, setHistoryIdx] = useState(0);
  const [selectedProvider, setSelectedProvider] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [previewResult, setPreviewResult] = useState(null);
  const [currentProvider, setCurrentProvider] = useState('');
  const [aiHistory, setAiHistory] = useState([]);
  const [activeProviders] = useState(getActiveProviders());

  const basePaper = PAPER_SIZES[paperIdx] || PAPER_SIZES[0];
  const canvasWidth = orient === 'portrait' ? basePaper.w : basePaper.h;
  const canvasHeight = orient === 'portrait' ? basePaper.h : basePaper.w;

  // -- FIX: state untuk fitur Remove Color manual + Auto Detect Frame Holes --
  const [removeColorMode, setRemoveColorMode] = useState(false);
  const [tolerance, setTolerance] = useState(40);
  const [colorEditBusy, setColorEditBusy] = useState(false);
  const [colorEditInfo, setColorEditInfo] = useState('');

  // FIX: history KHUSUS untuk frameImage (independen dari `history`/`historyIdx`
  // yang isinya elements). Setiap klik Remove Color = 1 entry baru di sini.
  const [originalFrameImage, setOriginalFrameImage] = useState(null);
  const [frameHistory, setFrameHistory] = useState([]);
  const [frameHistoryIdx, setFrameHistoryIdx] = useState(-1);
  
  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    const catsData = await getCategories();
    setCats(catsData);
    const tpls = await getTemplates();
    setSavedTemplates(tpls);
    
    if (!id) return;
    const t = await getTemplateById(id);
    if (!t) return;
    setName(t.name || '');
    setDesc(t.description || '');
    setCatId(t.category_id || t.categoryId || '');
    
    const bgPath = t.bg_image_path || t.backgroundImage;
    if (bgPath && !bgPath.startsWith('data:')) {
      setBgImage(api.getUrl(bgPath));
    } else {
      setBgImage(bgPath || null);
    }
    
    const framePath = t.frame_image_path || t.frameImage;
    const resolvedFrameUrl = framePath
      ? (framePath.startsWith('data:') ? framePath : api.getUrl(framePath))
      : null;
    setFrameImage(resolvedFrameUrl);
    // FIX: seed baseline "asli" + history begitu template dimuat, supaya
    // tombol Reset & Undo/Redo frame langsung siap dipakai dari awal.
    setOriginalFrameImage(resolvedFrameUrl);
    setFrameHistory(resolvedFrameUrl ? [resolvedFrameUrl] : []);
    setFrameHistoryIdx(resolvedFrameUrl ? 0 : -1);

    const rawElements = t.elements || t.manualElements || [];
    const mappedElements = rawElements.map(el => ({
      id: el.id || uid(),
      type: el.type,
      x: el.x || 0,
      y: el.y || 0,
      width: el.width || 200,
      height: el.height || 200,
      rotation: el.rotation || 0,
      zIndex: el.sort_order || el.zIndex || 0,
      order: el.props_json?.order || el.order,
      src: el.props_json?.src || el.src,
      qrDataUrl: el.props_json?.qrDataUrl || el.qrDataUrl,
      qrValue: el.props_json?.qrValue || el.qrValue,
    }));
    setElements(mappedElements);
    
    setPrompt(t.ai_prompt || '');
    if (t.ai_provider) setSelectedProvider(t.ai_provider);
    if (t.paper_width && t.paper_height) {
      const i = PAPER_SIZES.findIndex(p => p.w === t.paper_width && p.h === t.paper_height);
      if (i >= 0) setPaperIdx(i);
    }
    if (t.orientation) setOrient(t.orientation);
    if (t.photo_slots) setSlots(t.photo_slots);
  };
  
  const paper = PAPER_SIZES[paperIdx];
  const cw = orient === 'landscape' ? paper.h : paper.w;
  const ch = orient === 'landscape' ? paper.w : paper.h;
  
    // Preview prompt final yang BENERAN akan dikirim ke AI — supaya kelihatan
    // langsung di UI, tidak perlu buka console.
    const finalPromptPreview = React.useMemo(() => {
      try {
        const { prompt: finalPrompt } = buildEnhancedPrompt(prompt, slots, orient, {
          ...promptOptions,
          width: cw,
          height: ch,
        });
        return finalPrompt;
      } catch {
        return '';
      }
    }, [prompt, slots, orient, promptOptions, cw, ch]);
  
  const getImgUrl = (path) => {
    if (!path) return null;
    if (path.startsWith('data:') || path.startsWith('http')) return path;
    return api.getUrl(path);
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) { 
      setErrors({ prompt: 'Prompt tidak boleh kosong' }); 
      return; 
    }
    
    setErrors({}); 
    setGenError(''); 
    setGenerating(true); 
    setShowPreview(true); 
    setPreviewResult(null); 
    setCurrentProvider('');

    try {
      const result = await generateFrameImage({
        prompt,
        photoSlots: slots,
        width: canvasWidth,   // FIX: Menggunakan canvasWidth (bukan cw)
        height: canvasHeight, // FIX: Menggunakan canvasHeight (bukan ch)
        orientation: orient,
        aspectRatio: orient === 'portrait' ? '9:16' : '16:9',
        ...promptOptions,
        preferredProvider: selectedProvider || undefined,
        onProviderChange: (p) => setCurrentProvider(p),
      });

      setPreviewResult(result);
      if (result?.success) {
        setAiHistory(prev => [result, ...prev].slice(0, 3));
      }
    } catch (e) {
      setPreviewResult({ success: false, error: e.message });
    } finally { 
      setGenerating(false); 
      setCurrentProvider(''); 
    }
  };

  const handleUsePreviewImage = async () => {
    if (!previewResult?.success) return;
    setGenerating(true);
    try {
      setBgImage(previewResult.imageDataUrl);
    } catch (e) {
      console.error("Gagal menyimpan hasil generate AI:", e);
      setBgImage(previewResult.imageDataUrl);
    } finally {
      setGenerating(false);
      setShowPreview(false);
      setPreviewResult(null);
    }
  };

  const handleRetryGenerate = () => {
    setPreviewResult(null);
    handleGenerate();
  };

  const handleUploadComponent = (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => { const el = { id: uid(), type: 'uploaded-component', src: ev.target.result, x: 50, y: 50, width: 200, height: 200, rotation: 0, zIndex: elements.length }; const next = [...elements, el]; pushHistory(next); setElements(next); setSelectedId(el.id); };
    reader.readAsDataURL(file); e.target.value = '';
  };

  const handleUploadFrame = (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const dataUrl = ev.target.result;
      setFrameImage(dataUrl);
      // FIX: frame baru diupload -> ini jadi baseline "asli" baru + reset history frame
      setOriginalFrameImage(dataUrl);
      setFrameHistory([dataUrl]);
      setFrameHistoryIdx(0);
      setRemoveColorMode(false);
      setColorEditInfo('');
    };
    reader.readAsDataURL(file); e.target.value = '';
  };

  const handleRemoveFrameImage = () => {
    setFrameImage(null);
    setOriginalFrameImage(null);
    setFrameHistory([]);
    setFrameHistoryIdx(-1);
    setRemoveColorMode(false);
    setColorEditInfo('');
  };

  // ----------------------------------------------
  // FIX: Remove Color (manual, klik-untuk-pilih-warna) & Auto Detect Frame Holes
  // ----------------------------------------------

  // Baca frameImage saat ini jadi ImageData mentah di ukuran kanvas asli (cw x ch),
  // supaya koordinat & hasil pixel-nya sinkron dengan koordinat photo-slot elemen lain.
  // 1. Helper untuk membaca ImageData dari frame/bg
  // 1. Helper membaca gambar
  const readFrameImageData = useCallback(async () => {
    const activeImage = frameImage || bgImage;
    if (!activeImage) return null;

    const src = typeof getImgUrl === 'function' ? getImgUrl(activeImage) : (activeImage?.src || activeImage);
    if (!src) return null;

    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = src;
    });

    const imgWidth = img.naturalWidth || img.width;
    const imgHeight = img.naturalHeight || img.height;

    const canvas = document.createElement('canvas');
    canvas.width = imgWidth;
    canvas.height = imgHeight;
    const ctx = canvas.getContext('2d');
    
    ctx.drawImage(img, 0, 0, imgWidth, imgHeight);
    
    return { canvas, ctx, imageData: ctx.getImageData(0, 0, imgWidth, imgHeight) };
  }, [frameImage, bgImage]);

  // 2. Helper simpan history bingkai
  const pushFrameHistory = useCallback((newUrl) => {
    setFrameHistory(prev => {
      const updated = prev.slice(0, frameHistoryIdx + 1);
      return [...updated, newUrl];
    });
    setFrameHistoryIdx(prev => prev + 1);
  }, [frameHistoryIdx]);

  // 3. Handler Hapus Warna (PASTIKAN ADA `async`)
  const handlePickColor = useCallback(async (x, y) => {
    const safeX = Math.round(x);
    const safeY = Math.round(y);

    const activeImage = frameImage || bgImage;
    if (!activeImage || colorEditBusy) return;

    setColorEditBusy(true);
    setColorEditInfo('');

    try {
      const state = await readFrameImageData();
      if (!state) return;

      const { ctx, imageData } = state;
      const targetColor = getPixelColorFromImageData(imageData, safeX, safeY);

      if (!targetColor) {
        setColorEditBusy(false);
        return;
      }

      const result = removeColorFromImageData(imageData, targetColor, tolerance || 40);
      ctx.putImageData(result, 0, 0);
      const newFrameUrl = ctx.canvas.toDataURL('image/png');
      
      setFrameImage(newFrameUrl);
      if (bgImage) setBgImage(null);
      
      pushFrameHistory(newFrameUrl);
    } catch (err) {
      console.error('❌ Error remove color:', err);
      setColorEditInfo('Gagal menghapus warna.');
    } finally {
      setColorEditBusy(false);
    }
  }, [frameImage, bgImage, colorEditBusy, readFrameImageData, tolerance, pushFrameHistory]);

  // 4. Handler Auto Detect Lubang (PASTIKAN ADA `async`)
  const handleAutoDetectHoles = useCallback(async () => {
    const activeImage = frameImage || bgImage;
    if (!activeImage || colorEditBusy) return;

    setColorEditBusy(true);
    setColorEditInfo('Mendeteksi lubang...');

    try {
      const foundHoles = await detectTransparentHoles(activeImage);
      if (!foundHoles || foundHoles.length === 0) {
        setColorEditInfo('Tidak ada area transparan terdeteksi.');
        return;
      }

      const newSlots = foundHoles.map((h, i) => ({
        id: `auto-slot-${Date.now()}-${i}`,
        type: 'photo-slot',
        x: h.x,
        y: h.y,
        width: h.width,
        height: h.height,
        rotation: 0,
        zIndex: -1,
        order: i + 1,
      }));

      const nonSlots = elements.filter(e => e.type !== 'photo-slot');
      setElements([...nonSlots, ...newSlots]);
      setColorEditInfo(`Berhasil membuat ${newSlots.length} slot foto.`);
    } catch (err) {
      console.error('❌ Error auto detect:', err);
      setColorEditInfo('Gagal mendeteksi lubang.');
    } finally {
      setColorEditBusy(false);
    }
  }, [elements, frameImage, bgImage, colorEditBusy]);

  // 5. Undo / Redo Bingkai
  const handleFrameUndo = () => {
    if (frameHistoryIdx <= 0) return;
    const prevIdx = frameHistoryIdx - 1;
    setFrameHistoryIdx(prevIdx);
    setFrameImage(frameHistory[prevIdx]);
  };

  const handleFrameRedo = () => {
    if (frameHistoryIdx >= frameHistory.length - 1) return;
    const nextIdx = frameHistoryIdx + 1;
    setFrameHistoryIdx(nextIdx);
    setFrameImage(frameHistory[nextIdx]);
  };

  // 6. Update elemen canvas
  const handleUpdateElement = useCallback((updatedEl) => {
    setElements(prev => prev.map(el => el.id === updatedEl.id ? updatedEl : el));
  }, []);

  // FIX: kembalikan frame ke kondisi PERTAMA KALI diupload (sebelum ada Remove Color sama sekali)
  const handleResetFrameToOriginal = () => {
    if (!originalFrameImage) return;
    setFrameImage(originalFrameImage);
    setFrameHistory([originalFrameImage]);
    setFrameHistoryIdx(0);
    setColorEditInfo('Frame dikembalikan ke versi asli.');
  };

  // Auto Detect Frame Holes ditangani oleh handleAutoDetectHoles di atas.
  // Jangan duplikasi handler di sini karena akan menyebabkan syntax error.

  const photoSlotCount = elements.filter(e => e.type === 'photo-slot').length;

  const handleAddPhotoSlot = () => {
    const lastSlot = elements.filter(e => e.type === 'photo-slot').slice(-1)[0];
    const ox = lastSlot ? lastSlot.x + 20 : 100; const oy = lastSlot ? lastSlot.y + 20 : 100;
    const el = { id: `slot-${crypto.randomUUID()}`, type: 'photo-slot', x: ox, y: oy, width: 300, height: 300, rotation: 0, zIndex: elements.length + 1, order: photoSlotCount + 1 };
    const next = [...elements, el]; pushHistory(next); setElements(next); setSelectedId(el.id);
  };

  const handleAddQR = async () => {
    const existing = elements.find(e => e.type === 'qr-code');
    if (existing) { setSelectedId(existing.id); setQrInfo('QR code sudah ada di canvas.'); setTimeout(() => setQrInfo(''), 3000); return; }
    const dataUrl = await QRCodeLib.toDataURL('PLACEHOLDER_QR_VALUE', { width: 400, margin: 1, color: { dark: '#000000', light: '#ffffff' } });
    const el = { id: `qr-${crypto.randomUUID()}`, type: 'qr-code', x: 450, y: 700, width: 150, height: 150, rotation: 0, zIndex: elements.length + 1, qrDataUrl: dataUrl, qrValue: 'PLACEHOLDER_QR_VALUE' };
    const next = [...elements, el]; pushHistory(next); setElements(next); setSelectedId(el.id);
  };

  const updateEl = useCallback((updated) => {
    setElements(prev => { const next = prev.map(e => e.id === updated.id ? { ...e, ...updated } : e); setHistory(h => [...h.slice(0, historyIdx + 1), next]); setHistoryIdx(i => i + 1); return next; });
  }, [historyIdx]);

  const pushHistory = useCallback((next) => { setHistory(h => [...h.slice(0, historyIdx + 1), next]); setHistoryIdx(i => i + 1); }, [historyIdx]);
  const handleUndo = () => { if (historyIdx <= 0) return; setHistoryIdx(historyIdx - 1); setElements(history[historyIdx - 1]); };
  const handleRedo = () => { if (historyIdx >= history.length - 1) return; setHistoryIdx(historyIdx + 1); setElements(history[historyIdx + 1]); };

  const sel = elements.find(e => e.id === selectedId);
  const quickOps = {
    dup: () => { if (!sel) return; const n = { ...sel, id: uid(), x: sel.x + 20, y: sel.y + 20, zIndex: elements.length }; const next = [...elements, n]; pushHistory(next); setElements(next); setSelectedId(n.id); },
    del: () => { if (!sel) return; const next = elements.filter(e => e.id !== selectedId); pushHistory(next); setElements(next); setSelectedId(null); },
    move: (dx, dy) => { if (!sel) return; updateEl({ ...sel, x: sel.x + dx, y: sel.y + dy }); },
  };

  useEffect(() => {
    const handler = (e) => {
      if (!sel) return;
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
      const step = e.shiftKey ? 10 : 1;
      if (e.key === 'ArrowLeft') { e.preventDefault(); quickOps.move(-step, 0); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); quickOps.move(step, 0); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); quickOps.move(0, -step); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); quickOps.move(0, step); }
      else if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); quickOps.del(); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [sel]);

  const handleSave = async () => {
    try {
      const err = {};
      if (!name.trim()) err.name = 'Nama template harus diisi';
      if (Object.keys(err).length) { setErrors(err); return; }

      let thumbnail = null;
      try { thumbnail = stageRef.current?.toDataURL(); } catch (e) { /* ignore */ }
      if (!thumbnail) thumbnail = bgImage || frameImage || null;

      await saveTemplate({
        id: id || undefined,
        name: name.trim(),
        description: desc,
        categoryId: catId,
        paperSize: { label: paper.label, width: cw, height: ch },
        orientation: orient,
        photoSlots: slots,
        aiPrompt: prompt,
        aiProvider: selectedProvider || null,
        backgroundImage: bgImage,
        frameImage,
        manualElements: elements,
        thumbnail,
      });

      const tpls = await getTemplates();
      setSavedTemplates(tpls);
      navigate('/templates');
    } catch (e) {
      console.error('Save error:', e);
      setErrors({ save: 'Gagal menyimpan: ' + e.message });
    }
  };

  // FIX: sebelumnya ada DUA blok `return (...)` -- satu berisi mockup toolbar
  // "Magic Eraser" + <Stage> mentah yang sudah ketutup duluan dengan `);`, lalu
  // JSX asli di bawahnya nyangkut di luar return manapun. Itu penyebab
  // "Unexpected token" saat build. Sekarang cuma ada SATU return, JSX aslinya
  // (yang sudah lengkap dengan Header, StageCanvas, panel Edit, dll) tidak diubah.
  return (
    <div className="h-screen flex flex-col bg-[#f0f4f8]">
      <header className="h-[60px] bg-white border-b border-gray-200/80 flex items-center justify-between px-6 shrink-0 shadow-sm">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/templates')} className="p-2 hover:bg-gray-100 rounded-xl transition-colors text-gray-400 hover:text-gray-600"><X size={18} /></button>
          <h1 className="text-[15px] font-bold text-gray-900 tracking-tight">{id ? 'Edit Template Frame' : 'Create Template Frame'}</h1>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 p-4 overflow-hidden flex flex-col bg-[#e8edf2]">
          <div className="relative flex-1">
            {generating && <div className="absolute inset-0 bg-black/40 rounded-xl flex items-center justify-center z-10 backdrop-blur-sm"><div className="text-center text-white"><Loader2 size={44} className="animate-spin mx-auto mb-3" /><p className="font-medium">Generating...</p></div></div>}
            {removeColorMode && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 bg-red-600 text-white text-xs font-bold px-4 py-2 rounded-full shadow-lg">
                Klik area pada gambar untuk menghapus warna tersebut
              </div>
            )}
            <StageCanvas
              ref={stageCanvasRef}
              width={canvasWidth}
              height={canvasHeight}
              backgroundImage={bgImage}
              frameImage={frameImage} 
              manualElements={elements}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onUpdate={handleUpdateElement}
              containerRef={containerRef}
              removeColorMode={removeColorMode}
              onPickColor={handlePickColor}
            />

            {frameImage && (
              <img
                src={getImgUrl(frameImage)}
                alt="Frame overlay"
                className="absolute inset-0 w-full h-full object-fill z-[20] select-none"
                draggable={false}
                style={{
                  pointerEvents: removeColorMode ? 'auto' : 'none'
                }}
                onClick={(e) => {
                  if (!removeColorMode) return;

                  const rect = e.currentTarget.getBoundingClientRect();
                  if (!rect.width || !rect.height) return;

                  const x =
                    ((e.clientX - rect.left) / rect.width) *
                    canvasWidth;

                  const y =
                    ((e.clientY - rect.top) / rect.height) *
                    canvasHeight;

                  handlePickColor(x, y);
                }}
              />
            )}
          </div>
        </div>

        <aside className="w-[380px] min-w-[340px] bg-white border-l border-gray-200/80 overflow-y-auto shrink-0">
          <div className="p-5 space-y-5">
            <Select label="Paper Size" value={paperIdx} onChange={e => setPaperIdx(Number(e.target.value))} options={PAPER_SIZES.map((p, i) => ({ value: i, label: p.label }))} />
            <Segment label="Orientation" value={orient} onChange={setOrient} opts={[{ v: 'portrait', l: 'Portrait' }, { v: 'landscape', l: 'Landscape' }]} />
            <Segment label="Photo Slots" value={slots} onChange={setSlots} opts={[2, 3, 4, 6, 9].map(n => ({ v: n, l: String(n) }))} />

            <div>
              <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">AI Theme Prompt</label>
              <Textarea value={prompt} maxLength={500} error={errors.prompt} placeholder="Describe the frame you imagine..."
                onChange={e => { setPrompt(e.target.value); setErrors(p => ({ ...p, prompt: undefined })); }} />
              {finalPromptPreview && (
                <details className="mt-2 text-xs">
                  <summary className="cursor-pointer text-gray-500 hover:text-gray-700 font-medium select-none">
                    👁 Lihat prompt lengkap yang akan dikirim ke AI
                  </summary>
                  <p className="mt-2 p-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-600 leading-relaxed whitespace-pre-wrap">
                    {finalPromptPreview}
                  </p>
                </details>
              )}
              <div className="flex items-center justify-between mt-2">
                <button onClick={() => refInputRef.current?.click()} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors"><Upload size={15} /> Upload Image</button>
                {refImage && <div className="flex items-center gap-2"><img src={refImage} alt="" className="w-7 h-7 rounded object-cover border" /><button onClick={() => setRefImage(null)} className="text-gray-400 hover:text-red-500 text-xs">x</button></div>}
                <button onClick={() => setShowPB(true)} className="flex items-center gap-1.5 text-sm text-[#0D7592] hover:text-[#095a6f] font-semibold transition-colors"><Sparkles size={15} /> Prompt Builder</button>
              </div>
              <input ref={refInputRef} type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (!f) return; const r = new FileReader(); r.onload = ev => setRefImage(ev.target.result); r.readAsDataURL(f); }} />
              {genError && <p className="mt-2 text-sm text-red-600">{genError}</p>}
            </div>

            {/* AI Model Selector */}
            {activeProviders.length > 1 && (
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">AI Model</label>
                <select value={selectedProvider} onChange={e => setSelectedProvider(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-[#0D7592]/30 focus:border-[#0D7592] hover:border-gray-300 transition-all">
                  <option value="">Auto (ikuti prioritas)</option>
                  {activeProviders.map(p => (
                    <option key={p.id} value={p.id}>{p.name}{!p.free ? ' (berbayar)' : ''}</option>
                  ))}
                </select>
              </div>
            )}

            {/* AI History Thumbnails */}
            {aiHistory.length > 0 && (
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">Riwayat Generate</label>
                <div className="flex gap-2">
                  {aiHistory.map((h, i) => (
                    <button key={i} onClick={() => { setBgImage(h.imageDataUrl); }}
                      className="relative w-14 h-14 rounded-lg overflow-hidden border-2 border-gray-200 hover:border-[#0D7592] transition-colors group">
                      <img src={h.imageDataUrl} alt="" className="w-full h-full object-cover" />
                      <span className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-[8px] text-center py-0.5">{h.provider}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <Button onClick={handleGenerate} disabled={generating} className="w-full py-3 text-[15px]">
              {generating ? <><Loader2 size={18} className="animate-spin mr-2" /> Generating...</> : <>Generate with AI</>}
            </Button>

            <div className="border-t border-gray-100 pt-5">
              <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">Frame Upload</p>
              {frameImage ? (
                <div className="relative mb-3 group"><img src={getImgUrl(frameImage)} alt="Frame" className="w-full h-24 object-cover rounded-xl border border-gray-200" />
                  <div className="absolute inset-0 bg-black/40 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button onClick={() => frameInputRef.current?.click()} className="px-3 py-1.5 bg-white rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-100 transition-colors">Ganti</button>
                    <button onClick={handleRemoveFrameImage} className="px-3 py-1.5 bg-red-500 rounded-lg text-xs font-semibold text-white hover:bg-red-600 transition-colors">Hapus</button>
                  </div>
                </div>
              ) : <div onClick={() => frameInputRef.current?.click()} className="border-2 border-dashed border-gray-300 rounded-xl p-4 text-center cursor-pointer hover:border-[#0D7592] hover:bg-[#0D7592]/5 transition-all duration-200 mb-3"><p className="text-sm text-gray-500">Upload Frame</p></div>}
              <input ref={frameInputRef} type="file" accept="image/*" className="hidden" onChange={handleUploadFrame} />


              {/* Panel Edit - Remove Color manual + Undo/Redo/Reset khusus frame */}
                {frameImage && (
                  <div className="mb-4 p-3 bg-gray-50 rounded-xl border border-gray-100">
                    <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">Edit</p>

                    <button
                      onClick={() => setRemoveColorMode(m => !m)}
                      disabled={colorEditBusy}
                      className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold transition-all mb-3 disabled:opacity-60 ${
                        removeColorMode ? 'bg-red-800 text-white' : 'bg-red-600 text-white hover:bg-red-700'
                      }`}
                    >
                      <Eraser size={16} /> {removeColorMode ? 'Mode Aktif — Klik untuk Hapus' : 'Remove Color'}
                    </button>

                
                    <label className="flex items-center justify-between text-[11px] font-semibold text-gray-600 mb-1">
                      <span>Toleransi Warna / Sensitivity</span>
                      <span className="text-gray-900">{tolerance}</span>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={150}
                      value={tolerance}
                      onChange={e => setTolerance(Number(e.target.value))}
                      className="w-full mb-1"
                    />
                    <div className="flex justify-between text-[10px] text-gray-400 mb-3">
                      <span>Spesifik (1)</span><span>Sedang (40)</span><span>Luas (150)</span>
                    </div>

                
                    {/* Undo / Redo / Reset khusus untuk hasil Remove Color pada frame ini */}
                    <div className="flex gap-2 mb-3">
                      <button
                        onClick={handleFrameUndo}
                        disabled={frameHistoryIdx <= 0}
                        title="Undo perubahan warna terakhir"
                        className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                          frameHistoryIdx <= 0 ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-gray-800 text-white hover:bg-gray-700'
                        }`}
                      >
                        <RotateCcw size={13} /> Undo
                      </button>
                      <button
                        onClick={handleFrameRedo}
                        disabled={frameHistoryIdx >= frameHistory.length - 1}
                        title="Redo perubahan warna"
                        className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                          frameHistoryIdx >= frameHistory.length - 1 ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-gray-800 text-white hover:bg-gray-700'
                        }`}
                      >
                        <RotateCw size={13} /> Redo
                      </button>
                      <button
                        onClick={handleResetFrameToOriginal}
                        disabled={!originalFrameImage || frameHistoryIdx <= 0}
                        title="Kembalikan frame ke gambar asli sebelum di-edit"
                        className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                          !originalFrameImage || frameHistoryIdx <= 0 ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-amber-500 text-white hover:bg-amber-600'
                        }`}
                      >
                        <RefreshCcw size={13} /> Reset
                      </button>
                    </div>

                    {colorEditInfo && <p className="text-[11px] font-medium text-gray-500 mt-2 text-center">{colorEditInfo}</p>}
                  </div>
                )}

              
              <div onClick={() => componentInputRef.current?.click()} className="border-2 border-dashed border-gray-300 rounded-xl p-4 text-center cursor-pointer hover:border-[#0D7592] hover:bg-[#0D7592]/5 transition-all duration-200 mb-4"><p className="text-sm text-gray-500">Upload Komponen</p></div>
              <input ref={componentInputRef} type="file" accept="image/*" className="hidden" onChange={handleUploadComponent} />
              
              <button
                  type="button"
                  onClick={() => setRemoveColorMode(m => !m)}
                  disabled={colorEditBusy}
                  className={`w-full my-3 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold transition-all disabled:opacity-60 ${
                    removeColorMode 
                      ? 'bg-red-800 text-white shadow-inner' 
                      : 'bg-red-500 hover:bg-red-600 text-white shadow-sm' 
                  }`}
                >
                  <Eraser size={18} /> 
                  Remove Color
              </button>

              {/* Area Tombol Komponen */}
              <div className="space-y-2.5 mb-4">
                <button onClick={handleAddPhotoSlot} className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-[#0D7592] text-white rounded-xl text-sm font-bold hover:bg-[#095a6f] transition-all duration-200"><Plus size={17} /> Photo from booth</button>
                
                {/* 👇 TOMBOL AUTO DETECT DIPINDAH KE SINI 👇 */}
                <button
                  onClick={handleAutoDetectHoles}
                  disabled={colorEditBusy}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-[#7c3aed] text-white rounded-xl text-sm font-bold hover:bg-[#6d28d9] transition-all duration-200 shadow-sm shadow-purple-600/20 disabled:opacity-60"
                >
                  {colorEditBusy ? <Loader2 size={17} className="animate-spin" /> : <Grid3X3 size={17} />}
                  Auto Detect Frame Holes
                </button>
                {/* 👆 ===================================== 👆 */}

                <button onClick={handleAddQR} className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-[#059669] text-white rounded-xl text-sm font-bold hover:bg-[#047857] transition-all duration-200 shadow-sm shadow-green-600/20"><QrCode size={17} /> QR Link Download<span className="ml-1 w-5 h-5 bg-white/25 rounded-full flex items-center justify-center text-[11px]">i</span></button>
              </div>
              {qrInfo && <p className="text-[11px] font-medium text-[#0D7592] mb-3 text-center">{qrInfo}</p>}

              <div className="flex gap-2 mb-4">
                <button onClick={handleUndo} disabled={historyIdx <= 0} className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${historyIdx <= 0 ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-gray-800 text-white hover:bg-gray-700'}`}><RotateCcw size={14} /> Undo</button>
                <button onClick={handleRedo} disabled={historyIdx >= history.length - 1} className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${historyIdx >= history.length - 1 ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-gray-800 text-white hover:bg-gray-700'}`}><RotateCw size={14} /> Redo</button>
              </div>

              <div className="flex gap-2 mb-5">
                <button onClick={quickOps.dup} disabled={!sel} className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${sel ? 'bg-[#f59e0b] text-white hover:bg-[#d97706] shadow-sm' : 'bg-gray-100 text-gray-400 cursor-not-allowed'}`} title="Duplicate"><Copy size={14} /></button>
                <button onClick={handleAddQR} disabled={!!elements.find(e => e.type === 'qr-code')} className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${!elements.find(e => e.type === 'qr-code') ? 'bg-[#f59e0b] text-white hover:bg-[#d97706] shadow-sm' : 'bg-gray-100 text-gray-400 cursor-not-allowed'}`} title="Link QR"><QrCode size={14} /></button>
                <button onClick={quickOps.del} disabled={!sel} className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${sel ? 'bg-red-500 text-white hover:bg-red-600 shadow-sm' : 'bg-gray-100 text-gray-400 cursor-not-allowed'}`} title="Delete"><Trash2 size={14} /></button>
              </div>

              <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-3">Position Info</p>
              <div className="space-y-2.5 mb-5">
                <div className="grid grid-cols-[1fr_1fr_auto] gap-2 items-end">
                  <Input label="Width" type="number" value={sel?.width ?? ''} disabled={!sel} onChange={e => sel && updateEl({ ...sel, width: +e.target.value })} />
                  <Input label="Height" type="number" value={sel?.height ?? ''} disabled={!sel} onChange={e => sel && updateEl({ ...sel, height: +e.target.value })} />
                  <button disabled={!sel} className="mb-2.5 p-2.5 rounded-xl border border-gray-200 text-gray-400 hover:bg-gray-50 transition-colors disabled:opacity-40" title="Lock"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></button>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <Input label="X" type="number" value={sel?.x ?? ''} disabled={!sel} onChange={e => sel && updateEl({ ...sel, x: +e.target.value })} />
                  <Input label="Y" type="number" value={sel?.y ?? ''} disabled={!sel} onChange={e => sel && updateEl({ ...sel, y: +e.target.value })} />
                </div>
                <Input label="Rotate" type="number" value={sel?.rotation ?? ''} disabled={!sel} onChange={e => sel && updateEl({ ...sel, rotation: +e.target.value })} />
              </div>

              <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-3">Layer</p>
              <div className="space-y-1.5 mb-4">
                {elements.length === 0 ? <p className="text-xs text-gray-400 py-2">Belum ada elemen di canvas.</p> : (
                  [...elements].sort((a, b) => (b.zIndex || 0) - (a.zIndex || 0)).map(el => (
                    <div key={el.id} className="flex items-center gap-1.5">
                      <button onClick={() => setSelectedId(el.id)} className={`flex-1 text-left px-3 py-2 rounded-lg text-xs font-bold text-white transition-all ${selectedId === el.id ? 'ring-2 ring-offset-1 ring-[#0D7592]' : 'hover:opacity-90'} ${el.type === 'photo-slot' ? 'bg-[#f59e0b]' : el.type === 'qr-code' ? 'bg-[#0D7592]' : 'bg-[#0D7592]'}`}>
                        {el.type === 'photo-slot' ? `PHOTO ${el.order}` : el.type === 'qr-code' ? 'QR CODE' : 'COMPONENT'}
                      </button>
                      {/* Tombol hapus per-elemen, termasuk photo-slot hasil Auto Detect Frame Holes */}
                      <button
                        onClick={() => { const next = elements.filter(e => e.id !== el.id); pushHistory(next); setElements(next); if (selectedId === el.id) setSelectedId(null); }}
                        className="p-2 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                        title="Hapus elemen ini"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))
                )}
              </div>
              <p className={`text-[11px] font-medium ${photoSlotCount > slots ? 'text-orange-500' : 'text-gray-400'}`}>
                Slot ditambahkan: {photoSlotCount} / {slots}
                {photoSlotCount > slots && <span className="block text-orange-500">Melebihi jumlah slot yang dikonfigurasi</span>}
              </p>
            </div>

            <div className="border-t border-gray-100 pt-5">
              <h3 className="text-[13px] font-bold text-gray-900 flex items-center gap-2 mb-4"><FileText size={15} /> Template Details</h3>
              <div className="space-y-3">
                <Input label="Template Name" value={name} placeholder="Isi nama template frame" error={errors.name} onChange={e => { setName(e.target.value); setErrors(p => ({ ...p, name: undefined })); }} />
                <Textarea label="Description" value={desc} placeholder="Berikan deskripsi dari frame ini" onChange={e => setDesc(e.target.value)} />
                <div>
                  <label className="block text-[13px] font-semibold text-gray-700 mb-1">Category</label>
                  <select value={catId} onChange={e => setCatId(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-[#0D7592]/30 focus:border-[#0D7592] hover:border-gray-300 transition-all">
                    <option value="">Pilih kategori</option>
                    {cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  {cats.length === 0 && <p className="text-[11px] text-gray-400 mt-1">Belum ada category. Buat di halaman <span className="font-semibold">Category Frame</span>.</p>}
                </div>
              </div>
            </div>

            <Button onClick={handleSave} className="w-full py-3 text-[15px]">Save Template Frame</Button>
            {errors.name && <p className="text-xs text-red-500 font-medium text-center">{errors.name}</p>}
            {errors.save && <p className="text-xs text-red-500 font-medium text-center">{errors.save}</p>}

            <div className="border-t border-gray-100 pt-5">
              <h3 className="text-[13px] font-bold text-gray-900 flex items-center gap-2 mb-4"><LayoutGrid size={15} /> Template Frame</h3>
              {savedTemplates.length === 0 ? <p className="text-xs text-gray-400 text-center py-6">Belum ada template tersimpan.</p> : (
                <div className="grid grid-cols-3 gap-3">
                  {savedTemplates.map(t => (
                    <div key={t.id} className="group relative">
                      <div onClick={() => navigate(`/templates/${t.id}/edit`)} className={`cursor-pointer rounded-xl border overflow-hidden transition-all duration-200 hover:shadow-lg ${t.id == id ? 'border-[#0D7592] ring-2 ring-[#0D7592]/20' : 'border-gray-200 hover:border-gray-300'}`}>
                        <div className="aspect-[2/3] bg-gray-100">
                          {(t.thumbnail_path || t.thumbnail) ? (
                            <img src={getImgUrl(t.thumbnail_path || t.thumbnail)} alt={t.name} className="w-full h-full object-cover" />
                          ) : <div className="w-full h-full flex items-center justify-center"><ImageIcon size={20} className="text-gray-300" /></div>}
                        </div>
                        <div className="px-2 py-1.5"><p className="text-[11px] font-medium text-gray-700 truncate">{t.name}</p></div>
                      </div>
                      <button onClick={e => { e.stopPropagation(); if (confirm(`Hapus "${t.name}"?`)) { deleteTemplate(t.id).then(() => getTemplates().then(setSavedTemplates)); } }} className="absolute top-1.5 right-1.5 p-1 bg-white/90 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-red-50 text-gray-400 hover:text-red-500 transition-all shadow-sm"><Trash2 size={12} /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>

      <PromptBuilderModal isOpen={showPB} onClose={() => setShowPB(false)} onApply={(promptStr, opts) => { setPrompt(promptStr); setPromptOptions(opts); setErrors(e => ({ ...e, prompt: undefined })); }} photoSlots={slots} />

      <AIPreviewModal
        isOpen={showPreview}
        onClose={() => { setShowPreview(false); setPreviewResult(null); }}
        result={previewResult}
        onUse={handleUsePreviewImage}
        onRetry={handleRetryGenerate}
        generating={generating}
        provider={generating ? currentProvider : previewResult?.provider}
      />
    </div>
  );
}

function Segment({ label, value, onChange, opts }) {
  return (
    <div>
      <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">{label}</label>
      <div className="flex rounded-xl border border-gray-200 overflow-hidden">
        {opts.map(o => <button key={o.v} onClick={() => onChange(o.v)} className={`flex-1 py-2.5 text-[13px] font-semibold transition-all duration-200 ${value === o.v ? 'bg-[#0D7592] text-white shadow-sm' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>{o.l}</button>)}
      </div>
    </div>
  );
}