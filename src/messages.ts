import type { LineItemId, Locale, NoticeCode, TaxRow } from './types.ts';

type Dict<K extends string> = Record<Locale, Record<K, string>>;

export const ITEM_LABELS: Dict<LineItemId> = {
  es: {
    'pending-wages': 'Salarios devengados pendientes',
    aguinaldo: 'Aguinaldo proporcional',
    'vacation-proportional': 'Vacaciones proporcionales',
    'vacation-pending': 'Vacaciones de años anteriores no disfrutadas',
    'vacation-premium': 'Prima vacacional',
    'seniority-premium': 'Prima de antigüedad',
    'indemnity-three-months': 'Indemnización constitucional (3 meses)',
    'indemnity-twenty-days': 'Indemnización de 20 días por año',
    'back-pay': 'Salarios vencidos (escenario de juicio)',
    'back-pay-interest': 'Intereses sobre 15 meses de salario (escenario de juicio)',
  },
  en: {
    'pending-wages': 'Unpaid earned wages',
    aguinaldo: 'Pro-rated aguinaldo (year-end bonus)',
    'vacation-proportional': 'Pro-rated vacation pay',
    'vacation-pending': 'Untaken vacation from prior years',
    'vacation-premium': 'Vacation premium (prima vacacional)',
    'seniority-premium': 'Seniority premium (prima de antigüedad)',
    'indemnity-three-months': 'Constitutional indemnity (3 months)',
    'indemnity-twenty-days': 'Indemnity of 20 days per year',
    'back-pay': 'Back pay, salarios vencidos (litigation scenario)',
    'back-pay-interest': 'Interest on 15 months of salary (litigation scenario)',
  },
};

export const TAX_LABELS: Dict<TaxRow['id']> = {
  es: {
    aguinaldo: 'Aguinaldo',
    'vacation-premium': 'Prima vacacional',
    separation: 'Prima de antigüedad e indemnizaciones',
    ordinary: 'Salarios y vacaciones',
    litigation: 'Salarios vencidos e intereses (escenario)',
  },
  en: {
    aguinaldo: 'Aguinaldo',
    'vacation-premium': 'Vacation premium',
    separation: 'Seniority premium and indemnities',
    ordinary: 'Wages and vacation pay',
    litigation: 'Back pay and interest (scenario)',
  },
};

/** Words used inside formula strings. */
export const WORDS: Dict<
  | 'days'
  | 'day'
  | 'years'
  | 'months'
  | 'dailySalary'
  | 'sdi'
  | 'workedIn'
  | 'serviceYear'
  | 'complete'
  | 'taken'
  | 'cap'
  | 'floor'
  | 'minimumWage'
  | 'alreadyPaid'
  | 'vacationPay'
  | 'monthsOf30'
  | 'of'
> = {
  es: {
    days: 'días',
    day: 'día',
    years: 'años',
    months: 'meses',
    dailySalary: 'salario diario',
    sdi: 'SDI',
    workedIn: 'días trabajados en',
    serviceYear: 'año de servicio',
    complete: 'completo',
    taken: 'disfrutados',
    cap: 'tope',
    floor: 'piso',
    minimumWage: 'SM',
    alreadyPaid: 'ya pagados',
    vacationPay: 'pago de vacaciones',
    monthsOf30: '3 meses de 30 días',
    of: 'de',
  },
  en: {
    days: 'days',
    day: 'day',
    years: 'years',
    months: 'months',
    dailySalary: 'daily salary',
    sdi: 'SDI',
    workedIn: 'days worked in',
    serviceYear: 'service year',
    complete: 'complete',
    taken: 'taken',
    cap: 'cap',
    floor: 'floor',
    minimumWage: 'MW',
    alreadyPaid: 'already paid',
    vacationPay: 'vacation pay',
    monthsOf30: '3 months of 30 days',
    of: 'of',
  },
};

type Params = Record<string, string | number>;
type Template = (p: Params) => string;

const s = (p: Params, k: string): string => String(p[k] ?? '');

export const NOTICES: Record<Locale, Record<NoticeCode, Template>> = {
  es: {
    'vacation-table-before-2023': (p) =>
      `Vacaciones con la tabla anterior del art. 76 LFT (6 días el primer año): la terminación es previa al 1 de enero de 2023, cuando entró en vigor la reforma (DOF 27-12-2022, transitorios Primero y Segundo). Año de servicio ${s(p, 'year')}: ${s(p, 'days')} días.`,
    'vacation-year-across-reform': (p) =>
      `El año de servicio que se paga empezó antes del 1 de enero de 2023. Se aplicó la tabla nueva a todo el año (${s(p, 'used')} días), porque la reforma rige los contratos vigentes en esa fecha si les favorece (DOF 27-12-2022, transitorio Segundo). Es interpretable: por tramos, con cada tabla en su tiempo, serían ${s(p, 'other')} días.`,
    'vacation-advance-check': (p) =>
      `Se restaron ${s(p, 'taken')} días tomados por adelantado del año de servicio ${s(p, 'year')}, ${s(p, 'open') ? 'que aún no termina' : 'que se cumplió con la baja'}. Si esos días correspondían a un periodo anterior ya cumplido (lo usual: LFT arts. 76 y 81), no se restan: deja ese campo vacío y el total sube ${s(p, 'amount')}.`,
    'prior-vacation-unusual': (p) =>
      `Se capturaron ${s(p, 'given')} días de vacaciones pendientes; por ley, todos los periodos ya cumplidos suman ${s(p, 'legal')}. Revisa el dato, salvo que el contrato dé más días. Parte puede estar prescrita (LFT art. 516).`,
    'minimum-wage-unavailable': (p) =>
      `No hay salario mínimo oficial cargado para el ${s(p, 'date')}: no se revisó si el salario está por debajo del mínimo. Captúralo en "Criterios debatibles y escenarios".`,
    'commissions-as-salary': (p) =>
      `Las comisiones (promedio mensual de ${s(p, 'average')}) se sumaron al salario diario, que queda en ${s(p, 'daily')}, para todos los conceptos: LFT art. 289, promedio del último año o del tiempo trabajado si es menor. Es una lectura por validar: si sólo integraran el salario (art. 84), el total sería ${s(p, 'other')}. Si tu pago es variable y no eres agente de comercio, el promedio es el de los 30 días efectivamente trabajados antes de la baja (art. 89, párrafo segundo).`,
    'commissions-only': (p) =>
      `El salario son sólo comisiones: su promedio mensual (${s(p, 'average')}) se tomó como salario diario, ${s(p, 'daily')}, para todos los conceptos (LFT art. 289, promedio del último año o del tiempo trabajado si es menor). Su alcance para aguinaldo, vacaciones y prima vacacional está por validar. Si tu pago es variable y no eres agente de comercio, el promedio es el de los 30 días efectivamente trabajados antes de la baja (art. 89, párrafo segundo).`,
    'commissions-check': (p) =>
      `Las otras prestaciones (${s(p, 'other')} mensuales) sólo cuentan para el salario integrado, no para aguinaldo, vacaciones ni prima vacacional. Si incluyen comisiones de ventas, el art. 289 LFT toma su promedio anual como salario diario: captúralas en "Comisiones" para ver esa lectura.`,
    'integrated-below-legal': (p) =>
      `El SDI capturado (${s(p, 'sdi')}) es menor que el que resulta sólo de las prestaciones mínimas de ley (${s(p, 'floor')}; LFT arts. 80, 84, 87 y 89). No uses el salario base de cotización del IMSS si excluye conceptos o está topado (LSS arts. 27 y 28).`,
    'integrated-below-benefits': (p) =>
      `El SDI capturado (${s(p, 'sdi')}) es menor que el que resulta de las prestaciones que capturaste (${s(p, 'estimate')}; LFT arts. 84 y 89). Con ese SDI el total sería ${s(p, 'total')}. Revisa cuál es el correcto: el que se registra ante el IMSS puede excluir conceptos o estar topado (LSS arts. 27 y 28).`,
    'salary-at-payment-date': (p) =>
      `Los tres meses y los salarios vencidos se calculan con el salario del día de la baja (SDI ${s(p, 'sdi')}), porque el art. 89 LFT atiende al día en que nace el derecho. El art. 48 dice "a la fecha en que se realice el pago": si el salario del puesto sube antes de que te paguen, el importe podría ser mayor. Punto por validar.`,
    'leap-day-anniversary': (p) =>
      `Ingresaste un 29 de febrero y la baja cae justo en el límite de los 15 años. Aquí el aniversario se cuenta el 28 de febrero, así que se cumplieron y procede la prima de antigüedad (${s(p, 'amount')}). Si se contara el 1 de marzo, faltaría un día y no procedería (LFT art. 162 fr. III). La ley no lo resuelve: valídalo.`,
    'integrated-disproportionate': (p) =>
      `El SDI capturado (${s(p, 'sdi')}) es más del doble del que se estima con tu salario (${s(p, 'estimate')}; salario diario ${s(p, 'daily')}). Revisa que sea diario y no semanal, quincenal o mensual.`,
    'other-benefits-ignored': (p) =>
      `Las otras prestaciones (${s(p, 'other')} mensuales) no se sumaron porque capturaste un SDI: se supone que ya las incluye.`,
    'aguinaldo-paid-exceeds-due': (p) =>
      `El aguinaldo ya pagado (${s(p, 'paid')}) es mayor que el que corresponde al tiempo trabajado en el año (${s(p, 'due')}). Se dejó en cero; el excedente no se descuenta de otros conceptos.`,
    'aguinaldo-check-paid': (p) =>
      `Se incluyó el aguinaldo ${p['worked'] === p['length'] ? `${s(p, 'year')} completo` : `proporcional de ${s(p, 'year')} (${s(p, 'worked')} de ${s(p, 'length')} días)`}: ${s(p, 'due')}. Debe pagarse antes del 20 de diciembre (LFT art. 87): si ya se pagó, captúralo en "Aguinaldo de este año ya pagado" para no contarlo dos veces.`,
    'seniority-from-1970': (p) =>
      `Ingreso anterior al 1 de mayo de 1970: en despido o separación justificada, la prima de antigüedad sólo cuenta los años desde esa fecha (${s(p, 'years')}; LFT, artículo 5o. transitorio de 1970, fr. V).`,
    'worker-rescission-requirements': () =>
      'La rescisión por causa del patrón exige separarse dentro de los 30 días siguientes a la causa (LFT art. 52); la acción para separarse prescribe en un mes desde que se conoce (art. 517 fr. II). Hay que probar la causa: si no se prueba, no proceden las indemnizaciones y se trata como retiro voluntario, con prima de antigüedad sólo desde 15 años (tesis aislada reg. 818598).',
    'twenty-days-omitted-rescission': (p) =>
      `Quitaste los 20 días por año (${s(p, 'amount')}), pero en la rescisión por causa del patrón la ley sí los otorga (LFT arts. 50 fr. II y 52). El total está incompleto si la causa se prueba.`,
    'litigation-before-2012': () =>
      'No se calculó el escenario de juicio: antes del 1 de diciembre de 2012 los salarios vencidos no tenían tope de 12 meses ni el interés del 2% (LFT art. 48, reforma DOF 30-11-2012), y esta herramienta sólo modela la regla actual.',
    'tax-before-uma': () =>
      'No se estimaron las partes exentas de ISR: la terminación es anterior a la UMA (decreto DOF 27-01-2016) y la exención se medía con otra unidad.',
    'salary-below-minimum': (p) =>
      `El salario diario (${s(p, 'daily')}) es menor que el salario mínimo de la zona (${s(p, 'mw')}). Salvo jornada reducida, nadie puede ganar menos del mínimo por una jornada (LFT art. 90): revisa posibles diferencias salariales. Todo el total está calculado con ese salario: si trabajabas la jornada completa, quedaría bajo${s(p, 'total') ? `; con el salario mínimo sería ${s(p, 'total')}` : ''}.`,
    'aguinaldo-raised-to-minimum': (p) =>
      `Se capturaron ${s(p, 'given')} días de aguinaldo; la ley exige al menos 15 (LFT art. 87) y se usaron 15.`,
    'premium-raised-to-minimum': (p) =>
      `Se capturó una prima vacacional de ${s(p, 'given')}%; la ley exige al menos 25% (LFT art. 80) y se usó 25%.`,
    'vacation-taken-exceeds-accrued': (p) =>
      `Las vacaciones tomadas por adelantado (${s(p, 'taken')} días) exceden las proporcionales (${s(p, 'accrued')} días). Se dejaron en cero y el excedente no se descontó de otros conceptos. Es un criterio, no una regla expresa: el patrón podría alegar un pago en exceso, que el art. 110, fr. I, LFT permite descontar con límites; el art. 33 anula la renuncia a prestaciones devengadas.`,
    'confirm-pending-vacations': (p) =>
      `Aquí se supuso que NO quedaron pendientes vacaciones de periodos ya cumplidos. El último (año de servicio ${s(p, 'year')}) daba ${s(p, 'days')} días por ley: si no se disfrutaron, faltan ${s(p, 'amount')} con su prima. Captúralos en "Vacaciones de periodos ya cumplidos". La acción para reclamarlas prescribe en un año (LFT art. 516); valida desde cuándo corre ese plazo, porque se relaciona con los seis meses para disfrutarlas (art. 81).`,
    'integrated-salary-estimated': (p) =>
      `El salario diario integrado se estimó con el aguinaldo y la prima vacacional${s(p, 'other') ? ' más otras prestaciones' : ''} (factor ${s(p, 'factor')}). Si recibes bonos, vales u otras prestaciones (LFT art. 84), captúralas o usa tu SDI real.`,
    'seniority-premium-base': (p) =>
      p['base'] === 'integrated'
        ? 'Prima de antigüedad sobre el salario integrado (tesis aislada reg. 243324). Hay tesis en contra (reg. 242881, 215596 y 248481) y no hay jurisprudencia: criterio debatible.'
        : 'Prima de antigüedad sobre la cuota diaria. No hay jurisprudencia sobre si se usa el salario integrado: lo excluyen las tesis aisladas reg. 242881, 215596 y 248481, y lo incluye la reg. 243324. Puedes cambiarlo en las opciones.',
    'seniority-cap-applied': (p) =>
      `La prima de antigüedad se topó en el doble del salario mínimo de la zona: ${s(p, 'cap')} diarios (LFT arts. 162 fr. II, 485 y 486; jurisprudencia 2a./J. 48/2011).`,
    'seniority-floor-applied': (p) =>
      `El salario para la prima de antigüedad se elevó al salario mínimo de la zona, ${s(p, 'floor')} (LFT art. 485).`,
    'seniority-not-due': (p) =>
      `Sin prima de antigüedad: en la separación voluntaria sólo procede con 15 años de servicio o más (LFT art. 162 fr. III). Antigüedad: ${s(p, 'years')} años.`,
    'mutual-agreement-voluntary': () =>
      'El mutuo acuerdo se trató como retiro voluntario para la prima de antigüedad (tesis aislada reg. 243325). Si en los hechos la separación la decidió el patrón, la prima procede sin importar los años (art. 162 fr. III LFT; jurisprudencia reg. 243029, por analogía): cámbialo en las opciones.',
    'mutual-agreement-employer': () =>
      'El mutuo acuerdo se trató como separación decidida por el patrón: la prima de antigüedad procede sin importar los años (art. 162 fr. III LFT; jurisprudencia reg. 243029, aplicada por analogía: habla de rescisión y separación justificada, no de convenios). Valida que los hechos lo sostengan.',
    'justified-dismissal-notice': (p) =>
      p['authority'] === 'junta-2006'
        ? 'El despido justificado exigía aviso escrito con la fecha y la causa; si la persona se negaba a recibirlo, había que llevarlo a la Junta de Conciliación y Arbitraje dentro de los cinco días siguientes. Sin aviso, el despido se consideraba injustificado (LFT art. 47, texto vigente a la fecha de la baja).'
        : p['authority'] === 'junta'
          ? 'El despido justificado exigía aviso escrito con la conducta y las fechas, entregado al despedir o comunicado a la Junta de Conciliación y Arbitraje dentro de los cinco días hábiles siguientes. Sin aviso, el despido era injustificado (LFT art. 47, texto vigente a la fecha de la baja).'
          : `El despido justificado exige aviso escrito con la conducta y las fechas, entregado al despedir o comunicado al Tribunal${p['authority'] === 'transition' ? ' (o a la Junta de Conciliación y Arbitraje, donde el Tribunal aún no operaba)' : ''} dentro de cinco días hábiles; sin él se presume injustificado (LFT art. 47).`,
    'reinstatement-alternative': (p) =>
      `Ante un despido injustificado la persona trabajadora puede pedir la reinstalación en lugar de la indemnización (LFT art. 48). El plazo para demandar es de dos meses (art. 518)${
        p['authority'] === 'tribunal'
          ? ' y antes hay que acudir al Centro de Conciliación (art. 684-B)'
          : p['authority'] === 'transition'
            ? ' y antes había que acudir al Centro de Conciliación (art. 684-B) o, donde aún no operaba, directamente a la Junta de Conciliación y Arbitraje (DOF 01-05-2019, transitorio Octavo)'
            : '; a la fecha de la baja se demandaba ante la Junta de Conciliación y Arbitraje'
      }.`,
    'three-months-as-90-days': () =>
      'Los tres meses se tomaron como 90 días: el mes es de 30 días según el art. 89 (criterio de la jurisprudencia PR.L.CS. J/26 L (11a.), aplicado por analogía).',
    'twenty-days-not-included': () =>
      'No se incluyeron los 20 días por año: en el despido injustificado proceden si el patrón se niega a reinstalar en los casos del art. 49 (arts. 49 y 50 fr. II), o si se pactan en un convenio. Puedes activarlos en las opciones.',
    'twenty-days-conditional': () =>
      'Se incluyeron los 20 días por año. En el despido injustificado proceden si el patrón se niega a reinstalar en los casos del art. 49 (arts. 49 y 50 fr. II), o si se pactan; si la persona trabajadora es reinstalada, no se pagan.',
    'twenty-days-by-agreement': () =>
      'Se incluyeron los 20 días por año aunque la ley no los exige para este motivo: tómalos como cantidad pactada en convenio, no como mínimo legal.',
    'twenty-days-proportional': () =>
      'Los 20 días por año se pagaron en proporción a la fracción de año (jurisprudencia PR.L.CS. J/37 L (11a.), obligatoria en la Región Centro-Sur).',
    'litigation-scenario': () =>
      'Escenario de juicio: los salarios vencidos y los intereses sólo se generan si un tribunal condena al patrón, y su monto depende de cuánto dure el juicio. Los intereses se calculan como interés simple del 2% mensual sobre 15 meses de salario integrado a partir del mes 13 (lectura de "capitalizable al momento del pago" en el art. 48). Es una estimación, no una cantidad exigible hoy.',
    'litigation-not-applicable': () =>
      'Los salarios vencidos sólo se calculan para despido injustificado o rescisión por causa del patrón; se omitió el escenario de juicio.',
    'minimum-wage-override': (p) => `Se usó un salario mínimo capturado manualmente: ${s(p, 'value')} diarios.`,
    'uma-override': (p) => `Se usó una UMA capturada manualmente: ${s(p, 'value')} diarios.`,
    'tax-estimate': () =>
      'Partes exentas de ISR estimadas con la UMA (LISR art. 93 fr. XIII y XIV; la ley dice salario mínimo y se aplica la UMA por la desindexación de 2016). La retención real depende de LISR arts. 95 y 96 y de tus demás ingresos del año: valida con tu contador.',
    'tax-uma-unavailable': () =>
      'No hay UMA oficial cargada para la fecha de terminación; captura el valor para estimar las partes exentas de ISR.',
  },
  en: {
    'vacation-table-before-2023': (p) =>
      `Vacation days use the former table of LFT art. 76 (6 days in the first year): the termination predates January 1, 2023, when the reform took effect (DOF 2022-12-27, first and second transitory articles). Service year ${s(p, 'year')}: ${s(p, 'days')} days.`,
    'vacation-year-across-reform': (p) =>
      `The service year being paid started before January 1, 2023. The new table was applied to the whole year (${s(p, 'used')} days), because the reform covers contracts in force on that date when it favors the worker (DOF 2022-12-27, second transitory article). This is debatable: splitting the year between both tables gives ${s(p, 'other')} days.`,
    'vacation-advance-check': (p) =>
      `${s(p, 'taken')} days taken in advance were deducted from service year ${s(p, 'year')}, ${s(p, 'open') ? 'still in progress' : 'completed on the end date'}. If those days belonged to an earlier, already completed year (the usual case: LFT arts. 76 and 81), they are not deducted: leave that field empty and the total rises by ${s(p, 'amount')}.`,
    'prior-vacation-unusual': (p) =>
      `${s(p, 'given')} pending vacation days were entered; by law all completed years add up to ${s(p, 'legal')}. Check the figure unless the contract grants more. Part of it may be time-barred (LFT art. 516).`,
    'minimum-wage-unavailable': (p) =>
      `No official minimum wage is bundled for ${s(p, 'date')}: the salary was not checked against the minimum. Enter it under "Debatable points and scenarios".`,
    'commissions-as-salary': (p) =>
      `Commissions (monthly average of ${s(p, 'average')}) were added to the daily salary, now ${s(p, 'daily')}, for every item: LFT art. 289, average of the last year or of the time worked if shorter. This reading is pending validation: if they only integrated the salary (art. 84), the total would be ${s(p, 'other')}. If your pay is variable and you are not a sales agent, the average is that of the 30 days actually worked before the end date (art. 89, 2nd paragraph).`,
    'commissions-only': (p) =>
      `The salary is made of commissions only: their monthly average (${s(p, 'average')}) was taken as the daily salary, ${s(p, 'daily')}, for every item (LFT art. 289, average of the last year or of the time worked if shorter). Its reach for aguinaldo, vacation and vacation premium is pending validation. If your pay is variable and you are not a sales agent, the average is that of the 30 days actually worked before the end date (art. 89, 2nd paragraph).`,
    'commissions-check': (p) =>
      `Other benefits (${s(p, 'other')} a month) only count toward the integrated salary, not toward aguinaldo, vacation or vacation premium. If they include sales commissions, LFT art. 289 takes their yearly average as daily salary: enter them under "Commissions" to see that reading.`,
    'integrated-below-legal': (p) =>
      `The SDI entered (${s(p, 'sdi')}) is lower than the one that results from the legal minimum benefits alone (${s(p, 'floor')}; LFT arts. 80, 84, 87 and 89). Do not use the IMSS contribution base if it leaves items out or is capped (LSS arts. 27 and 28).`,
    'integrated-below-benefits': (p) =>
      `The SDI entered (${s(p, 'sdi')}) is lower than the one that results from the benefits you entered (${s(p, 'estimate')}; LFT arts. 84 and 89). With that SDI the total would be ${s(p, 'total')}. Check which one is right: the one registered with IMSS may leave items out or be capped (LSS arts. 27 and 28).`,
    'salary-at-payment-date': (p) =>
      `The three months and the back pay use the salary on the end date (SDI ${s(p, 'sdi')}), because LFT art. 89 looks at the day the right arises. Art. 48 says "a la fecha en que se realice el pago" (on the date of payment): if the salary of the position rises before you are paid, the amount could be higher. Pending validation.`,
    'leap-day-anniversary': (p) =>
      `You were hired on a February 29 and the end date falls right on the 15-year limit. Anniversaries are counted on February 28 here, so the 15 years are complete and the seniority premium is owed (${s(p, 'amount')}). Counting them on March 1, one day would be missing and it would not be owed (LFT art. 162 fr. III). The law does not settle it: have it checked.`,
    'integrated-disproportionate': (p) =>
      `The SDI entered (${s(p, 'sdi')}) is more than twice the one estimated from the salary (${s(p, 'estimate')}; daily salary ${s(p, 'daily')}). Check that it is daily, not weekly, biweekly or monthly.`,
    'other-benefits-ignored': (p) =>
      `Other benefits (${s(p, 'other')} a month) were not added because you entered an SDI, which is assumed to include them.`,
    'aguinaldo-paid-exceeds-due': (p) =>
      `The aguinaldo already paid (${s(p, 'paid')}) exceeds the amount due for the time worked this year (${s(p, 'due')}). Set to zero; the excess is not deducted from other items.`,
    'aguinaldo-check-paid': (p) =>
      `The ${p['worked'] === p['length'] ? `full ${s(p, 'year')} aguinaldo` : `${s(p, 'year')} aguinaldo, pro-rated for ${s(p, 'worked')} of ${s(p, 'length')} days,`} is included: ${s(p, 'due')}. It must be paid before December 20 (LFT art. 87): if it was already paid, enter it under "Aguinaldo already paid this year" so it is not counted twice.`,
    'seniority-from-1970': (p) =>
      `Hired before May 1, 1970: on dismissal or justified separation, the seniority premium only counts the years from that date (${s(p, 'years')}; LFT, fifth transitory article of 1970, fr. V).`,
    'worker-rescission-requirements': () =>
      'Rescission caused by the employer requires leaving within 30 days of the cause (LFT art. 52); the action to leave expires one month after learning of it (art. 517 fr. II). The cause must be proven: otherwise no indemnity is owed and it is treated as voluntary separation, with the seniority premium only from 15 years on (tesis aislada reg. 818598).',
    'twenty-days-omitted-rescission': (p) =>
      `You removed the 20 days per year (${s(p, 'amount')}), but the law does grant them in a rescission caused by the employer (LFT arts. 50 fr. II and 52). The total is incomplete if the cause is proven.`,
    'litigation-before-2012': () =>
      'The litigation scenario was not computed: before December 1, 2012 back pay had neither the 12-month cap nor the 2% interest (LFT art. 48, reform DOF 2012-11-30), and this tool only models the current rule.',
    'tax-before-uma': () =>
      'ISR-exempt portions were not estimated: the termination predates the UMA (decree DOF 2016-01-27) and the exemption was measured in another unit.',
    'salary-below-minimum': (p) =>
      `The daily salary (${s(p, 'daily')}) is below the zone minimum wage (${s(p, 'mw')}). Unless the workday is reduced, nobody may earn less than the minimum for a workday (LFT art. 90): check for unpaid salary differences. The whole total uses that salary: if you worked the full workday, it is too low${s(p, 'total') ? `; with the minimum wage it would be ${s(p, 'total')}` : ''}.`,
    'aguinaldo-raised-to-minimum': (p) =>
      `${s(p, 'given')} aguinaldo days were entered; the law requires at least 15 (LFT art. 87), so 15 were used.`,
    'premium-raised-to-minimum': (p) =>
      `A ${s(p, 'given')}% vacation premium was entered; the law requires at least 25% (LFT art. 80), so 25% was used.`,
    'vacation-taken-exceeds-accrued': (p) =>
      `Vacation days taken in advance (${s(p, 'taken')}) exceed the accrued days (${s(p, 'accrued')}). Set to zero, and the excess was not deducted from other items. This is a criterion, not an express rule: the employer could claim an overpayment, which LFT art. 110, fr. I, allows to deduct within limits; art. 33 voids any waiver of earned benefits.`,
    'confirm-pending-vacations': (p) =>
      `This assumes NO vacation days are pending from already completed service years. The last one (service year ${s(p, 'year')}) granted ${s(p, 'days')} days by law: if they were not taken, ${s(p, 'amount')} is missing, premium included. Enter them under "Vacation from completed years". The claim expires after one year (LFT art. 516); check when that period starts, since it relates to the six-month window to take them (art. 81).`,
    'integrated-salary-estimated': (p) =>
      `The integrated daily salary (SDI) was estimated from aguinaldo and vacation premium${s(p, 'other') ? ' plus other benefits' : ''} (factor ${s(p, 'factor')}). If you receive bonuses, vouchers or other benefits (LFT art. 84), enter them or use your actual SDI.`,
    'seniority-premium-base': (p) =>
      p['base'] === 'integrated'
        ? 'Seniority premium on the integrated salary (tesis aislada reg. 243324). Other tesis disagree (reg. 242881, 215596, 248481) and there is no binding precedent: debatable.'
        : 'Seniority premium on the ordinary daily salary. There is no binding precedent on whether the integrated salary applies: tesis aisladas reg. 242881, 215596 and 248481 exclude it, reg. 243324 includes it. You can switch it in the options.',
    'seniority-cap-applied': (p) =>
      `The seniority premium was capped at twice the zone minimum wage: ${s(p, 'cap')} per day (LFT arts. 162 fr. II, 485, 486; jurisprudencia 2a./J. 48/2011).`,
    'seniority-floor-applied': (p) =>
      `The salary for the seniority premium was raised to the zone minimum wage, ${s(p, 'floor')} (LFT art. 485).`,
    'seniority-not-due': (p) =>
      `No seniority premium: on voluntary separation it is owed only after 15 years of service (LFT art. 162 fr. III). Service: ${s(p, 'years')} years.`,
    'mutual-agreement-voluntary': () =>
      'Mutual agreement was treated as voluntary separation for the seniority premium (tesis aislada reg. 243325). If the employer actually decided the separation, the premium is owed regardless of tenure (LFT art. 162 fr. III; jurisprudencia reg. 243029, by analogy): change it in the options.',
    'mutual-agreement-employer': () =>
      'Mutual agreement was treated as an employer-initiated separation: the seniority premium is owed regardless of tenure (LFT art. 162 fr. III; jurisprudencia reg. 243029, applied by analogy: it covers dismissal and justified separation, not agreements). Make sure the facts support it.',
    'justified-dismissal-notice': (p) =>
      p['authority'] === 'junta-2006'
        ? 'A justified dismissal required a written notice stating the date and cause; if the worker refused it, it had to be filed with the Junta de Conciliación y Arbitraje within the next five days. Without notice the dismissal was deemed unjustified (LFT art. 47, text in force on the end date).'
        : p['authority'] === 'junta'
          ? 'A justified dismissal required a written notice stating the conduct and dates, handed over at dismissal or filed with the Junta de Conciliación y Arbitraje within five business days. Without notice the dismissal was unjustified (LFT art. 47, text in force on the end date).'
          : `A justified dismissal requires a written notice stating the conduct and dates, handed over at dismissal or filed with the labor court${p['authority'] === 'transition' ? ' (or with the Junta de Conciliación y Arbitraje where the court was not open yet)' : ''} within five business days; without it the dismissal is presumed unjustified (LFT art. 47).`,
    'reinstatement-alternative': (p) =>
      `After an unjustified dismissal the worker may claim reinstatement instead of the indemnity (LFT art. 48). The deadline to sue is two months (art. 518)${
        p['authority'] === 'tribunal'
          ? ', and conciliation at the Centro de Conciliación comes first (art. 684-B)'
          : p['authority'] === 'transition'
            ? ', and conciliation at the Centro de Conciliación came first (art. 684-B) or, where it was not open yet, the claim went straight to the Junta de Conciliación y Arbitraje (DOF 2019-05-01, eighth transitory article)'
            : '; on the end date claims were filed with the Junta de Conciliación y Arbitraje'
      }.`,
    'three-months-as-90-days': () =>
      'Three months were taken as 90 days: a month is 30 days under art. 89 (reasoning of jurisprudencia PR.L.CS. J/26 L (11a.), applied by analogy).',
    'twenty-days-not-included': () =>
      'The 20 days per year were not included: after an unjustified dismissal they are owed when the employer refuses reinstatement in the cases of art. 49 (arts. 49 and 50 fr. II), or when agreed in a settlement. You can turn them on in the options.',
    'twenty-days-conditional': () =>
      'The 20 days per year were included. After an unjustified dismissal they are owed when the employer refuses reinstatement in the cases of art. 49 (arts. 49 and 50 fr. II), or when agreed; if the worker is reinstated, they are not paid.',
    'twenty-days-by-agreement': () =>
      'The 20 days per year were included although the law does not require them for this reason: treat them as a negotiated amount, not a legal minimum.',
    'twenty-days-proportional': () =>
      'The 20 days per year were pro-rated for the fraction of a year (jurisprudencia PR.L.CS. J/37 L (11a.), binding in the Centro-Sur region).',
    'litigation-scenario': () =>
      'Litigation scenario: back pay and interest only arise if a court rules against the employer, and the amount depends on how long the trial lasts. Interest is simple interest at 2% per month on 15 months of integrated salary from month 13 on (reading "capitalizable al momento del pago" in art. 48 as no compounding before payment). It is an estimate, not an amount due today.',
    'litigation-not-applicable': () =>
      'Back pay is only computed for unjustified dismissal or rescission caused by the employer; the litigation scenario was skipped.',
    'minimum-wage-override': (p) => `A manually entered minimum wage was used: ${s(p, 'value')} per day.`,
    'uma-override': (p) => `A manually entered UMA was used: ${s(p, 'value')} per day.`,
    'tax-estimate': () =>
      'ISR-exempt portions estimated with the UMA (LISR art. 93 fr. XIII and XIV; the statute says minimum wage, and the UMA applies since the 2016 de-indexation). Actual withholding depends on LISR arts. 95 and 96 and your other income for the year: check with an accountant.',
    'tax-uma-unavailable': () =>
      'No official UMA is bundled for the end date; enter it to estimate the ISR-exempt portions.',
  },
};
