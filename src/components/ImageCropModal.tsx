import React, { useEffect, useRef, useState } from 'react';
import { Check, Crop, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';

interface ImageCropModalProps {
  src: string;
  fileName?: string;
  aspectRatio?: number; // 1 untuk foto profil, 16/9 untuk foto destinasi
  circleMask?: boolean;
  title?: string;
  onCancel: () => void;
  onConfirm: (croppedFile: File) => void;
}

export const ImageCropModal: React.FC<ImageCropModalProps> = ({
  src,
  fileName = 'cropped.jpg',
  aspectRatio = 1,
  circleMask = false,
  title = 'Sesuaikan & Crop Foto',
  onCancel,
  onConfirm
}) => {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [natural, setNatural] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [loadError, setLoadError] = useState('');
  const dragStart = useRef<{ x: number; y: number; ox: number; oy: number }>({ x: 0, y: 0, ox: 0, oy: 0 });

  const boxWidth = aspectRatio >= 1 ? 320 : Math.round(320 * aspectRatio);
  const boxHeight = aspectRatio >= 1 ? Math.round(320 / aspectRatio) : 320;

  useEffect(() => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setLoadError('');
  }, [src]);

  // Hitung skala minimum agar gambar selalu menutupi seluruh kotak crop
  const baseScale =
    natural.w > 0 && natural.h > 0
      ? Math.max(boxWidth / natural.w, boxHeight / natural.h)
      : 1;
  const totalScale = baseScale * zoom;
  const dispW = natural.w * totalScale;
  const dispH = natural.h * totalScale;

  const clampOffset = (nx: number, ny: number) => {
    const maxX = Math.max(0, (dispW - boxWidth) / 2);
    const maxY = Math.max(0, (dispH - boxHeight) / 2);
    return {
      x: Math.max(-maxX, Math.min(maxX, nx)),
      y: Math.max(-maxY, Math.min(maxY, ny))
    };
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    setOffset(clampOffset(dragStart.current.ox + dx, dragStart.current.oy + dy));
  };

  const handlePointerUp = () => setDragging(false);

  const handleConfirm = () => {
    const img = imgRef.current;
    if (!img || natural.w === 0) return;

    const outW = aspectRatio >= 1 ? 960 : Math.round(960 * aspectRatio);
    const outH = aspectRatio >= 1 ? Math.round(960 / aspectRatio) : 960;
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cropW = boxWidth / totalScale;
    const cropH = boxHeight / totalScale;
    const sx = (natural.w - cropW) / 2 - offset.x / totalScale;
    const sy = (natural.h - cropH) / 2 - offset.y / totalScale;

    try {
      ctx.drawImage(img, sx, sy, cropW, cropH, 0, 0, outW, outH);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            setLoadError('Gagal memproses hasil crop.');
            return;
          }
          const cleanName = fileName.replace(/\.[^.]+$/, '') + '.jpg';
          onConfirm(new File([blob], cleanName, { type: 'image/jpeg' }));
        },
        'image/jpeg',
        0.9
      );
    } catch {
      setLoadError('Gambar eksternal diblokir CORS. Silakan unggah file gambar langsung dari perangkat.');
    }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4" onClick={onCancel}>
      <div
        className="bg-white rounded-3xl p-5 sm:p-6 max-w-md w-full space-y-4 shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Crop className="w-4 h-4 text-[#B8860B]" />
            <h3 className="font-black text-sm sm:text-base text-[#19324d]">{title}</h3>
          </div>
          <button type="button" onClick={onCancel} className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500">
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[11px] text-slate-500 text-center">
          Geser gambar untuk memposisikan, lalu atur zoom sesuai kebutuhan.
        </p>

        {/* Viewport Crop */}
        <div className="flex justify-center">
          <div
            style={{ width: boxWidth, height: boxHeight }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="relative overflow-hidden bg-slate-900 rounded-2xl border-2 border-[#B8860B] cursor-grab active:cursor-grabbing touch-none select-none"
          >
            <img
              ref={imgRef}
              src={src}
              crossOrigin="anonymous"
              alt="Crop preview"
              draggable={false}
              onLoad={(e) => {
                const el = e.currentTarget;
                setNatural({ w: el.naturalWidth, h: el.naturalHeight });
              }}
              onError={() => setLoadError('Gambar gagal dimuat untuk di-crop.')}
              style={{
                width: dispW || '100%',
                height: dispH || '100%',
                transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                left: '50%',
                top: '50%',
                position: 'absolute',
                maxWidth: 'none'
              }}
            />
            {circleMask && (
              <div
                className="absolute inset-0 pointer-events-none rounded-full ring-[999px] ring-black/45 border-2 border-white/80"
              />
            )}
          </div>
        </div>

        {/* Zoom Slider */}
        <div className="flex items-center gap-3 px-1">
          <ZoomOut className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="range"
            min={1}
            max={3}
            step={0.05}
            value={zoom}
            onChange={(e) => {
              const nextZoom = Number(e.target.value);
              setZoom(nextZoom);
              setOffset((o) => clampOffset(o.x, o.y));
            }}
            className="flex-1 accent-[#19324d] cursor-pointer"
          />
          <ZoomIn className="w-4 h-4 text-slate-400 shrink-0" />
          <button
            type="button"
            onClick={() => { setZoom(1); setOffset({ x: 0, y: 0 }); }}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
            title="Reset posisi"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {loadError && <p className="text-xs font-semibold text-red-600 text-center">{loadError}</p>}

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={natural.w === 0}
            onClick={handleConfirm}
            className="flex-1 py-2.5 rounded-xl bg-[#19324d] hover:bg-[#122438] text-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Check className="w-4 h-4" />
            <span>Gunakan Foto Ini</span>
          </button>
        </div>
      </div>
    </div>
  );
};
