/**
 * Statutory schedules that do not depend on the termination scenario.
 */

/** First day of the 2022 vacation reform (DOF 2022-12-27, first transitory article). */
export const VACATION_REFORM_DATE = '2023-01-01';

/**
 * Oldest termination date the calculator accepts: the date of the oldest
 * consolidated text of the LFT the rules were checked against.
 */
export const EARLIEST_END_DATE = '2006-01-17';

/**
 * First day of the 12-month cap and the 2% interest of LFT art. 48 (reform
 * DOF 2012-11-30, in force the next day). Before it, back pay had no cap.
 */
export const BACK_PAY_CAP_DATE = '2012-12-01';

/**
 * Labor justice reform (DOF 2019-05-01, in force the next day). Until then the
 * law only knew the Juntas. They kept receiving cases until each court and
 * Centro de Conciliación opened (eighth transitory article); the last deadline
 * was four years for the federal ones (sixth transitory article).
 */
export const LABOR_REFORM_DATE = '2019-05-02';
export const LABOR_COURTS_DEADLINE = '2023-05-02';

/** The UMA exists since the constitutional reform of DOF 2016-01-27 (in force the next day). */
export const UMA_START_DATE = '2016-01-28';

/**
 * The LFT of 1970 entered into force on this day (first transitory article).
 * Workers hired earlier and separated by the employer, or for just cause,
 * accrue the prima de antigüedad only from here (fifth transitory, fr. V).
 */
export const LFT_1970_START = { year: 1970, month: 5, day: 1 } as const;

/**
 * Days of paid vacation for service year `n` (n >= 1) under LFT art. 76 as
 * reformed in the DOF on 2022-12-27 (in force since 2023-01-01, "vacaciones
 * dignas"):
 *
 *   "...en ningún caso podrá ser inferior a doce días laborables, y que
 *   aumentará en dos días laborables, hasta llegar a veinte, por cada año
 *   subsecuente de servicios. A partir del sexto año, el periodo de
 *   vacaciones aumentará en dos días por cada cinco de servicios."
 *
 *   year 1: 12, 2: 14, 3: 16, 4: 18, 5: 20,
 *   years 6-10: 22, 11-15: 24, 16-20: 26, 21-25: 28, 26-30: 30, 31-35: 32 ...
 *
 * Until 2022-12-31 the same article read: "...en ningún caso podrá ser
 * inferior a seis días laborables, y que aumentará en dos días laborables,
 * hasta llegar a doce, por cada año subsecuente de servicios. Después del
 * cuarto año, el período de vacaciones aumentará en dos días por cada cinco
 * de servicios."
 *
 *   year 1: 6, 2: 8, 3: 10, 4: 12, years 5-9: 14, 10-14: 16, 15-19: 18 ...
 *
 * `onDate` ("YYYY-MM-DD") selects the table; without it, the current one.
 * The reform applies to contracts in force on 2023-01-01 (second transitory
 * article), so what matters is whether the relationship was alive that day.
 */
export function vacationDaysForServiceYear(n: number, onDate: string = VACATION_REFORM_DATE): number {
  if (!Number.isInteger(n) || n < 1) throw new RangeError(`vacationDaysForServiceYear: invalid service year ${n}`);
  if (onDate < VACATION_REFORM_DATE) return n <= 4 ? 4 + 2 * n : 14 + 2 * Math.floor((n - 5) / 5);
  if (n <= 5) return 10 + 2 * n;
  return 22 + 2 * Math.floor((n - 6) / 5);
}

/** Legal minimums that a contract may improve but never reduce. */
export const LEGAL_MINIMUMS = {
  /** LFT art. 87. */
  aguinaldoDays: 15,
  /** LFT art. 80. */
  vacationPremiumPercent: 25,
  /** LFT art. 162 fr. I. */
  seniorityPremiumDaysPerYear: 12,
  /** LFT art. 162 fr. III: voluntary separation requires 15 years. */
  seniorityPremiumVoluntaryYears: 15,
  /** LFT art. 50 fr. II. */
  indemnityDaysPerYear: 20,
  /** LFT art. 48 / art. 50 fr. III / CPEUM art. 123 A fr. XXII: three months of 30 days (art. 89). */
  indemnityThreeMonthsDays: 90,
  /** LFT art. 48: back pay is capped at 12 months. */
  backPayMaxMonths: 12,
  /** LFT art. 48: interest is computed on 15 months of salary... */
  interestBaseMonths: 15,
  /** ...at 2% per month. */
  interestMonthlyRatePercent: 2,
  /** LISR art. 93 fr. XIV: aguinaldo exempt up to 30 UMA. */
  taxExemptAguinaldoUma: 30,
  /** LISR art. 93 fr. XIV: prima vacacional exempt up to 15 UMA. */
  taxExemptVacationPremiumUma: 15,
  /** LISR art. 93 fr. XIII: separation payments exempt up to 90 UMA per year of service. */
  taxExemptSeparationUmaPerYear: 90,
} as const;

/** Divisor that turns a pay-period salary into a daily salary (LFT art. 89, last paragraph). */
export const PAY_PERIOD_DAYS = {
  daily: 1,
  weekly: 7,
  /** Not in art. 89; a quincena is treated as 15 days, consistent with the 30-day month. */
  biweekly: 15,
  monthly: 30,
} as const;
