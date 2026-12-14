// Samlet design. Ingen faste tall eller farger i StyleSheet. «as const» gir faste typer.

export const colors = {
  background: '#FAF9F6',
  surface: '#FFFFFF',
  text: '#1C1C17',
  textMuted: '#6B6B60',
  border: '#E2E0D6',
  accent: '#4A5D3A',
  accentLight: '#EEF1EA',
  danger: '#B4552D',
  dangerLight: '#F8E8E0',
  team: '#2F6DB5', // lagkameratenes posisjoner på kartet
} as const;

// Avstandsskala i multipler av 4.
export const spacing = {
  xs: 4,
  s: 8,
  m: 16,
  l: 24,
  xl: 32,
} as const;

// Faste høyder for trykkbare elementer (minst 44 punkter for fingre).
export const sizes = {
  iconButton: 44,
  button: 50,
  textAreaLarge: 100,
} as const;

export const typography = {
  title: { fontSize: 28, fontWeight: '700' },
  heading: { fontSize: 18, fontWeight: '600' },
  body: { fontSize: 15, fontWeight: '400' },
  small: { fontSize: 13, fontWeight: '400' },
  label: {
    fontSize: 13,
    fontWeight: '400',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  tab: { fontSize: 12, fontWeight: '600' },
} as const;

// Farger per farenivå.
export const alertLevels = {
  yellow: { background: '#FFF6CC', border: '#D4A800', text: '#4D3D00' },
  orange: { background: '#FFE4CC', border: '#E07A00', text: '#5C3000' },
  red: { background: '#FAD4D0', border: '#C62828', text: '#5E0E0E' },
} as const;

export const radius = {
  s: 4,
  m: 8,
} as const;
