import { useCallback, useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { CalendarPlus, Check, Copy, MapPin, X } from 'lucide-react';
import {
  DEFAULT_INVITATION_SETTINGS,
  EVENT_PHOTOS,
  InvitationSettings,
  PublicWish,
} from './types';
import {
  auth,
  downloadCalendarIcs,
  loadInvitationSettings,
  loadPublicWishes,
} from './lib/firebase';
import { audioEngine, MelodyTheme } from './lib/audioEngine';
import { ButterflySvg } from './components/ButterflySvg';
import { BurstEvent, ButterflyField } from './components/ButterflyField';
import { OpeningCurtain } from './components/OpeningCurtain';
import { AudioDock } from './components/AudioDock';
import { CountdownTimer } from './components/CountdownTimer';
import { RsvpSection } from './components/RsvpSection';
import { WishesSection } from './components/WishesSection';
import { HostPanel } from './components/HostPanel';
import { ErrorBoundary } from './components/ErrorBoundary';

interface LightboxPhoto {
  src: string;
  title: string;
  caption: string;
}

function InvitationApp() {
  const [opened, setOpened] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [sfxMuted, setSfxMuted] = useState(false);
  const [theme, setTheme] = useState<MelodyTheme>('musicbox');
  const [burstEvent, setBurstEvent] = useState<BurstEvent | null>(null);

  const [settings, setSettings] = useState<InvitationSettings>(DEFAULT_INVITATION_SETTINGS);
  const [wishes, setWishes] = useState<PublicWish[]>([]);
  const [loadingWishes, setLoadingWishes] = useState(true);
  const [user, setUser] = useState<User | null>(null);

  const [copiedAddress, setCopiedAddress] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<LightboxPhoto | null>(null);
  const [hostPanelOpen, setHostPanelOpen] = useState(false);

  // Sync Firebase auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return unsubscribe;
  }, []);

  // Load public invitation settings and public guestbook wishes once
  useEffect(() => {
    let active = true;
    loadInvitationSettings().then((loaded) => {
      if (active) setSettings(loaded);
    });
    loadPublicWishes()
      .then((list) => {
        if (active) setWishes(list);
      })
      .catch((err) => {
        console.error(err);
      })
      .finally(() => {
        if (active) setLoadingWishes(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Sync UI state with real mobile/desktop audio playback and cleanup on unmount
  useEffect(() => {
    const unsubscribe = audioEngine.onPlayingChange(setIsPlaying);
    return () => {
      unsubscribe();
      audioEngine.stopMusic();
    };
  }, []);

  // Escape closes lightbox
  useEffect(() => {
    if (!lightboxPhoto) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxPhoto(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxPhoto]);

  const triggerBurst = useCallback((x: number, y: number, count = 12) => {
    setBurstEvent({ id: Date.now() + Math.random(), x, y, count });
  }, []);

  const handleOpenInvitation = (withMusic: boolean, originX: number, originY: number) => {
    setOpened(true);
    if (withMusic) {
      const started = audioEngine.startMusic();
      setIsPlaying(started);
      audioEngine.playOpeningFanfare();
    }
    triggerBurst(originX, originY, 16);
  };

  const handleToggleMusic = () => {
    if (isPlaying) {
      audioEngine.stopMusic();
      setIsPlaying(false);
    } else {
      const started = audioEngine.startMusic();
      setIsPlaying(started);
      audioEngine.playSoftTap();
    }
  };

  const handleToggleSfx = () => {
    const nextMuted = !sfxMuted;
    setSfxMuted(nextMuted);
    audioEngine.setSfxMuted(nextMuted);
    if (!nextMuted) {
      audioEngine.playButterflyChime(1);
    }
  };

  const handleChangeTheme = (nextTheme: MelodyTheme) => {
    setTheme(nextTheme);
    audioEngine.setTheme(nextTheme);
    if (!isPlaying) {
      const started = audioEngine.startMusic();
      setIsPlaying(started);
    }
  };

  const handleReleaseButterflies = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    audioEngine.playButterflyBurst();
    triggerBurst(rect.left + rect.width / 2, rect.top, 14);
  };

  const handleCopyAddress = async () => {
    const full = `${settings.venueName}, ${settings.address}`;
    try {
      await navigator.clipboard.writeText(full);
    } catch {
      // Fallback ignored if clipboard unavailable
    }
    setCopiedAddress(true);
    audioEngine.playButterflyChime(3);
    window.setTimeout(() => setCopiedAddress(false), 2400);
  };

  const handleWishCreated = useCallback((wish: PublicWish) => {
    setWishes((prev) => [wish, ...prev.filter((w) => w.id !== wish.id)]);
  }, []);

  const handleWishDeleted = useCallback((id: string) => {
    setWishes((prev) => prev.filter((w) => w.id !== id));
  }, []);

  const scrollToSection = (id: string) => {
    audioEngine.playSoftTap();
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen invitation-canvas text-[#3E303D] relative overflow-x-clip">
      {/* Interactive ambient & burst butterflies */}
      <ButterflyField burstEvent={burstEvent} />

      {/* Opening envelope arch curtain (unlocks audio on click) */}
      {!opened && (
        <OpeningCurtain
          babyName={settings.babyName}
          subtitle={settings.subtitle}
          dateLabel={settings.dateLabel}
          onOpen={handleOpenInvitation}
        />
      )}

      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-[#FBF8F6]/88 backdrop-blur-md border-b border-[#EAE0E8]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single display wordmark */}
          <a
            href="#inicio"
            onClick={() => audioEngine.playSoftTap()}
            className="font-display text-2xl sm:text-[26px] font-semibold text-[#5D3F5B] tracking-tight whitespace-nowrap shrink-0"
          >
            {settings.babyName}
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-7 text-sm text-[#6B5869]"
          >
            <button
              type="button"
              onClick={() => scrollToSection('detalles')}
              className="hover:text-[#5D3F5B] hover:underline underline-offset-4 decoration-[#C8A569] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Detalles
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('deseos')}
              className="hover:text-[#5D3F5B] hover:underline underline-offset-4 decoration-[#C8A569] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Deseos
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.playSoftTap();
                setHostPanelOpen(true);
              }}
              className="hover:text-[#5D3F5B] hover:underline underline-offset-4 decoration-[#C8A569] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Anfitrión
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={() => scrollToSection('confirmar')}
            className="px-4 sm:px-5 py-2 rounded-full bg-[#5D3F5B] text-white text-xs sm:text-sm font-medium hover:bg-[#482F47] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A569]"
          >
            Confirmar
          </button>
        </div>
      </header>

      <main id="inicio" className="relative z-10">
        {/* Hero Section: balanced 2-column arched composition */}
        <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-12 sm:pt-16 pb-14">
          <div className="grid lg:grid-cols-[1.08fr_0.92fr] gap-10 lg:gap-14 items-center">
            {/* Editorial Copy Column */}
            <div className="text-center lg:text-left order-2 lg:order-1">
              <p className="text-xs tracking-[0.2em] text-[#7E5B7C] font-medium mb-4">
                Te invitamos a celebrar
              </p>

              <p className="font-display italic text-2xl sm:text-3xl text-[#96723A] mb-1">
                Baby Shower de
              </p>

              <h1 className="font-display text-[clamp(3.1rem,6.5vw,5.25rem)] leading-[0.95] font-semibold text-[#5D3F5B] tracking-tight text-balance mb-5">
                {settings.babyName}
              </h1>

              <div className="flex items-center justify-center lg:justify-start gap-3 mb-6" aria-hidden="true">
                <span className="h-px w-14 bg-[#C8A569]/65" />
                <span className="w-1.5 h-1.5 rotate-45 bg-[#C8A569]" />
                <span className="h-px w-14 bg-[#C8A569]/65" />
              </div>

              <p className="font-display italic text-xl sm:text-2xl text-[#6B5869] mb-4">
                {settings.subtitle}
              </p>

              <p className="text-[15px] leading-[1.7] text-[#4B3D47] max-w-xl mx-auto lg:mx-0 mb-8">
                {settings.welcomeMessage}
              </p>

              <p className="text-xs sm:text-sm text-[#7E5B7C] mb-8">
                <span>{settings.dateLabel}</span>
                <span aria-hidden="true" className="mx-2 text-[#C8A569]">·</span>
                <span>{settings.timeLabel}</span>
                <span aria-hidden="true" className="mx-2 text-[#C8A569]">·</span>
                <span>{settings.venueName}</span>
              </p>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3">
                <button
                  type="button"
                  onClick={() => scrollToSection('confirmar')}
                  className="px-7 py-3 rounded-full bg-[#5D3F5B] text-white text-sm font-medium tracking-wide hover:bg-[#482F47] active:scale-[0.98] transition-all duration-200 shadow-[0_12px_26px_-12px_rgba(93,63,91,0.55)] cursor-pointer whitespace-nowrap"
                >
                  Confirmar asistencia
                </button>

                <button
                  type="button"
                  onClick={handleReleaseButterflies}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-[#D4BFD2] bg-white/80 text-sm font-medium text-[#5D3F5B] hover:bg-white hover:border-[#B997C4] active:scale-[0.98] transition-all duration-200 cursor-pointer whitespace-nowrap"
                >
                  <ButterflySvg color="lilac" size={20} flapSpeed="1.2s" idSuffix="btn-release" className="shrink-0" />
                  <span>Liberar mariposas</span>
                </button>
              </div>
            </div>

            {/* Arched Focal Photo Column */}
            <div className="order-1 lg:order-2 flex justify-center">
              <div className="relative w-full max-w-[380px] sm:max-w-[420px]">
                {/* Secondary architectural arch matching the user's backdrop photo */}
                <div
                  aria-hidden="true"
                  className="hidden sm:block absolute -inset-3.5 arch-frame border border-[#D8C5D6]/80 bg-white/35 pointer-events-none"
                />
                <div
                  aria-hidden="true"
                  className="absolute -inset-2 arch-frame border border-[#C8A569]/45 pointer-events-none"
                />

                {/* Radiant pulsing halo aura behind the arch */}
                <div
                  aria-hidden="true"
                  className="angel-halo-pulse pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 w-[78%] h-[42%] rounded-full bg-[radial-gradient(circle,rgba(255,246,220,0.72)_0%,rgba(218,187,228,0.28)_45%,transparent_72%)] blur-md"
                />

                {/* Clickable animated angel garden arch image */}
                <button
                  type="button"
                  onClick={(e) => {
                    audioEngine.playButterflyChime(0);
                    triggerBurst(e.clientX, e.clientY, 10);
                    setLightboxPhoto(EVENT_PHOTOS.angel);
                  }}
                  className="group relative block w-full aspect-[3/4] arch-frame overflow-hidden bg-gradient-to-b from-[#EFE6F3] to-[#F5E7EC] border border-[#E2D3DF] shadow-[0_26px_54px_-26px_rgba(93,63,91,0.32)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8A569]"
                  aria-label="Ver ilustración animada del ángel en el jardín de mariposas en tamaño completo"
                >
                  <img
                    src={EVENT_PHOTOS.angel.src}
                    alt={EVENT_PHOTOS.angel.title}
                    referrerPolicy="no-referrer"
                    className="angel-living-motion w-full h-full object-cover object-top"
                  />

                  {/* Soft luminous sunlight sheen gliding across the garden */}
                  <span
                    aria-hidden="true"
                    className="garden-sheen pointer-events-none absolute inset-y-0 -left-1/3 w-2/5 bg-gradient-to-r from-transparent via-white/45 to-transparent"
                  />

                  {/* Drifting golden garden light motes */}
                  {[
                    { left: '16%', bottom: '18%', size: 5, dx: '14px', dur: '5.4s', delay: '0s', bg: '#FFF3D2' },
                    { left: '28%', bottom: '28%', size: 4, dx: '-10px', dur: '4.8s', delay: '1.2s', bg: '#FFFFFF' },
                    { left: '44%', bottom: '14%', size: 5, dx: '12px', dur: '6.1s', delay: '2.4s', bg: '#F7DFAC' },
                    { left: '66%', bottom: '22%', size: 4, dx: '-14px', dur: '5.2s', delay: '0.7s', bg: '#FFFFFF' },
                    { left: '78%', bottom: '32%', size: 5, dx: '8px', dur: '5.8s', delay: '1.9s', bg: '#F2D2DE' },
                    { left: '54%', bottom: '56%', size: 3.5, dx: '-12px', dur: '4.6s', delay: '3.0s', bg: '#FFF4D8' },
                    { left: '22%', bottom: '62%', size: 4, dx: '16px', dur: '5.5s', delay: '2.1s', bg: '#E3C9F0' },
                    { left: '74%', bottom: '64%', size: 3.5, dx: '-8px', dur: '4.9s', delay: '0.4s', bg: '#FFF3D2' },
                  ].map((mote, idx) => (
                    <span
                      key={idx}
                      aria-hidden="true"
                      className="garden-mote pointer-events-none absolute rounded-full shadow-[0_0_8px_rgba(255,244,210,0.9)]"
                      style={
                        {
                          left: mote.left,
                          bottom: mote.bottom,
                          width: `${mote.size}px`,
                          height: `${mote.size}px`,
                          backgroundColor: mote.bg,
                          '--mote-dx': mote.dx,
                          '--mote-dur': mote.dur,
                          '--mote-delay': mote.delay,
                        } as CSSProperties
                      }
                    />
                  ))}

                  {/* 6 animated SVG butterflies flying continuously in smooth orbits around the angel */}
                  {[
                    { orbit: 'angel-orbit-1', color: 'lilac' as const, size: 30, flap: '0.42s', dur: '11.5s', delay: '0s', top: '44%', left: '50%' },
                    { orbit: 'angel-orbit-2', color: 'blush' as const, size: 26, flap: '0.38s', dur: '13.2s', delay: '-3.4s', top: '44%', left: '50%' },
                    { orbit: 'angel-orbit-3', color: 'champagne' as const, size: 24, flap: '0.46s', dur: '10.4s', delay: '-1.8s', top: '46%', left: '50%' },
                    { orbit: 'angel-orbit-4', color: 'mauve' as const, size: 28, flap: '0.44s', dur: '14.8s', delay: '-5.2s', top: '42%', left: '50%' },
                    { orbit: 'angel-orbit-1', color: 'champagne' as const, size: 21, flap: '0.36s', dur: '11.5s', delay: '-5.8s', top: '45%', left: '50%' },
                    { orbit: 'angel-orbit-2', color: 'lilac' as const, size: 22, flap: '0.40s', dur: '13.2s', delay: '-8.6s', top: '43%', left: '50%' },
                  ].map((bf, idx) => (
                    <span
                      key={idx}
                      aria-hidden="true"
                      className={`pointer-events-none absolute -ml-4 -mt-3 ${bf.orbit}`}
                      style={
                        {
                          top: bf.top,
                          left: bf.left,
                          '--orbit-dur': bf.dur,
                          '--orbit-delay': bf.delay,
                        } as CSSProperties
                      }
                    >
                      <ButterflySvg
                        color={bf.color}
                        size={bf.size}
                        flapSpeed={bf.flap}
                        idSuffix={`angel-orb-${idx}`}
                      />
                    </span>
                  ))}

                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#3F2A3E]/55 via-[#3F2A3E]/15 to-transparent" />
                  <span className="pointer-events-none absolute bottom-4 inset-x-4 text-center text-xs text-white/95 tracking-wide">
                    Toca la imagen o las mariposas para interactuar
                  </span>
                </button>

                {/* Perched interactive butterflies on the arch rim */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    audioEngine.playButterflyChime(2);
                    triggerBurst(e.clientX, e.clientY, 6);
                  }}
                  aria-label="Tocar mariposa lila"
                  className="absolute -top-4 left-6 sm:left-10 gentle-hover cursor-pointer transition-transform duration-200 hover:scale-125 focus-visible:outline-2 focus-visible:outline-[#7E5B7C] rounded-full p-1"
                >
                  <ButterflySvg color="lilac" size={50} flapSpeed="1.2s" idSuffix="hero-top-l" className="-rotate-12" />
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    audioEngine.playButterflyChime(4);
                    triggerBurst(e.clientX, e.clientY, 6);
                  }}
                  aria-label="Tocar mariposa champán"
                  className="absolute top-12 -right-3 sm:-right-5 cursor-pointer transition-transform duration-200 hover:scale-125 focus-visible:outline-2 focus-visible:outline-[#C8A569] rounded-full p-1"
                >
                  <ButterflySvg color="champagne" size={44} flapSpeed="1.4s" idSuffix="hero-r" className="rotate-18" />
                </button>
              </div>
            </div>
          </div>

          {/* Full-width Countdown Row */}
          <div className="mt-16 pt-2">
            <p className="text-center text-xs tracking-[0.18em] text-[#7E5B7C] mb-4">
              Faltan para la celebración
            </p>
            <CountdownTimer eventDateIso={settings.eventDateIso} />
          </div>
        </section>

        {/* Details Section: clean unboxed editorial rhythm */}
        <section id="detalles" className="py-20 sm:py-24 px-5 sm:px-8 border-t border-[#ECE0EA] scroll-mt-20">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-14">
              <p className="text-xs tracking-[0.18em] text-[#7E5B7C] mb-2">
                Cuándo y dónde
              </p>
              <h2 className="font-display text-[clamp(2rem,4vw,2.75rem)] font-semibold text-[#5D3F5B] leading-tight">
                Detalles de la celebración
              </h2>
            </div>

            <div className="grid md:grid-cols-3 gap-x-10 gap-y-10">
              {/* Date & Time */}
              <div className="border-t border-[#DFD0DD] pt-6">
                <h3 className="font-display text-2xl font-semibold text-[#5D3F5B] mb-2">
                  Fecha y horario
                </h3>
                <p className="text-base text-[#3E303D] font-medium">
                  {settings.dateLabel}
                </p>
                <p className="text-sm text-[#6B5869] mt-1 mb-5">
                  {settings.timeLabel}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playSoftTap();
                    downloadCalendarIcs(settings);
                  }}
                  className="inline-flex items-center gap-2 text-xs font-medium text-[#5D3F5B] hover:text-[#96723A] underline underline-offset-4 decoration-[#C8A569] transition-colors cursor-pointer"
                >
                  <CalendarPlus className="w-3.5 h-3.5 shrink-0" />
                  <span>Guardar fecha en mi calendario</span>
                </button>
              </div>

              {/* Location */}
              <div className="border-t border-[#DFD0DD] pt-6">
                <h3 className="font-display text-2xl font-semibold text-[#5D3F5B] mb-2">
                  Lugar del encuentro
                </h3>
                <p className="text-base text-[#3E303D] font-medium flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#A98245] shrink-0" />
                  <span>{settings.venueName}</span>
                </p>
                <p className="text-sm text-[#6B5869] mt-1 mb-5">
                  {settings.address}
                </p>
                <button
                  type="button"
                  onClick={handleCopyAddress}
                  className="inline-flex items-center gap-2 text-xs font-medium text-[#5D3F5B] hover:text-[#96723A] underline underline-offset-4 decoration-[#C8A569] transition-colors cursor-pointer"
                >
                  {copiedAddress ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#3F6B4E] shrink-0" />
                      <span>Dirección copiada</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 shrink-0" />
                      <span>Copiar dirección</span>
                    </>
                  )}
                </button>
              </div>

              {/* Gifts note */}
              <div className="border-t border-[#DFD0DD] pt-6">
                <h3 className="font-display text-2xl font-semibold text-[#5D3F5B] mb-2">
                  Mesa de regalos
                </h3>
                <p className="text-sm text-[#4B3D47] leading-relaxed">
                  {settings.giftNote}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* RSVP Form Section (Persistent Firestore) */}
        <RsvpSection
          settings={settings}
          onCelebrate={triggerBurst}
          onWishCreated={handleWishCreated}
        />

        {/* Public Wishes Guestbook Section */}
        <WishesSection
          babyName={settings.babyName}
          wishes={wishes}
          loading={loadingWishes}
          onWishCreated={handleWishCreated}
          onCelebrate={triggerBurst}
        />
      </main>

      {/* Quiet Footer */}
      <footer className="relative z-10 border-t border-[#E8DBE6] bg-white/60 py-14 px-5 sm:px-8 text-center">
        <div className="max-w-3xl mx-auto">
          <div className="flex justify-center mb-4">
            <ButterflySvg color="lilac" size={40} flapSpeed="1.7s" idSuffix="footer-bf" />
          </div>
          <p className="font-display italic text-2xl text-[#5D3F5B] mb-2">
            {settings.hostSignature}
          </p>
          <p className="text-xs text-[#7E6C7C] mb-6">
            Baby Shower de {settings.babyName} · {settings.dateLabel}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-[#6B5869]">
            <button type="button" onClick={() => scrollToSection('detalles')} className="hover:text-[#5D3F5B] cursor-pointer">
              Detalles
            </button>
            <button type="button" onClick={() => scrollToSection('confirmar')} className="hover:text-[#5D3F5B] cursor-pointer">
              Confirmar
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.playSoftTap();
                setHostPanelOpen(true);
              }}
              className="hover:text-[#5D3F5B] cursor-pointer"
            >
              Panel de anfitrión
            </button>
          </div>
        </div>
      </footer>

      {/* Compact Floating Audio Dock (bottom-right) */}
      {opened && (
        <AudioDock
          isPlaying={isPlaying}
          sfxMuted={sfxMuted}
          theme={theme}
          onToggleMusic={handleToggleMusic}
          onToggleSfx={handleToggleSfx}
          onChangeTheme={handleChangeTheme}
        />
      )}

      {/* Photo Lightbox Modal */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2C1E2B]/80 backdrop-blur-xs p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={lightboxPhoto.title}
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="relative max-w-lg w-full bg-[#FBF8F6] rounded-3xl overflow-hidden border border-[#E3D5E0] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxPhoto(null)}
              aria-label="Cerrar imagen"
              className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-white/90 text-[#5D3F5B] flex items-center justify-center hover:bg-white shadow-sm cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={lightboxPhoto.src}
              alt={lightboxPhoto.title}
              referrerPolicy="no-referrer"
              className="w-full max-h-[72vh] object-contain bg-[#F4EEF3]"
            />
            <div className="p-5 text-center">
              <p className="font-display text-2xl font-semibold text-[#5D3F5B]">
                {lightboxPhoto.title}
              </p>
              {lightboxPhoto.caption && (
                <p className="text-xs text-[#6B5869] mt-1">
                  {lightboxPhoto.caption}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Host Admin Modal */}
      <HostPanel
        open={hostPanelOpen}
        user={user}
        settings={settings}
        wishes={wishes}
        onClose={() => setHostPanelOpen(false)}
        onSettingsUpdated={(next) => setSettings(next)}
        onWishDeleted={handleWishDeleted}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <InvitationApp />
    </ErrorBoundary>
  );
}
