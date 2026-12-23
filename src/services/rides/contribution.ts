const STRONG = "USD EUR GBP CHF AUD NZD CAD SGD".split(" ");
const MIDDLE =
  "CZK DKK NOK SEK PLN HKD CNY ZAR BRL MXN TRY THB ILS MYR AED SAR".split(" ");
const SMALL = "VND IDR IRR LAK KHR UZS PYG GNF LBP SLL MMK COP".split(" ");

/**
 * The most a driver may ask per seat: a share of the fuel, not a fare. The same
 * numbers as the database function ride_contribution_cap().
 */
export function contributionCap(currency: string): number {
  if (STRONG.includes(currency)) {
    return 500;
  }
  if (MIDDLE.includes(currency)) {
    return 5000;
  }
  return SMALL.includes(currency) ? 5_000_000 : 100_000;
}
