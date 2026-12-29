import { StiPost } from '../sti.models';

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

export const STI_MOCK_POSTS: StiPost[] = [
  {
    id: 'sti-0142',
    category: 'sabias',
    categoryLabel: '¿Sabías qué?',
    slug: 'recuperar-version-excel.md',
    title: '¿Sabías que puedes recuperar una versión anterior de un archivo de Excel?',
    excerpt: 'Si guardaste cambios por error, OneDrive y SharePoint conservan un historial automático de tus archivos.',
    publishedAt: ago(2),
    readingMinutes: 2,
    html: `
      <p>Si guardaste cambios por error o alguien sobrescribió tu archivo, <strong>no está todo perdido</strong>.</p>
      <p>Los archivos en <strong>OneDrive</strong> o <strong>SharePoint</strong> guardan un historial automático de versiones. Puedes abrir una versión anterior, revisarla y restaurarla cuando lo necesites.</p>
      <p><strong>Pasos para recuperar una versión:</strong></p>
      <ol>
        <li>Abre el archivo en Excel.</li>
        <li>Ve a <strong>Archivo &gt; Información &gt; Historial de versiones</strong>.</li>
        <li>Selecciona la versión que necesitas.</li>
        <li>Revisa el contenido y elige <strong>Restaurar</strong>.</li>
      </ol>
      <p><strong>Recomendaciones:</strong></p>
      <ul>
        <li>Si solo necesitas una parte, copia los datos desde la versión anterior.</li>
        <li>Evita restaurar todo el archivo si ya hiciste cambios recientes.</li>
      </ul>
      <blockquote>El historial de versiones te ayuda a recuperar información sin perder el trabajo más reciente.</blockquote>
    `,
  },
  {
    id: 'sti-0143',
    category: 'seguridad',
    categoryLabel: 'Seguridad',
    slug: 'no-compartas-contrasenas.md',
    title: 'No compartas tus contraseñas.',
    excerpt: 'Ni con compañeros, ni con soporte técnico. Sistemas nunca te pedirá tu contraseña por correo o teléfono.',
    publishedAt: ago(60 * 24),
    readingMinutes: 3,
    html: `
      <p>Tu contraseña es tu identidad dentro de la red de la empresa. Quien la conoce puede actuar en tu nombre.</p>
      <p><strong>Sistemas nunca te pedirá tu contraseña</strong>, ni por correo, ni por teléfono, ni por chat.</p>
      <p><strong>Recomendaciones:</strong></p>
      <ul>
        <li>Usa una contraseña distinta para cada servicio.</li>
        <li>Prefiere frases largas y fáciles de recordar.</li>
        <li>Activa la verificación en dos pasos cuando esté disponible.</li>
        <li>No la anotes en lugares visibles.</li>
      </ul>
      <blockquote>Una contraseña compartida deja de ser una contraseña.</blockquote>
    `,
  },
  {
    id: 'sti-0144',
    category: 'recomendacion',
    categoryLabel: 'Recomendación',
    slug: 'atajos-windows.md',
    title: 'Aprovecha los atajos de teclado de Windows.',
    excerpt: 'Unas pocas combinaciones de teclas te ahorran minutos cada día. Estas son las más útiles.',
    publishedAt: ago(60 * 24 * 6),
    readingMinutes: 2,
    html: `
      <p>Dominar unos cuantos atajos cambia la forma en que trabajas. Empieza con estos y suma uno nuevo cada semana.</p>
      <p><strong>Atajos útiles:</strong></p>
      <ul>
        <li><strong>Win + D:</strong> mostrar u ocultar el escritorio.</li>
        <li><strong>Alt + Tab:</strong> cambiar entre aplicaciones abiertas.</li>
        <li><strong>Win + L:</strong> bloquear el equipo.</li>
        <li><strong>Win + V:</strong> abrir el historial del portapapeles.</li>
        <li><strong>Win + Shift + S:</strong> tomar una captura de pantalla.</li>
      </ul>
      <p>Usarlos de forma constante te ayuda a ahorrar tiempo todos los días.</p>
    `,
  },
  {
    id: 'sti-0145',
    category: 'tutorial',
    categoryLabel: 'Tutorial',
    slug: 'conectarte-red-empresa.md',
    title: 'Cómo conectarte a la red de la empresa.',
    excerpt: 'Paso a paso para conectarte a la Wi-Fi corporativa en la oficina y a la VPN cuando trabajas desde casa.',
    publishedAt: ago(60 * 24 * 10),
    readingMinutes: 5,
    html: `
      <p>Según dónde estés, puedes conectarte por <strong>Wi-Fi corporativa</strong> en la oficina o por <strong>VPN</strong> desde casa.</p>
      <p><strong>Wi-Fi corporativa:</strong></p>
      <ol>
        <li>Haz clic en el icono de red de la barra de tareas.</li>
        <li>Selecciona la red <strong>CORP-SECURE</strong>.</li>
        <li>Ingresa tu usuario y contraseña de red.</li>
      </ol>
      <p><strong>VPN desde casa:</strong></p>
      <ol>
        <li>Abre el cliente <strong>Conexión Segura</strong>.</li>
        <li>Verifica el servidor de la empresa.</li>
        <li>Inicia sesión y aprueba la autenticación.</li>
      </ol>
      <p>Si tienes problemas, contacta a <a href="mailto:soporte@empresa.com">soporte@empresa.com</a>.</p>
    `,
  },
];
