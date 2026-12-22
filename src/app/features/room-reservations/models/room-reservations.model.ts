export enum ReservationStatus {
  RESERVED = 'RESERVED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

export enum ReservationStatusFilter {
  ALL = 'ALL',
  RESERVED = 'RESERVED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

export type RoomStatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

export interface MeetingRoom {
  id: string;
  name: string;
  description: string | null;
  location: string;
  capacity: number;
  isActive: boolean;
  allowsReservations: boolean;
  color: string;
  createdAt: Date;
  updatedAt: Date | null;
}

export interface MeetingRoomRequest {
  name: string;
  description?: string | null;
  location: string;
  capacity: number;
  active: boolean;
  allowsReservations: boolean;
  color: string;
}

export interface Reservation {
  id: string;
  meetingRoomId: string;
  title: string;
  description: string | null;
  startDate: Date;
  endDate: Date;
  reservedByUserId: string;
  attendeesCount: number;
  status: ReservationStatus;
  color: string;
  createdAt: Date;
  updatedAt: Date | null;
}

export interface ReservationAssistant {
  id: string;
  idMeetingRoom: string;
  idEmployee: string;
}

export interface CreateReservationRequest {
  meetingRoomId: string;
  title: string;
  description?: string | null;
  startDate: string;
  endDate: string;
  reservedByUserId: string;
  attendeesCount: number;
  status: ReservationStatus;
}

export interface RoomColor {
  primary: string;
  soft: string;
  text: string;
  border: string;
}

export interface ReservationEventMeta {
  reservation: Reservation;
  room: MeetingRoom | null;
  roomName: string;
  color: RoomColor;
  time: string;
}

export type ReservationEvent = {
  id: string;
  title: string;
  start: Date;
  end: Date;
  color: {
    primary: string;
    secondary: string;
    secondaryText: string;
  };
  cssClass: string;
  meta: ReservationEventMeta;
};

export interface AvailableSlot {
  start: Date;
  end: Date;
  key: string;
}

export const MEETING_ROOM_STATUS = [
  { value: ReservationStatus.RESERVED, label: 'Reservado' },
  { value: ReservationStatus.COMPLETED, label: 'Completado' },
  { value: ReservationStatus.IN_PROGRESS, label: 'En uso' },
  { value: ReservationStatus.CANCELLED, label: 'Cancelado' }
];