# Cámara del Tiempo

Aplicación web educativa *mobile-first* para alumnos de iniciación a la fotografía. Simula en tiempo real cuatro procesos fotográficos históricos del siglo XIX con sus filtros, virtudes y dificultades técnicas:

- **Daguerrotipo (1839):** alta definición del celular, placa monocromática plateada con tinte frío azul-aqua, viñeta oscura, **larga exposición real de 20 segundos** (si te mueves aparece barrido real) y **marco metálico dorado envejecido** con animación de inserción al exportar.
- **Calotipo (1841):** definición media, desenfoque gaussiano de **3 pts**, tonos sepia y **larga exposición real de 13 segundos**. Captura inicial en **negativo** con animación progresiva de exposición al pulsar **Positivar fotografía**, permitiendo descargar tanto el negativo como el positivo.
- **Cianotipia (1842):** **umbral binario fijo** de alto contraste e inversión de colores (zonas claras → azul de Prusia; zonas oscuras → blanco) para ejercitar la búsqueda de luz y contraste.
- **Heliografía (1826):** muy baja definición, desenfoque gaussiano de **9 pts**, ruido digital pronunciado, escala monocromática y **larga exposición real de 30 segundos**.

## Desarrollo local

```bash
npm install
npm run dev
```

## Pruebas y compilación

```bash
npm test
npm run build
```

## Publicación en HTTPS (importante para celulares)

Los navegadores móviles (iOS Safari y Android Chrome) exigen **HTTPS** para habilitar la cámara web. La carpeta generada `dist/` es 100% estática y puede publicarse directamente en **Netlify**, **Vercel** o **GitHub Pages** sin servidor ni base de datos.

---

Ikaruslabs(c) 2027  
Todos los derechos reservados
