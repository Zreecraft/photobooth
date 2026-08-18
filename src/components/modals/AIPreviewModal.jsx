import React from 'react';
import { Button } from '../ui/Button';
import { Loader2, RefreshCw, Check, X, AlertTriangle, Sparkles, Cpu } from 'lucide-react';

export function AIPreviewModal({ isOpen, onClose, result, onUse, onRetry, generating, provider }) {
  if (!isOpen) return null;

  const isHF = provider === 'huggingface';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in-scale">
      <div className="bg-white rounded-2xl shadow-2xl max-w-[500px] w-full mx-4 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 bg-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div>
                <h2 className="text-[15px] font-bold text-gray-900">Preview Hasil AI</h2>
                {provider && (
                  <p className="text-[11px] text-gray-400 mt-0.5 flex items-center gap-1">
                    <Cpu size={10} />
                    <span className="font-semibold text-[#0D7592]">
                      {provider === 'huggingface' ? 'FLUX.1-dev · Hugging Face' : provider}
                    </span>
                  </p>
                )}
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-gray-100 transition-colors text-gray-400 hover:text-gray-600"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {generating ? (
            <div className="flex flex-col items-center py-10 gap-4">
              {/* Animated ring */}
              <div className="relative">
                <div className="w-20 h-20 rounded-full border-4 border-[#0D7592]/15 border-t-[#0D7592] animate-spin" />
              </div>

              {isHF ? (
                <div className="text-center max-w-xs">
                  <p className="text-[15px] font-semibold text-gray-800">
                    Memuat FLUX.1-dev...
                  </p>
                  <p className="text-xs text-gray-400 mt-2 leading-relaxed">
                    Model AI sedang dipanaskan oleh Hugging Face.
                    Proses ini bisa memakan <strong>30–90 detik</strong> di percobaan pertama (cold start).
                  </p>
                  <div className="mt-4 px-4 py-2.5 bg-amber-50 border border-amber-200 rounded-xl">
                    <p className="text-xs text-amber-700 font-medium">
                      💡 Setelah model panas, generate berikutnya akan jauh lebih cepat!
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center">
                  <p className="text-[15px] font-semibold text-gray-800">Generating gambar...</p>
                  <p className="text-xs text-gray-400 mt-1">Tunggu sebentar, AI sedang bekerja</p>
                </div>
              )}

              {/* Progress bar animation */}
              <div className="w-full max-w-xs h-1.5 bg-gray-100 rounded-full overflow-hidden mt-2">
                <div
                  className="h-full bg-gradient-to-r from-[#0D7592] to-[#06b6d4] rounded-full"
                  style={{
                    width: '65%',
                    animation: 'shimmer 2s ease-in-out infinite',
                    backgroundSize: '200% 100%',
                  }}
                />
              </div>
            </div>
          ) : result?.success ? (
            <div className="space-y-4 animate-fade-in">
              <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-gray-50 shadow-inner">
                <img
                  src={result.imageDataUrl}
                  alt="AI Generated Frame"
                  className="w-full h-auto max-h-[400px] object-contain"
                />
                {/* Success badge */}
                <div className="absolute top-3 right-3 px-2.5 py-1 bg-green-500/90 text-white text-[10px] font-bold rounded-full backdrop-blur-sm flex items-center gap-1">
                  <Check size={10} />
                  Berhasil
                </div>
              </div>
              {result.attempts && result.attempts.length > 1 && (
                <p className="text-xs text-gray-400 text-center">
                  {result.attempts.length} provider dicoba · Berhasil:{' '}
                  <span className="font-semibold text-[#0D7592]">{result.provider}</span>
                </p>
              )}
            </div>
          ) : result?.error ? (
            <div className="flex flex-col items-center py-10 animate-fade-in">
              <div className="w-16 h-16 rounded-2xl bg-red-50 flex items-center justify-center mb-4">
                <AlertTriangle size={32} className="text-red-400" />
              </div>
              <p className="text-[15px] font-semibold text-red-600 text-center mb-2">
                Generate Gagal
              </p>
              <p className="text-sm text-gray-500 text-center max-w-xs leading-relaxed">
                {result.error}
              </p>
              {result.attempts && (
                <div className="mt-4 w-full max-w-xs space-y-1.5">
                  {result.attempts.map((a, i) => (
                    <div
                      key={i}
                      className={`px-3 py-2 rounded-lg text-xs flex items-center gap-2 ${
                        a.success ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'
                      }`}
                    >
                      {a.success ? '✓' : '✕'} {a.provider}: {a.success ? 'OK' : a.error}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* Footer */}
        {!generating && (
          <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-end gap-3 bg-gray-50">
            <Button variant="outline" onClick={onClose}>
              Batal
            </Button>
            <Button variant="outline" onClick={onRetry} className="flex items-center gap-1.5">
              <RefreshCw size={14} /> Generate Ulang
            </Button>
            {result?.success && (
              <Button onClick={onUse} className="flex items-center gap-1.5">
                <Check size={14} /> Gunakan Gambar Ini
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
