export const PALETTES = [
  {
    id: 'papel',
    name: 'Papel',
    description: 'Cálido, tinta y ámbar.',
    light: '#f3f0e8',
    dark: '#121210',
  },
  {
    id: 'pizarra',
    name: 'Pizarra',
    description: 'Frío, gris azulado.',
    light: '#edf1f3',
    dark: '#0e1418',
  },
  {
    id: 'oliva',
    name: 'Oliva',
    description: 'Verde seco, bajo contraste.',
    light: '#f0f1e8',
    dark: '#11140f',
  },
  {
    id: 'tinta',
    name: 'Tinta',
    description: 'Monocromo, alto contraste.',
    light: '#f7f7f4',
    dark: '#0b0b0a',
  },
  {
    id: 'clasico',
    name: 'Clásico',
    description: 'Azul/índigo, estilo anterior.',
    light: '#f5f7fb',
    dark: '#0b1220',
  },
];

export const DEFAULT_PALETTE = 'clasico';

export function getPalette(id) {
  return PALETTES.find((palette) => palette.id === id) || PALETTES[0];
}
