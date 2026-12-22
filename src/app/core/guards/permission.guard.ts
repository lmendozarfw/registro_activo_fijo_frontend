import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { PermissionsService } from '../services/permissions.service';

export const permissionGuard: CanActivateFn = (route, state) => {
  const permissions = inject(PermissionsService);
  const router = inject(Router);
  const permission = route.data['permission'];
  console.log({permission});
  if (Array.isArray(permission)) {
    console.log('es un array de permisos', permissions.hasEveryPermission(permission));
    return permissions.hasEveryPermission(permission);
  }
  console.log("llega por aca");
  if (!permission || permissions.hasPermission(permission)) return true;

  return router.createUrlTree(['/sin-acceso'], {
    queryParams: {
      permission,
      returnUrl: state.url,
    },
  });
};
