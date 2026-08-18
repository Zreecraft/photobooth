import React, { useRef, useEffect, useState, useCallback, forwardRef, useImperativeHandle } from 'react';
import { Stage, Layer, Image as KImage, Transformer, Rect, Text, Group } from 'react-konva';

export const StageCanvas = forwardRef(function StageCanvas({
  width, height, backgroundImage, frameImage, manualElements, selectedId,
  onSelect, onUpdate, containerRef,
  removeColorMode = false,
  onPickColor,
}, ref) {
  const stageRef = useRef(null);
  const layerRef = useRef(null);
  const trRef = useRef(null);
  const [scale, setScale] = useState(1);
  const [bgImg, setBgImg] = useState(null);
  const [frameImg, setFrameImg] = useState(null);
  const [frameWithHoles, setFrameWithHoles] = useState(null);
  const [elemImgs, setElemImgs] = useState({});
  const [qrImgs, setQrImgs] = useState({});
  const [cw, setCw] = useState(600);

  // Expose fungsi ke komponen induk
  useImperativeHandle(ref, () => ({
    toDataURL: () => stageRef.current?.toDataURL({ pixelRatio: 0.5 }) || null,
    toDataURLClean: () => {
      if (!stageRef.current) return null;
      const stage = stageRef.current;
      const layer = layerRef.current;
      if (!layer) return null;
      const backup = [];

      layer.children.forEach(node => {
        const id = node.id();
        const elem = (manualElements || []).find(e => e.id === id);
        if (!elem) return;

        if (elem.type === 'photo-slot') {
          const outlineChild = node.findOne('.slot-outline');
          const badgeChild = node.findOne('.slot-badge');
          if (outlineChild) {
            backup.push({ node: outlineChild, fill: outlineChild.fill(), stroke: outlineChild.stroke(), strokeWidth: outlineChild.strokeWidth(), dash: outlineChild.dash() });
            outlineChild.fill('transparent');
            outlineChild.stroke(null);
            outlineChild.strokeWidth(0);
            outlineChild.dash([]);
          }
          if (badgeChild) {
            backup.push({ node: badgeChild, visible: badgeChild.visible() });
            badgeChild.visible(false);
          }
        } else if (elem.type === 'qr-code') {
          const rectChild = node.findOne('Rect');
          const imgChild = node.findOne('Image');
          if (rectChild) {
            backup.push({ node: rectChild, stroke: rectChild.stroke(), strokeWidth: rectChild.strokeWidth() });
            rectChild.stroke(null);
            rectChild.strokeWidth(0);
          }
          if (imgChild) {
            backup.push({ node: imgChild, stroke: imgChild.stroke(), strokeWidth: imgChild.strokeWidth() });
            imgChild.stroke(null);
            imgChild.strokeWidth(0);
          }
        }
      });

      layer.batchDraw();
      const dataUrl = stage.toDataURL({ pixelRatio: 0.5 });

      backup.forEach(b => {
        if (b.fill !== undefined) b.node.fill(b.fill);
        if (b.stroke !== undefined) b.node.stroke(b.stroke);
        if (b.strokeWidth !== undefined) b.node.strokeWidth(b.strokeWidth);
        if (b.dash !== undefined) b.node.dash(b.dash);
        if (b.visible !== undefined) b.node.visible(b.visible);
      });
      layer.batchDraw();
      return dataUrl;
    },
  }));

  const measure = useCallback(() => {
    if (containerRef?.current) setCw(containerRef.current.offsetWidth);
  }, [containerRef]);

  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure]);

  useEffect(() => {
    const pad = 48;
    const sx = (cw - pad) / width;
    const sy = (window.innerHeight - 240) / height;
    setScale(Math.min(sx, sy, 1));
  }, [width, height, cw]);

  useEffect(() => {
    if (!backgroundImage) { setBgImg(null); return; }
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => setBgImg(img);
    img.src = backgroundImage;
  }, [backgroundImage]);

  useEffect(() => {
    if (!frameImage) { setFrameImg(null); return; }
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => setFrameImg(img);
    img.src = frameImage;
  }, [frameImage]);

  // Buat frame sebagai OVERLAY paling atas, tetapi lubang photo-slot
  // dipotong dari frame agar slot/angka tetap terlihat di belakang frame.
  // Ini sengaja dilakukan di canvas terpisah supaya frame PNG yang ternyata
  // punya warna/bitmap di area lubang tetap bisa dipakai sebagai frame.
  useEffect(() => {
    if (!frameImg || !width || !height) {
      setFrameWithHoles(null);
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width));
    canvas.height = Math.max(1, Math.round(height));
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      setFrameWithHoles(frameImg);
      return;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(frameImg, 0, 0, width, height);

    const holes = (manualElements || []).filter(
      e => e.type === 'photo-slot' && e.width > 0 && e.height > 0
    );

    // Hapus area slot dari bitmap frame.
    ctx.globalCompositeOperation = 'destination-out';

    holes.forEach(el => {
      ctx.save();
      ctx.translate(el.x + el.width / 2, el.y + el.height / 2);
      ctx.rotate(((el.rotation || 0) * Math.PI) / 180);
      ctx.fillRect(-el.width / 2, -el.height / 2, el.width, el.height);
      ctx.restore();
    });

    ctx.globalCompositeOperation = 'source-over';
    setFrameWithHoles(canvas);
  }, [frameImg, manualElements, width, height]);

  useEffect(() => {
    (manualElements || []).filter(e => e.type === 'uploaded-component').forEach(el => {
      if (elemImgs[el.id]) return;
      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => setElemImgs(prev => ({ ...prev, [el.id]: img }));
      img.src = el.src;
    });
  }, [manualElements, elemImgs]);

  useEffect(() => {
    (manualElements || []).filter(e => e.type === 'qr-code' && e.qrDataUrl).forEach(el => {
      if (qrImgs[el.id]) return;
      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => setQrImgs(prev => ({ ...prev, [el.id]: img }));
      img.src = el.qrDataUrl;
    });
  }, [manualElements, qrImgs]);

  useEffect(() => {
    if (!trRef.current || !layerRef.current) return;
    const node = selectedId ? layerRef.current.findOne(`#${selectedId}`) : null;
    trRef.current.nodes(node ? [node] : []);
    trRef.current.getLayer()?.batchDraw();
  }, [selectedId]);

  const dw = width * scale;
  const dh = height * scale;

  const onDrag = (e, el) => onUpdate({ ...el, x: e.target.x(), y: e.target.y() });
  const onTransform = (e, el) => {
    const n = e.target;
    const sx = n.scaleX(), sy = n.scaleY();
    n.scaleX(1); n.scaleY(1);
    onUpdate({
      ...el,
      x: n.x(),
      y: n.y(),
      width: Math.max(10, n.width() * sx),
      height: Math.max(10, n.height() * sy),
      rotation: n.rotation()
    });
  };

  const handleStageClick = (e) => {
    if (!removeColorMode || !onPickColor || !stageRef.current) return;
    const stage = stageRef.current;
    const pointer = stage.getPointerPosition();
    if (!pointer) return;
    const transform = stage.getAbsoluteTransform().copy().invert();
    const realPos = transform.point(pointer);
    onPickColor(realPos.x, realPos.y);
  };

  // Urutan render elemen manual: Slot Foto (1) -> QR Code (2) -> Komponen Upload (3)
  const typeOrder = { 'photo-slot': 1, 'qr-code': 2, 'uploaded-component': 3 };
  const sorted = [...(manualElements || [])].sort((a, b) => {
    const ta = typeOrder[a.type] || 0;
    const tb = typeOrder[b.type] || 0;
    if (ta !== tb) return ta - tb;
    return (a.zIndex || 0) - (b.zIndex || 0);
  });

  return (
    <div ref={containerRef} className="w-full h-full flex items-center justify-center overflow-auto p-4" style={{ minHeight: 400 }}>
      <div
        className="relative rounded-lg overflow-hidden shadow-md checkerboard-bg"
        style={{ width: dw, height: dh }}
      >
        <Stage
          ref={stageRef}
          width={dw}
          height={dh}
          scaleX={scale}
          scaleY={scale}
          style={{ position: 'absolute', top: 0, left: 0, cursor: removeColorMode ? 'crosshair' : 'default' }}
          onClick={handleStageClick}
          onTap={handleStageClick}
        >
          <Layer ref={layerRef}>
            {/* 1. LAYER BASE (PALING BAWAH): Background Gambar */}
            {bgImg && <KImage image={bgImg} x={0} y={0} width={width} height={height} listening={false} />}

            {/* 2. LAYER TENGAH: Slot Foto & Elemen Manual */}
            {sorted.map(el => {
              const interactive = !removeColorMode;
              const handleSelect = () => { if (interactive) onSelect(el.id); };

              if (el.type === 'photo-slot') {
                return (
                  <Group
                    key={el.id}
                    id={el.id}
                    x={el.x}
                    y={el.y}
                    width={el.width}
                    height={el.height}
                    rotation={el.rotation || 0}
                    draggable={interactive}
                    onClick={handleSelect}
                    onTap={handleSelect}
                    onDragEnd={e => onDrag(e, el)}
                    onTransformEnd={e => onTransform(e, el)}
                  >
                    <Rect
                      name="slot-outline"
                      width={el.width}
                      height={el.height}
                      fill="#0D7592"
                      stroke="#059669"
                      strokeWidth={selectedId === el.id ? 2 : 1}
                      dash={[6, 4]}
                      cornerRadius={4}
                    />
                    <Group name="slot-badge" x={0} y={0}>
                      <Text
                        text={String(el.order || '?')}
                        fontSize={Math.min(el.width, el.height) * 0.4}
                        fontFamily="Arial, sans-serif"
                        fontStyle="bold"
                        fill="#FFFFFF"
                        align="center"
                        verticalAlign="middle"
                        width={el.width}
                        height={el.height}
                      />
                    </Group>
                  </Group>
                );
              }
              if (el.type === 'qr-code') {
                return (
                  <Group
                    key={el.id}
                    id={el.id}
                    x={el.x}
                    y={el.y}
                    width={el.width}
                    height={el.height}
                    rotation={el.rotation || 0}
                    draggable={interactive}
                    onClick={handleSelect}
                    onTap={handleSelect}
                    onDragEnd={e => onDrag(e, el)}
                    onTransformEnd={e => onTransform(e, el)}
                  >
                    {qrImgs[el.id] ? (
                      <KImage image={qrImgs[el.id]} width={el.width} height={el.height} stroke="#94a3b8" strokeWidth={1} />
                    ) : (
                      <Rect width={el.width} height={el.height} fill="#f1f5f9" stroke="#94a3b8" strokeWidth={1} cornerRadius={4} />
                    )}
                  </Group>
                );
              }
              return (
                <Group
                  key={el.id}
                  id={el.id}
                  x={el.x}
                  y={el.y}
                  width={el.width}
                  height={el.height}
                  rotation={el.rotation || 0}
                  draggable={interactive}
                  onClick={handleSelect}
                  onTap={handleSelect}
                  onDragEnd={e => onDrag(e, el)}
                  onTransformEnd={e => onTransform(e, el)}
                >
                  {elemImgs[el.id] ? (
                    <KImage image={elemImgs[el.id]} width={el.width} height={el.height} />
                  ) : (
                    <Rect width={el.width} height={el.height} fill="rgba(13,117,146,0.2)" stroke="#0D7592" strokeWidth={2} dash={[6, 4]} cornerRadius={4} />
                  )}
                </Group>
              );
            })}

            {/* 3. LAYER OVERLAY (PALING ATAS): Frame */}
            {/* 
              Frame selalu paling atas.
              Area setiap PHOTO SLOT sudah dipotong (transparent) dari frame,
              jadi warna/angka slot tetap terlihat DI DALAM lubang frame.
            */}
            {frameWithHoles && (
              <KImage
                image={frameWithHoles}
                x={0}
                y={0}
                width={width}
                height={height}
                listening={false}
              />
            )}

            {/* 4. TRANSFORMER CONTROLLER */}
            <Transformer ref={trRef} boundBoxFunc={(o, n) => (n.width < 10 || n.height < 10 ? o : n)} />
          </Layer>
        </Stage>
      </div>
    </div>
  );
});

export default StageCanvas;