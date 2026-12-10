/** Rounds to 2 decimals, half away from zero, like a bank statement */
export const round2 = (value: number): number =>
  (Math.sign(value) * Math.round((Math.abs(value) + Number.EPSILON) * 100)) /
  100;
