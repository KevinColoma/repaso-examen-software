# Seguridad y privacidad

## Modelo de la app

- Es una **PWA estática**: HTML, CSS, JavaScript y un JSON con las preguntas. No hay backend, base de datos, login ni cuentas.
- No usa analítica, publicidad, cookies de terceros ni peticiones a servicios externos.
- El progreso de cada persona se guarda en el `localStorage` de **su propio navegador**. No se envía a ningún servidor.
- Compartir el enlace no comparte el progreso: cada amigo tiene su avance aislado en su dispositivo. El dueño tampoco puede ver el avance de los demás.
- La app **no tiene tokens, claves ni acceso a GitHub**. Publicar en GitHub Pages no significa que la página pueda modificar el repositorio.
- El repositorio y el sitio son públicos: cualquier persona con el enlace puede leer las preguntas y el código. Los visitantes **no pueden hacer push** ni modificar el sitio; solo la cuenta propietaria con credenciales puede hacerlo.

## Medidas aplicadas

- HTTPS obligatorio en GitHub Pages.
- Content Security Policy restrictiva: solo scripts, estilos, datos e imágenes del mismo origen; sin objetos incrustados ni formularios navegables.
- Todo el texto de preguntas y el buscador se escapa antes de insertarse en el DOM.
- El service worker solo cachea recursos del mismo origen.
- No hay dependencias de ejecución ni paquetes de terceros.
- `.gitignore` bloquea `.env`, llaves privadas y archivos de secretos.
- `robots.txt` y `noindex` reducen la indexación accidental en buscadores.

## Límites que debes conocer

- GitHub Pages **no ofrece contraseña ni autenticación**. Quien tenga la URL puede leer la app y las preguntas.
- Si el material es confidencial, no uses un repositorio público: usa un APK local, un hosting con acceso restringido o mantén la app solo en tus dispositivos.
- El progreso está en el navegador. Si alguien tiene acceso físico a un teléfono desbloqueado, puede verlo; no contiene datos personales ni financieros.
- La seguridad de la cuenta de GitHub depende de la cuenta, no de esta app: activa 2FA, no compartas tokens PAT y revisa los accesos de tu cuenta.

## Reportar un problema

Usa la pestaña **Security → Report a vulnerability** del repositorio para enviar un reporte privado. No publiques datos sensibles en un issue abierto.
