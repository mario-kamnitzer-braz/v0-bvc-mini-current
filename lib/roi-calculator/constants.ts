// Random name generator for "Project Name" (planets, stars, constellations)
export const PLANETS = ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"]
export const STARS = [
  "Sirius",
  "Canopus",
  "Arcturus",
  "Vega",
  "Capella",
  "Rigel",
  "Procyon",
  "Betelgeuse",
  "Altair",
  "Aldebaran",
  "Spica",
  "Antares",
  "Pollux",
  "Fomalhaut",
  "Deneb",
  "Regulus",
  "Polaris",
]
export const CONSTELLATIONS = [
  "Orion",
  "Andromeda",
  "Lyra",
  "Cygnus",
  "Cassiopeia",
  "Draco",
  "Scorpius",
  "Pegasus",
  "Ursa Major",
  "Ursa Minor",
  "Aquarius",
  "Leo",
  "Taurus",
  "Gemini",
  "Virgo",
  "Pisces",
  "Aries",
  "Cancer",
  "Libra",
  "Sagittarius",
  "Capricornus",
]

export function generateRandomProjectName() {
  const buckets = [PLANETS, STARS, CONSTELLATIONS]
  const bucket = buckets[Math.floor(Math.random() * buckets.length)]
  const name = bucket[Math.floor(Math.random() * bucket.length)]
  const code = Math.random().toString(36).slice(2, 5).toUpperCase()
  return `${name}-${code}`
}

// Default input values - centralized to ensure consistency
export const DEFAULT_INPUTS = {
  userName: "Aries-W7X",
  currency: "USD",
  annualRevenue: 150000000,
  grossMargin: 0.5,
  pivCardsPercentage: 1.0,

  // Checkout Conversion
  checkoutConversionUplift: 0.007,
  checkoutSessionVolume: 0.5,

  // Authorization Optimization
  currentAuthRate: 0.93,
  authRateUplift: 0.005,
  networkCostSavingsRate: 0, // Network Cost Savings from Auth Boost (0% to 0.07%)
  cartAbandonmentRatio: 0.3,
  nonRecurringPaymentVolume: 0.4,

  // Fraud & Disputes
  currentDisputeRate: 0.0075,
  disputeRateReduction: 0.2,
  costPerDispute: 50,
  currentFraudRate: 0.01,
  fraudRateReduction: 0.2,
  aov: 250,
  fraudBlockRate: 0.05,
  fraudBlockReduction: 0.2,
  hoursPerDispute: 2,
  fteCostPerHour: 30,

  // Billing Recovery
  recurringRevenueFraction: 0.95,
  billingFrequency: "monthly", // monthly | quarterly | semi-annual | annual
  currentFailedPaymentRecoveryRate: 0.3,
  stripeFailedPaymentRecoveryRate: 0.3,
  billingCurrentAuthRate: 0, // Will default to currentAuthRate from Auth tab
  billingAuthRateOnStripe: 0, // Will default to currentAuthRate + authRateUplift
  subscriptionAOV: 150,
  numberOfSubscribers: 0, // Will be auto-calculated from PIV × %Recurring / (AOV × cyclesPerYear)
  arpu: 0, // Will be auto-calculated from ARR / Subscribers
  averageCustomerLifetimeMonths: 24,

  // SCA (formerly 3DS) Conversion
  SCAPIVSubjectToSCA: 1.0,
  SCACurrentAuthentication: 0.2,
  SCACurrentSuccess: 0.95,
  SCACurrentAuth: 1.0,
  SCAStripeAuthentication: 0.1,
  SCAStripeSuccess: 0.98,
  SCAStripeAuth: 1.0,
}

export type ROIInputs = typeof DEFAULT_INPUTS



// Currency options
export const CURRENCY_OPTIONS = [
  { value: "AUD", label: "AUD - Australian Dollar" },
  { value: "BRL", label: "BRL - Brazilian Real" },
  { value: "CAD", label: "CAD - Canadian Dollar" },
  { value: "CHF", label: "CHF - Swiss Franc" },
  { value: "EUR", label: "EUR - Euro" },
  { value: "GBP", label: "GBP - British Pound" },
  { value: "HKD", label: "HKD - Hong Kong Dollar" },
  { value: "JPY", label: "JPY - Japanese Yen" },
  { value: "MXN", label: "MXN - Mexican Peso" },
  { value: "NOK", label: "NOK - Norwegian Krone" },
  { value: "NZD", label: "NZD - New Zealand Dollar" },
  { value: "SEK", label: "SEK - Swedish Krona" },
  { value: "SGD", label: "SGD - Singapore Dollar" },
  { value: "USD", label: "USD - US Dollar" },
]

// Gauge color stops for percentage displays
export const GAUGE_COLOR_STOPS = [
  { offset: "0%", color: "#10b981" },
  { offset: "50%", color: "#f59e0b" },
  { offset: "100%", color: "#ef4444" },
]

// Billing frequency options and cycles-per-year mapping
export const BILLING_FREQUENCY_OPTIONS = [
  { value: "monthly", label: "Monthly", cyclesPerYear: 12 },
  { value: "quarterly", label: "Quarterly", cyclesPerYear: 4 },
  { value: "semi-annual", label: "Semi-Annual", cyclesPerYear: 2 },
  { value: "annual", label: "Annual", cyclesPerYear: 1 },
]

// Returns the number of billing cycles per year for a given frequency. Defaults to 12 (monthly).
export function getBillingCyclesPerYear(frequency: string | undefined): number {
  const match = BILLING_FREQUENCY_OPTIONS.find((o) => o.value === frequency)
  return match ? match.cyclesPerYear : 12
}
