import { useState } from 'react';
import { Bell, BellOff, Music, Pause, Play, SlidersHorizontal, X } from 'lucide-react';
import { audioEngine, MelodyTheme } from '../lib/audioEngine';

interface AudioDockProps {
  isPlaying: boolean;
  sfxMuted: boolean;
  theme: MelodyTheme;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
  onChangeTheme: (theme: MelodyTheme) => void;
}

export function AudioDock({
  isPlaying,
  sfxMuted,
  theme,
  onToggleMusic,
  onToggleSfx,
  onChangeTheme,
}: AudioDockProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2">
      {expanded && (
        <div
          className="w-60 bg-white/95 backdrop-blur-md border border-[#E3D5E0] rounded-2xl p-4 shadow-[0_14px_34px_-12px_rgba(93,63,91,0.25)]"
          role="region"
          aria-label="Opciones de música y sonido"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#5D3F5B]">Música y sonidos</span>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="p-1 text-[#6B5869] hover:text-[#5D3F5B] cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-[#7E5B7C]"
              aria-label="Cerrar opciones de sonido"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <p className="text-[11px] text-[#6B5869] mb-1.5">Melodía de fondo</p>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#F5EEF4] rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playSoftTap();
                    onChangeTheme('musicbox');
                  }}
                  className={`px-2 py-1.5 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    theme === 'musicbox'
                      ? 'bg-white text-[#5D3F5B] shadow-xs'
                      : 'text-[#6B5869] hover:text-[#5D3F5B]'
                  }`}
                >
                  Caja musical
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playSoftTap();
                    onChangeTheme('harp');
                  }}
                  className={`px-2 py-1.5 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    theme === 'harp'
                      ? 'bg-white text-[#5D3F5B] shadow-xs'
                      : 'text-[#6B5869] hover:text-[#5D3F5B]'
                  }`}
                >
                  Arpa suave
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleSfx}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-[#E3D5E0] text-xs text-[#3E303D] hover:bg-[#FAF5F9] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                {sfxMuted ? (
                  <BellOff className="w-3.5 h-3.5 text-[#8A7588]" />
                ) : (
                  <Bell className="w-3.5 h-3.5 text-[#96723A]" />
                )}
                <span>Efectos de mariposas</span>
              </span>
              <span className="text-[11px] font-medium text-[#7E5B7C]">
                {sfxMuted ? 'Apagado' : 'Activo'}
              </span>
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center bg-white/92 backdrop-blur-md border border-[#E3D5E0] rounded-full shadow-[0_10px_28px_-10px_rgba(93,63,91,0.28)] p-1">
        <button
          type="button"
          onClick={onToggleMusic}
          className="inline-flex items-center gap-2 h-9 px-3.5 rounded-full bg-[#5D3F5B] text-white text-xs font-medium hover:bg-[#482F47] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A569]"
          aria-label={isPlaying ? 'Pausar música de fondo' : 'Reproducir música de fondo'}
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5 shrink-0" /> : <Play className="w-3.5 h-3.5 shrink-0" />}
          <Music className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
          <span>{isPlaying ? 'Pausar' : 'Música'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            audioEngine.playSoftTap();
            setExpanded((prev) => !prev);
          }}
          className="h-9 w-9 flex items-center justify-center rounded-full text-[#5D3F5B] hover:bg-[#F5EEF4] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#7E5B7C]"
          aria-label="Configurar melodía y sonidos"
          title="Opciones de sonido"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
