# Repaso · Banco de preguntas

PWA offline para repasar las **215 preguntas** del archivo `Consolidado.txt`, organizadas en **6 áreas** y **18 materias**. Incluye práctica libre, simulacros cronometrados, repetición espaciada estilo Anki, plan hacia el examen, buscador y respaldo del progreso.

**App en línea:** <https://kevincoloma.github.io/repaso-examen-software/>  
**Repositorio:** <https://github.com/KevinColoma/repaso-examen-software>

No usa servidor, cuentas ni base de datos remota: todo se guarda en el navegador del dispositivo.

Tipografías: **IBM Plex Sans / Serif / Mono**, incluidas localmente bajo SIL Open Font License (`fonts/OFL.txt`).

## Actualizaciones

Desde la versión 1.8.0, al abrir la app se comprueba la versión publicada. Si hay una nueva, se muestra una pantalla bloqueante y se recargan los archivos antes de dejar continuar. El progreso no se borra.

No es posible enviar una notificación push a una app cerrada solo con GitHub Pages: haría falta un servidor push con suscripciones. Por eso la primera actualización a 1.8.0 hay que avisarla manualmente; a partir de ahí, las siguientes se aplican al abrir la app.

## Seguridad y privacidad

- **No hay backend ni datos centralizados.** El progreso vive en el `localStorage` de cada navegador; los amigos no ven el avance de otros y tú no ves el de ellos.
- **La app no tiene acceso a GitHub.** No contiene tokens ni claves; GitHub Pages solo sirve archivos estáticos.
- **El repositorio y el sitio son públicos.** Cualquiera con el enlace puede leer las preguntas y el código, pero nadie puede modificarlos sin credenciales de tu cuenta.
- Se aplican CSP, escape de texto, service worker del mismo origen, HTTPS y bloqueo de indexación.
- Si el material fuera confidencial, GitHub Pages no sirve: usa un APK local o un hosting con acceso restringido.

Detalles y límites en [SECURITY.md](SECURITY.md).

## Probar en la PC

Requisitos: Node.js 18 o superior (solo para el servidor local; la app publicada no lo necesita).

```powershell
npm start
```

Abrir <http://localhost:4173>. El servidor también muestra la dirección de la red local para probar desde el teléfono en la misma Wi-Fi.

> Abrir `index.html` con doble clic (`file://`) no funciona porque el navegador bloquea la carga de `data/questions.json`.

## Instalar en Android y usar sin internet

La app ya está publicada en GitHub Pages con HTTPS:

1. Abrir <https://kevincoloma.github.io/repaso-examen-software/> en Chrome Android.
2. Menú **⋮ → Instalar aplicación** (o “Agregar a pantalla de inicio”).
3. Abrir la app instalada, activar modo avión y comprobar que funciona.
4. El progreso queda en ese teléfono. Para pasarlo a otro dispositivo, usar **Ajustes → Datos → Exportar/Importar**.

### Actualizar la publicación

```powershell
git add .
git commit -m "Actualizar app"
git push
```

GitHub Pages vuelve a construir el sitio automáticamente desde la rama `main`. La PWA detecta la nueva versión al abrirla; si no, **Ajustes → Buscar actualización**.

> **Privacidad:** GitHub Pages publica las preguntas en una URL accesible para quien tenga el enlace. Si el material es confidencial, conviene usar un repositorio/sitio privado, un APK local o mantener la app solo en la PC y el teléfono.

## Funciones

- **Plan hacia el examen:** cuenta regresiva al **jueves 17 de diciembre de 2026, 13:00** y meta diaria que sube de intensidad según los días restantes y la cobertura. La fecha se puede cambiar en Ajustes.
- **Repaso de hoy:** cola diaria con preguntas pendientes y nuevas, programación 1 → 3 → intervalos crecientes; los fallos vuelven en 10 minutos. La cantidad de nuevas y repasos la decide el plan del examen.
- **Práctica libre:** filtro por área o materia, cantidad, barajado de opciones y corrección inmediata.
- **Repaso de falladas:** sesión con las preguntas que has fallado, ordenadas por las más problemáticas.
- **Repaso por tiempo:** sesión de 5, 10, 15 o 20 minutos que prioriza preguntas sin ver o vistas una o dos veces.
- **Simulacro:** entre 10 y 70 preguntas, temporizador, mapa de preguntas, marcado y nota final. Dos vistas configurables: **Moodle** (por defecto, con su propia paleta azul) y **Compacto**.
- **Enfoque de debilidades:** en práctica y simulacro puedes elegir **Reforzar debilidades**; incluye preguntas sin ver, vistas 1 o 2 veces y falladas, priorizando las falladas y las menos vistas.
- **Resultados:** revisión de todas las respuestas, solo falladas, repetición de falladas.
- **Preguntas y respuestas:** vista compacta del banco completo con buscador, filtros por sin ver/vistas/falladas y resaltado de coincidencias.
- **Temas:** Papel, Pizarra, Oliva, Tinta y Clásico, cada uno con modo automático, claro y oscuro. Por defecto abre con **Clásico + Automático**; Clásico recupera la identidad visual de la versión publicada antes de los temas.
- **Progreso:** racha, precisión, cobertura, dominio y desglose por área/materia.
- **Recordatorios:** aviso diario a la hora elegida, con sonido, cuando la app está abierta o al volver a abrirla. Para avisos con la app cerrada haría falta un servidor push.
- **Lectura:** tamaño normal, grande o muy grande para enunciados, opciones y banco de preguntas.
- **Ajustes:** tema, modo, tamaño de lectura, recordatorios, exportar/importar progreso y borrar datos.
- **PWA:** instalable, offline, sin cuentas.

Atajos de teclado en una sesión: `1-4` o `A-D` para responder, `←`/`→` para navegar, `F` para marcar, `M` para el mapa (examen) y `Esc` para salir.

### Plan automático hacia el examen

La fecha por defecto es el **jueves 17 de diciembre de 2026, 13:00** y se puede cambiar en **Ajustes → Examen final**. Cada día se calcula una meta con las preguntas nuevas necesarias para cubrir el banco y los repasos vencidos:

| Días restantes | Fase | Meta orientativa |
| --- | --- | --- |
| 10 o más | Base | 20+ nuevas + repasos (hasta 40) |
| 9–7 | Moderado | 25+ nuevas + repasos (hasta 50) |
| 6–4 | Fuerte | 30+ nuevas + repasos (hasta 65) |
| 3–2 | Intensivo | 35+ nuevas + repasos (hasta 85) |
| 1 | Último repaso | prioriza repasos (hasta 100) |
| 0 | Día del examen | solo vencidas/falladas (hasta 40) |

Si te retrasas, la cantidad de nuevas sube automáticamente para intentar cubrir las 215 antes del examen. Los simulacros recomendados también cambian de 20 a 40 preguntas según la fase.

## ¿Por qué 215 preguntas y no 200?

El archivo original mezcla dos formatos de respuesta:

| Formato en `Consolidado.txt` | Preguntas |
| --- | --- |
| `ANSWER: B` (mayúscula y dos puntos) | 200 |
| `ANSWER a)` (minúscula y paréntesis, sección Videojuegos) | 15 |
| **Total** | **215** |

Además hay **214 bloques** separados por línea en blanco, pero uno de ellos contiene **dos preguntas independientes** (el caso CrediÁgil y una pregunta de DBA). Por eso el conteo correcto es 215: 200 + 15, con un bloque que aporta dos preguntas.

La app parsea ambos formatos, por eso muestra 215. Un conteo que solo busque `ANSWER:` o solo cuente bloques puede dar 200 o 214.

## Datos y mantenimiento

- `data/questions.json`: banco generado desde `Consolidado.txt`.
- `scripts/parse-questions.mjs`: parser del formato original (bloques, caso de estudio, respuestas en mayúscula/minúscula).
- `scripts/validate.mjs`: valida 215 preguntas, 4 opciones, respuestas, casos, duplicados y conteos. Genera `INFORME-VALIDACION.md`.
- `INFORME-VALIDACION.md`: reporte legible con conteos, distribución de respuestas, casos y muestras por materia.

Para regenerar el banco desde el archivo original:

```powershell
npm run parse
npm run validate
```

Si modificas `js/`, `css/` o `index.html`, sube `VERSION` en `sw.js` para que los dispositivos instalados reciban la nueva caché. El banco `data/questions.json` sí se actualiza en línea automáticamente cuando hay conexión.

El parser usa por defecto `C:\Users\kevoe\Downloads\Consolidado.txt`; se puede pasar otra ruta:

```powershell
node scripts/parse-questions.mjs "D:\ruta\Consolidado.txt"
```

### Estructura de una pregunta

```json
{
  "id": "q001",
  "number": 1,
  "subject": "arquitectura",
  "subjectName": "Arquitectura de software",
  "area": "desarrollo",
  "sourceBlock": 1,
  "caseId": null,
  "casePart": null,
  "question": "¿Qué papel cumple…?",
  "options": ["…", "…", "…", "…"],
  "answer": 1
}
```

Las preguntas del caso CrediÁgil comparten un único `caseId` para no duplicar el texto del caso.

## Respaldo

El progreso se guarda en `localStorage` con la clave `repaso-preguntas-v1`. Desde **Ajustes → Datos** se puede exportar un JSON, importarlo en otro dispositivo o borrar todo. El respaldo no incluye las preguntas, solo el avance.

## Pruebas

```powershell
npm test
npm run validate
```

Las pruebas cubren la programación del repaso espaciado, la racha, los conteos por materia, la cuenta regresiva, la intensidad del plan y la importación de respaldos.

## Estructura

```
index.html
css/styles.css
js/app.js          # vistas, sesiones, examen, estadísticas
js/srs.js          # repetición espaciada y métricas
js/store.js        # progreso y respaldos
js/utils.js
data/questions.json
scripts/parse-questions.mjs
scripts/validate.mjs
scripts/serve.mjs
sw.js
manifest.webmanifest
icons/
fonts/              # IBM Plex Sans, Serif y Mono (SIL OFL)
```
