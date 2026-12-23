import heroAngelImg from './assets/images/hero_angel_mariposas_1797984089421.jpg';

export type ButterflyColor = 'lilac' | 'blush' | 'champagne' | 'mauve';

export interface InvitationSettings {
  babyName: string;
  subtitle: string;
  eventDateIso: string;
  dateLabel: string;
  timeLabel: string;
  venueName: string;
  address: string;
  dressCode: string;
  giftNote: string;
  hostSignature: string;
  rsvpDeadline: string;
  welcomeMessage: string;
  updatedAt?: Date | null;
}

export interface RsvpPayload {
  guestName: string;
  phone: string;
  attending: 'yes' | 'no';
  guestCount: number;
  companions: string;
  dietaryNote: string;
  message: string;
}

export interface RsvpRecord extends RsvpPayload {
  id: string;
  createdAt: Date | null;
}

export interface PublicWish {
  id: string;
  guestName: string;
  message: string;
  butterflyColor: ButterflyColor;
  visibility: 'public';
  createdAt: Date | null;
}

export const EVENT_PHOTOS = {
  angel: {
    src: heroAngelImg,
    title: 'Nuestro pequeño ángel Antonella',
    caption: 'Un jardín encantado de mariposas en tonos lila, rosa palo, marfil y dorado.',
  },
  cake: {
    src: '/assets/aistudio/WhatsApp_Image_2026-12-22_at_8.12.45_AM_a779f4ed.jpeg',
    title: 'Pastel de mariposas de Antonella',
    caption: 'Tonos lila, rosa palo y detalles dorados que inspiran nuestra celebración.',
  },
  backdrop: {
    src: '/assets/aistudio/WhatsApp_Image_2026-12-19_at_6.53.27_PM_44f2199e.jpeg',
    title: 'Paleta de decoración y arcos',
    caption: 'Arcos marfil con globos malva, lavanda, champán y toques de oro rosa.',
  },
} as const;

export const DEFAULT_INVITATION_SETTINGS: InvitationSettings = {
  babyName: 'Antonella',
  subtitle: 'Una dulce bienvenida entre mariposas',
  eventDateIso: '2027-01-16T16:00:00',
  dateLabel: 'Sábado 16 de enero de 2027',
  timeLabel: 'Hora por confirmar',
  venueName: 'Urbanización Castel del Monte',
  address: 'KR 87A # 32C - 25 T - Laureles - Medellín',
  dressCode: 'Libre',
  giftNote: 'Tu presencia es nuestro mejor regalo. Si deseas traer un detalle, te agradecemos pañales o ropita de 0 a 6 meses.',
  hostSignature: 'Con todo nuestro amor, mamá y papá',
  rsvpDeadline: '10 de enero de 2027',
  welcomeMessage:
    'Como una delicada mariposa que se prepara para volar, muy pronto llegará nuestra pequeña Antonella para llenar nuestros días de ternura. Nos encantará compartir contigo una tarde especial llena de risas, música y buenos deseos.',
};

export const BUTTERFLY_PALETTE_LABELS: Record<ButterflyColor, string> = {
  lilac: 'Lila',
  blush: 'Rosa palo',
  champagne: 'Champán',
  mauve: 'Malva',
};

export const PARTY_SWATCHES = [
  { name: 'Lila', hex: '#C7AED1', ring: '#B092BD' },
  { name: 'Rosa palo', hex: '#E5BAC6', ring: '#CE9AA9' },
  { name: 'Marfil', hex: '#F3EAE0', ring: '#DACBB9' },
  { name: 'Dorado', hex: '#C8A569', ring: '#AE884A' },
  { name: 'Malva', hex: '#8F6A8C', ring: '#755172' },
] as const;

export const HOST_ADMIN_EMAIL = 'jorgepinilla2012@gmail.com';
