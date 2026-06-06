// Fixed reference rates (pegged currencies)
// 1 USD = 3.75 SAR (Saudi Riyal peg) | 1 USD = 0.709 JOD (Jordanian Dinar peg)
export const SAR_TO_JOD = 0.709 / 3.75; // ≈ 0.1891
export const JOD_TO_SAR = 3.75 / 0.709; // ≈ 5.2891

export function sarToJod(sar: number): number {
  return sar * SAR_TO_JOD;
}

export function jodToSar(jod: number): number {
  return jod * JOD_TO_SAR;
}

export function formatJOD(jod: number, decimals = 3): string {
  return `JOD ${jod.toFixed(decimals)}`;
}

export function formatSAR(sar: number): string {
  return `SAR ${Math.round(sar).toLocaleString()}`;
}
