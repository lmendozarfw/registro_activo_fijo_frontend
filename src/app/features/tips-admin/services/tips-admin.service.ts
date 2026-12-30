import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { unwrapId } from '../../../core/utils/id.utils';
import { SaveTipRequest, TipDetailDto, TipListDto, TipListQuery } from '../models/tip-admin.model';
@Injectable({ providedIn: 'root' })
export class TipsAdminService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = 'Tips';

  getList(query: TipListQuery): Observable<TipListDto[]> {
    let params = new HttpParams().set('skip', query.skip).set('take', query.take);

    if (query.type) params = params.set('type', query.type);
    if (query.active !== undefined) params = params.set('active', query.active);
    if (query.showOnLandingPage !== undefined) {
      params = params.set('showOnLandingPage', query.showOnLandingPage);
    }
    if (query.search) params = params.set('search', query.search);

    return this.http.get<TipListDto[]>(`${environment.apiUrl}/${this.endpoint}`, {
      params,
    });
  }

  getDetail(id: string): Observable<TipDetailDto> {
    return this.http.get<TipDetailDto>(
      `${environment.apiUrl}/${this.endpoint}/${encodeURIComponent(id)}`,
    );
  }

  getToPublish(): Observable<TipListDto[]> {
    return this.http.get<TipListDto[]>(`${environment.apiUrl}/${this.endpoint}/to-publish`);
  }

  getPublic(): Observable<TipDetailDto[]> {
    return this.http.get<TipDetailDto[]>(`${environment.apiUrl}/${this.endpoint}/public`);
  }

  create(data: SaveTipRequest): Observable<string> {
    return this.http
      .post(`${environment.apiUrl}/${this.endpoint}`, data, { responseType: 'text' })
      .pipe(map(unwrapId));
  }

  update(id: string, data: SaveTipRequest): Observable<void> {
    return this.http.put<void>(
      `${environment.apiUrl}/${this.endpoint}/${encodeURIComponent(id)}`,
      data,
    );
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(
      `${environment.apiUrl}/${this.endpoint}/${encodeURIComponent(id)}`,
    );
  }

  activate(id: string): Observable<void> {
    return this.http.patch<void>(
      `${environment.apiUrl}/${this.endpoint}/${encodeURIComponent(id)}/active`,
      {},
    );
  }

  inactivate(id: string): Observable<void> {
    return this.http.patch<void>(
      `${environment.apiUrl}/${this.endpoint}/${encodeURIComponent(id)}/inactive`,
      {},
    );
  }
}
