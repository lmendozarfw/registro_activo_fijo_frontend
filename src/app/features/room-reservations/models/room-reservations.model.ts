export enum ReservationStatus {
  RESERVED = 'RESERVED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

export type RoomStatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';
export type ResourceKind = 'room' | 'kiosk';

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

export interface ReservationAssistantDto {
  idReservation: string;
  idEmployee: string;
  isRequired: boolean;
  employeeFullName?: string;
}

export interface ReservationDto {
  id: string;
  meetingRoomId: string | null;
  meetingRoomName: string | null;
  meetingRoomColor?: string | null;
  multimediaKioskId?: string | null;
  multimediaKioskName?: string | null;
  multimediaKioskColor?: string | null;
  title: string;
  location: string;
  description: string | null;
  startDate: string;
  endDate: string;
  reservedByUserId: string;
  reservedByUsername: string;
  attendeesCount: number;
  createdAt: string;
  updatedAt: string | null;
  status: ReservationStatus;
  assistants?: ReservationAssistantDto[] | null;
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

export interface ReservationAssistant {
  idReservation: string;
  idEmployee: string;
  isRequired: boolean;
  employeeFullName?: string;
}

export interface Reservation extends Omit<ReservationDto, 'startDate' | 'endDate' | 'createdAt' | 'updatedAt' | 'assistants' | 'meetingRoomColor' | 'multimediaKioskId' | 'multimediaKioskName' | 'multimediaKioskColor'> {
  meetingRoomColor: string | null;
  multimediaKioskId: string | null;
  multimediaKioskName: string | null;
  multimediaKioskColor: string | null;
  startDate: Date;
  endDate: Date;
  createdAt: Date;
  updatedAt: Date | null;
  status: ReservationStatus;
  assistants: ReservationAssistant[];
}

export interface ReservationAssistantRequest {
  idEmployee: string;
  isRequired: boolean;
}

export interface CreateReservationRequest {
  meetingRoomId: string;
  title: string;
  location: string;
  description?: string | null;
  startDate: string;
  endDate: string;
  reservedByUserId: string;
  attendeesCount: number;
  assistants?: ReservationAssistantRequest[];
}

export interface UpdateReservationRequest {
  title: string;
  location: string;
  description?: string | null;
  startDate: string;
  endDate: string;
  attendeesCount: number;
  assistants?: ReservationAssistantRequest[];
}

export interface MultimediaKioskDto {
  id: string;
  name: string;
  description: string | null;
  color: string;
  allowsReservations: boolean;
  createdAt: string;
  updatedAt: string | null;
  active: boolean;
}

export interface MultimediaKiosk extends Omit<MultimediaKioskDto, 'createdAt' | 'updatedAt'> {
  createdAt: Date;
  updatedAt: Date | null;
}

export interface MultimediaKioskRequest {
  name: string;
  description?: string | null;
  active: boolean;
  allowsReservations: boolean;
  color: string;
}

export interface MultimediaKioskSelectorDto {
  id: string;
  name: string;
  color: string;
}

export interface CreateKioskReservationRequest {
  multimediaKioskId: string;
  title: string;
  location: string;
  description?: string | null;
  startDate: string;
  endDate: string;
  reservedByUserId: string;
  attendeesCount: number;
  assistants?: ReservationAssistantRequest[];
}

export interface UpdateKioskReservationRequest {
  title: string;
  location: string;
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
  resource: MeetingRoom | MultimediaKiosk | null;
  roomName: string;
  resourceKind: ResourceKind;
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
