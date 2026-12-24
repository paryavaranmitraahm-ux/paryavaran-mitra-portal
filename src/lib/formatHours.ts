/** "1 hr", but "0 hrs", "1.5 hrs" and "2 hrs". */
export function hoursUnit(hours: number): 'hr' | 'hrs' {
  return hours === 1 ? 'hr' : 'hrs';
}

export function formatHours(hours: number): string {
  return `${hours} ${hoursUnit(hours)}`;
}
