import { useEffect, useState } from 'react';

interface CountdownTimerProps {
  eventDateIso: string;
}

interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

function computeRemaining(iso: string): TimeRemaining {
  const target = new Date(iso).getTime();
  if (Number.isNaN(target)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: false };
  }
  const diff = target - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, isPast: false };
}

export function CountdownTimer({ eventDateIso }: CountdownTimerProps) {
  const [remaining, setRemaining] = useState<TimeRemaining>(() => computeRemaining(eventDateIso));

  useEffect(() => {
    setRemaining(computeRemaining(eventDateIso));
    const timer = window.setInterval(() => {
      setRemaining(computeRemaining(eventDateIso));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [eventDateIso]);

  if (remaining.isPast) {
    return (
      <p className="font-display italic text-xl text-[#7E5B7C]">
        ¡El gran día llegó! Gracias por acompañarnos.
      </p>
    );
  }

  const units = [
    { value: remaining.days, label: remaining.days === 1 ? 'Día' : 'Días' },
    { value: remaining.hours, label: remaining.hours === 1 ? 'Hora' : 'Horas' },
    { value: remaining.minutes, label: remaining.minutes === 1 ? 'Minuto' : 'Minutos' },
    { value: remaining.seconds, label: remaining.seconds === 1 ? 'Segundo' : 'Segundos' },
  ];

  return (
    <div
      className="grid grid-cols-4 max-w-md mx-auto border-y border-[#E3D5E0] py-5"
      aria-label="Cuenta regresiva para el Baby Shower"
    >
      {units.map((unit, idx) => (
        <div
          key={unit.label}
          className={`flex flex-col items-center justify-center px-2 ${
            idx > 0 ? 'border-l border-[#E3D5E0]/80' : ''
          }`}
        >
          <span className="font-display text-3xl sm:text-4xl font-semibold text-[#5D3F5B] leading-none tabular-nums">
            {String(unit.value).padStart(2, '0')}
          </span>
          <span className="mt-2 text-[11px] sm:text-xs text-[#6B5869] tracking-wide">
            {unit.label}
          </span>
        </div>
      ))}
    </div>
  );
}
