import { inject, Injectable } from '@angular/core';
import { AuthStore } from '../../features/auth/stores/auth.store';

@Injectable({ providedIn: 'root' })
export class PermissionsService {
  private readonly authStore = inject(AuthStore);

  hasPermission(permission: string | null | undefined): boolean {
    return this.authStore.hasPermission(permission ?? '');
  }

  hasEveryPermission(permissions: readonly string[]): boolean {
    return permissions.every((permission) => this.hasPermission(permission));
  }
}
