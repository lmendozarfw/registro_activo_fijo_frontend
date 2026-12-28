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
      <p class="lead">Si guardaste cambios por error o alguien sobrescribió tu archivo, no está todo perdido.</p>
      <p>Los archivos almacenados en <strong>OneDrive</strong> o en un sitio de <strong>SharePoint</strong> guardan automáticamente una versión cada vez que se modifican. Puedes abrir cualquiera de ellas, compararla con la actual y restaurarla con un clic.</p>
      <figure title="captura/historial-de-versiones.jpg">
        <img src="sti/excel-versiones.png" alt="Hoja de cálculo con el panel Historial de versiones abierto, mostrando varias versiones con fecha y hora" width="1120" height="630" />
        <figcaption>Archivo → Información → Historial de versiones</figcaption>
      </figure>
      <p>Abre el archivo, ve a <code>Archivo</code> → <code>Información</code> → <code>Historial de versiones</code> y elige la versión que necesitas. Excel la abrirá en modo de solo lectura para que la revises antes de restaurarla.</p>
      <div class="callout tip"><p class="callout-label"><span>TIP</span>Antes de restaurar</p><p>Si solo necesitas una parte, copia los datos desde la versión antigua en lugar de restaurarla completa. Así no pierdes el trabajo más reciente.</p></div>
      <a class="linkcard" href="https://support.microsoft.com/" target="_blank" rel="noopener noreferrer">
        <span class="lc-ico" aria-hidden="true">DOC</span>
        <span><span class="lc-t">Guía: restaurar versiones en Microsoft 365</span><span class="lc-u">support.microsoft.com</span></span>
        <span class="lc-arrow" aria-hidden="true">↗</span>
      </a>`,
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
      <p class="lead">Tu contraseña es tu identidad dentro de la red de la empresa. Quien la conoce puede actuar en tu nombre.</p>
      <p>Cada acceso a correos, sistemas financieros o expedientes queda registrado con tu usuario. Si alguien más usa tu cuenta, cualquier acción indebida aparecerá como tuya.</p>
      <p>En los últimos meses hemos detectado intentos de <em>phishing</em> que suplantan al área de Sistemas para pedir credenciales. Son cada vez más convincentes.</p>
      <div class="callout warning"><p class="callout-label"><span>WARN</span>Importante</p><p><strong>Sistemas nunca te pedirá tu contraseña</strong>, ni por correo, ni por teléfono, ni por chat. Si recibes una solicitud así, no respondas y repórtala a <a href="mailto:seguridad@empresa.com">seguridad@empresa.com</a>.</p></div>
      <h2>Recomendaciones</h2>
      <ul>
        <li>Usa una contraseña distinta para cada servicio.</li>
        <li>Prefiere frases largas: <code>cafe-con-leche-en-marzo</code> es más segura que <code>C4f3!</code>.</li>
        <li>Activa la verificación en dos pasos cuando esté disponible.</li>
        <li>Bloquea tu equipo al levantarte con <kbd>Win</kbd><span class="plus">+</span><kbd>L</kbd>.</li>
        <li>Nunca la anotes en post-its ni en archivos de texto en el escritorio.</li>
      </ul>
      <blockquote>Una contraseña compartida deja de ser una contraseña.</blockquote>`,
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
      <p class="lead">Dominar unos cuantos atajos cambia la forma en que trabajas. Empieza con estos y suma uno nuevo cada semana.</p>
      <h2>Ventanas y escritorio</h2>
      <div class="table-scroll"><table>
        <thead><tr><th scope="col">Atajo</th><th scope="col">Acción</th></tr></thead>
        <tbody>
          <tr><td><kbd>Win</kbd><span class="plus">+</span><kbd>D</kbd></td><td>Mostrar u ocultar el escritorio</td></tr>
          <tr><td><kbd>Win</kbd><span class="plus">+</span><kbd>←</kbd> <kbd>→</kbd></td><td>Acoplar la ventana a un lado de la pantalla</td></tr>
          <tr><td><kbd>Alt</kbd><span class="plus">+</span><kbd>Tab</kbd></td><td>Cambiar entre aplicaciones abiertas</td></tr>
          <tr><td><kbd>Win</kbd><span class="plus">+</span><kbd>L</kbd></td><td>Bloquear el equipo</td></tr>
        </tbody>
      </table></div>
      <h2>Texto y portapapeles</h2>
      <ul>
        <li><kbd>Win</kbd><span class="plus">+</span><kbd>V</kbd> abre el historial del portapapeles.</li>
        <li><kbd>Ctrl</kbd><span class="plus">+</span><kbd>Shift</kbd><span class="plus">+</span><kbd>V</kbd> pega sin formato en la mayoría de aplicaciones.</li>
        <li><kbd>Win</kbd><span class="plus">+</span><kbd>Shift</kbd><span class="plus">+</span><kbd>S</kbd> toma una captura de una zona de la pantalla.</li>
      </ul>
      <div class="callout info"><p class="callout-label"><span>INFO</span>Dato</p><p>El historial del portapapeles debe activarse la primera vez. Pulsa <kbd>Win</kbd><span class="plus">+</span><kbd>V</kbd> y elige <code>Activar</code>.</p></div>`,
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
      <p class="lead">Según dónde estés, te conectarás de una de dos formas: por Wi-Fi corporativa en la oficina o por VPN desde fuera.</p>
      <p>Necesitarás tu usuario de red (el mismo con el que inicias sesión en Windows) y tu contraseña.</p>
      <h2 class="step">Conéctate a la Wi-Fi corporativa</h2>
      <ol>
        <li>Haz clic en el icono de red de la barra de tareas.</li>
        <li>Selecciona <strong>CORP-SECURE</strong>. No uses <code>CORP-GUEST</code>, es solo para visitas.</li>
        <li>Introduce tu usuario y contraseña de red y acepta el certificado.</li>
      </ol>
      <figure title="captura/wifi-corp-secure.jpg">
        <img src="sti/red-wifi.png" alt="Pantalla de portátil con el panel de redes Wi-Fi y la red CORP-SECURE seleccionada" width="1120" height="630" />
        <figcaption>Selecciona la red CORP-SECURE</figcaption>
      </figure>
      <h2 class="step">Instala el cliente VPN</h2>
      <p>Si trabajas desde casa, abre el <strong>Portal de Empresa</strong> e instala <em>Conexión Segura</em>. La instalación no requiere permisos de administrador.</p>
      <h2 class="step">Inicia la conexión VPN</h2>
      <ol>
        <li>Abre <em>Conexión Segura</em> desde el menú Inicio.</li>
        <li>Verifica que el servidor sea <code>vpn.empresa.com</code>.</li>
        <li>Inicia sesión y aprueba la notificación en tu app de autenticación.</li>
      </ol>
      <figure title="captura/vpn-conectado.jpg">
        <img src="sti/red-vpn.png" alt="Cliente VPN mostrando el estado Conectado con un escudo verde" width="1120" height="630" />
        <figcaption>Cuando veas «Conectado», ya tienes acceso a las carpetas compartidas</figcaption>
      </figure>
      <h2 class="step">Comprueba la conexión</h2>
      <p>Abre una terminal y ejecuta lo siguiente. Si recibes respuesta, todo está listo:</p>
      <pre><code><span class="p">PS&gt;</span> ping intranet.empresa.local</code></pre>
      <div class="callout warning"><p class="callout-label"><span>WARN</span>Redes públicas</p><p>En cafeterías, aeropuertos u hoteles conéctate siempre a la VPN antes de abrir cualquier sistema interno.</p></div>
      <hr />
      <p>¿Algo no funcionó? Escríbenos a <a href="mailto:soporte@empresa.com">soporte@empresa.com</a> o llama a la extensión <strong>4500</strong>.</p>`,
  },
];
