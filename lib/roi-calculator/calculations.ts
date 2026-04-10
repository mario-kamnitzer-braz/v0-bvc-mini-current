import type { ROIInputs } from "./constants"
import type { TabsEnabled } from "./url-utils"

export interface BillingScenario {
  revenue: number
  grossProfit: number
  fullyLoadedAuthRate: number
  periodEndRate: number
  authRevenue?: number
  retriesRevenue?: number
  manualRevenue?: number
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
    laborCostSavings: number
    disputeCostSavingsCore: number
  }
  billing: {
    revenue: number
    profit: number
    costSavings: number
    authAttribution: number
    recoveryAttribution: number
    scenario_zero_churn: BillingScenario
    scenario_A: BillingScenario
    scenario_B: BillingScenario
    scenario_C: BillingScenario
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
    grossMargin,
    pivCardsPercentage,
    checkoutConversionUplift,
    checkoutSessionVolume,
    currentAuthRate,
    authRateUplift,
    networkCostSavingsRate,
    cartAbandonmentRatio,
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
    subscriptionFrequency,
    currentFailedPaymentRecoveryRate,
    stripeFailedPaymentRecoveryRate,
    billingCurrentAuthRate,
    billingAuthRateOnStripe,
    currentManualRecoveryRate,
    targetManualRecoveryRate,
    costPerManualRecovery,
    subscriptionAOV,
    permanentInvoluntaryChurnRate,
    SCAPIVSubjectToSCA,
    SCACurrentAuthentication,
    SCACurrentSuccess,
    SCAStripeAuthentication,
    SCAStripeSuccess,
    SCAStripeAuth,
    hoursPerDispute,
    fteCostPerHour,
  } = safeInputs

  // 1. Conversion
  const checkoutRevenueGain = tabsEnabled.conversion
    ? annualRevenue * checkoutSessionVolume * checkoutConversionUplift
    : 0
  const checkoutProfitGain = checkoutRevenueGain * grossMargin

  // 2. Auth Uplift
  const revenueAtRiskFromDeclines = annualRevenue * (1 - currentAuthRate)
  const recoverableRevenue = revenueAtRiskFromDeclines * cartAbandonmentRatio
  const authRevenueGain = tabsEnabled.auth
    ? recoverableRevenue *
      (authRateUplift / (1 - currentAuthRate || 1)) *
      nonRecurringPaymentVolume *
      pivCardsPercentage
    : 0
  const authProfitGain = authRevenueGain * grossMargin

  // Network Cost Savings from Auth Boost
  // Formula: networkCostSavingsRate x [(PIV x pivCardsPercentage) + authRevenueGain + billingRevenueGain]
  // Note: billingRevenueGain is calculated later, so we'll compute this after billing section

  // 3. Fraud & Disputes
  const numTransactions = aov > 0 ? annualRevenue / aov : 0
  const currentDisputes = numTransactions * currentDisputeRate
  const newDisputeRate = currentDisputeRate * (1 - disputeRateReduction)
  const disputesReduced = currentDisputes - numTransactions * newDisputeRate

  const laborCostSavings = tabsEnabled.fraud
    ? (hoursPerDispute || 0) * numTransactions * currentDisputeRate * disputeRateReduction * (fteCostPerHour || 0)
    : 0

  const disputeCostSavingsCore = tabsEnabled.fraud ? disputesReduced * costPerDispute : 0
  const disputeCostSavings = (disputeCostSavingsCore + laborCostSavings) * pivCardsPercentage

  const fraudLossPrevented = tabsEnabled.fraud
    ? annualRevenue * currentFraudRate * fraudRateReduction * pivCardsPercentage
    : 0
  const fraudBlockRevenueLost = annualRevenue * fraudBlockRate
  const fraudBlockRevenueRecovered = tabsEnabled.fraud
    ? fraudBlockRevenueLost * fraudBlockReduction * pivCardsPercentage
    : 0
  const fraudRevenueGain = fraudBlockRevenueRecovered
  const fraudProfitGain = fraudBlockRevenueRecovered * grossMargin + disputeCostSavings + fraudLossPrevented

  // 4. Billing Revenue Recovery
  const billingEventsMap: Record<string, number> = { Monthly: 12, Quarterly: 4, "Semi-Annual": 2, Annual: 1 }
  const billingEventsPerYear = billingEventsMap[subscriptionFrequency] || 12
  const recurringRevenueBase = annualRevenue * recurringRevenueFraction

  const monthlyRecurringRevenue = recurringRevenueBase / billingEventsPerYear

  const calculateBillingScenario = (authRate: number, scheduledRecoveryRate: number, manualRecoveryRate = 0): BillingScenario => {
    const cumulativeAuthRate = authRate
    const cumulativeRetriesRate = authRate + (1 - authRate) * scheduledRecoveryRate
    const cumulativeManualRate =
      authRate +
      (1 - authRate) * scheduledRecoveryRate +
      (1 - authRate) * (1 - scheduledRecoveryRate) * manualRecoveryRate

    const fullyLoadedAuthRate = cumulativeManualRate
    const periodEndRate = fullyLoadedAuthRate === 1 ? 1 : Math.pow(fullyLoadedAuthRate, billingEventsPerYear)

    const authRevenue =
      cumulativeAuthRate === 1
        ? monthlyRecurringRevenue * billingEventsPerYear
        : monthlyRecurringRevenue *
          cumulativeAuthRate *
          ((1 - Math.pow(cumulativeAuthRate, billingEventsPerYear)) / (1 - cumulativeAuthRate))

    const retriesRevenueCumulative =
      cumulativeRetriesRate === 1
        ? monthlyRecurringRevenue * billingEventsPerYear
        : monthlyRecurringRevenue *
          cumulativeRetriesRate *
          ((1 - Math.pow(cumulativeRetriesRate, billingEventsPerYear)) / (1 - cumulativeRetriesRate))
    const retriesRevenue = retriesRevenueCumulative - authRevenue

    const manualRevenueCumulative =
      cumulativeManualRate === 1
        ? monthlyRecurringRevenue * billingEventsPerYear
        : monthlyRecurringRevenue *
          cumulativeManualRate *
          ((1 - Math.pow(cumulativeManualRate, billingEventsPerYear)) / (1 - cumulativeManualRate))
    const manualRevenue = manualRevenueCumulative - authRevenue - retriesRevenue

    const revenue = manualRevenueCumulative
    const grossProfit = revenue * grossMargin

    return {
      revenue,
      grossProfit,
      fullyLoadedAuthRate,
      periodEndRate,
      authRevenue,
      retriesRevenue,
      manualRevenue,
    }
  }

  const billing_scenario_zero_churn: BillingScenario = {
    revenue: recurringRevenueBase,
    grossProfit: recurringRevenueBase * grossMargin,
    fullyLoadedAuthRate: 1.0,
    periodEndRate: 1.0,
  }

  const billing_scenario_A = calculateBillingScenario(
    billingCurrentAuthRate,
    currentFailedPaymentRecoveryRate,
    currentManualRecoveryRate || 0
  )

  const billing_scenario_B = calculateBillingScenario(
    billingAuthRateOnStripe,
    currentFailedPaymentRecoveryRate,
    currentManualRecoveryRate || 0
  )

  const billing_scenario_C = calculateBillingScenario(
    billingAuthRateOnStripe,
    stripeFailedPaymentRecoveryRate,
    targetManualRecoveryRate || 0
  )

  const manualRecoveryCostSavings =
    tabsEnabled.billing && subscriptionAOV > 0 && costPerManualRecovery > 0
      ? (() => {
          const currentManualRecoveryRevenue = billing_scenario_A.manualRevenue || 0
          const targetManualRecoveryRevenue = billing_scenario_C.manualRevenue || 0
          const manualRevenueReduction = currentManualRecoveryRevenue - targetManualRecoveryRevenue
          const costSavings = (manualRevenueReduction / subscriptionAOV) * costPerManualRecovery
          return Math.max(0, costSavings)
        })()
      : 0

  const billingRevenueGain = tabsEnabled.billing
    ? (billing_scenario_C.revenue - billing_scenario_A.revenue) *
      pivCardsPercentage *
      (permanentInvoluntaryChurnRate || 1)
    : 0
  const billingProfitGain = billingRevenueGain * grossMargin

  const billingAuthAttribution = (billing_scenario_B.revenue - billing_scenario_A.revenue) * pivCardsPercentage
  const billingRecoveryAttribution = (billing_scenario_C.revenue - billing_scenario_B.revenue) * pivCardsPercentage

  const weightedBillingAuthAttribution = billingAuthAttribution * (permanentInvoluntaryChurnRate || 1)
  const weightedBillingRecoveryAttribution = billingRecoveryAttribution * (permanentInvoluntaryChurnRate || 1)

  const billingProfitGainWithCostSavings = billingProfitGain + manualRecoveryCostSavings

  // Network Cost Savings from Auth Boost (calculated here after billing is computed)
  // Formula: networkCostSavingsRate x [(PIV x pivCardsPercentage) + authRevenueGain + billingRevenueGain]
  const networkCostSavings = tabsEnabled.auth
    ? (networkCostSavingsRate || 0) *
      ((annualRevenue * pivCardsPercentage) + authRevenueGain + billingRevenueGain)
    : 0

  // Auth profit including network cost savings
  const authProfitGainWithNetworkCostSavings = authProfitGain + networkCostSavings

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
  const SCAProfitGain = SCARevenueGain * grossMargin

  const totalRevenueGain =
    (tabsEnabled.conversion ? checkoutRevenueGain : 0) +
    (tabsEnabled.auth ? authRevenueGain : 0) +
    (tabsEnabled.fraud ? fraudRevenueGain : 0) +
    (tabsEnabled.billing ? billingRevenueGain : 0) +
    (tabsEnabled.threeDS ? SCARevenueGain : 0)

  const totalProfitGain =
    (tabsEnabled.conversion ? checkoutProfitGain : 0) +
    (tabsEnabled.auth ? authProfitGainWithNetworkCostSavings : 0) +
    (tabsEnabled.fraud ? fraudProfitGain : 0) +
    (tabsEnabled.billing ? billingProfitGainWithCostSavings : 0) +
    (tabsEnabled.threeDS ? SCAProfitGain : 0)

  return {
    checkout: { revenue: checkoutRevenueGain, profit: checkoutProfitGain },
    auth: { revenue: authRevenueGain, profit: authProfitGainWithNetworkCostSavings, networkCostSavings },
    fraud: {
      revenue: fraudRevenueGain,
      profit: fraudProfitGain,
      disputeCostSavings,
      fraudLossPrevented,
      fraudBlockRevenueRecovered,
      laborCostSavings,
      disputeCostSavingsCore,
    },
    billing: {
      revenue: billingRevenueGain,
      profit: billingProfitGainWithCostSavings,
      costSavings: manualRecoveryCostSavings,
      authAttribution: weightedBillingAuthAttribution,
      recoveryAttribution: weightedBillingRecoveryAttribution,
      scenario_zero_churn: billing_scenario_zero_churn,
      scenario_A: billing_scenario_A,
      scenario_B: billing_scenario_B,
      scenario_C: billing_scenario_C,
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
