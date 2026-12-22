export enum ReservationStatus {
  RESERVED = 'RESERVED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

export type RoomStatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

export interface MeetingRoomDto {
  id: string;
  name: string;
  description: string | null;
  capacity: number;
  location: string;
  color: string;
  allowsReservations: boolean;
  createdAt: string;
  updatedAt: string | null;
  active: boolean;
}

export interface MeetingRoomSelectorDto {
  id: string;
  name: string;
  location: string;
  color: string;
}

export interface AvailableTimeSlotDto {
  startDate: string;
  endDate: string;
}

export interface ReservationDto {
  id: string;
  meetingRoomId: string;
  meetingRoomName: string;
  meetingRoomColor: string;
  title: string;
  description: string | null;
  startDate: string;
  endDate: string;
  reservedByUserId: string;
  reservedByUsername: string;
  attendeesCount: number;
  createdAt: string;
  updatedAt: string | null;
  meetingRoomStatus: ReservationStatus;
}

export interface MeetingRoom extends Omit<MeetingRoomDto, 'createdAt' | 'updatedAt'> {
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

export interface AvailableSlot {
  start: Date;
  end: Date;
  key: string;
}

export interface Reservation extends Omit<ReservationDto, 'startDate' | 'endDate' | 'createdAt' | 'updatedAt'> {
  startDate: Date;
  endDate: Date;
  createdAt: Date;
  updatedAt: Date | null;
  meetingRoomStatus: ReservationStatus;
}

export interface CreateReservationRequest {
  meetingRoomId: string;
  title: string;
  description?: string | null;
  startDate: string;
  endDate: string;
  reservedByUserId: string;
  attendeesCount: number;
}

export interface UpdateReservationRequest {
  title: string;
  description?: string | null;
  startDate: string;
  endDate: string;
  attendeesCount: number;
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
