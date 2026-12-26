# Cámara del Tiempo — Documento de Diseño

**Fecha:** 2026-12-26  
**Ubicación:** `d:\Proyectos\camara-del-tiempo`  
**Stack:** Vite + TypeScript + HTML5 Canvas 2D + CSS personalizado (100% cliente, sin backend)

## 1. Propósito y audiencia

Aplicación web *mobile-first* diseñada para alumnos de iniciación a la fotografía. Permite experimentar en tiempo real las virtudes y dificultades de cuatro técnicas fotográficas históricas mediante filtros fieles y restricciones de captura propias de cada proceso.

## 2. Arquitectura y enfoque elegido

Se eligió **Vite + TypeScript + Canvas 2D nativo** (sin framework de UI pesado ni WebGL):
- **Ligereza:** carga instantánea con datos móviles en el aula.
- **Compatibilidad universal:** evita inconsistencias de WebGL y de `ctx.filter` en iOS Safari / Android Chrome mediante procesamiento determinista de `ImageData` y desenfoque gaussiano separable (3 pasadas de box blur).
- **Privacidad y despliegue:** 100% cliente; las fotos nunca salen del dispositivo y el build estático (`dist/`) se despliega directo en HTTPS (Netlify, Vercel o GitHub Pages).

## 3. Los cuatro procesos históricos

| Proceso | Año | Definición y filtro | Mecánica de captura | Post-captura |
| --- | --- | --- | --- | --- |
| **Daguerrotipo** | 1839 | Alta definición del celular, monocromático plateado con tinte frío azul-aqua y viñeta oscura. | Larga exposición real de **3 s** (promediado de fotogramas en vivo). | Incrusta un **marco dorado ornamentado** (SVG/Canvas) en la foto final. |
| **Calotipo** | 1841 | Definición media, desenfoque gaussiano ligero (~6 px) y tonos sepia. | Captura instantánea; entrega inicial en **negativo** sepia. | Botón **Positivar fotografía** para revelar el positivo; permite descargar **negativo o positivo**. |
| **Cianotipia** | 1842 | Umbral binario **fijo** (sin deslizador) e inversión: zonas claras → azul de Prusia (`#0C4D86`), zonas oscuras → blanco (`#FFFFFF`). | Captura instantánea bajo restricción de alto contraste. | Repetir o descargar imagen final. |
| **Heliografía** | 1826 | Muy baja definición, desenfoque gaussiano fuerte (~12 px), ruido digital pronunciado y escala monocromática (*Vista desde la ventana en Le Gras*). | Larga exposición real de **1 s** (promediado de fotogramas en vivo). | Repetir o descargar imagen final. |

## 4. Flujo de pantallas y estética

- **Estética:** Museo vintage / gabinete fotográfico del siglo XIX (fondo oscuro nogal/archivo `#171411`, placas `#221D18`, papel algodón `#E8DFCF` para fichas museográficas, acento latón `#C69B4B`, tipografía editorial *Cormorant Garamond* + *Source Sans 3*).
- **Pantallas:**
  1. **Index (Selector):** 4 tarjetas museográficas con ficha histórica/técnica accesible y acceso directo a la cámara.
  2. **Visor de cámara:** pantalla completa (`100dvh`), filtro en vivo, cambio de cámara trasera/frontal, botón de ficha histórica (`i`), respaldo **Subir imagen** y disparador mecánico con progreso de exposición en vivo.
  3. **Resultado / Revelado:** previsualización final, botón de positivado en Calotipo, **Repetir** y **Descargar** (sin galería interna).

## 5. Casos borde cubiertos

- **Respaldo "Subir imagen":** aplica el filtro correspondiente, marco dorado en Daguerrotipo y negativo/positivo en Calotipo sin necesitar cámara en vivo.
- **Permisos denegados o sin cámara (PC / HTTP sin SSL):** mensaje claro indicando cómo habilitar permisos o usar "Subir imagen".
- **Descarga en móviles:** usa descarga directa (`Blob` + `URL.createObjectURL` + enlace `<a download>`) con nombres descriptivos por método y fecha.
