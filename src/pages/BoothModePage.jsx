  import React, { useState, useEffect, useRef, useCallback } from 'react';
  import { ArrowLeft, Camera, Download, RotateCcw, Clock, FolderOpen, ImageIcon, X } from 'lucide-react';
  import { Header } from '../components/layout/Header';
  import { Button } from '../components/ui/Button';
  import { Card } from '../components/ui/Card';
  import { getCategories, getTemplatesByCategory } from '../services/storageService';
  import { api } from '../services/apiService';
  import { Stage, Layer, Image as KImage, Rect, Text, Group } from 'react-konva';

  // Import Helper Layout
  import { 
    getUniquePhotoCount, 
    mapPhotosToSlots, 
    mergePhotoboothFrame, 
    computeLayout 
  } from '../services/layoutHelper';

  // Ganti processChromaKeyFrame dengan cutoutFrame & DEFAULT_PHOTO_SLOTS dari imageProcessor
  import { cutoutFrame, DEFAULT_PHOTO_SLOTS } from '../utils/imageProcessor';

  export function BoothModePage() {
    const [step, setStep] = useState(1);
    const [categories, setCategories] = useState([]);
    const [selectedCat, setSelectedCat] = useState(null);
    const [templates, setTemplates] = useState([]);
    const [selectedTemplate, setSelectedTemplate] = useState(null);
    const [capturedPhotos, setCapturedPhotos] = useState([]);
    const [processedFrameUrl, setProcessedFrameUrl] = useState(null);
    const [photoSlots, setPhotoSlots] = useState([]); // State slot foto
    const [processingFrame, setProcessingFrame] = useState(false);

    // Helper konversi URL gambar aman
    const getImgUrl = (path) => {
      if (!path) return '';
      if (path.startsWith('http') || path.startsWith('data:') || path.startsWith('blob:')) return path;
      return api ? api.getStorageUrl(path) : path;
    };

    // Auto-process template frame secara Presisi (Koordinat Pasti)
    useEffect(() => {
      if (!selectedTemplate) {
        setProcessedFrameUrl(null);
        setPhotoSlots([]);
        return;
      }

      const rawElements = selectedTemplate?.elements || selectedTemplate?.manualElements || [];
      const templateSlots = rawElements
        .filter((e) => e.type === 'photo-slot')
        .sort((a, b) => ((a.order || a.props_json?.order) || 0) - ((b.order || b.props_json?.order) || 0));

      // Jika template punya slot manual pakai itu, jika tidak ada fallback ke DEFAULT_PHOTO_SLOTS
      const activeSlots = templateSlots.length > 0 ? templateSlots : DEFAULT_PHOTO_SLOTS;

      const frameImage = selectedTemplate?.frame_image_path || selectedTemplate?.frameImage || selectedTemplate?.bg_image_path || selectedTemplate?.backgroundImage;
      const cw = selectedTemplate?.paper_width || selectedTemplate?.paperSize?.width || 1200;
      const ch = selectedTemplate?.paper_height || selectedTemplate?.paperSize?.height || 1800;

      if (!frameImage) {
        setProcessedFrameUrl(null);
        setPhotoSlots(activeSlots);
        return;
      }

      let isMounted = true;
      const loadAndProcess = async () => {
        setProcessingFrame(true);
        try {
          const rawUrl = getImgUrl(frameImage);
          
          // POTONG FRAME DENGAN KOORDINAT PASTI (Bebas Glitch 600 Layer / BFS)
          const processed = await cutoutFrame(rawUrl, activeSlots, {
            canvasWidth: cw,
            canvasHeight: ch,
          });

          if (isMounted) {
            setProcessedFrameUrl(processed);
            setPhotoSlots(activeSlots);
          }
        } catch (err) {
          console.error("Gagal melakukan cutoutFrame:", err);
          if (isMounted) {
            setPhotoSlots(activeSlots);
          }
        } finally {
          if (isMounted) {
            setProcessingFrame(false);
          }
        }
      };

      loadAndProcess();
      return () => { isMounted = false; };
    }, [selectedTemplate]);

    useEffect(() => { 
      getCategories().then(setCategories); 
    }, []);

    const handleSelectCategory = async (cat) => {
      setSelectedCat(cat);
      const tpls = await getTemplatesByCategory(cat.id);
      setTemplates(tpls);
      setStep(2);
    };

    const handleSelectTemplate = (tpl) => {
      setSelectedTemplate(tpl);
      setCapturedPhotos([]);
      setProcessedFrameUrl(null);
      setStep(3);
    };

    const handleBack = () => {
      if (step === 2) { setStep(1); setSelectedCat(null); setTemplates([]); }
      else if (step === 3) { setStep(2); setSelectedTemplate(null); setCapturedPhotos([]); setProcessedFrameUrl(null); }
      else if (step === 4) { setStep(3); }
    };

    const handleFinish = () => {
      setStep(1);
      setSelectedCat(null);
      setSelectedTemplate(null);
      setTemplates([]);
      setCapturedPhotos([]);
      setProcessedFrameUrl(null);
    };

    return (
      <div className="h-screen flex flex-col bg-[#f0f4f8]">
        <Header title="Booth Mode" />
        <div className="flex-1 overflow-y-auto p-7">
          {step === 1 && <Step1SelectCategory categories={categories} onSelect={handleSelectCategory} />}
          {step === 2 && <Step2SelectFrame templates={templates} onSelect={handleSelectTemplate} onBack={() => handleBack()} />}
          {step === 3 && (
            <Step3Camera 
              template={selectedTemplate} 
              capturedPhotos={capturedPhotos} 
              setCapturedPhotos={setCapturedPhotos} 
              onBack={() => handleBack()} 
              onComplete={() => setStep(4)} 
              processedFrameUrl={processedFrameUrl} 
              processingFrame={processingFrame} 
              detectedSlots={photoSlots} 
            />
          )}
          {step === 4 && (
            <Step4Output 
              template={selectedTemplate} 
              capturedPhotos={capturedPhotos} 
              onBack={() => handleBack()} 
              onFinish={handleFinish} 
              processedFrameUrl={processedFrameUrl} 
              processingFrame={processingFrame} 
              detectedSlots={photoSlots} 
            />
          )}
        </div>
      </div>
    );
  }
  function getImgUrl(path) {
    if (!path) return null;
    if (path.startsWith('data:') || path.startsWith('http')) return path;
    return api.getUrl(path);
  }

  function Step1SelectCategory({ categories, onSelect }) {
    return (
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-6">Pilih Category</h2>
        {categories.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32">
            <div className="w-24 h-24 bg-white rounded-3xl flex items-center justify-center mb-6 shadow-sm border border-gray-100">
              <FolderOpen size={40} className="text-gray-300" />
            </div>
            <p className="text-gray-400 text-center text-sm">Belum ada category. Buat di halaman <span className="font-semibold text-gray-500">Category Frame</span> terlebih dahulu.</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-5 max-[1200px]:grid-cols-2 max-[640px]:grid-cols-1">
            {categories.map(cat => (
              <Card key={cat.id} hover onClick={() => onSelect(cat)} className="cursor-pointer">
                <div className="aspect-[2/1] bg-gray-100 overflow-hidden rounded-t-xl">
                  {getImgUrl(cat.banner_path) ? (
                    <img src={getImgUrl(cat.banner_path)} alt={cat.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <FolderOpen size={36} className="text-gray-300" />
                    </div>
                  )}
                </div>
                <div className="px-4 py-3.5">
                  <h3 className="font-bold text-gray-900 text-[15px]">{cat.name}</h3>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  function Step2SelectFrame({ templates, onSelect, onBack }) {
    return (
      <div>
        <button onClick={onBack} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-6 transition-colors">
          <ArrowLeft size={16} /> Kembali
        </button>
        <h2 className="text-xl font-bold text-gray-900 mb-6">Pilih Frame</h2>
        {templates.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32">
            <div className="w-24 h-24 bg-white rounded-3xl flex items-center justify-center mb-6 shadow-sm border border-gray-100">
              <ImageIcon size={40} className="text-gray-300" />
            </div>
            <p className="text-gray-400 text-center text-sm">Belum ada frame di category ini. Buat template di halaman <span className="font-semibold text-gray-500">Template Frame</span> terlebih dahulu.</p>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-5 max-[1400px]:grid-cols-3 max-[1024px]:grid-cols-2 max-[640px]:grid-cols-1">
            {templates.map(tpl => (
              <Card key={tpl.id} hover onClick={() => onSelect(tpl)} className="cursor-pointer">
                <div className="aspect-[2/3] bg-gray-100 overflow-hidden rounded-t-xl">
                  {getImgUrl(tpl.thumbnail_path) ? (
                    <img src={getImgUrl(tpl.thumbnail_path)} alt={tpl.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ImageIcon size={40} className="text-gray-300" />
                    </div>
                  )}
                </div>
                <div className="px-4 py-3.5">
                  <h3 className="font-bold text-gray-900 text-[13px]">{tpl.name}</h3>
                  <p className="text-[11px] text-gray-400 mt-0.5">{tpl.paper_width} x {tpl.paper_height} px</p>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

function Step3Camera({ template, capturedPhotos, setCapturedPhotos, onBack, onComplete, processedFrameUrl, processingFrame, detectedSlots }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [countdown, setCountdown] = useState(null);
  const [timer, setTimer] = useState(0);
  const timerRef = useRef(null);
  const [retakeIdx, setRetakeIdx] = useState(null);

  const rawElements = template?.elements || template?.manualElements || [];
  const photoSlots = detectedSlots && detectedSlots.length > 0
    ? detectedSlots
    : rawElements.filter(e => e.type === 'photo-slot').sort((a, b) => ((a.order || a.props_json?.order) || 0) - ((b.order || b.props_json?.order) || 0));
  // Unique photos needed = number of distinct order values
  const slotCount = getUniquePhotoCount(rawElements);
  const bgImage = template?.bg_image_path || template?.backgroundImage;
  const frameImage = template?.frame_image_path || template?.frameImage || bgImage;
  const cw = template?.paper_width || template?.paperSize?.width || 1200;
  const ch = template?.paper_height || template?.paperSize?.height || 1800;

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 1280 } } });
      streamRef.current = stream;
      if (videoRef.current) { videoRef.current.srcObject = stream; videoRef.current.play(); }
      setCameraActive(true);
    } catch (e) {
      alert('Tidak dapat mengakses kamera. Pastikan browser memiliki izin kamera.');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; }
    setCameraActive(false);
  };

  useEffect(() => { startCamera(); return () => stopCamera(); }, []);

  useEffect(() => {
    timerRef.current = setInterval(() => setTimer(t => t + 1), 1000);
    return () => clearInterval(timerRef.current);
  }, []);

  const formatTime = (s) => { const m = Math.floor(s / 60); const sec = s % 60; return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`; };

  const takePhoto = () => {
    if (countdown !== null || !cameraActive) return;
    setCountdown(3);
    let count = 3;
    const interval = setInterval(() => {
      count--;
      if (count <= 0) {
        clearInterval(interval);
        setCountdown(null);
        captureImage();
      } else {
        setCountdown(count);
      }
    }, 1000);
  };

  const captureImage = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL('image/png');

    let newPhotos;
    if (retakeIdx !== null) {
      newPhotos = [...capturedPhotos];
      newPhotos[retakeIdx] = dataUrl;
      setRetakeIdx(null);
    } else {
      newPhotos = [...capturedPhotos, dataUrl];
    }

    setCapturedPhotos(newPhotos);

    // If just filled the last slot (not retake), stop camera and show thumbnails
    if (newPhotos.length >= slotCount && retakeIdx === null) {
      stopCamera();
    }
  };

  const handleRetake = (idx) => {
    setRetakeIdx(idx);
    startCamera();
  };

  const handleFinish = () => {
    stopCamera();
    onComplete();
  };

  const resetPhotos = () => {
    setCapturedPhotos([]);
    setRetakeIdx(null);
    setTimer(0);
    startCamera();
  };

  const scale = 0.35;
  const dw = cw * scale;
  const dh = ch * scale;

  return (
    <div>
      <button onClick={() => { stopCamera(); onBack(); }} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-4 transition-colors">
        <ArrowLeft size={16} /> Kembali
      </button>

      <div className="flex gap-6 items-start">
        <div className="flex-[2] relative bg-black rounded-2xl overflow-hidden" style={{ minHeight: 600 }}>
          <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" style={{ minHeight: 600, transform: 'scaleX(-1)' }} />
          <canvas ref={canvasRef} className="hidden" />

          <div className="absolute top-4 right-4 bg-black/70 text-white px-4 py-2 rounded-xl flex items-center gap-2 backdrop-blur-sm">
            <Clock size={16} />
            <span className="font-mono font-bold text-lg">{formatTime(timer)}</span>
          </div>

          {countdown !== null && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/30">
              <div className="text-white text-[120px] font-black drop-shadow-lg animate-pulse">{countdown}</div>
            </div>
          )}

          {cameraActive && countdown === null && (retakeIdx !== null || capturedPhotos.length < slotCount) && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2">
              <button onClick={takePhoto}
                className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-xl hover:scale-105 transition-transform active:scale-95">
                <div className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center">
                  <Camera size={28} className="text-white" />
                </div>
              </button>
            </div>
          )}

          <div className="absolute bottom-4 left-4 bg-black/70 text-white px-3 py-1.5 rounded-lg text-sm font-semibold backdrop-blur-sm">
            {capturedPhotos.length} / {slotCount}
          </div>
        </div>

        <div className="flex-1 max-w-[350px] shrink-0">
          <p className="text-sm font-bold text-gray-700 mb-3">Preview Frame</p>
          <div className="bg-white rounded-xl border border-gray-200 p-3 shadow-sm">
            <div style={{ width: dw, height: dh }}>
              <Stage width={dw} height={dh} scaleX={scale} scaleY={scale}>
                <Layer>
                  {/* BOTTOM: Background image */}
                  {bgImage && getImgUrl(bgImage) !== getImgUrl(frameImage) && <KImageSrc src={getImgUrl(bgImage)} width={cw} height={ch} />}

                  {/* BOTTOM LAYER: User photos rendered first */}
                  {photoSlots.map((slot, idx) => {
                    const slotOrder = slot.order || slot.props_json?.order || idx + 1;
                    const orders = [...new Set(photoSlots.map(s => s.order || s.props_json?.order || 0))];
                    const photoIdx = orders.indexOf(slotOrder);
                    const photo = photoIdx >= 0 ? capturedPhotos[photoIdx] : null;
                    return (
                      <Group key={slot.id || idx} x={slot.x} y={slot.y} width={slot.width} height={slot.height}>
                        {photo ? (
                          <KImageSrc src={photo} width={slot.width} height={slot.height} />
                        ) : (
                          <>
                            <Rect width={slot.width} height={slot.height} fill="#0D7592" cornerRadius={4} />
                            <Text text={String(slotOrder)} fontSize={Math.min(slot.width, slot.height) * 0.3}
                              fill="white" align="center" verticalAlign="middle" width={slot.width} height={slot.height}
                              fontFamily="Arial" fontStyle="bold" />
                          </>
                        )}
                      </Group>
                    );
                  })}

                  {/* TOP LAYER: The automatically processed cutout frame */}
                  {processedFrameUrl ? (
                    <KImageSrc src={processedFrameUrl} width={cw} height={ch} />
                  ) : frameImage ? (
                    <Group opacity={0.6}>
                      <KImageSrc src={getImgUrl(frameImage)} width={cw} height={ch} />
                      {processingFrame && (
                        <Rect width={cw} height={ch} fill="rgba(255, 255, 255, 0.4)" />
                      )}
                    </Group>
                  ) : null}

                  {/* QR Code */}
                  {(() => {
                    const qrElem = rawElements.find(e => e.type === 'qr-code');
                    if (!qrElem) return null;
                    const qrUrl = qrElem.qrDataUrl || qrElem.props_json?.qrDataUrl;
                    if (!qrUrl) return null;
                    return (
                      <Group x={qrElem.x} y={qrElem.y} width={qrElem.width} height={qrElem.height}>
                        <KImageSrc src={qrUrl} width={qrElem.width} height={qrElem.height} />
                      </Group>
                    );
                  })()}
                </Layer>
              </Stage>
            </div>
          </div>

          {capturedPhotos.length > 0 && (
            <div className="mt-3 space-y-2">
              <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Foto yang diambil (klik untuk ulang)</p>
              <div className="flex gap-2 flex-wrap">
                {capturedPhotos.map((photo, idx) => (
                  <button key={idx} onClick={() => handleRetake(idx)}
                    className="relative w-16 h-16 rounded-lg overflow-hidden border-2 border-gray-200 hover:border-orange-400 transition-colors group shadow-sm">
                    <img src={photo} alt={`Foto ${idx + 1}`} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <RotateCcw size={14} className="text-white" />
                    </div>
                    <span className="absolute top-0.5 left-0.5 bg-black/70 text-white text-[9px] font-bold px-1 rounded">{idx + 1}</span>
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <button onClick={resetPhotos} className="flex-1 py-2 bg-gray-100 text-gray-600 rounded-xl text-sm font-semibold hover:bg-gray-200 transition-colors flex items-center justify-center gap-2">
                  <RotateCcw size={14} /> Ulang Semua
                </button>
                {capturedPhotos.length >= slotCount && (
                  <button onClick={handleFinish} className="flex-1 py-2 bg-[#0D7592] text-white rounded-xl text-sm font-bold hover:bg-[#095a6f] transition-colors">
                    Lihat Hasil
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Creates a clipping path that covers the entire canvas EXCEPT the photo slot areas.
 * Uses even-odd winding: outer path clockwise, inner slot paths counter-clockwise.
 * This lets the frame image show everywhere except where user photos should be visible.
 */
function makeFrameClipPath(ctx, canvasWidth, canvasHeight, slots) {
  // Outer boundary — clockwise (covers entire canvas)
  ctx.moveTo(0, 0);
  ctx.lineTo(canvasWidth, 0);
  ctx.lineTo(canvasWidth, canvasHeight);
  ctx.lineTo(0, canvasHeight);
  ctx.lineTo(0, 0);
  ctx.closePath();

  // Cut out each photo slot — counter-clockwise (creates holes via even-odd rule)
  slots.forEach((slot) => {
    const sx = slot.x ?? 0;
    const sy = slot.y ?? 0;
    const sw = slot.width ?? 0;
    const sh = slot.height ?? 0;
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx, sy + sh);       // down-left
    ctx.lineTo(sx + sw, sy + sh);   // across-bottom
    ctx.lineTo(sx + sw, sy);        // up-right
    ctx.lineTo(sx, sy);             // back to start
    ctx.closePath();
  });
}

function KImageSrc({ src, width, height }) {
  const [img, setImg] = useState(null);
  useEffect(() => {
    const image = new window.Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => setImg(image);
    image.src = src;
  }, [src]);
  return img ? <KImage image={img} width={width} height={height} /> : null;
}

function Step4Output({ template, capturedPhotos, onBack, onFinish, processedFrameUrl, processingFrame, detectedSlots }) {
  const canvasRef = useRef(null);
  const cw = template?.paper_width || template?.paperSize?.width || 1200;
  const ch = template?.paper_height || template?.paperSize?.height || 1800;
  const bgImage = template?.bg_image_path || template?.backgroundImage;
  const frameImage = template?.frame_image_path || template?.frameImage || bgImage;
  const rawElements = template?.elements || template?.manualElements || [];
  const photoSlots = detectedSlots && detectedSlots.length > 0
    ? detectedSlots
    : rawElements
        .filter((e) => e.type === 'photo-slot')
        .sort((a, b) => (a.order || a.props_json?.order || 0) - (b.order || b.props_json?.order || 0));
  const qrElem = rawElements.find((e) => e.type === 'qr-code');

  const scale = 0.4;
  const dw = cw * scale;
  const dh = ch * scale;

  const [isGenerating, setIsGenerating] = useState(false);

  const handleDownload = async () => {
    try {
      setIsGenerating(true);
      const rawUrl = frameImage || bgImage;
      const currentFrameUrl = typeof getImgUrl === 'function' ? getImgUrl(rawUrl) : rawUrl;

      const finalImageBase64 = await mergePhotoboothFrame({
        aiFrameUrl: currentFrameUrl,
        userPhotoUrls: capturedPhotos,
        slots: photoSlots,
        width: cw || 1200,
        height: ch || 1800,
      });

      const link = document.createElement('a');
      link.download = `photobooth-${Date.now()}.png`;
      link.href = finalImageBase64;
      link.click();
    } catch (error) {
      console.error("Gagal mendownload frame:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex flex-col items-center">
      <h2 className="text-xl font-bold text-gray-900 mb-6">Hasil Akhir</h2>

      <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm mb-6">
        <div style={{ width: dw, height: dh }}>
          <Stage ref={canvasRef} width={dw} height={dh} scaleX={scale} scaleY={scale}>
            <Layer>
              {/* 1. BOTTOM LAYER: User photos rendered first */}
              {photoSlots.map((slot, idx) => {
                const slotOrder = slot.order || slot.props_json?.order || idx + 1;
                const orders = [...new Set(photoSlots.map((s) => s.order || s.props_json?.order || 0))];
                const photoIdx = orders.indexOf(slotOrder);
                const photo = photoIdx >= 0 ? capturedPhotos[photoIdx] : null;
                return (
                  <Group key={slot.id || idx} x={slot.x} y={slot.y} width={slot.width} height={slot.height}>
                    {photo ? (
                      <KImageSrc src={photo} width={slot.width} height={slot.height} />
                    ) : (
                      <>
                        <Rect width={slot.width} height={slot.height} fill="#e2e8f0" cornerRadius={4} />
                        <Text
                          text={`Photo ${slotOrder}`}
                          fontSize={16}
                          fill="#64748b"
                          align="center"
                          verticalAlign="middle"
                          width={slot.width}
                          height={slot.height}
                        />
                      </>
                    )}
                  </Group>
                );
              })}

              {/* 2. TOP LAYER: The automatically processed cutout frame */}
              {processedFrameUrl ? (
                <KImageSrc src={processedFrameUrl} width={cw} height={ch} />
              ) : frameImage ? (
                <Group opacity={0.6}>
                  <KImageSrc src={getImgUrl(frameImage)} width={cw} height={ch} />
                  {processingFrame && (
                    <Rect width={cw} height={ch} fill="rgba(255, 255, 255, 0.4)" />
                  )}
                </Group>
              ) : null}

              {/* 3. QR Code */}
              {qrElem && (qrElem.qrDataUrl || qrElem.props_json?.qrDataUrl) && (
                <Group x={qrElem.x} y={qrElem.y} width={qrElem.width} height={qrElem.height}>
                  <KImageSrc
                    src={qrElem.qrDataUrl || qrElem.props_json?.qrDataUrl}
                    width={qrElem.width}
                    height={qrElem.height}
                  />
                </Group>
              )}
            </Layer>
          </Stage>
        </div>
      </div>

      <div className="flex gap-3">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft size={16} className="mr-2" /> Kembali
        </Button>
        <Button onClick={handleDownload} disabled={isGenerating}>
          <Download size={16} className="mr-2" />
          {isGenerating ? 'Memproses...' : 'Download'}
        </Button>
        <Button onClick={onFinish}>Selesai</Button>
      </div>
    </div>
  );
}