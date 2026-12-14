// Samlet design: farger, avstander, størrelser og typografi.
// Ingen tall eller fargekoder skrives direkte i StyleSheet – alt hentes herfra.
// «as const» gjør verdiene til faste typer (f.eks. fontWeight: '600', ikke string),
// som StyleSheet krever.

export const farger = {
  bakgrunn: '#FAF9F6',
  flate: '#FFFFFF',
  tekst: '#1C1C17',
  tekstSvak: '#6B6B60',
  linje: '#E2E0D6',
  aksent: '#4A5D3A',
  aksentSvak: '#EEF1EA',
  varsel: '#B4552D',
  varselSvak: '#F8E8E0',
  lag: '#2F6DB5', // lagkameratenes posisjoner på kartet
} as const;

// Avstandsskala i multipler av 4.
export const rom = {
  xs: 4,
  s: 8,
  m: 16,
  l: 24,
  xl: 32,
} as const;

// Faste høyder for trykkbare elementer (minst 44 punkter for fingre).
export const hoyde = {
  ikonknapp: 44,
  knapp: 50,
  tekstfeltStort: 100,
} as const;

export const tekst = {
  tittel: { fontSize: 28, fontWeight: '700' },
  overskrift: { fontSize: 18, fontWeight: '600' },
  brodtekst: { fontSize: 15, fontWeight: '400' },
  smatekst: { fontSize: 13, fontWeight: '400' },
  etikett: {
    fontSize: 13,
    fontWeight: '400',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  fane: { fontSize: 12, fontWeight: '600' },
} as const;

// Farger for farevarsler. Bakgrunn, kant og tekst per nivå, valgt så teksten
// er lett å lese på bakgrunnen.
export const farenivaa = {
  gult: { bakgrunn: '#FFF6CC', kant: '#D4A800', tekst: '#4D3D00' },
  oransje: { bakgrunn: '#FFE4CC', kant: '#E07A00', tekst: '#5C3000' },
  rodt: { bakgrunn: '#FAD4D0', kant: '#C62828', tekst: '#5E0E0E' },
} as const;

export const radius = {
  s: 4,
  m: 8,
} as const;
