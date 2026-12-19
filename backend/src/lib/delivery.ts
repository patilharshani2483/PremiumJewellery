/** Delivery estimates by India Post zone (first two digits), dispatched from Mumbai. Adjust to match your courier contract. */
const ZONES: [from: number, to: number, region: string, days: number][] = [
  [11, 11, "Delhi", 3], [12, 13, "Haryana", 3], [14, 16, "Punjab and Chandigarh", 4], [17, 17, "Himachal Pradesh", 5], [18, 19, "Jammu, Kashmir and Ladakh", 7],
  [20, 28, "Uttar Pradesh and Uttarakhand", 4], [30, 34, "Rajasthan", 3], [36, 39, "Gujarat", 2], [40, 44, "Maharashtra and Goa", 2], [45, 48, "Madhya Pradesh", 3], [49, 49, "Chhattisgarh", 4],
  [50, 53, "Telangana and Andhra Pradesh", 3], [56, 59, "Karnataka", 3], [60, 66, "Tamil Nadu", 4], [67, 69, "Kerala", 4],
  [70, 74, "West Bengal and Andaman Islands", 5], [75, 77, "Odisha", 5], [78, 79, "North East", 7], [80, 85, "Bihar and Jharkhand", 5],
];
export function delivery(pin: string) {
  if (!/^[1-9]\d{5}$/.test(pin)) return null;
  const z = ZONES.find(([a, b]) => Number(pin.slice(0, 2)) >= a && Number(pin.slice(0, 2)) <= b);
  if (!z) return { serviceable: false as const };
  const by = new Date();
  for (let left = z[3] + 1; left > 0; ) {
    by.setDate(by.getDate() + 1);
    if (by.getDay() !== 0) left--;
  }
  return { serviceable: true as const, region: z[2], days: z[3] + 1, by };
}
