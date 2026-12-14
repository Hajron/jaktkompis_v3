// Formatering av datoer og tall for visning. Skrevet for hånd i stedet for
// toLocaleString, så resultatet blir likt på iOS og Android.

// Et tidspunkt kan komme som ISO-tekst fra databasen/MET eller som millisekunder.
type Tidspunkt = string | number;

const maneder = [
  'jan.', 'feb.', 'mars', 'apr.', 'mai', 'juni',
  'juli', 'aug.', 'sep.', 'okt.', 'nov.', 'des.',
];

function toSifre(tall: number): string {
  return String(tall).padStart(2, '0');
}

// «2026-12-13» i lokal tid. Brukes til å gruppere varselet per dag.
export function lokalDato(tid: Tidspunkt): string {
  const d = new Date(tid);
  return `${d.getFullYear()}-${toSifre(d.getMonth() + 1)}-${toSifre(d.getDate())}`;
}

const ukedager = ['søndag', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag'];

// «I dag», «I morgen» eller «Tirsdag 15. des.» fra en dato som «2026-12-15».
export function formatDagNavn(dato: string): string {
  const [aar, maned, dag] = dato.split('-').map(Number);
  const d = new Date(aar, maned - 1, dag);
  const idag = new Date();
  idag.setHours(0, 0, 0, 0);
  const dagerFram = Math.round((d.getTime() - idag.getTime()) / (24 * 60 * 60 * 1000));

  if (dagerFram === 0) return 'I dag';
  if (dagerFram === 1) return 'I morgen';
  const navn = ukedager[d.getDay()];
  return `${navn[0].toUpperCase()}${navn.slice(1)} ${d.getDate()}. ${maneder[d.getMonth()]}`;
}

// «12. des. 2026»
export function formatDato(tid: Tidspunkt): string {
  const d = new Date(tid);
  return `${d.getDate()}. ${maneder[d.getMonth()]} ${d.getFullYear()}`;
}

// «08:33»
export function formatKlokkeslett(tid: Tidspunkt): string {
  const d = new Date(tid);
  return `${toSifre(d.getHours())}:${toSifre(d.getMinutes())}`;
}

// «12. des. 2026 kl. 08:33»
export function formatDatoTid(tid: Tidspunkt): string {
  return `${formatDato(tid)} kl. ${formatKlokkeslett(tid)}`;
}

// «akkurat nå», «for 12 min siden», «for 3 t siden»
export function formatSiden(tid: Tidspunkt): string {
  const minutter = Math.floor((Date.now() - new Date(tid).getTime()) / 60000);
  if (minutter < 1) return 'akkurat nå';
  if (minutter < 60) return `for ${minutter} min siden`;
  return `for ${Math.floor(minutter / 60)} t siden`;
}

// «59.91234, 10.75123»
export function formatPosisjon(lat: number, lng: number): string {
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

// «3,4» – norsk desimalkomma, én desimal
export function formatDesimal(tall: number): string {
  return tall.toFixed(1).replace('.', ',');
}
