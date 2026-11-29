# Mi espacio — panel universitario personal

Sitio web personal en español para organizar la vida universitaria: acceso a Canvas, tareas y pruebas, apuntes, bóveda de contraseñas cifrada, enlaces a noticias y oportunidades.

## Abrir en Windows

1. Descarga o clona este repositorio.
2. En la carpeta del proyecto abre una terminal y ejecuta `py -m http.server 3000` (si `py` no existe, prueba `python -m http.server 3000`).
3. Abre `http://localhost:3000` en el navegador.

También puedes abrir `index.html`, pero para que funcione el cifrado de la bóveda usa `localhost` o HTTPS. No publiques esta web con datos personales en un sitio público.

## Funciones

- **Canvas:** abre Canvas en una pestaña aparte. Haz doble clic sobre el acceso a Canvas para guardar la dirección de tu universidad; también puedes hacer clic derecho.
- **Agenda:** agrega tareas, pruebas y recordatorios con fecha; márcalos como completados o elimínalos.
- **Apuntes:** crea y edita apuntes con guardado automático en el navegador actual.
- **Bóveda:** protege los accesos con una contraseña maestra y cifrado AES-GCM de 256 bits; la clave se deriva con PBKDF2. La contraseña maestra no se guarda. Si la olvidas, no se puede recuperar.
- **Noticias:** accesos a búsquedas recientes de noticias de Chile y ciencia, además de convocatorias de Corfo y Start-Up Chile.
- **Copia entre dispositivos:** usa “Exportar / sincronizar copia” en un dispositivo y luego importa el JSON en el otro. La bóveda incluida en la copia permanece cifrada. La importación reemplaza los datos locales de ese navegador.

## Privacidad y límites

Tareas, apuntes, configuración y bóveda se guardan localmente en el almacenamiento del navegador. No hay cuentas ni servidor de sincronización, por eso la transferencia entre computador y tablet se hace exportando e importando un archivo. Guarda la copia en un lugar privado; aunque la bóveda se exporta cifrada, la copia incluye tus apuntes y recordatorios sin cifrar.

El enlace inicial de Canvas es genérico: configura el enlace de inicio de sesión de tu institución para ir directamente a tu campus. La integración no inicia sesión ni lee cursos automáticamente; eso requiere la URL institucional y una integración autorizada por Canvas.

La página incluye fuentes externas y requiere conexión a internet para abrir Canvas, noticias y recursos. Las fuentes tipográficas son opcionales.
