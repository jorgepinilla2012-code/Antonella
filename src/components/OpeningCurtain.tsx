import { Music, VolumeX } from 'lucide-react';
import { ButterflySvg } from './ButterflySvg';

interface OpeningCurtainProps {
  babyName: string;
  subtitle: string;
  dateLabel: string;
  onOpen: (withMusic: boolean, originX: number, originY: number) => void;
}

export function OpeningCurtain({ babyName, subtitle, dateLabel, onOpen }: OpeningCurtainProps) {
  const handleEnter = (e: React.MouseEvent<HTMLButtonElement>, withMusic: boolean) => {
    const rect = e.currentTarget.getBoundingClientRect();
    onOpen(withMusic, rect.left + rect.width / 2, rect.top + rect.height / 2);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-5 py-8 invitation-canvas overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`Abrir invitación del Baby Shower de ${babyName}`}
    >
      {/* Subtle architectural double arch inspired by the party backdrop */}
      <div className="relative w-full max-w-[440px]">
        <div
          aria-hidden="true"
          className="absolute -inset-3 sm:-inset-4 arch-frame border border-[#D9C4D6]/75 bg-white/40 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -inset-1.5 sm:-inset-2 arch-frame border border-[#C8A569]/45 pointer-events-none"
        />

        <div className="relative arch-frame bg-white/95 backdrop-blur-sm border border-[#E5D7E3] px-7 sm:px-10 pt-14 pb-11 text-center shadow-[0_24px_60px_-24px_rgba(93,63,91,0.22)]">
          {/* Fluttering crest butterflies */}
          <div className="flex items-center justify-center gap-2 mb-6 gentle-hover">
            <ButterflySvg color="lilac" size={44} flapSpeed="1.25s" idSuffix="open-l" className="-rotate-12 -mr-2 mt-3" />
            <ButterflySvg color="champagne" size={64} flapSpeed="1.45s" idSuffix="open-c" />
            <ButterflySvg color="blush" size={44} flapSpeed="1.3s" idSuffix="open-r" className="rotate-12 -ml-2 mt-3" />
          </div>

          <p className="text-xs tracking-[0.22em] text-[#7E5B7C] font-medium mb-3">
            Estás cordialmente invitado
          </p>

          <p className="font-display italic text-xl sm:text-2xl text-[#96723A] mb-1">
            Baby Shower de
          </p>

          <h1 className="font-display text-[clamp(3rem,10vw,4.5rem)] leading-[0.95] font-semibold text-[#5D3F5B] tracking-tight mb-4">
            {babyName}
          </h1>

          <div className="flex items-center justify-center gap-3 mb-5" aria-hidden="true">
            <span className="h-px w-12 bg-[#C8A569]/60" />
            <span className="w-1.5 h-1.5 rotate-45 bg-[#C8A569]" />
            <span className="h-px w-12 bg-[#C8A569]/60" />
          </div>

          <p className="font-display italic text-lg text-[#6B5869] mb-2">
            {subtitle}
          </p>

          <p className="text-xs text-[#7E5B7C] tracking-wide mb-9">
            {dateLabel}
          </p>

          <div className="flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={(e) => handleEnter(e, true)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-full bg-[#5D3F5B] text-white text-sm font-medium tracking-wide hover:bg-[#482F47] active:scale-[0.98] transition-all duration-200 shadow-[0_10px_25px_-10px_rgba(93,63,91,0.55)] cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A569]"
            >
              <Music className="w-4 h-4 shrink-0" />
              <span>Abrir invitación con música</span>
            </button>

            <button
              type="button"
              onClick={(e) => handleEnter(e, false)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs text-[#6B5869] hover:text-[#5D3F5B] underline underline-offset-4 decoration-[#D8C5D5] hover:decoration-[#5D3F5B] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7E5B7C]"
            >
              <VolumeX className="w-3.5 h-3.5 shrink-0" />
              <span>Entrar en silencio</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
