// Formatering for visning. Egen kode i stedet for toLocaleString, så iOS og Android blir like.

// Et tidspunkt kan komme som ISO-tekst fra databasen/MET eller som millisekunder.
type Timestamp = string | number;

const months = [
  'jan.', 'feb.', 'mars', 'apr.', 'mai', 'juni',
  'juli', 'aug.', 'sep.', 'okt.', 'nov.', 'des.',
];

function pad2(num: number): string {
  return String(num).padStart(2, '0');
}

// «2026-12-13» i lokal tid. Brukes til å gruppere varselet per dag.
export function localDate(time: Timestamp): string {
  const d = new Date(time);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

const weekdays = ['søndag', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag'];

// «I dag», «I morgen» eller «Tirsdag 15. des.» fra en dato som «2026-12-15».
export function formatDayName(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const daysAhead = Math.round((d.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));

  if (daysAhead === 0) return 'I dag';
  if (daysAhead === 1) return 'I morgen';
  const name = weekdays[d.getDay()];
  return `${name[0].toUpperCase()}${name.slice(1)} ${d.getDate()}. ${months[d.getMonth()]}`;
}

// «12. des. 2026»
export function formatDate(time: Timestamp): string {
  const d = new Date(time);
  return `${d.getDate()}. ${months[d.getMonth()]} ${d.getFullYear()}`;
}

// «08:33»
export function formatTime(time: Timestamp): string {
  const d = new Date(time);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

// «12. des. 2026 kl. 08:33»
export function formatDateTime(time: Timestamp): string {
  return `${formatDate(time)} kl. ${formatTime(time)}`;
}

// «akkurat nå», «for 12 min siden», «for 3 t siden»
export function formatTimeAgo(time: Timestamp): string {
  const minutes = Math.floor((Date.now() - new Date(time).getTime()) / 60000);
  if (minutes < 1) return 'akkurat nå';
  if (minutes < 60) return `for ${minutes} min siden`;
  return `for ${Math.floor(minutes / 60)} t siden`;
}

// «59.91234, 10.75123»
export function formatPosition(lat: number, lng: number): string {
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

// «3,4» – norsk desimalkomma, én desimal
export function formatDecimal(num: number): string {
  return num.toFixed(1).replace('.', ',');
}
