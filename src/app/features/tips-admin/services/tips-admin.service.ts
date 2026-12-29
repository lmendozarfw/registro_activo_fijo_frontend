import { Injectable } from '@angular/core';
import { Observable, delay, of } from 'rxjs';
import { SaveTipRequest, TipAdminDto, TipAdminListQuery } from '../models/tip-admin.model';

const STORAGE_KEY = 'sistemas_tips_catalog_v1';

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function nowIso(): string {
  return new Date().toISOString();
}

function readAll(): TipAdminDto[] {
  if (typeof localStorage === 'undefined') return [];
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as TipAdminDto[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAll(items: TipAdminDto[]): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `tip-${Date.now()}`;
}

@Injectable({ providedIn: 'root' })
export class TipsAdminService {
  getList(query: TipAdminListQuery): Observable<TipAdminDto[]> {
    const search = (query.search ?? '').trim().toLowerCase();
    const items = readAll()
      .filter((item) => {
        if (!search) return true;
        return [item.title, item.excerpt, item.categoryLabel, item.content]
          .join(' ')
          .toLowerCase()
          .includes(search);
      })
      .sort((a, b) => b.publishAt.localeCompare(a.publishAt));

    return of(items.slice(query.skip, query.skip + query.take)).pipe(delay(150));
  }

  getDetail(id: string): Observable<TipAdminDto> {
    const item = readAll().find((tip) => tip.id === id);
    if (!item) throw new Error('Tip no encontrado');
    return of(item).pipe(delay(100));
  }

  create(data: SaveTipRequest): Observable<string> {
    const items = readAll();
    const id = createId();
    const created: TipAdminDto = {
      id,
      ...data,
      slug: slugify(data.title) || `consejo-${id.slice(0, 8)}`,
      createdAt: nowIso(),
    };
    writeAll([created, ...items]);
    return of(id).pipe(delay(150));
  }

  update(id: string, data: SaveTipRequest): Observable<void> {
    const items = readAll();
    const index = items.findIndex((tip) => tip.id === id);
    if (index < 0) throw new Error('Tip no encontrado');
    items[index] = {
      ...items[index],
      ...data,
      slug: slugify(data.title) || items[index].slug,
    };
    writeAll(items);
    return of(void 0).pipe(delay(150));
  }

  delete(id: string): Observable<void> {
    writeAll(readAll().filter((tip) => tip.id !== id));
    return of(void 0).pipe(delay(100));
  }
}
