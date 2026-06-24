import type { ROIInputs } from "./constants"
import { getBillingCyclesPerYear } from "./constants"
import type { TabsEnabled } from "./url-utils"

export interface BillingScenario {
  revenue: number
  fullyLoadedAuthRate: number
  periodEndRate: number
}

export interface ROIResults {
  checkout: { revenue: number; profit: number }
  auth: { revenue: number; profit: number; networkCostSavings: number }
  fraud: {
    revenue: number
    profit: number
    disputeCostSavings: number
    fraudLossPrevented: number
    fraudBlockRevenueRecovered: number
    disputeCostSavingsCore: number
  }
  billing: {
    revenue: number
    profit: number
    costSavings: number
    authAttribution: number
    recoveryAttribution: number
    scenario_A: BillingScenario
    scenario_C: BillingScenario
    // PSR / churn metrics
    currentPSR: number
    stripePSR: number
    currentInvoluntaryChurnYearly: number
    stripeInvoluntaryChurnYearly: number
    atRiskARRCurrent: number
    atRiskARRStripe: number
    monthlyRecurringRevenue: number
    // Additional metrics
    arpu: number
    involuntaryChurnReductionMonthly: number
    subscribersSavedPerMonth: number
    arrProtected: number
    clvProtected: number
    numberOfSubscribers: number
  }
  threeDS: {
    revenue: number
    profit: number
    calc: {
      SCAAuthenticatedPIV_Current: number
      SCAAuthenticatedPIV_Stripe: number
      SCAtotalConversionUplift: number
    }
  }
  total: { revenue: number; profit: number }
}

export function calculateROIResults(inputs: ROIInputs, tabsEnabled: TabsEnabled): ROIResults {
  const safeInputs: Record<string, any> = {}
  for (const key in inputs) {
    const value = (inputs as any)[key]
    if (typeof value === "string") {
      safeInputs[key] = value
    } else {
      safeInputs[key] = typeof value === "number" && !isNaN(value) ? value : 0
    }
  }

  const {
    annualRevenue,
    pivCardsPercentage,
    checkoutConversionUplift,
    checkoutSessionVolume,
    currentAuthRate,
    authRateUplift,
    networkCostSavingsRate,
    nonRecurringPaymentVolume,
    currentDisputeRate,
    disputeRateReduction,
    costPerDispute,
    currentFraudRate,
    fraudRateReduction,
    aov,
    fraudBlockRate,
    fraudBlockReduction,
    recurringRevenueFraction,
    billingFrequency,
    currentFailedPaymentRecoveryRate,
    stripeFailedPaymentRecoveryRate,
    billingCurrentAuthRate,
    billingAuthRateOnStripe,
    subscriptionAOV,
    numberOfSubscribers,
    arpu,
    averageCustomerLifetimeMonths,
    SCAPIVSubjectToSCA,
    SCACurrentAuthentication,
    SCACurrentSuccess,
    SCAStripeAuthentication,
    SCAStripeSuccess,
    SCAStripeAuth,
  } = safeInputs

  // Set default billing auth rates from Auth tab if not overridden
  const effectiveBillingCurrentAuthRate = billingCurrentAuthRate > 0 ? billingCurrentAuthRate : currentAuthRate
  const effectiveBillingTargetAuthRate = billingAuthRateOnStripe > 0 ? billingAuthRateOnStripe : (currentAuthRate + authRateUplift)

  // 1. Conversion
  const checkoutRevenueGain = tabsEnabled.conversion
    ? annualRevenue * checkoutSessionVolume * checkoutConversionUplift
    : 0
  const checkoutProfitGain = checkoutRevenueGain // Revenue-based (no gross margin)

  // 2. Auth Uplift
  // Formula: PIV / Current Auth Rate × Auth Rate Uplift × % PIV is Cards × Non-Recurring %
  const authRevenueGain = tabsEnabled.auth
    ? (annualRevenue / (currentAuthRate || 1)) *
      authRateUplift *
      pivCardsPercentage *
      nonRecurringPaymentVolume
    : 0

  // Network Cost Savings from Auth Boost
  // Formula: networkCostSavingsRate x [(PIV x pivCardsPercentage) + authRevenueGain + billingRevenueGain]
  // Note: billingRevenueGain is calculated later, so we'll compute this after billing section

  // 3. Fraud & Disputes
  const numTransactions = aov > 0 ? annualRevenue / aov : 0
  const currentDisputes = numTransactions * currentDisputeRate
  const newDisputeRate = currentDisputeRate * (1 - disputeRateReduction)
  const disputesReduced = currentDisputes - numTransactions * newDisputeRate

  const disputeCostSavings = tabsEnabled.fraud ? disputesReduced * costPerDispute * pivCardsPercentage : 0

  const fraudLossPrevented = tabsEnabled.fraud
    ? annualRevenue * currentFraudRate * fraudRateReduction * pivCardsPercentage
    : 0
  const fraudBlockRevenueLost = annualRevenue * fraudBlockRate
  const fraudBlockRevenueRecovered = tabsEnabled.fraud
    ? fraudBlockRevenueLost * fraudBlockReduction * pivCardsPercentage
    : 0
  const fraudRevenueGain = fraudBlockRevenueRecovered
  const fraudProfitGain = fraudBlockRevenueRecovered + disputeCostSavings + fraudLossPrevented

  // 4. Billing Revenue Recovery
  // N = number of billing cycles per year (monthly=12, quarterly=4, semi-annual=2, annual=1)
  const billingCyclesPerYear = getBillingCyclesPerYear(billingFrequency)
  const recurringRevenueBase = annualRevenue * recurringRevenueFraction
  // True MRR for display (always monthly, independent of billing frequency)
  const monthlyRecurringRevenue = recurringRevenueBase / 12
  // Revenue collected per billing cycle (depends on frequency)
  const perCycleRecurringRevenue = recurringRevenueBase / billingCyclesPerYear

  // Payment Success Rate (PSR) = Auth Rate + (1 - Auth Rate) * Recovery Ratio
  const currentPSR = effectiveBillingCurrentAuthRate + (1 - effectiveBillingCurrentAuthRate) * currentFailedPaymentRecoveryRate
  const stripePSR = effectiveBillingTargetAuthRate + (1 - effectiveBillingTargetAuthRate) * stripeFailedPaymentRecoveryRate
  // Auth Uplift PSR = Target Auth Rate + (1-Target Auth Rate) × (Current Recovery Rate) — isolates the auth-only contribution
  const authUpliftPSR = effectiveBillingTargetAuthRate + (1 - effectiveBillingTargetAuthRate) * currentFailedPaymentRecoveryRate
  // Recovery Uplift PSR (same as stripePSR) = Target Auth Rate + (1-Target Auth Rate) × (Stripe Recovery Rate)
  const recoveryUpliftPSR = stripePSR

  // Gross up settled recurring PIV to Auth Attempts: Attempts = PIV / Current PSR (baseline success rate).
  // This is the model's "Year 1 Auth Attempts" = PIV / current success rate, and is the shared base for
  // both Revenue Recovered (single period) and 12-Month Revenue Protected (N cycles), so they reconcile.
  const billingAuthAttempts = currentPSR > 0 ? recurringRevenueBase / currentPSR : recurringRevenueBase

  // Failed Payments / cycle = 1 - PSR
  const currentFailedPaymentsMonthly = 1 - currentPSR
  const stripeFailedPaymentsMonthly = 1 - stripePSR

  // Involuntary Churn / year = 1 - PSR^N (N = cycles per year)
  const currentInvoluntaryChurnYearly = 1 - Math.pow(currentPSR, billingCyclesPerYear)
  const stripeInvoluntaryChurnYearly = 1 - Math.pow(stripePSR, billingCyclesPerYear)

  // At Risk Revenue (Current) = per-cycle revenue * Failed Payments rate, annualized over N cycles
  const atRiskMRRCurrent = perCycleRecurringRevenue * currentFailedPaymentsMonthly
  const atRiskARRCurrent = atRiskMRRCurrent * billingCyclesPerYear
  const atRiskMRRStripe = perCycleRecurringRevenue * stripeFailedPaymentsMonthly
  const atRiskARRStripe = atRiskMRRStripe * billingCyclesPerYear

  // Total Uplift = At Risk Current - At Risk Stripe
  const totalBillingUpliftARR = tabsEnabled.billing ? (atRiskARRCurrent - atRiskARRStripe) * pivCardsPercentage : 0

  // Revenue Recovered = single-period (annual-equivalent) uplift, derived from the SAME attempts-based PSR
  // model as 12-Month Revenue Protected (source of truth). Each scenario applies its PSR to grossed-up
  // Auth Attempts, so the auth and recovery attributions reconcile with the protected metric at annual billing.
  // Auth Uplift = Attempts × (AuthUpliftPSR - CurrentPSR) × %Cards
  const billingAuthAttribution = tabsEnabled.billing
    ? billingAuthAttempts * (authUpliftPSR - currentPSR) * pivCardsPercentage
    : 0

  // Recovery Uplift = Attempts × (RecoveryUpliftPSR - AuthUpliftPSR) × %Cards
  const billingRecoveryAttribution = tabsEnabled.billing
    ? billingAuthAttempts * (recoveryUpliftPSR - authUpliftPSR) * pivCardsPercentage
    : 0

  // Incremental Revenue = Auth Uplift + Recovery Uplift
  const billingRevenueGain = billingAuthAttribution + billingRecoveryAttribution
  const billingProfitGain = billingRevenueGain
  const billingProfitGainWithCostSavings = billingProfitGain // No manual recovery cost savings anymore

  // Additional billing metrics
  // Auto-calculate numberOfSubscribers if not provided: PIV × %Recurring / (AOV × cyclesPerYear)
  // AOV is the per-charge amount, so annual revenue per subscriber = AOV × N
  // Use subscriptionAOV if provided, otherwise fall back to general aov
  const effectiveSubscriptionAOV = subscriptionAOV > 0 ? subscriptionAOV : aov
  const calculatedNumberOfSubscribers = effectiveSubscriptionAOV > 0 
    ? (annualRevenue * recurringRevenueFraction) / effectiveSubscriptionAOV / billingCyclesPerYear
    : 0
  const effectiveNumberOfSubscribers = numberOfSubscribers > 0 ? numberOfSubscribers : calculatedNumberOfSubscribers
  
  // ARPU = ARR / Number of Subscribers (can be overridden)
  const calculatedArpu = effectiveNumberOfSubscribers > 0 ? recurringRevenueBase / effectiveNumberOfSubscribers : 0
  const effectiveArpu = arpu > 0 ? arpu : calculatedArpu
  
  // Involuntary Churn Reduction (per cycle) = currentPSR failure rate - stripePSR failure rate
  const involuntaryChurnReductionMonthly = currentFailedPaymentsMonthly - stripeFailedPaymentsMonthly
  // Subscribers Saved per cycle = Churn Reduction * Number of Subscribers
  const subscribersSavedPerMonth = involuntaryChurnReductionMonthly * effectiveNumberOfSubscribers
  // CLV Extension (cycles) = 1 / Pro Forma cycle churn - 1 / Baseline cycle churn, then convert cycles → months
  const monthsPerCycle = 12 / billingCyclesPerYear
  const clvExtensionMonths = (stripeFailedPaymentsMonthly > 0 && currentFailedPaymentsMonthly > 0)
    ? ((1 / stripeFailedPaymentsMonthly) - (1 / currentFailedPaymentsMonthly)) * monthsPerCycle
    : 0
  // Annualized ARR Protected = Subscribers Saved Per Cycle × Annual ARPU
  const arrProtected = subscribersSavedPerMonth * effectiveArpu
  // Customer Lifetime Value Protected = Subscribers Saved Per Cycle × Monthly ARPU × Average Customer Lifetime (months)
  const clvProtected = subscribersSavedPerMonth * (effectiveArpu / 12) * averageCustomerLifetimeMonths

  // Lifetime Adjusted Revenue Uplift calculations
  // (authUpliftPSR, recoveryUpliftPSR, and billingAuthAttempts are defined above and shared with Revenue Recovered.)
  // 12-month window with N billing cycles inside it (N = billingCyclesPerYear).
  // Each scenario applies its PSR to per-cycle Auth Attempts (Attempts/N), summed across N cycles with churn compounding.
  // ARR at Risk = (Attempts/N) * Current PSR * (1-(Current PSR^N))/(1-Current PSR)
  const arrAtRisk = currentPSR !== 1 
    ? (billingAuthAttempts / billingCyclesPerYear) * currentPSR * (1 - Math.pow(currentPSR, billingCyclesPerYear)) / (1 - currentPSR)
    : billingAuthAttempts
  
  // Lifetime Revenue with Auth Uplift PSR = (Attempts/N) * Auth Uplift PSR * (1-(Auth Uplift PSR^N))/(1-Auth Uplift PSR)
  const lifetimeRevenueAuthUplift = authUpliftPSR !== 1
    ? (billingAuthAttempts / billingCyclesPerYear) * authUpliftPSR * (1 - Math.pow(authUpliftPSR, billingCyclesPerYear)) / (1 - authUpliftPSR)
    : billingAuthAttempts
  
  // Revenue Uplift Attributed to Auth Rate Increase = Lifetime Revenue Auth Uplift - ARR at Risk
  const lifetimeUpliftAuthAttribution = tabsEnabled.billing ? (lifetimeRevenueAuthUplift - arrAtRisk) * pivCardsPercentage : 0
  
  // Lifetime Revenue with Recovery Uplift PSR = (Attempts/N) * Recovery Uplift PSR * (1-(Recovery Uplift PSR^N))/(1-Recovery Uplift PSR)
  const lifetimeRevenueRecoveryUplift = recoveryUpliftPSR !== 1
    ? (billingAuthAttempts / billingCyclesPerYear) * recoveryUpliftPSR * (1 - Math.pow(recoveryUpliftPSR, billingCyclesPerYear)) / (1 - recoveryUpliftPSR)
    : billingAuthAttempts
  
  // Uplift Attributed to Billing Recovery = Lifetime Revenue Recovery Uplift - Lifetime Revenue Auth Uplift
  const lifetimeUpliftRecoveryAttribution = tabsEnabled.billing ? (lifetimeRevenueRecoveryUplift - lifetimeRevenueAuthUplift) * pivCardsPercentage : 0
  
  // Total Lifetime Adjusted Revenue Uplift
  const lifetimeAdjustedRevenueUplift = lifetimeUpliftAuthAttribution + lifetimeUpliftRecoveryAttribution

  // Scenario objects for UI compatibility
  const billing_scenario_A: BillingScenario = {
    revenue: recurringRevenueBase * (1 - currentInvoluntaryChurnYearly),
    fullyLoadedAuthRate: currentPSR,
    periodEndRate: Math.pow(currentPSR, billingCyclesPerYear),
  }
  const billing_scenario_C: BillingScenario = {
    revenue: recurringRevenueBase * (1 - stripeInvoluntaryChurnYearly),
    fullyLoadedAuthRate: stripePSR,
    periodEndRate: Math.pow(stripePSR, billingCyclesPerYear),
  }

  // Network Cost Savings from Auth Boost (calculated here after billing is computed)
  // Formula: networkCostSavingsRate x [(PIV x pivCardsPercentage) + authRevenueGain + billingRevenueGain]
  const networkCostSavings = tabsEnabled.auth
    ? (networkCostSavingsRate || 0) *
      ((annualRevenue * pivCardsPercentage) + authRevenueGain + billingRevenueGain)
    : 0

  // Auth profit including network cost savings (now revenue-based)
  const authProfitGainWithNetworkCostSavings = authRevenueGain + networkCostSavings

  // 5. SCA Conversion
  const SCAAuthenticatedPIV_Current = (SCACurrentAuthentication || 0) * (SCACurrentSuccess || 0)
  const SCAAuthenticatedPIV_Stripe = (SCAStripeAuthentication || 0) * (SCAStripeSuccess || 0)
  const SCAtotalConversionUplift =
    (SCACurrentAuthentication || 0) * (1 - (SCACurrentSuccess || 0)) -
    (SCAStripeAuthentication || 0) * (1 - (SCAStripeSuccess || 0))

  const SCAPIV = annualRevenue * (SCAPIVSubjectToSCA || 0)
  const SCARevenueGain = tabsEnabled.threeDS
    ? SCAtotalConversionUplift * SCAPIV * (SCAStripeAuth || 0) * (pivCardsPercentage || 0)
    : 0
  const SCAProfitGain = SCARevenueGain

  // Note: 3DS/SCA is intentionally excluded from the headline totals so that the
  // summary's "Total Annual Revenue Uplift" reconciles with the driver breakdown and
  // waterfall (which do not include an SCA row). SCA remains a tab-only deep-dive metric.
  const totalRevenueGain =
    (tabsEnabled.conversion ? checkoutRevenueGain : 0) +
    (tabsEnabled.auth ? authRevenueGain : 0) +
    (tabsEnabled.fraud ? fraudRevenueGain : 0) +
    (tabsEnabled.billing ? billingRevenueGain : 0)

  const totalProfitGain =
    (tabsEnabled.conversion ? checkoutProfitGain : 0) +
    (tabsEnabled.auth ? authProfitGainWithNetworkCostSavings : 0) +
    (tabsEnabled.fraud ? fraudProfitGain : 0) +
    (tabsEnabled.billing ? billingProfitGainWithCostSavings : 0)

  return {
    checkout: { revenue: checkoutRevenueGain, profit: checkoutProfitGain },
    auth: { revenue: authRevenueGain, profit: authProfitGainWithNetworkCostSavings, networkCostSavings },
    fraud: {
      revenue: fraudRevenueGain,
      profit: fraudProfitGain,
      disputeCostSavings,
      fraudLossPrevented,
      fraudBlockRevenueRecovered,
      disputeCostSavingsCore: disputeCostSavings,
    },
    billing: {
      revenue: billingRevenueGain,
      profit: billingProfitGainWithCostSavings,
      costSavings: 0, // Manual recovery removed
      authAttribution: billingAuthAttribution,
      recoveryAttribution: billingRecoveryAttribution,
      scenario_A: billing_scenario_A,
      scenario_C: billing_scenario_C,
      // PSR / churn metrics
      currentPSR,
      stripePSR,
      currentFailedPaymentsMonthly,
      stripeFailedPaymentsMonthly,
      effectiveBillingCurrentAuthRate,
      effectiveBillingTargetAuthRate,
      currentFailedPaymentRecoveryRate,
      stripeFailedPaymentRecoveryRate,
      currentInvoluntaryChurnYearly,
      stripeInvoluntaryChurnYearly,
      atRiskARRCurrent,
      atRiskARRStripe,
      monthlyRecurringRevenue,
      billingCyclesPerYear,
      billingAuthAttempts,
      recurringRevenueBase,
      // Additional metrics
      arpu: effectiveArpu,
      involuntaryChurnReductionMonthly,
      subscribersSavedPerMonth,
      clvExtensionMonths,
      arrProtected,
      clvProtected,
      numberOfSubscribers: effectiveNumberOfSubscribers,
      // Lifetime Adjusted Revenue Uplift
      authUpliftPSR,
      recoveryUpliftPSR,
      arrAtRisk,
      lifetimeRevenueAuthUplift,
      lifetimeRevenueRecoveryUplift,
      lifetimeUpliftAuthAttribution,
      lifetimeUpliftRecoveryAttribution,
      lifetimeAdjustedRevenueUplift,
    },
    threeDS: {
      revenue: SCARevenueGain,
      profit: SCAProfitGain,
      calc: {
        SCAAuthenticatedPIV_Current,
        SCAAuthenticatedPIV_Stripe,
        SCAtotalConversionUplift,
      },
    },
    total: { revenue: totalRevenueGain, profit: totalProfitGain },
  }
}

// Gauge color stops
export const gaugeColorStops = [
  { threshold: 2, trackColor: "#3b82f6" },
  { threshold: 5, trackColor: "#facc15" },
  { threshold: 10, trackColor: "#ef4444" },
]

export const fraudGaugeColorStops = [
  { threshold: 10, trackColor: "#3b82f6" },
  { threshold: 30, trackColor: "#facc15" },
  { threshold: 40, trackColor: "#ef4444" },
]

export const billingGaugeColorStops = [
  { threshold: 56, trackColor: "#3b82f6" },
  { threshold: 65, trackColor: "#facc15" },
  { threshold: 80, trackColor: "#ef4444" },
]

// Network Cost Savings gauge: 0-0.02% blue, 0.02-0.05% yellow, 0.05-0.07% red
// Thresholds are in display percentage scale (after value * 100 conversion)
export const networkCostSavingsGaugeColorStops = [
  { threshold: 0.02, trackColor: "#3b82f6" },  // 0.02%
  { threshold: 0.05, trackColor: "#facc15" },  // 0.05%
  { threshold: 0.07, trackColor: "#ef4444" },  // 0.07%
]
