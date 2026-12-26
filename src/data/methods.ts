export type PhotoMethodId =
  | 'daguerrotipo'
  | 'calotipo'
  | 'cianotipia'
  | 'heliografia';

export interface PhotoMethod {
  id: PhotoMethodId;
  name: string;
  year: string;
  inventor: string;
  subtitle: string;
  constraintTag: string;
  liveNote: string;
  resultCaption: string;
  exposureMs: number;
  hasGoldFrame: boolean;
  startsAsNegative: boolean;
  accentColor: string;
  history: string;
  virtues: string[];
  difficulties: string[];
  tip: string;
}

export const PHOTO_METHODS: PhotoMethod[] = [
  {
    id: 'daguerrotipo',
    name: 'Daguerrotipo',
    year: '1839',
    inventor: 'Louis-Jacques-Mandé Daguerre',
    subtitle: 'Placa de cobre plateado con nitidez extraordinaria y matiz frío.',
    constraintTag: 'Exposición 20 s · Marco dorado',
    liveNote: 'Mantén el celular firme durante los 20 segundos de exposición para evitar barrido.',
    resultCaption: 'Imagen única sobre placa plateada, montada en estuche de metal dorado antiguo.',
    exposureMs: 20000,
    hasGoldFrame: true,
    startsAsNegative: false,
    accentColor: '#6D939B',
    history:
      'Primer proceso fotográfico difundido públicamente en París. Sensibilizaba una lámina de cobre recubierta de plata con vapores de yodo y la revelaba con vapor de mercurio, logrando una imagen espejo irrepetible.',
    virtues: [
      'Definición y detalle microscópico inigualables para su época.',
      'Rango tonal plateado con brillo metálico y sutil tono frío azul-aqua.',
      'Gran durabilidad al conservarse sellado en un marco protector metálico dorado.',
    ],
    difficulties: [
      'Exigía largos tiempos de exposición (20 s aquí): cualquier movimiento sale barrido.',
      'Cada toma era un ejemplar único, sin negativo para sacar copias.',
      'La superficie era tan frágil que debía protegerse de inmediato bajo vidrio y marco.',
    ],
    tip: 'Apoya el celular sobre una superficie fija durante los 20 segundos. Quien se mueva frente al lente dejará un rastro fantasma real.',
  },
  {
    id: 'calotipo',
    name: 'Calotipo',
    year: '1841',
    inventor: 'William Henry Fox Talbot',
    subtitle: 'Negativo en papel con foco suave y cálidos tonos sepia.',
    constraintTag: 'Exposición 13 s · Negativo → Positivo',
    liveNote: 'Quédate quieto 13 segundos: capturará primero el negativo en papel para luego positivarlo.',
    resultCaption: 'Copia positivada en papel salado a partir del negativo original.',
    exposureMs: 13000,
    hasGoldFrame: false,
    startsAsNegative: true,
    accentColor: '#A37444',
    history:
      'Revolucionó la fotografía al introducir el sistema negativo-positivo sobre papel sensibilizado con nitrato de plata. Al imprimir por contacto el negativo sobre otro papel, permitió reproducir una misma foto múltiples veces.',
    virtues: [
      'Inauguró la multiplicidad: de un solo negativo podían obtenerse muchas copias.',
      'Soporte de papel mucho más ligero y económico que las placas metálicas.',
      'Estética pictórica cálida en tonos sepia con foco suavemente difuso.',
    ],
    difficulties: [
      'Requería varios segundos de exposición inmóvil (13 s) para impresionar el papel.',
      'Las fibras del papel difundían ligeramente la luz, suavizando los detalles finos.',
      'Exigía un segundo paso obligatorio en laboratorio para pasar de negativo a positivo.',
    ],
    tip: 'Mantén firme la cámara durante los 13 segundos. Luego observa el negativo y pulsa «Positivar fotografía» para ver cómo se expone progresivamente el positivo.',
  },
  {
    id: 'cianotipia',
    name: 'Cianotipia',
    year: '1842',
    inventor: 'Sir John Herschel · Anna Atkins',
    subtitle: 'Impresión solar en azul de Prusia de alto contraste binario.',
    constraintTag: 'Umbral fijo · Cian invertido',
    liveNote: 'Umbral fijo sin ajustes: busca luz intensa y siluetas claras para definir la imagen.',
    resultCaption: 'Copia en azul de Prusia: la luz intensa tiñe en cian y la sombra queda blanca.',
    exposureMs: 0,
    hasGoldFrame: false,
    startsAsNegative: false,
    accentColor: '#1E6099',
    history:
      'Proceso fotográfico sin plata basado en sales de hierro sensibles a la luz ultravioleta. Anna Atkins lo inmortalizó creando el primer libro ilustrado con fotografías al colocar algas sobre papel tratado y exponerlo al sol.',
    virtues: [
      'Económico, accesible y revelable únicamente con agua corriente.',
      'Color azul de Prusia inconfundible y de gran estabilidad frente al tiempo.',
      'Excelente para siluetas, botánica, arquitectura y copias de planos.',
    ],
    difficulties: [
      'Alto contraste extremo: pierde grises intermedios si la escena tiene luz plana.',
      'Depende totalmente de diferencias marcadas entre luz directa y sombra.',
      'Invierte la relación tonal habitual: donde pega la luz se tiñe de azul intenso.',
    ],
    tip: 'Encuadra objetos a contraluz o junto a una ventana soleada. Sin contraste real en la escena, la foto quedará casi toda azul o casi toda blanca.',
  },
  {
    id: 'heliografia',
    name: 'Heliografía',
    year: '1826',
    inventor: 'Joseph Nicéphore Niépce',
    subtitle: 'La primera fotografía conservada: grano denso, foco difuso y monocromía.',
    constraintTag: 'Exposición 30 s · Baja definición',
    liveNote: 'Mantén la cámara totalmente quieta durante 30 segundos; busca volúmenes grandes y luz firme.',
    resultCaption: 'Inspirada en «Vista desde la ventana en Le Gras» (1826), primera fotografía permanente.',
    exposureMs: 30000,
    hasGoldFrame: false,
    startsAsNegative: false,
    accentColor: '#8C857A',
    history:
      'Primera imagen fotográfica permanente obtenida con cámara oscura, fijada sobre una placa de peltre cubierta de betún de Judea. La célebre «Vista desde la ventana en Le Gras» requirió horas de exposición bajo el sol.',
    virtues: [
      'Demostró por primera vez que la luz podía fijar una imagen de manera permanente.',
      'Abrió el camino técnico a toda la fotografía moderna.',
      'Reduce la escena a masas esenciales de luz, sombra y atmósfera.',
    ],
    difficulties: [
      'Resolución muy baja y desenfoque marcado que borran los detalles pequeños.',
      'Abundante grano y textura irregular propia del betún sobre metal.',
      'Exigía una inmovilidad prolongada (aquí simulada en 30 segundos de exposición real).',
    ],
    tip: 'Apoya el teléfono en una mesa o ventana durante los 30 segundos completos; cualquier movimiento diluirá la escena igual que en 1826.',
  },
];

export function getMethodById(id: PhotoMethodId): PhotoMethod {
  const found = PHOTO_METHODS.find((m) => m.id === id);
  if (!found) {
    throw new Error(`Método desconocido: ${id}`);
  }
  return found;
}
