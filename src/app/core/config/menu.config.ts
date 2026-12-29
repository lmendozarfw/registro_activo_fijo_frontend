export interface MenuItem {
  key: string;
  label: string;
  icon?: string;
  route?: string;
  permission?: string;
  children?: MenuItem[];
}

export const ACTIVO_FIJO_MENU: MenuItem[] = [
  {
    key: 'kpis',
    label: 'Indicadores',
    icon: 'chart-bar',
    route: '/app/kpis',
  },
  {
    key: 'employees',
    label: 'Empleados',
    icon: 'users',
    route: '/app/employees',
  },
  {
    key: 'phones',
    label: 'Celulares',
    icon: 'mobile',
    route: '/app/phones',
  },
  {
    key: 'assignments',
    label: 'Asignaciones',
    icon: 'list-check',
    children: [
      {
        key: 'assignments-active',
        label: 'Activas',
        icon: 'check-circle',
        route: '/app/assignments/active',
      },
      {
        key: 'assignments-history',
        label: 'Historial',
        icon: 'history',
        route: '/app/assignments/history',
      },
    ],
  },
  {
    key: 'assets',
    label: 'Activo fijo',
    icon: 'briefcase',
    route: '/app/assets',
  },
  {
    key: 'credentials',
    label: 'Credenciales',
    icon: 'key',
    route: '/app/credentials',
  },
  {
    key: 'sharepoint-accesses',
    label: 'Accesos SharePoint',
    icon: 'microsoft',
    route: '/app/sharepoint-accesses',
  },
  {
    key: 'users',
    label: 'Usuarios',
    icon: 'user',
    route: '/app/users',
  },
  {
    key: 'my-credentials',
    label: 'Mis credenciales',
    icon: 'id-card',
    route: '/app/my-credentials',
  },
  {
    key: 'tips',
    label: 'Consejos',
    icon: 'lightbulb',
    route: '/app/consejos',
  },
  {
    key: 'reports',
    label: 'Reportes',
    icon: 'file-pdf',
    route: '/app/reports',
  },
  {
    key: 'settings',
    label: 'Configuración',
    icon: 'cog',
    route: '/app/settings',
  },
];

export const COMUNICACION_MENU: MenuItem[] = [
  {
    key: 'noticias',
    label: 'Noticias',
    icon: 'comments',
    route: '/comunicacion/noticias',
  },
  {
    key: 'menu-semanal',
    label: 'Menú semanal',
    icon: 'calendar',
    route: '/comunicacion/menu',
  },
];

export const PERMISOS_MENU: MenuItem[] = [
  {
    key: 'solicitud-permiso',
    label: 'Solicitud de permiso',
    icon: 'file-edit',
    route: '/permisos/solicitud',
    permission: 'solicitud_permisos.acceso',
  },
  {
    key: 'permiso-grupal',
    label: 'Permiso grupal',
    icon: 'users',
    route: '/permisos/grupal',
    permission: 'solicitud_permisos.solicitar_grupal',
  },
  {
    key: 'permiso-operador',
    label: 'Permiso operadores',
    icon: 'user',
    route: '/permisos/operadores',
    permission: 'solicitud_permisos.solicitar_operador',
  },
  {
    key: 'mis-solicitudes',
    label: 'Mis solicitudes',
    icon: 'history',
    route: '/permisos/solicitudes',
    permission: 'solicitud_permisos.acceso',
  },
  {
    key: 'historial',
    label: 'Historial',
    icon: 'list',
    route: '/permisos/historial',
    permission: 'solicitud_permisos.historial',
  },
  {
    key: 'autorizacion',
    label: 'Autorización',
    icon: 'check-circle',
    route: '/permisos/autorizacion',
    permission: 'solicitud_permisos.autorizar_supervisor|solicitud_permisos.autorizar_gerente|solicitud_permisos.autorizar_director',
  },
  {
    key: 'rh-solicitud',
    label: 'Permiso para personal',
    icon: 'file-edit',
    route: '/permisos/rh',
    permission: 'solicitud_permisos.rh_solicitar',
  },
  {
    key: 'rh-seguimiento',
    label: 'Seguimiento RH',
    icon: 'eye',
    route: '/permisos/seguimiento',
    permission: 'solicitud_permisos.rh_seguimiento',
  },
  {
    key: 'rh-emergencia',
    label: 'Autorización emergencia',
    icon: 'exclamation-triangle',
    route: '/permisos/emergencia',
    permission: 'solicitud_permisos.rh_emergencia',
  },
  {
    key: 'vigilancia',
    label: 'Entradas y salidas',
    icon: 'id-card',
    route: '/permisos/vigilancia',
    permission: 'solicitud_permisos.vigilancia',
  },
  {
    key: 'motivos',
    label: 'Motivos de permiso',
    icon: 'cog',
    route: '/permisos/motivos',
    permission: 'solicitud_permisos.catalogo_motivos',
  },
];

export const VISITOR_MENU: MenuItem[] = [
  {
    key: 'visitas',
    label: 'Visitas',
    icon: 'users',
    route: '/visitantes/visitas',
  },
];
