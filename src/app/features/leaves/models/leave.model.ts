export type LeaveKind = 'EarlyDeparture' | 'HourlyExit' | 'LateArrival' | 'Vacation' | 'Errand';
export type LeaveStatus =
  | 'PendingSupervisor'
  | 'PendingManager'
  | 'PendingDirector'
  | 'PendingHumanResources'
  | 'Approved'
  | 'Denied';
export type LeaveOrigin = 'Personal' | 'Group' | 'Operator' | 'HumanResources';
export type LeaveDecisionStep = 'Supervisor' | 'Manager' | 'Director' | 'HumanResources';
export type LeaveDecisionResult = 'Approved' | 'Denied';

export interface LeaveReason {
  id: string;
  name: string;
  kind: LeaveKind;
  active: boolean;
}

export interface LeaveEmployeeOption {
  id: string;
  fullName: string;
  employeeNumber: string;
}

export interface CreatePersonalLeaveRequest {
  reasonId: string;
  justification: string;
  permissionDate: string;
  departureTime: string | null;
  returnTime: string | null;
}

export interface LeaveListItem {
  id: string;
  folio: string;
  permissionDate: string;
  reasonName: string;
  kind: LeaveKind;
  status: LeaveStatus;
  origin: LeaveOrigin;
  isGroup: boolean;
  employeeName: string;
  departmentName: string;
  createdAt: string;
}

export interface LeaveMovement {
  id: string;
  employeeId: string;
  employeeName: string;
  type: 'Exit' | 'Entry' | 'Tardiness';
  occurredAt: string;
  notes?: string | null;
}

export interface LeaveGateItem {
  id: string;
  folio: string;
  reasonName: string;
  kind: LeaveKind;
  employeeName: string;
  departmentName: string;
  departureTime?: string | null;
  returnTime?: string | null;
  members: LeaveMember[];
  movements: LeaveMovement[];
}

export interface LeaveMember {
  employeeId: string;
  employeeName: string;
  employeeNumber: string;
  included: boolean;
}

export interface LeaveDecision {
  step: LeaveDecisionStep;
  result: LeaveDecisionResult;
  comment?: string | null;
  decidedByName: string;
  decidedAt: string;
}

export interface LeaveDetail {
  id: string;
  folio: string;
  origin: LeaveOrigin;
  reasonName: string;
  kind: LeaveKind;
  justification: string;
  permissionDate: string;
  departureTime?: string | null;
  returnTime?: string | null;
  employeeName: string;
  employeeNumber: string;
  departmentName: string;
  status: LeaveStatus;
  isGroup: boolean;
  isEmergency: boolean;
  denialComment?: string | null;
  assignedApproverName?: string | null;
  createdAt: string;
  approvedAt?: string | null;
  deniedAt?: string | null;
  members: LeaveMember[];
  decisions: LeaveDecision[];
}
