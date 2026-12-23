/**
 * Regression tests for the audit of 2026-12-23. Each case carries the inputs
 * and amounts of the audit, with the computation and its legal basis.
 */
import { describe, expect, it } from 'vitest';
import {
  calculateSeverance,
  minimumWageOn,
  SeveranceInputError,
  vacationDaysForServiceYear,
  type SeveranceInput,
  type SeveranceResult,
} from '../src/index.ts';

const monthly = (
  startDate: string,
  endDate: string,
  amount: string,
  reason: SeveranceInput['reason'],
  rest: Partial<SeveranceInput> = {},
): SeveranceInput => ({ startDate, endDate, salary: { amount, period: 'monthly' }, reason, ...rest });

const amount = (r: SeveranceResult, id: string): string | undefined => r.items.find((i) => i.id === id)?.amount.amount;
const notice = (r: SeveranceResult, code: string) => r.notices.find((n) => n.code === code);
const errorOf = (input: SeveranceInput): SeveranceInputError => {
  try {
    calculateSeverance(input);
  } catch (e) {
    if (e instanceof SeveranceInputError) return e;
    throw e;
  }
  throw new Error('expected an error');
};

describe('1. terminations before 2023 use the former table of art. 76', () => {
  it.each([
    [1, 6],
    [2, 8],
    [3, 10],
    [4, 12],
    [5, 14],
    [9, 14],
    [10, 16],
    [14, 16],
    [15, 18],
    [20, 20],
  ])('service year %i gave %i days until 2022-12-31', (year, days) => {
    expect(vacationDaysForServiceYear(year, '2022-12-31')).toBe(days);
  });

  it('resignation 2019-07-01 to 2022-06-30, $15,000: 9,969.18 (was 13,719.18)', () => {
    // Year 3 complete = 10 days x 500 = 5,000; prima 25% = 1,250; aguinaldo 15 x 181/365 x 500 = 3,719.18.
    const r = calculateSeverance(monthly('2019-07-01', '2022-06-30', '15000', 'resignation'));
    expect(amount(r, 'vacation-proportional')).toBe('5000.00');
    expect(r.totals.total.amount).toBe('9969.18');
    expect(notice(r, 'vacation-table-before-2023')?.level).toBe('warning');
  });

  it('the former table also reaches the SDI: 2012-01-01 to 2022-06-30, $25,000, dismissal: 136,913.51', () => {
    const r = calculateSeverance(
      monthly('2012-01-01', '2022-06-30', '25000', 'unjustified-dismissal', {
        indicators: { minimumWageDaily: '172.87' },
      }),
    );
    // Year 11 = 16 days. SDI = 833.33 x (1 + 15/365 + 16 x 25%/365) = 876.71.
    expect(r.salary.integrated.amount).toBe('876.71');
    expect(r.totals.total.amount).toBe('136913.51');
  });

  it('switches on 2023-01-01 and explains the service year that crosses the reform', () => {
    const before = calculateSeverance(monthly('2022-07-01', '2022-12-31', '15000', 'resignation'));
    expect(before.service.vacationDays).toBe(6);
    const after = calculateSeverance(monthly('2022-07-01', '2023-01-01', '15000', 'resignation'));
    expect(after.service.vacationDays).toBe(12);
    // Whole year with the new table: 12 x 185/365 = 6.0822. Split: 6 x 184/365 + 12 x 1/365 = 3.0575.
    const n = notice(after, 'vacation-year-across-reform');
    expect(n?.message).toContain('6.0822');
    expect(n?.message).toContain('3.0575');
    expect(notice(after, 'vacation-table-before-2023')).toBeUndefined();
    const later = calculateSeverance(monthly('2023-01-01', '2023-06-30', '15000', 'resignation'));
    expect(notice(later, 'vacation-year-across-reform')).toBeUndefined();
  });

  it('gives an error, not a figure, before the oldest LFT text that was checked', () => {
    expect(errorOf(monthly('1999-01-01', '2006-01-16', '15000', 'resignation'))).toMatchObject({
      field: 'endDate',
      code: 'end-date-not-covered',
    });
    expect(() => calculateSeverance(monthly('1999-01-01', '2006-01-17', '15000', 'resignation'))).not.toThrow();
  });

  it('does not model back pay from before the 12-month cap (DOF 2012-11-30) nor an exemption before the UMA', () => {
    const input = (end: string) =>
      monthly('2008-01-01', end, '15000', 'unjustified-dismissal', {
        indicators: { minimumWageDaily: '62.33', umaDaily: '62.33' },
        options: { litigationMonths: 18 },
      });
    const old = calculateSeverance(input('2012-11-30'));
    expect(old.totals.litigation.centavos).toBe(0);
    expect(notice(old, 'litigation-before-2012')?.level).toBe('warning');
    expect(old.tax).toBeNull();
    expect(notice(old, 'tax-before-uma')?.level).toBe('warning');
    expect(calculateSeverance(input('2012-12-01')).totals.litigation.centavos).toBeGreaterThan(0);
  });
});

describe('2. minimum wage of 2027 and dates without one', () => {
  it('bundles the values of DOF 2026-12-21', () => {
    expect(minimumWageOn('2027-01-01')).toMatchObject({ general: '348.12', zlfn: '462.91' });
    expect(minimumWageOn('2027-12-31')?.source.dofDate).toBe('2026-12-21');
  });

  it('dismissal 2019-01-01 to 2027-01-15, $25,000: 147,849.57 without typing anything', () => {
    // Prima: 12 x (8 + 15/365) x (2 x 348.12 = 696.24) = 67,182.39
    const r = calculateSeverance(monthly('2019-01-01', '2027-01-15', '25000', 'unjustified-dismissal'));
    expect(amount(r, 'seniority-premium')).toBe('67182.39');
    expect(r.totals.total.amount).toBe('147849.57');
  });

  it('warns that $315.04 a day is below the 2027 minimum', () => {
    const r = calculateSeverance(monthly('2024-01-01', '2027-01-15', '9451.20', 'resignation'));
    expect(notice(r, 'salary-below-minimum')?.message).toContain('$348.12');
  });

  it('always says when the minimum wage of the date is missing, resignations included', () => {
    for (const end of ['2024-06-30', '2028-01-15']) {
      const r = calculateSeverance(monthly('2019-01-01', end, '15000', 'resignation'));
      expect(r.indicators.minimumWage).toBeNull();
      expect(notice(r, 'minimum-wage-unavailable')?.level).toBe('warning');
    }
  });
});

describe('3. vacation of completed years vs days taken in advance (arts. 76 and 81)', () => {
  it('2020-12-31 to 2026-06-30, $25,000: 10 days in advance move 10,416.62 and the result says so', () => {
    const base = monthly('2020-12-31', '2026-06-30', '25000', 'resignation');
    expect(calculateSeverance(base).totals.total.amount).toBe('17625.51');
    const r = calculateSeverance({ ...base, pending: { vacationDaysTakenThisYear: 10 } });
    expect(r.totals.total.amount).toBe('7208.89');
    const n = notice(r, 'vacation-advance-check');
    expect(n?.level).toBe('warning');
    expect(n?.message).toContain('$10,416.6');
  });

  it('puts a figure on the completed year assumed as taken', () => {
    // Year 6 = 22 days x 833.33 x 1.25 = 22,916.58
    const r = calculateSeverance(monthly('2020-07-01', '2026-07-01', '25000', 'resignation'));
    const n = notice(r, 'confirm-pending-vacations');
    expect(n?.level).toBe('warning');
    expect(n?.message).toContain('$22,916.58');
    // 2020-07-01 to 2021-06-30 closes year 1, which is paid in full: there is no earlier year to confirm.
    const first = calculateSeverance(monthly('2025-07-01', '2026-06-30', '25000', 'resignation'));
    expect(notice(first, 'confirm-pending-vacations')).toBeUndefined();
  });

  it('rejects impossible pending days and flags unusual ones', () => {
    const half = monthly('2026-01-01', '2026-06-30', '25000', 'resignation');
    expect(errorOf({ ...half, pending: { vacationDaysFromPriorYears: 60 } }).code).toBe('prior-vacation-impossible');
    expect(errorOf({ ...half, pending: { wageDays: 500 } }).code).toBe('wage-days-impossible');
    const two = monthly('2024-01-01', '2026-06-30', '25000', 'resignation');
    // Years 1 and 2 = 12 + 14 = 26 days.
    const at = (d: number) => calculateSeverance({ ...two, pending: { vacationDaysFromPriorYears: d } });
    expect(notice(at(26), 'prior-vacation-unusual')).toBeUndefined();
    expect(notice(at(27), 'prior-vacation-unusual')?.message).toContain('26');
  });
});

describe('4. impossible or doubtful SDI (arts. 84 and 89)', () => {
  const at = (salary: string, sdi: string, other?: string) =>
    monthly('2016-01-01', '2026-06-30', salary, 'unjustified-dismissal', {
      benefits: { integratedDailySalary: sdi, ...(other ? { otherMonthly: other } : {}) },
    });

  it('SDI 2,932.75 (the IMSS cap) with a daily salary of 4,000 is an error', () => {
    expect(errorOf(at('120000', '2932.75'))).toMatchObject({
      field: 'benefits.integratedDailySalary',
      code: 'integrated-below-daily',
    });
  });

  it('warns below the legal minimum benefits and above twice the estimate', () => {
    // 833.33 x (1 + (15 + 12 x 25%)/365) = 874.43
    expect(notice(calculateSeverance(at('25000', '833.33')), 'integrated-below-legal')?.message).toContain('$874.43');
    expect(notice(calculateSeverance(at('25000', '26000')), 'integrated-disproportionate')?.level).toBe('warning');
    const fine = calculateSeverance(at('25000', '880.13'));
    expect(notice(fine, 'integrated-below-legal')).toBeUndefined();
    expect(notice(fine, 'integrated-disproportionate')).toBeUndefined();
  });

  it('says that other benefits are ignored when an SDI is given', () => {
    expect(notice(calculateSeverance(at('25000', '880.13', '9000')), 'other-benefits-ignored')?.level).toBe('warning');
  });
});

describe('5. commissions (art. 289), pending validation: both readings', () => {
  const base = monthly('2019-03-01', '2026-10-31', '9500', 'resignation');

  it('keeps the default for other benefits and warns', () => {
    const r = calculateSeverance({ ...base, benefits: { otherMonthly: '20000' } });
    expect(r.totals.total.amount).toBe('9801.59');
    expect(notice(r, 'commissions-check')?.message).toContain('289');
  });

  it('the commissions field adds the average to the daily salary and shows the other reading', () => {
    // (9,500 + 20,000) / 30 = 983.33
    const r = calculateSeverance({ ...base, salary: { ...base.salary, commissionsMonthlyAverage: '20000' } });
    expect(r.salary.daily.amount).toBe('983.33');
    expect(r.totals.total.amount).toBe('30436.09');
    expect(notice(r, 'commissions-as-salary')?.message).toContain('$9,801.59');
  });
});

describe('6. aguinaldo already paid (art. 87)', () => {
  const base = monthly('2019-03-01', '2026-12-31', '25000', 'resignation');

  it('asks in December and deducts what was paid', () => {
    const r = calculateSeverance(base);
    expect(r.totals.total.amount).toBe('31712.20');
    expect(notice(r, 'aguinaldo-check-paid')?.message).toContain('$12,499.95');
    const paid = calculateSeverance({ ...base, pending: { aguinaldoPaid: '12499.95' } });
    expect(amount(paid, 'aguinaldo')).toBe('0.00');
    expect(paid.totals.total.amount).toBe('19212.25');
    expect(notice(paid, 'aguinaldo-check-paid')).toBeUndefined();
  });

  it('a partial payment uses the 30-UMA exemption first (LISR art. 93 fr. XIV, per calendar year)', () => {
    // Exemption 30 x 117.31 = 3,519.30; 3,000 already paid leaves 519.30.
    const r = calculateSeverance({ ...base, pending: { aguinaldoPaid: 3000 } });
    expect(amount(r, 'aguinaldo')).toBe('9499.95');
    expect(r.tax?.rows.find((x) => x.id === 'aguinaldo')?.exempt.amount).toBe('519.30');
  });

  it('never goes negative', () => {
    const r = calculateSeverance({ ...base, pending: { aguinaldoPaid: 20000 } });
    expect(amount(r, 'aguinaldo')).toBe('0.00');
    expect(notice(r, 'aguinaldo-paid-exceeds-due')?.level).toBe('warning');
  });
});

describe('7. rescission caused by the employer (arts. 50, 52 and 517)', () => {
  const base = monthly('2019-03-01', '2026-10-31', '25000', 'worker-rescission');

  it('warns when the 20 days are removed, with the amount', () => {
    expect(calculateSeverance(base).totals.total.amount).toBe('298040.50');
    const r = calculateSeverance({ ...base, options: { includeTwentyDaysPerYear: false } });
    expect(r.totals.total.amount).toBe('163006.86');
    expect(notice(r, 'twenty-days-omitted-rescission')?.message).toContain('$135,033.64');
  });

  it('mentions the 30 days and the burden of proving the cause', () => {
    const message = notice(calculateSeverance(base), 'worker-rescission-requirements')?.message;
    expect(message).toMatch(/30 días/);
    expect(message).toMatch(/517/);
  });
});

describe('9. hired before the LFT of 1970 (fifth transitory article, fr. V)', () => {
  it('dismissal counts from 1970-05-01; resignation keeps every year', () => {
    // 12 x (56 + 61/365) x 630.08 = 424,677.37
    const r = calculateSeverance(monthly('1968-01-01', '2026-06-30', '25000', 'unjustified-dismissal'));
    expect(amount(r, 'seniority-premium')).toBe('424677.37');
    expect(r.totals.total.amount).toBe('532810.59');
    expect(notice(r, 'seniority-from-1970')?.level).toBe('warning');
    const resignation = calculateSeverance(monthly('1968-01-01', '2026-06-30', '25000', 'resignation'));
    expect(resignation.totals.total.amount).toBe('470178.81');
    expect(notice(resignation, 'seniority-from-1970')).toBeUndefined();
  });
});
