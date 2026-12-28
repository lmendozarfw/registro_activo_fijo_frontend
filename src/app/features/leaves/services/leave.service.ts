import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { unwrapId } from '../../../core/utils/id.utils';
import {
  CreatePersonalLeaveRequest,
  LeaveDetail,
  LeaveEmployeeOption,
  LeaveGateItem,
  LeaveKind,
  LeaveListItem,
  LeaveReason,
  LeaveStatus,
} from '../models/leave.model';

@Injectable({ providedIn: 'root' })
export class LeaveService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = 'LeaveRequests';

  getReasons(): Observable<LeaveReason[]> {
    return this.http.get<LeaveReason[]>(`${environment.apiUrl}/${this.endpoint}/reasons`);
  }

  getMine(): Observable<LeaveListItem[]> {
    return this.http.get<LeaveListItem[]>(`${environment.apiUrl}/${this.endpoint}/mine`);
  }

  getDetail(id: string): Observable<LeaveDetail> {
    return this.http.get<LeaveDetail>(`${environment.apiUrl}/${this.endpoint}/${encodeURIComponent(id)}`);
  }

  create(data: CreatePersonalLeaveRequest): Observable<string> {
    return this.http
      .post(`${environment.apiUrl}/${this.endpoint}`, data, { responseType: 'text' })
      .pipe(map(unwrapId));
  }

  getInbox(scope: 'approve' | 'follow' | 'emergency'): Observable<LeaveListItem[]> {
    return this.http.get<LeaveListItem[]>(`${environment.apiUrl}/${this.endpoint}/inbox`, {
      params: new HttpParams().set('scope', scope),
    });
  }

  getHistory(query: { status?: LeaveStatus | ''; isGroup?: string; from?: string; to?: string }): Observable<LeaveListItem[]> {
    let params = new HttpParams();
    if (query.status) params = params.set('status', query.status);
    if (query.isGroup === 'true' || query.isGroup === 'false') params = params.set('isGroup', query.isGroup);
    if (query.from) params = params.set('from', query.from);
    if (query.to) params = params.set('to', query.to);
    return this.http.get<LeaveListItem[]>(`${environment.apiUrl}/${this.endpoint}/history`, { params });
  }

  getTeam(operatorsOnly: boolean): Observable<LeaveEmployeeOption[]> {
    return this.http.get<LeaveEmployeeOption[]>(`${environment.apiUrl}/${this.endpoint}/team`, {
      params: new HttpParams().set('operatorsOnly', operatorsOnly),
    });
  }

  getEmployees(): Observable<LeaveEmployeeOption[]> {
    return this.http.get<LeaveEmployeeOption[]>(`${environment.apiUrl}/${this.endpoint}/employees`);
  }

  getGate(date: string): Observable<LeaveGateItem[]> {
    return this.http.get<LeaveGateItem[]>(`${environment.apiUrl}/${this.endpoint}/gate`, {
      params: new HttpParams().set('date', date),
    });
  }

  getCatalog(): Observable<LeaveReason[]> {
    return this.http.get<LeaveReason[]>(`${environment.apiUrl}/${this.endpoint}/reasons/catalog`);
  }

  saveReason(data: { id?: string | null; name: string; kind: LeaveKind; active: boolean }): Observable<string> {
    return this.http
      .post(`${environment.apiUrl}/${this.endpoint}/reasons`, data, { responseType: 'text' })
      .pipe(map(unwrapId));
  }

  createGroup(data: CreatePersonalLeaveRequest & { employeeIds: string[]; requiresDirectorApproval: boolean }): Observable<string> {
    return this.http
      .post(`${environment.apiUrl}/${this.endpoint}/group`, data, { responseType: 'text' })
      .pipe(map(unwrapId));
  }

  createOperator(data: {
    operatorEmployeeId: string;
    reasonId: string;
    justification: string;
    departureTime: string | null;
    returnTime: string | null;
  }): Observable<string> {
    return this.http
      .post(`${environment.apiUrl}/${this.endpoint}/operator`, data, { responseType: 'text' })
      .pipe(map(unwrapId));
  }

  createHr(data: CreatePersonalLeaveRequest & { employeeId: string; emergency: boolean }): Observable<string> {
    return this.http
      .post(`${environment.apiUrl}/${this.endpoint}/human-resources`, data, { responseType: 'text' })
      .pipe(map(unwrapId));
  }

  decide(
    id: string,
    body: { approve: boolean; comment: string | null; keptEmployeeIds: string[] | null },
    emergency = false,
  ): Observable<void> {
    const params = emergency ? new HttpParams().set('emergency', 'true') : undefined;
    return this.http.post<void>(`${environment.apiUrl}/${this.endpoint}/${encodeURIComponent(id)}/decide`, body, { params });
  }

  registerMovement(id: string, employeeId: string, type: 'Exit' | 'Entry' | 'Tardiness'): Observable<void> {
    return this.http.post<void>(`${environment.apiUrl}/${this.endpoint}/${encodeURIComponent(id)}/movements`, {
      employeeId,
      type,
      notes: null,
    });
  }
}
