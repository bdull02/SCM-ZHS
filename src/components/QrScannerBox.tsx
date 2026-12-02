import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, RefreshCw, VideoOff, QrCode, CheckCircle2 } from 'lucide-react';
import { useCamera } from '../lib/useCamera';

interface QrScannerBoxProps {
  onScan: (decodedText: string) => void;
  manualValue: string;
  onManualChange: (v: string) => void;
  onManualSubmit: (e: React.FormEvent) => void;
  submitLabel?: string;
  autoStart?: boolean;
}

export const QrScannerBox: React.FC<QrScannerBoxProps> = ({
  onScan,
  manualValue,
  onManualChange,
  onManualSubmit,
  submitLabel = 'Validasi Kode QR',
  autoStart = true
}) => {
  const { videoRef, status, error, canFlip, start, stop, flip } = useCamera('environment');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastScannedRef = useRef<{ text: string; time: number }>({ text: '', time: 0 });
  const [detectedFlash, setDetectedFlash] = useState(false);

  useEffect(() => {
    if (autoStart) {
      void start();
    }
    return () => {
      stop();
    };
  }, [autoStart, start, stop]);

  useEffect(() => {
    if (status !== 'ready') return;
    let active = true;

    const tick = () => {
      if (!active) return;
      const video = videoRef.current;
      if (video && video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
        let canvas = canvasRef.current;
        if (!canvas) {
          canvas = document.createElement('canvas');
          canvasRef.current = canvas;
        }
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const qr = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'dontInvert'
          });
          if (qr && qr.data) {
            const now = Date.now();
            if (qr.data !== lastScannedRef.current.text || now - lastScannedRef.current.time > 2500) {
              lastScannedRef.current = { text: qr.data, time: now };
              setDetectedFlash(true);
              setTimeout(() => setDetectedFlash(false), 1200);
              onScan(qr.data);
            }
          }
        }
      }
      if (active) {
        setTimeout(() => {
          if (active) requestAnimationFrame(tick);
        }, 160);
      }
    };

    const raf = requestAnimationFrame(tick);
    return () => {
      active = false;
      cancelAnimationFrame(raf);
    };
  }, [status, videoRef, onScan]);

  return (
    <div className="space-y-4">
      {/* Live Camera Preview */}
      <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-700 aspect-video flex items-center justify-center">
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={`w-full h-full object-cover ${status === 'ready' ? 'opacity-100' : 'opacity-0'}`}
        />

        {/* Viewfinder Overlay */}
        {status === 'ready' && (
          <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
            <div className={`w-44 h-44 rounded-2xl border-2 transition-colors ${
              detectedFlash ? 'border-emerald-400 bg-emerald-400/15' : 'border-amber-400/80'
            } shadow-[0_0_0_9999px_rgba(0,0,0,0.45)] flex items-center justify-center`}>
              {detectedFlash && <CheckCircle2 className="w-10 h-10 text-emerald-400 animate-bounce" />}
            </div>
            <span className="mt-3 px-3 py-1 rounded-full bg-black/70 text-[10px] font-bold text-white tracking-wide">
              Arahkan kamera ke E-Tiket QR Wisatawan
            </span>
          </div>
        )}

        {status === 'starting' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-white text-xs gap-2">
            <RefreshCw className="w-6 h-6 animate-spin text-amber-400" />
            <span>Menyalakan kamera pemindai QR...</span>
          </div>
        )}

        {(status === 'error' || status === 'idle') && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4 text-slate-300 text-xs gap-2.5">
            <VideoOff className="w-7 h-7 text-slate-400" />
            <p className="max-w-xs leading-relaxed">
              {error || 'Kamera belum aktif. Aktifkan kamera untuk memindai QR E-Tiket secara langsung.'}
            </p>
            <button
              type="button"
              onClick={() => void start()}
              className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Aktifkan Kamera</span>
            </button>
          </div>
        )}

        {status === 'ready' && canFlip && (
          <button
            type="button"
            onClick={() => void flip()}
            className="absolute top-2.5 right-2.5 px-2.5 py-1.5 rounded-xl bg-black/60 hover:bg-black/80 text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Putar Kamera</span>
          </button>
        )}
      </div>

      {/* Manual Code Fallback */}
      <form onSubmit={onManualSubmit} className="space-y-2">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <QrCode className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={manualValue}
              onChange={(e) => onManualChange(e.target.value)}
              placeholder="Atau ketik kode QR (mis. ZHS-QR-...)"
              className="w-full pl-9 pr-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-mono font-bold text-[#0F172A] dark:text-white focus:outline-none focus:border-[#B8860B]"
            />
          </div>
          <button
            type="submit"
            disabled={!manualValue.trim()}
            className="px-4 py-2.5 bg-[#1F3A5F] hover:bg-[#162B46] disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold text-xs rounded-xl transition-all cursor-pointer shrink-0"
          >
            {submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
};
