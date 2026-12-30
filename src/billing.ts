/**
 * Integer-paise billing calculations (zero floating-point drift).
 * Follows Bill Easierzz Master Prompt B §4 and SRS §9.6.
 */

export type BillingRateMode = 'hourly' | 'day' | 'trip' | 'fixed';
export type RoundingRule = 'none' | '15m' | '30m';

export function roundHalfUp(numerator: number, denominator: number): number {
  if (denominator <= 0) throw new Error('Denominator must be positive');
  const sign = numerator < 0 ? -1 : 1;
  const absNum = Math.abs(numerator);
  return sign * Math.floor((absNum + denominator / 2) / denominator);
}

export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

export function paiseToRupeesString(paise: number): string {
  const negative = paise < 0;
  const abs = Math.abs(Math.round(paise));
  const rupees = Math.floor(abs / 100);
  const rem = abs % 100;
  const formatted = rupees.toLocaleString('en-IN');
  return `${negative ? '-' : ''}₹${formatted}${rem > 0 ? `.${String(rem).padStart(2, '0')}` : ''}`;
}

export function parseHHMM(time24: string): number {
  const [hStr, mStr] = time24.trim().split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    throw new Error(`Invalid time: ${time24}`);
  }
  return h * 60 + m;
}

export function calcWorkedMinutes(
  startHHMM: string,
  endHHMM: string,
  breakMinutes: number,
  overnightConfirmed = false
): number {
  const start = parseHHMM(startHHMM);
  let end = parseHHMM(endHHMM);
  if (end <= start) {
    if (!overnightConfirmed) {
      throw new Error('End time is not after start time. Confirm overnight shift.');
    }
    end += 24 * 60;
  }
  const worked = end - start - breakMinutes;
  if (worked <= 0 || worked > 1440) {
    throw new Error(`Worked minutes (${worked}) must be between 1 and 1440.`);
  }
  return worked;
}

export function applyMinuteRounding(minutes: number, rule: RoundingRule): number {
  if (rule === '15m') return Math.round(minutes / 15) * 15;
  if (rule === '30m') return Math.ceil(minutes / 30) * 30;
  return minutes;
}

export function calcLineAmountPaise(params: {
  mode: BillingRateMode;
  ratePaise: number;
  minutes?: number;
  quantity?: number;
  rounding?: RoundingRule;
}): number {
  const { mode, ratePaise, minutes = 0, quantity = 1, rounding = 'none' } = params;
  if (mode === 'hourly') {
    const billMinutes = applyMinuteRounding(minutes, rounding);
    return roundHalfUp(billMinutes * ratePaise, 60);
  }
  if (mode === 'day' || mode === 'trip') {
    return Math.round(quantity * ratePaise);
  }
  return Math.round(ratePaise);
}

export function calcFinalBalancePaise(params: {
  subtotalPaise: number;
  extraExpensesPaise?: number;
  advancePaise?: number;
  taxPercent?: number;
  roundOffRupee?: boolean;
}): { taxPaise: number; totalBeforeRoundPaise: number; finalTotalPaise: number; balancePaise: number } {
  const extra = params.extraExpensesPaise ?? 0;
  const advance = params.advancePaise ?? 0;
  const taxPct = params.taxPercent ?? 0;
  const taxPaise = taxPct > 0 ? roundHalfUp((params.subtotalPaise + extra) * taxPct, 100) : 0;
  const totalBeforeRoundPaise = params.subtotalPaise + extra + taxPaise;
  const finalTotalPaise = params.roundOffRupee
    ? roundHalfUp(totalBeforeRoundPaise, 100) * 100
    : totalBeforeRoundPaise;
  return {
    taxPaise,
    totalBeforeRoundPaise,
    finalTotalPaise,
    balancePaise: finalTotalPaise - advance,
  };
}
