export type BoardThemeId = 'walnut' | 'matcha' | 'slate' | 'coral';

export interface BoardThemeSpec {
  id: BoardThemeId;
  name: string;
  lightSquare: string;
  darkSquare: string;
  frameBg: string;
  frameBorder: string;
  coordLight: string;
  coordDark: string;
  lastMoveLight: string;
  lastMoveDark: string;
  accent: string;
}

export const BOARD_THEME_ORDER: BoardThemeId[] = ['walnut', 'matcha', 'slate', 'coral'];

export const BOARD_THEMES: Record<BoardThemeId, BoardThemeSpec> = {
  walnut: {
    id: 'walnut',
    name: 'Walnut',
    lightSquare: '#F0D9B5',
    darkSquare: '#B58863',
    frameBg: '#36251A',
    frameBorder: '#573D2B',
    coordLight: '#B58863',
    coordDark: '#F0D9B5',
    lastMoveLight: 'rgba(247, 214, 92, 0.65)',
    lastMoveDark: 'rgba(218, 165, 58, 0.7)',
    accent: '#F0A23A',
  },
  matcha: {
    id: 'matcha',
    name: 'Matcha',
    lightSquare: '#EEEED2',
    darkSquare: '#769656',
    frameBg: '#273022',
    frameBorder: '#425238',
    coordLight: '#769656',
    coordDark: '#EEEED2',
    lastMoveLight: 'rgba(246, 246, 105, 0.72)',
    lastMoveDark: 'rgba(186, 202, 43, 0.78)',
    accent: '#86C232',
  },
  slate: {
    id: 'slate',
    name: 'Slate',
    lightSquare: '#DEE3E6',
    darkSquare: '#7A90A8',
    frameBg: '#1E2530',
    frameBorder: '#354254',
    coordLight: '#697F96',
    coordDark: '#DEE3E6',
    lastMoveLight: 'rgba(130, 198, 255, 0.62)',
    lastMoveDark: 'rgba(84, 162, 232, 0.68)',
    accent: '#4DA3FF',
  },
  coral: {
    id: 'coral',
    name: 'Coral',
    lightSquare: '#FBF0E6',
    darkSquare: '#D16D58',
    frameBg: '#3B1F1B',
    frameBorder: '#63332C',
    coordLight: '#C55E49',
    coordDark: '#FBF0E6',
    lastMoveLight: 'rgba(255, 224, 102, 0.68)',
    lastMoveDark: 'rgba(244, 180, 62, 0.75)',
    accent: '#F05A28',
  },
};
