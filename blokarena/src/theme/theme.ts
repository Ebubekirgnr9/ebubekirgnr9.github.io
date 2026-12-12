export const BRAND = {
  navy: '#0F2138',
  ice: '#EBF5FF',
  sky: '#CDE6FA',
  slate: '#5B6B7F',
  coral: '#E04636',
  emerald: '#16A36E',
  gold: '#F5B731',
  white: '#FFFFFF',
} as const;

export interface Palette {
  isDark: boolean;
  bg: string;
  bgAlt: string;
  card: string;
  cardEdge: string;
  text: string;
  textMuted: string;
  border: string;
  boardFrame: [string, string];
  boardFrameEdge: string;
  cellEmpty: string;
  cellEmptyDark: string;
  cellEmptyLight: string;
  scrim: string;
  tabBar: string;
  inputBg: string;
}

export const LIGHT: Palette = {
  isDark: false,
  bg: BRAND.ice,
  bgAlt: BRAND.sky,
  card: BRAND.white,
  cardEdge: '#B9D3EA',
  text: BRAND.navy,
  textMuted: BRAND.slate,
  border: '#C4DBEE',
  boardFrame: ['#2C4A6E', '#1B3350'],
  boardFrameEdge: '#0F2138',
  cellEmpty: '#D5E6F5',
  cellEmptyDark: '#B6CDE3',
  cellEmptyLight: '#EAF3FB',
  scrim: 'rgba(15,33,56,0.55)',
  tabBar: BRAND.white,
  inputBg: '#F4F9FE',
};

export const DARK: Palette = {
  isDark: true,
  bg: '#0B1A2D',
  bgAlt: '#10253D',
  card: '#17304F',
  cardEdge: '#0A1626',
  text: '#EAF3FC',
  textMuted: '#93A8C0',
  border: '#27456A',
  boardFrame: ['#27456A', '#16304F'],
  boardFrameEdge: '#07111F',
  cellEmpty: '#12263F',
  cellEmptyDark: '#0A1830',
  cellEmptyLight: '#1D3857',
  scrim: 'rgba(3,10,20,0.7)',
  tabBar: '#102440',
  inputBg: '#10253D',
};

export interface BlockColor {
  light: string;
  main: string;
  dark: string;
  glow: string;
}

/** 6 renkli, göz yormayan blok paleti. */
export const BLOCK_COLORS: BlockColor[] = [
  { light: '#F2806F', main: '#E04636', dark: '#A82C20', glow: '#FFB3A8' }, // mercan
  { light: '#FFD36B', main: '#F5B731', dark: '#B9810A', glow: '#FFE9A8' }, // altın
  { light: '#49D39B', main: '#16A36E', dark: '#0C7249', glow: '#A5F0CF' }, // zümrüt
  { light: '#6FB1F0', main: '#3D8BD9', dark: '#2362A6', glow: '#B7DAF9' }, // mavi
  { light: '#A08AE6', main: '#7B61C9', dark: '#523E98', glow: '#CFC2F5' }, // mor
  { light: '#55CDD0', main: '#1FA3A8', dark: '#126E72', glow: '#A4EEEF' }, // turkuaz
];

export const RADIUS = { sm: 10, md: 16, lg: 22, xl: 28 } as const;
