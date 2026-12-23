<p align="center">
  <a href="https://pivotek.mx"><img src="assets/pivotek-logo.svg" alt="PIVOTEK" width="200"></a>
</p>

<p align="right"><a href="README.md">English</a> · <strong>Español</strong></p>

<p align="center">
  <img src="assets/banner.svg" alt="finiquito-mx: finiquito y liquidación con fundamento. Un recibo lista aguinaldo, vacaciones, prima vacacional, prima de antigüedad e indemnización de tres meses, cada uno con su artículo, por un total de $163,006.86." width="100%" />
</p>

<p align="center">
  <a href="https://github.com/BEG-lag/finiquito-mx/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/BEG-lag/finiquito-mx/actions/workflows/ci.yml/badge.svg" /></a>
  <img alt="Cero dependencias en tiempo de ejecución" src="https://img.shields.io/badge/runtime%20deps-0-cfff45?labelColor=0a0c10" />
  <img alt="TypeScript estricto" src="https://img.shields.io/badge/TypeScript-strict-7fd8ff?labelColor=0a0c10" />
  <a href="LICENSE"><img alt="Licencia MIT" src="https://img.shields.io/badge/license-MIT-eceee6?labelColor=0a0c10" /></a>
</p>

<!-- demo:start -->
<p align="center">
  <img src="assets/demo.gif" alt="Grabación de pantalla de la calculadora en vivo: se limpia el ejemplo, se captura el caso del README (ingreso 2019-03-01, despido 2026-10-31, $25,000 mensuales, despido injustificado) y el desglose suma $163,006.86, cada concepto con su artículo." width="100%">
</p>
<p align="center"><sub>Grabación real de <a href="https://beg-lag.github.io/finiquito-mx/">la app en vivo</a>. <a href="assets/demo.mp4">Versión MP4</a>.</sub></p>
<!-- demo:end -->

# finiquito-mx

**Calculadora rigurosa y probada de finiquito y liquidación conforme a la Ley Federal del Trabajo.**
Una biblioteca en TypeScript y una calculadora web estática. Cada concepto trae su fórmula y el artículo que lo fundamenta, y cada punto debatible es una opción explícita, no una decisión escondida.

- **Exacta al centavo.** Sin punto flotante: todas las cantidades son fracciones exactas sobre `BigInt` y se redondean una sola vez por concepto, con reglas documentadas.
- **Cita sus fuentes.** Cada concepto lleva su fundamento (LFT, CPEUM, LISR) y los criterios judiciales en que se apoya. El salario mínimo y la UMA llevan su fecha de publicación en el DOF.
- **Honesta con las zonas grises.** Donde los tribunales no coinciden, la calculadora lo dice y te deja elegir (salario base de la prima de antigüedad, mutuo acuerdo, los 20 días por año, escenario de juicio).
- **Privada por diseño.** El cálculo corre completo en tu navegador y funciona sin conexión. Los datos viajan en el enlace después de `#`, la parte que el navegador no envía al servidor, y son sólo fechas y números. Quien reciba el enlace sí los ve.

**Pruébala:** https://beg-lag.github.io/finiquito-mx/

<p align="center">
  <img src="assets/screenshot-desktop.png" alt="La calculadora web: a la izquierda el formulario (fechas, salario, motivo de terminación) y a la derecha el desglose, con total de $163,006.86 y cada concepto con su fórmula y su artículo." width="100%" />
</p>

<details>
<summary>Más capturas: teléfono, inglés, escenario de juicio y tabla de ISR</summary>

<p align="center">
  <img src="assets/screenshot-mobile-form.png" alt="Formulario en teléfono." width="32%" />
  <img src="assets/screenshot-mobile-result.png" alt="Desglose en teléfono." width="32%" />
</p>
<p align="center">
  <img src="assets/screenshot-result-en.png" alt="Resultado en inglés con escenario de juicio, notas del cálculo y tabla de partes exentas de ISR." width="70%" />
</p>
</details>

## Contenido

- [Inicio rápido](#inicio-rápido)
- [Ejemplo resuelto](#ejemplo-resuelto)
- [Cómo funciona](#cómo-funciona)
- [Reglas y fundamento](#reglas-y-fundamento)
- [Criterios debatibles, como opciones](#criterios-debatibles-como-opciones)
- [Redondeo](#redondeo)
- [Datos oficiales: salario mínimo y UMA](#datos-oficiales-salario-mínimo-y-uma)
- [Limitaciones](#limitaciones)
- [Desarrollo](#desarrollo)
- [Aviso](#aviso)
- [Autor](#autor)

## Inicio rápido

### Biblioteca

Todavía no está publicada en npm. Se instala desde GitHub (se compila al instalar):

```bash
npm install github:BEG-lag/finiquito-mx
```

```ts
import { calculateSeverance } from 'finiquito-mx';

const resultado = calculateSeverance({
  startDate: '2019-03-01',
  endDate: '2026-10-31',
  salary: { amount: '25000', period: 'monthly' },
  reason: 'unjustified-dismissal', // resignation | mutual-agreement | justified-dismissal | worker-rescission
  zone: 'general', // o 'zlfn' (Zona Libre de la Frontera Norte)
});

resultado.totals.total.formatted; // '$163,006.86'
resultado.items[3];
// {
//   id: 'seniority-premium',
//   label: 'Prima de antigüedad',
//   amount: { centavos: 5800188, amount: '58001.88', formatted: '$58,001.88' },
//   formula: '12 días × (7 + 245/365) años × $630.08 (tope: 2 × SM $315.04)',
//   legalBasis: ['LFT art. 162', 'LFT art. 485', 'LFT art. 486'],
//   criteria: ['2a./J. 48/2011 (reg. 162319)', 'Jurisprudencia 4a. Sala (reg. 243041)', ...],
//   ...
// }
resultado.notices; // explicaciones y advertencias, por ejemplo por qué no se incluyeron los 20 días por año
```

Todo está tipado: `SeveranceInput`, `SeveranceResult`, `LineItem`, `Notice`, `TaxEstimate`. Una captura inválida o imposible lanza `SeveranceInputError` con el `field` que falló y, cuando hace falta explicar más, un `code`. Las etiquetas, fórmulas y notas salen en español por omisión; con `{ locale: 'en' }` salen en inglés.

<details>
<summary>Todos los datos de entrada</summary>

| Campo | Significado | Por omisión |
|---|---|---|
| `startDate`, `endDate` | Primer y último día de trabajo, `AAAA-MM-DD` | obligatorio |
| `salary.amount`, `salary.period` | Salario ordinario y su periodo: `daily`, `weekly`, `biweekly`, `monthly` | obligatorio |
| `salary.commissionsMonthlyAverage` | Comisiones: promedio mensual del último año, o del tiempo trabajado si es menor (art. 289). Se suma al salario diario de todos los conceptos. Si sólo hay comisiones, `salary.amount` va en 0. Criterio por validar | 0 |
| `reason` | `resignation` (renuncia), `mutual-agreement` (mutuo acuerdo), `justified-dismissal` (despido justificado), `unjustified-dismissal` (despido injustificado), `worker-rescission` (rescisión por causa del patrón) | obligatorio |
| `zone` | `general` o `zlfn` | `general` |
| `benefits.aguinaldoDays` | Días de aguinaldo si son más de los 15 legales | 15 |
| `benefits.vacationPremiumPercent` | Prima vacacional si es mayor al 25% legal | 25 |
| `benefits.otherMonthly` | Otras prestaciones que integran el salario (art. 84), mensuales. Sólo entran al SDI | 0 |
| `benefits.integratedDailySalary` | Tu SDI real; sustituye la estimación. Menor que el salario diario es error; desproporcionado o menor al que dan las prestaciones capturadas, aviso | estimado |
| `pending.wageDays` | Días trabajados y no pagados | 0 |
| `pending.vacationDaysFromPriorYears` | Días de periodos ya cumplidos y pendientes de disfrutar. Se suman | 0 |
| `pending.vacationDaysTakenThisYear` | Días tomados por adelantado, a cuenta del año de servicio que aún no termina. Se restan. Los que se disfrutaron este año pero eran del periodo anterior no van aquí | 0 |
| `pending.aguinaldoPaid` | Aguinaldo del año de terminación ya pagado, en pesos. Se descuenta, y usa primero la exención de 30 UMA | 0 |
| `options.seniorityPremiumBase` | `daily` (cuota diaria) o `integrated` (integrado) | `daily` |
| `options.mutualAgreementTreatedAs` | `voluntary` o `employer-initiated` | `voluntary` |
| `options.includeTwentyDaysPerYear` | Incluir el art. 50 fr. II | `true` sólo en `worker-rescission` |
| `options.litigationMonths` | Meses de juicio para el escenario de salarios vencidos | ninguno |
| `options.taxEstimate` | Estimar partes exentas de ISR | `true` |
| `indicators.minimumWageDaily`, `indicators.umaDaily` | Valores manuales para fechas fuera de las tablas o un salario mínimo profesional | tablas oficiales |

</details>

### Calculadora web

```bash
npm install
npm run dev        # http://localhost:5173
npm run build:web  # sitio estático en web-dist/, publicable en cualquier lado
```

El resultado es una carpeta estática, sin servidor propio y sin peticiones a terceros: las fuentes van incluidas y un service worker guarda la app para usarla sin conexión. Con conexión, la página se pide siempre primero a la red, para que nadie se quede con una versión anterior. La URL se actualiza mientras capturas (`#i=2019-03-01&f=2026-10-31&s=25000&p=m&m=inj`), así que puedes compartir un cálculo sin nombres. Lo que va después de `#` no llega al servidor. Los enlaces anteriores, con `?`, se siguen leyendo: la primera vez que se abren el servidor sí recibe esos datos, y la página los pasa de inmediato a `#`.

Los importes se escriben con coma para miles y punto para decimales (`25,000.50`). Lo que admite dos lecturas (`25000,50`, `25.000`) se rechaza con un aviso, en el formulario y en los enlaces. "Imprimir o guardar PDF" genera un desglose limpio en blanco y negro.

## Ejemplo resuelto

Despido injustificado de una persona que ingresó el 2019-03-01 y fue despedida el 2026-10-31, con salario de $25,000 mensuales en la zona general, más un escenario de 18 meses de juicio. El bloque siguiente lo genera [`scripts/readme-example.ts`](scripts/readme-example.ts) a partir de la biblioteca, y una prueba falla si este README se desfasa.

<!-- example:start (generated by scripts/readme-example.ts, do not edit) -->
Antigüedad: 7 años, 245 días (7.6712) · salario diario $833.33 · salario diario integrado (estimado) $880.13 · salario mínimo general 2026 $315.04

| Concepto | Fórmula | Fundamento | Importe |
|---|---|---|---:|
| Aguinaldo proporcional | `15 días × 304/365 (días trabajados en 2026) × $833.33` | LFT art. 87 | $10,410.92 |
| Vacaciones proporcionales | `22 días (año de servicio 8) × 245/365 × $833.33` | LFT art. 76, LFT art. 79 | $12,305.89 |
| Prima vacacional | `25% × $12,305.89 (pago de vacaciones)` | LFT art. 80 | $3,076.47 |
| Prima de antigüedad | `12 días × (7 + 245/365) años × $630.08 (tope: 2 × SM $315.04)` | LFT art. 162, LFT art. 485, LFT art. 486 | $58,001.88 |
| Indemnización constitucional (3 meses) | `90 días (3 meses de 30 días) × $880.13 (SDI)` | CPEUM art. 123 A fr. XXII, LFT art. 48, LFT art. 89 | $79,211.70 |
| **Total (finiquito + liquidación)** | | | **$163,006.86** |
| _Salarios vencidos (escenario de juicio)_ | `min(18, 12) meses × 30 días × $880.13 (SDI)` | LFT art. 48 | _$316,846.80_ |
| _Intereses sobre 15 meses de salario (escenario de juicio)_ | `2% × 6 meses × (15 meses × 30 días × $880.13)` | LFT art. 48 | _$47,527.02_ |
| _Con el escenario de 18 meses de juicio (estimación)_ | | | _$527,380.68_ |

Partes exentas de ISR (LISR art. 93, UMA 2026 de $117.31): aguinaldo $3,519.30 (tope 30 UMA), prima vacacional $1,759.65 (tope 15 UMA), pagos por separación $84,463.20 (tope 90 UMA × 8 años). Lo demás está gravado.
<!-- example:end -->

Fíjate en lo que **no** hace: no suma los 20 días por año (sólo proceden si el patrón se niega a reinstalar en los casos del art. 49, o si se pactan) y topa la prima de antigüedad en el doble del salario mínimo ($630.08 en lugar de $833.33). Son errores frecuentes en calculadoras en línea. El cálculo a mano de este caso, renglón por renglón, está en [`test/worked-examples.test.ts`](test/worked-examples.test.ts) junto con otros cinco casos.

## Cómo funciona

```mermaid
flowchart TD
  IN["Datos: fechas, salario y periodo, motivo, zona, prestaciones"] --> SD["Salario diario SD<br/>mensual / 30, semanal / 7 (art. 89)"]
  IN --> ST["Antigüedad<br/>años cumplidos + fracción exacta"]
  ST --> VD["Días de vacaciones del año de servicio<br/>(art. 76, tabla según la fecha)"]
  SD --> SDI["Salario integrado SDI<br/>SD × (1 + aguinaldo/365 + vacaciones × prima/365) + otras/30<br/>(arts. 84 y 89)"]
  VD --> SDI
  SD --> FIN["Finiquito: prestaciones devengadas<br/>salarios pendientes (82, 88) · aguinaldo (87)<br/>vacaciones (76, 79) · prima vacacional (80)"]
  VD --> FIN
  IN --> R{"Motivo de terminación"}
  R -->|"cualquier despido, rescisión del trabajador<br/>o retiro voluntario con 15 años o más"| PA["Prima de antigüedad<br/>12 días × años × base entre SM y 2 SM<br/>(arts. 162, 485 y 486)"]
  R -->|"despido injustificado o<br/>rescisión del trabajador"| TM["3 meses = 90 días × SDI<br/>(CPEUM 123 A XXII; LFT 48, 50 fr. III)"]
  R -->|"rescisión del trabajador, u opción"| TD["20 días × años × SDI<br/>(art. 50 fr. II)"]
  TM -.->|"escenario opcional"| LIT["Salarios vencidos hasta 12 meses<br/>+ 2% mensual sobre 15 meses (art. 48)"]
  SDI --> TM
  SDI --> TD
  FIN --> TOT["Totales: suma de conceptos redondeados"]
  PA --> TOT
  TM --> TOT
  TD --> TOT
  LIT -.-> TOT
  TOT -.->|"opcional"| ISR["Partes exentas de ISR con la UMA<br/>(LISR art. 93)"]
```

El núcleo es una función pura, [`calculateSeverance`](src/calculate.ts), sobre tres módulos pequeños: aritmética racional exacta ([`src/rational.ts`](src/rational.ts)), fechas civiles sin zonas horarias ([`src/dates.ts`](src/dates.ts)) y las tablas de datos oficiales ([`src/data/indicators.ts`](src/data/indicators.ts)).

## Reglas y fundamento

Texto de la Ley Federal del Trabajo cotejado con la versión vigente de la Cámara de Diputados, última reforma publicada en el DOF el 14-05-2026.

| Concepto | Regla implementada | Fundamento |
|---|---|---|
| Salario diario | Mensual / 30, semanal / 7; quincenal / 15 (por analogía con el mes de 30 días) | LFT art. 89 |
| Salario diario integrado (SDI) | SD × (1 + días de aguinaldo / 365 + días de vacaciones × % de prima / 365) + otras prestaciones mensuales / 30. Puedes capturar tu SDI real | LFT arts. 84 y 89 |
| Salarios pendientes | Días no pagados × SD | LFT arts. 82 y 88 |
| Aguinaldo | Días anuales (mínimo 15) × días trabajados en el año calendario / 365 (366 en bisiestos) × SD | LFT art. 87 |
| Vacaciones | Días del año de servicio en curso × fracción transcurrida − días tomados por adelantado, × SD. Si la terminación cierra un año completo, se paga el periodo completo de ese año. Los días de periodos ya cumplidos y no disfrutados se capturan | LFT arts. 76, 79 y 81 |
| Prima vacacional | Al menos 25% del pago de vacaciones | LFT art. 80 |
| Prima de antigüedad | 12 días × años de servicio (fracción proporcional) × salario base, con piso de un salario mínimo y tope de dos de la zona. Procede en todo despido (justificado o no), en la rescisión por el trabajador y, en el retiro voluntario, sólo con 15 años o más | LFT arts. 162, 485 y 486; 2a./J. 48/2011 (reg. 162319); jurisprudencias reg. 243041 (pago proporcional) y reg. 243029 (sin requisito de 15 años en el despido); art. 5o. transitorio de 1970, fr. V (ingresos anteriores al 01-05-1970: en despido o separación justificada se cuenta desde esa fecha) |
| Indemnización constitucional | 3 meses = 90 días × SDI, en despido injustificado (si se elige indemnización en vez de reinstalación) o rescisión por el trabajador | CPEUM art. 123 A fr. XXII; LFT arts. 48, 50 fr. III, 52 y 89; PR.L.CS. J/26 L (11a.) por analogía |
| 20 días por año | 20 días × años (fracción proporcional) × SDI. Obligatoria en la rescisión por el trabajador (si la quitas, el resultado lo advierte); en el despido injustificado sólo si el patrón se niega a reinstalar (art. 49) o si se pacta | LFT arts. 49, 50 fr. II y 52; PR.L.CS. J/37 L (11a.) (reg. 2027249) |
| Salarios vencidos | Escenario: min(meses, 12) × 30 × SDI | LFT art. 48, párrafo segundo; PR.L.CS. J/26 L (11a.) (reg. 2026784) |
| Intereses | Escenario: 2% × (meses − 12) × 15 meses × 30 × SDI, interés simple | LFT art. 48, párrafo tercero; tesis V.3o.C.T.19 L (10a.) (reg. 2021747) |
| Partes exentas de ISR | Aguinaldo hasta 30 UMA; prima vacacional hasta 15 UMA; prima de antigüedad e indemnizaciones hasta 90 UMA por año de servicio (fracción de más de seis meses cuenta como año). Salarios, vacaciones y salarios vencidos están gravados | LISR art. 93 fr. XIII y XIV; decreto de desindexación (DOF 27-01-2016) |

Tabla de vacaciones de la reforma de 2022 (vigente desde el 1 de enero de 2023), en [`src/rules.ts`](src/rules.ts):

| Año de servicio | 1 | 2 | 3 | 4 | 5 | 6-10 | 11-15 | 16-20 | 21-25 | 26-30 | 31-35 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Días | 12 | 14 | 16 | 18 | 20 | 22 | 24 | 26 | 28 | 30 | 32 |

Si la terminación es anterior al 1 de enero de 2023 se usa la tabla previa, y el resultado lo dice:

| Año de servicio | 1 | 2 | 3 | 4 | 5-9 | 10-14 | 15-19 | 20-24 |
|---|---|---|---|---|---|---|---|---|
| Días | 6 | 8 | 10 | 12 | 14 | 16 | 18 | 20 |

## Criterios debatibles, como opciones

| Punto | Por omisión | Alternativa | Por qué es debatible |
|---|---|---|---|
| Comisiones (art. 289) | Lo capturado en otras prestaciones sólo integra el SDI, y el resultado avisa | `salary.commissionsMonthlyAverage`: el promedio se suma al salario diario de todos los conceptos, y se muestra el total de la otra lectura | El art. 289 fija el salario diario de los agentes de comercio con el promedio del último año. Falta validar su alcance para aguinaldo, vacaciones y prima vacacional. |
| Salario de los tres meses y de los salarios vencidos | El del día de la baja | ninguna; el resultado lo avisa | El art. 89 toma el salario del día en que nace el derecho. El art. 48 dice "a la fecha en que se realice el pago": un aumento posterior podría subir el importe. |
| Vacaciones adelantadas en exceso | El excedente no se descuenta | ninguna | El art. 110, fr. I, permite descontar pagos en exceso, con límites; el art. 33 anula la renuncia a prestaciones devengadas. |
| Ingreso un 29 de febrero | El aniversario se cuenta el 28 de febrero en años no bisiestos | ninguna; se avisa cuando eso decide la prima de antigüedad | La ley no lo resuelve. Con el 1 de marzo, los 15 años se cumplen un día después. |
| Año de servicio que cruza el 1 de enero de 2023 | Tabla nueva para todo el año de servicio | ninguna; el aviso muestra los días que resultan por tramos | El decreto (DOF 27-12-2022, transitorio Segundo) aplica la reforma a los contratos vigentes en esa fecha si favorece a la persona trabajadora, pero no dice cómo tratar el año en curso. |
| Salario base de la prima de antigüedad | Cuota diaria (`daily`) | `integrated` | No hay jurisprudencia. Las tesis aisladas reg. 242881, 215596 y 248481 excluyen el salario integrado; la reg. 243324 lo incluye. Con salarios mayores a dos mínimos, el tope vuelve irrelevante la elección. |
| Mutuo acuerdo (art. 53 fr. I) | Se trata como retiro voluntario: la prima requiere 15 años (tesis aislada reg. 243325) | `employer-initiated`: la prima procede sin importar la antigüedad (art. 162 fr. III; jurisprudencia reg. 243029, por analogía) | Depende de quién decidió en los hechos la separación. La reg. 243029 habla de rescisión con o sin justificación y de separación justificada, no de convenios. |
| 20 días por año en el despido injustificado | No se incluyen | `includeTwentyDaysPerYear: true` | Sólo proceden si el patrón se niega a reinstalar en los casos del art. 49, o si se negocian. En la rescisión por el trabajador se incluyen solos (art. 52). |
| Meses de juicio | Sin escenario | `litigationMonths` | Los salarios vencidos dependen de una condena y de cuánto dure el juicio. Se muestran aparte y marcados como estimación. |
| Intereses "capitalizable al momento del pago" | Interés simple | ninguna | Se lee como que no hay capitalización antes del pago. |
| Tres meses | 90 días | captura un SDI o salario conocido | El mes es de 30 días según el art. 89 (PR.L.CS. J/26 L (11a.), por analogía). La tesis I.13o.T.265 L (reg. 164585) cuenta los días efectivamente laborados en jornadas reducidas. |
| Vacaciones cuando la terminación cierra un año completo | Se paga el periodo completo de ese año | ninguna | Ya se generó y no pudo disfrutarse. |
| Jurisprudencia regional | Se aplica | ninguna | Los criterios PR.L.CS. obligan en la Región Centro-Sur (Pleno Regional); fuera de ella orientan. |
| Salario mínimo o UMA para el tope de la prima | Salario mínimo | ninguna | Los arts. 485 y 486 hablan de salario mínimo; la tesis III.2o.T.62 L (11a.) (reg. 2028637) confirma que no es la UMA. |

Los criterios judiciales se citan por su registro digital en el Semanario Judicial de la Federación. Verifica su vigencia antes de citarlos en un escrito.

## Redondeo

1. El salario diario (salario / días del periodo) y el salario diario integrado se redondean a centavos, como los expresan la nómina y los tribunales.
2. Los días y proporciones (304/365, 7 + 245/365 años) se mantienen como fracciones exactas.
3. Cada concepto se calcula exacto y se redondea **una vez**, al centavo, con medio hacia arriba (alejándose de cero).
4. La prima vacacional es un porcentaje del pago de vacaciones ya redondeado, así que la fórmula se reproduce con los números que muestra.
5. Los totales son sumas de conceptos redondeados: la tabla siempre cuadra.

## Datos oficiales: salario mínimo y UMA

Valores cotejados con sus publicaciones oficiales el 23-12-2026. Viven en [`src/data/indicators.ts`](src/data/indicators.ts) con su fuente; para fechas fuera de estas tablas hay que capturar el valor, nunca se adivina, y el resultado avisa que falta.

| Indicador | Valor diario | Vigencia | Publicación | Fuente |
|---|---|---|---|---|
| Salario mínimo 2027, zona general | $348.12 | 01-01-2027 a 31-12-2027 | DOF 21-12-2026 | [Resolución CONASAMI](https://dof.gob.mx/nota_detalle.php?codigo=5808309&fecha=21/12/2026) ([SIDOF](https://sidof.segob.gob.mx/notas/5808309)) |
| Salario mínimo 2027, Zona Libre de la Frontera Norte | $462.91 | 01-01-2027 a 31-12-2027 | DOF 21-12-2026 | la misma |
| Salario mínimo 2026, zona general | $315.04 | 01-01-2026 a 31-12-2026 | DOF 09-12-2025 | [Resolución CONASAMI](https://dof.gob.mx/nota_detalle.php?codigo=5775534&fecha=09/12/2025) |
| Salario mínimo 2026, Zona Libre de la Frontera Norte | $440.87 | 01-01-2026 a 31-12-2026 | DOF 09-12-2025 | la misma |
| Salario mínimo 2025, zona general | $278.80 | 01-01-2025 a 31-12-2025 | DOF 19-12-2024 | [Resolución CONASAMI](https://dof.gob.mx/nota_detalle.php?codigo=5745678&fecha=19/12/2024) |
| Salario mínimo 2025, ZLFN | $419.88 | 01-01-2025 a 31-12-2025 | DOF 19-12-2024 | la misma |
| UMA 2026 | $117.31 (mensual $3,566.22; anual $42,794.64) | 01-02-2026 a 31-01-2027 | DOF 09-01-2026 | [Aviso del INEGI](https://dof.gob.mx/nota_detalle.php?codigo=5778072&fecha=09/01/2026), [comunicado 1/26](https://www.inegi.org.mx/contenidos/saladeprensa/boletines/2026/uma/uma2026.pdf) |
| UMA 2025 | $113.14 | 01-02-2025 a 31-01-2026 | DOF 10-01-2025 | [Aviso del INEGI](https://dof.gob.mx/nota_detalle.php?codigo=5746930&fecha=10/01/2025) |
| UMA 2024 | $108.57 | 01-02-2024 a 31-01-2025 | DOF 10-01-2024 | [Copia del INEGI del aviso en el DOF](https://sc.inegi.org.mx/repositorioNormateca/UMA24.pdf) |
| Ley Federal del Trabajo | texto vigente | última reforma DOF 14-05-2026 | | [Cámara de Diputados](https://www.diputados.gob.mx/LeyesBiblio/pdf/LFT.pdf) |

La UMA cambia cada 1 de febrero, así que una terminación en enero usa la UMA del año anterior. La UMA que regirá desde el 1 de febrero de 2027 todavía no se publica [BRECHA DE DATO]: para terminaciones desde esa fecha no se estiman las partes exentas de ISR, y el resultado lo dice, salvo que captures `indicators.umaDaily`. Sin salario mínimo cargado (antes de 2025 o después de 2027), la prima de antigüedad requiere `indicators.minimumWageDaily`; en los demás casos el resultado avisa que no se revisó el mínimo.

## Limitaciones

- **Sólo relaciones por tiempo indeterminado.** No modela contratos por tiempo u obra determinados (art. 50 fr. I), plataformas digitales (arts. 291-A y siguientes, y 50 fr. IV), trabajo del hogar (arts. 331 a 343) ni otros regímenes especiales. La prima de antigüedad es para trabajadores de planta (art. 162).
- **El salario variable** lo promedias tú (art. 89, párrafo segundo: últimos 30 días efectivamente trabajados; en comisiones, art. 289: último año) y lo capturas como salario o en su campo.
- **El SDI es una estimación** salvo que captures el tuyo. El SDI real puede incluir conceptos que esta herramienta no ve.
- **ISR:** sólo se estiman las partes exentas. La retención real depende de los arts. 95 y 96 de la LISR y del resto de tus ingresos del año. No es asesoría fiscal.
- **No incluye:** PTU (que el convenio debe desglosar, art. 987), aguinaldo no pagado de años anteriores (art. 87), incapacidad (arts. 54 y 472 a 515), fondo de ahorro, IMSS/INFONAVIT, muerte del trabajador (art. 162 fr. V) ni la regla del 10% para diferir la prima en retiros voluntarios masivos (art. 162 fr. IV).
- **La prescripción** de vacaciones no disfrutadas y demás acciones (arts. 516 a 518) no se valida.
- **Rescisión por causa del patrón:** el resultado supone que la causa se prueba y que la separación fue dentro de los 30 días siguientes (arts. 52 y 517 fr. II). No lo verifica.
- **Terminaciones antiguas:** antes del 17-01-2006 hay error, porque las reglas no se cotejaron con un texto anterior de la LFT. Antes del 01-12-2012 no se calcula el escenario de juicio (los salarios vencidos no tenían tope) y antes del 28-01-2016 no se estiman exenciones (no existía la UMA).
- **Salario durante el juicio:** los tres meses y los salarios vencidos usan el salario a la fecha de terminación. El art. 48 habla del salario a la fecha en que se realice el pago, así que no se modelan aumentos durante un juicio largo.
- **Salarios mínimos profesionales** (2a./J. 49/2013, reg. 2003698): se capturan como valor manual; la tabla sólo trae el general y el de la ZLFN. Según esa jurisprudencia, también corresponden a actividades análogas a las de la lista de la CONASAMI, que no es taxativa.

## Desarrollo

```bash
npm install
npm run check        # tipos + lint + revisión de guiones largos + pruebas con cobertura + build
npm run test:watch
npm run example      # imprime el ejemplo del README desde el código
npm run readme:sync  # reescribe los bloques del ejemplo en ambos README
npm run build:web && npm run screenshots   # revisiones en navegador sin interfaz + capturas
```

- **Pruebas** ([`test/`](test)): 216 pruebas en 12 archivos, con cobertura de 100% en líneas. Incluyen seis ejemplos resueltos a mano con la aritmética en comentarios, casos límite (ingreso y baja el mismo día, años bisiestos e ingresos un 29 de febrero, exactamente 15 años, piso y tope del salario mínimo, cada opción, ambos idiomas), pruebas basadas en propiedades con [fast-check](https://fast-check.dev) (los totales cuadran, nada es negativo, más salario o más antigüedad nunca reduce el resultado, lo exento nunca supera lo bruto) pruebas del estado de la URL y pruebas de regresión de las dos revisiones del 23-12-2026. CI exige umbrales de cobertura.
- **Revisiones en navegador** ([`scripts/screenshots.ts`](scripts/screenshots.ts)): sin errores en consola, sin desplazamiento horizontal a 390 px, todos los controles con etiqueta, navegación con teclado de los motivos y vista de impresión sin el formulario.
- **CI** ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)): tipos, lint, pruebas con cobertura y build en Node 22 y 24. [`pages.yml`](.github/workflows/pages.yml) publica la calculadora en GitHub Pages.

## Aviso

**Estimación sólo de referencia. No es asesoría legal. Valida con la PROFEDET, con un abogado o con la autoridad competente.**

Este software no constituye opinión legal ni asesoría fiscal. Un conflicto laboral depende de hechos, pruebas y criterios que una calculadora no puede ver. La PROFEDET (Procuraduría Federal de la Defensa del Trabajo) asesora gratis a las personas trabajadoras.

## Autor

**Benjamín Esponda García**, abogado corporativo mexicano (unos ocho años de práctica) en la Ciudad de México, que construye herramientas legales con IA.

- Sitio: [pivotek.mx](https://pivotek.mx)
- Portafolio de IA: [github.com/BEG-lag/portafolio-ia](https://github.com/BEG-lag/portafolio-ia)
- Para abogados: [Con Criterio](https://concriterio.mx), kit de IA para la práctica legal en México (guía, plugins y skills de Claude Code).

Desarrollado con asistencia de IA (Claude Code). Se agradecen issues y correcciones, sobre todo de interpretación legal.

Publicado bajo la [licencia MIT](LICENSE).
