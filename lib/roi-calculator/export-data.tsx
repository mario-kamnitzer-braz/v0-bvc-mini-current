import type { ROIInputs } from "./constants"
import type { ROIResults } from "./calculations"
import type { TabsEnabled } from "./url-utils"
import { formatCurrency, formatPercentage } from "./formatters"

export interface ExportData {
  // Global Inputs
  PROJ_NAME: string
  CURRENCY: string
  PIV: number | string
  GROSS_MARGIN: number | string
  PIV_CARDS: number | string
  
  // And all other export fields...
  [key: string]: any
}

export function buildExportData(
  inputs: ROIInputs,
  results: ROIResults,
  tabsEnabled: TabsEnabled,
  userEmail: string,
  chartMetric: string = "Gross Profit"
): ExportData {
  const now = new Date()
  const formattedDate = now.toISOString().split("T")[0]

  const isGrossProfit = chartMetric === "Gross Profit"

  const authProfitTotal =
    (tabsEnabled.auth ? results.auth?.profit || 0 : 0) +
    (tabsEnabled.billing ? (results.billing?.authAttribution || 0) * (inputs.grossMargin || 0) : 0)

  const authRevenueTotal =
    (tabsEnabled.auth ? (results.auth?.revenue || 0) + (results.auth?.networkCostSavings || 0) : 0) +
    (tabsEnabled.billing ? results.billing?.authAttribution || 0 : 0)

  // Fraud summary: for revenue mode, add revenue + cost savings; for profit mode, use profit (which already includes cost savings)
  const fraudSummaryValue = isGrossProfit
    ? results.fraud.profit
    : results.fraud.revenue + results.fraud.disputeCostSavings + results.fraud.fraudLossPrevented

  // Billing summary: for revenue mode, use recovery attribution; for profit mode, use full profit (includes cost savings)
  const billingSummaryValue = isGrossProfit
    ? results.billing.profit
    : results.billing.recoveryAttribution

  return {
    // Global Inputs
    PROJ_NAME: inputs.userName || "Untitled Project",
    CURRENCY: inputs.currency || "USD",
    PIV: formatCurrency(inputs.annualRevenue || 0, inputs),
    GROSS_MARGIN: inputs.grossMargin || 0,
    PIV_CARDS: inputs.pivCardsPercentage || 0,

    // Checkout Conversion
    CONV_UPLIFT: inputs.checkoutConversionUplift || 0,
    CONV_VOLUME: inputs.checkoutSessionVolume || 0,

    // Authorization Optimization
    CAUTH: inputs.currentAuthRate || 0,
    SAUTH: inputs.authRateUplift || 0,
    CART_ABANDON: formatPercentage(inputs.cartAbandonmentRatio || 0),
    NON_REC_VOL: formatPercentage(inputs.nonRecurringPaymentVolume || 0),

    // Fraud & Disputes
    CDISP: inputs.currentDisputeRate || 0,
    SDISP: inputs.disputeRateReduction || 0,
    COST_DISP: inputs.costPerDispute || 0,
    CFRAUD: inputs.currentFraudRate || 0,
    SFRAUD: inputs.fraudRateReduction || 0,
    AOV: inputs.aov || 0,
    FRAUD_BLOCK: inputs.fraudBlockRate || 0,
    FRAUD_BLOCK_RED: inputs.fraudBlockReduction || 0,
    HOURS_DISP: inputs.hoursPerDispute || 0,
    FTE_COST: inputs.fteCostPerHour || 0,

    // Billing Recovery
    REC_REV_FRAC: inputs.recurringRevenueFraction || 0,
    REC_FREQ: inputs.subscriptionFrequency || "Monthly",
    C_REC: formatPercentage(inputs.currentFailedPaymentRecoveryRate || 0),
    S_REC: formatPercentage(inputs.stripeFailedPaymentRecoveryRate || 0),
    CAUTHBIL: formatPercentage(inputs.billingCurrentAuthRate || 0),
    SAUTHBIL: formatPercentage(inputs.billingAuthRateOnStripe || 0),
    MANUAL_RECOVERY_C: formatPercentage(inputs.currentManualRecoveryRate || 0),
    MANUAL_RECOVERY_S: formatPercentage(inputs.targetManualRecoveryRate || 0),
    COST_MANUAL: inputs.costPerManualRecovery || 0,
    SUB_AOV: inputs.subscriptionAOV || 0,
    PERM_INVOL_CHURN: formatPercentage(inputs.permanentInvoluntaryChurnRate || 0),

    // SCA
    SCA_C_ATT: formatPercentage(inputs.SCACurrentAuthentication || 0),
    SCA_S_ATT: formatPercentage(inputs.SCAStripeAuthentication || 0),
    SCA_C_ATTS: formatPercentage(inputs.SCACurrentSuccess || 0),
    SCA_S_ATTS: formatPercentage(inputs.SCAStripeSuccess || 0),
    SCA_C_AUTH: formatPercentage((inputs as any).SCACurrentAuth || 0),
    SCA_S_AUTH: formatPercentage(inputs.SCAStripeAuth || 0),

    PROJECT_ID: inputs.userName || "Project",
    TOTAL_REVENUE_UPLIFT: formatCurrency(results.total.revenue, inputs),
    ROI_PERCENTAGE: formatPercentage(results.total.revenue / (inputs.annualRevenue || 1)),
    TOTAL_PROFIT_UPLIFT: formatCurrency(results.total.profit, inputs),
    CONVERSION_REVENUE: formatCurrency(results.checkout.revenue, inputs),
    AUTH_REVENUE: formatCurrency(results.auth.revenue, inputs),
    FRAUD_REVENUE: formatCurrency(results.fraud.revenue, inputs),
    BILLING_REVENUE: formatCurrency(results.billing.revenue, inputs),
    THREEDS_REVENUE: formatCurrency(results.threeDS.revenue, inputs),
    ANNUAL_REVENUE: formatCurrency(inputs.annualRevenue || 0, inputs),
    USER_EMAIL: userEmail.trim(),

    DATE: formattedDate,
    PROFIT_MARGIN: formatPercentage(inputs.grossMargin || 0),
    PIV_IS_CARDS: formatPercentage(inputs.pivCardsPercentage || 0),
    HOURS_DISPUTE: inputs.hoursPerDispute || 0,
    FTE_HOUR: formatCurrency(inputs.fteCostPerHour || 0, inputs),
    PIV_IS_SCA: formatPercentage(inputs.SCAPIVSubjectToSCA || 0),

    TOTAL_REVENUE: formatCurrency(results.total.revenue, inputs),
    TOTAL_PROFIT: formatCurrency(results.total.profit, inputs),
    CONVERSION_PROFIT: formatCurrency(results.checkout.profit, inputs),
    AUTH_PROFIT_TOTAL: formatCurrency(authProfitTotal, inputs),
    DISPFRAUD_PROFIT: formatCurrency(results.fraud.profit, inputs),
    BILLING_PROFIT: formatCurrency(results.billing.profit, inputs),
    BILLING_COST: formatCurrency(results.billing.costSavings, inputs),
    SCA_PROFIT: formatCurrency(results.threeDS.profit, inputs),

    VOL_STRIPE_CKOUT: formatPercentage(inputs.checkoutSessionVolume || 0),
    CONVERSION_UPLIFT: formatPercentage(inputs.checkoutConversionUplift || 0),
    CONVERSION_REVENUE_NEW: formatCurrency(results.checkout.revenue, inputs),
    CONVERSION_PROFIT_NEW: formatCurrency(results.checkout.profit, inputs),

    NON_REC_VOL_FMT: formatPercentage(inputs.nonRecurringPaymentVolume || 0),
    CART_ABANDON_FMT: formatPercentage(inputs.cartAbandonmentRatio || 0),
    AUTH_UPLIFT_NONREC: formatPercentage(inputs.authRateUplift || 0),
    CURRENT_AUTH_NONREC: formatPercentage(inputs.currentAuthRate || 0),
    AUTH_REV_NONREC: formatCurrency(results.auth.revenue, inputs),
    AUTH_PROFIT_NONREC: formatCurrency(results.auth.profit, inputs),

    BLOCK_RATE_UPLIFT: formatPercentage(inputs.fraudBlockReduction || 0),
    FRAUD_RATE_UPLIFT: formatPercentage(inputs.fraudRateReduction || 0),
    DISPUTE_RATE_UPLIFT: formatPercentage(inputs.disputeRateReduction || 0),
    FRAUD_REVENUE_NEW: formatCurrency(results.fraud.revenue, inputs),
    FRAUD_COST: formatCurrency(results.fraud.fraudLossPrevented, inputs),
    DISPUTE_COST: formatCurrency(results.fraud.disputeCostSavings, inputs),

    CURRENT_FRAUD: formatPercentage(inputs.currentFraudRate || 0),
    CURRENT_DISPUTE: formatPercentage(inputs.currentDisputeRate || 0),
    CURRENT_BLOCK: formatPercentage(inputs.fraudBlockRate || 0),
    COST_PER_DISPUTE: formatCurrency(inputs.costPerDispute || 0, inputs),

    // Billing (consolidated)
    CAUTHBIL_FMT: formatPercentage(inputs.billingCurrentAuthRate || 0),
    SAUTHBIL_FMT: formatPercentage(inputs.billingAuthRateOnStripe || 0),
    C_REC_FMT: formatPercentage(inputs.currentFailedPaymentRecoveryRate || 0),
    S_REC_FMT: formatPercentage(inputs.stripeFailedPaymentRecoveryRate || 0),

    REV_REC_TOTAL: formatCurrency(results.billing.revenue, inputs),
    REV_REC_AUTH: formatCurrency(results.billing.authAttribution, inputs),
    REV_REC_BILLING: formatCurrency(results.billing.recoveryAttribution, inputs),
    PROFIT_REC_TOTAL: formatCurrency(results.billing.profit, inputs),
    REV_REC: formatPercentage(inputs.recurringRevenueFraction || 0),
    MANUAL_RECOVERY: formatPercentage(inputs.currentManualRecoveryRate || 0),
    MANUAL_COST: formatCurrency(inputs.costPerManualRecovery || 0, inputs),
    BILLING_AOV: formatCurrency(inputs.subscriptionAOV || 0, inputs),

    // SCA (formatted)
    SCA_C_ATT_FMT: formatPercentage(inputs.SCACurrentAuthentication || 0),
    SCA_S_ATT_FMT: formatPercentage(inputs.SCAStripeAuthentication || 0),
    SCA_C_ATTS_FMT: formatPercentage(inputs.SCACurrentSuccess || 0),
    SCA_S_ATTS_FMT: formatPercentage(inputs.SCAStripeSuccess || 0),
    SCA_C_AUTH_FMT: formatPercentage((inputs as any).SCACurrentAuth || 0),
    SCA_S_AUTH_FMT: formatPercentage(inputs.SCAStripeAuth || 0),
    SCA_UPLIFT: formatPercentage(results.threeDS.calc.SCAtotalConversionUplift || 0),
    SCA_REVENUE: formatCurrency(results.threeDS.revenue, inputs),

    SUMMARY_TOTAL_REVENUE: formatCurrency(results.total.revenue, inputs),
    SUMMARY_TOTAL_PROFIT: formatCurrency(results.total.profit, inputs),
    SUMMARY_AUTH_PROFIT_TOTAL: formatCurrency(authProfitTotal, inputs),

    // Dynamic summary fields based on chartMetric selection
    METRIC_SUMMARY: isGrossProfit ? "Annual Gross Profit" : "Annual Revenue",
    CHART_METRIC: chartMetric,

    CONVERSION_SUMMARY: isGrossProfit
      ? formatCurrency(results.checkout.profit, inputs)
      : formatCurrency(results.checkout.revenue, inputs),

    SCA_SUMMARY: isGrossProfit
      ? formatCurrency(results.threeDS.profit, inputs)
      : formatCurrency(results.threeDS.revenue, inputs),

    AUTH_SUMMARY: isGrossProfit
      ? formatCurrency(authProfitTotal, inputs)
      : formatCurrency(authRevenueTotal, inputs),

    FRAUD_SUMMARY: formatCurrency(fraudSummaryValue, inputs),

    BILLING_SUMMARY: formatCurrency(billingSummaryValue, inputs),

    TOTAL_SUMMARY: isGrossProfit
      ? formatCurrency(results.total.profit, inputs)
      : formatCurrency(results.total.revenue, inputs),

    // Network Cost Savings from Auth Boost
    NETWORK_COST_SAVINGS: formatCurrency(results.auth?.networkCostSavings || 0, inputs),
    NETWORK_COST_SAVINGS_RATE: formatPercentage(inputs.networkCostSavingsRate || 0),

    // Auth Boost identifiers
    AB_SAVING: formatPercentage(inputs.networkCostSavingsRate || 0),
    AB_SAVING_AMT: formatCurrency(results.auth?.networkCostSavings || 0, inputs),
  }
}

export async function submitExportToZapier(exportData: ExportData): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await fetch("/api/export-google-slides", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(exportData),
    })
    const result = await response.json()
    return result
  } catch (error) {
    console.error("Google Slides export failed:", error)
    return { success: false, error: "Export failed" }
  }
}

export function showExportSuccessDialog() {
  const alertDiv = document.createElement("div")
  alertDiv.innerHTML = `
    <div style="font-family: system-ui, -apple-system, sans-serif; line-height: 1.5;">
      <p style="margin: 0 0 8px 0;">Export started! Your presentation will be emailed to you shortly.</p>
      <p style="margin: 0; color: #dc2626; font-weight: 500;">Observation: Also check your SPAM email inbox!</p>
    </div>
  `

  const overlay = document.createElement("div")
  overlay.style.cssText = `
    position: fixed; top: 0; left: 0; right: 0; bottom: 0;
    background: rgba(0,0,0,0.5); z-index: 10000;
    display: flex; align-items: center; justify-content: center;
  `

  const dialog = document.createElement("div")
  dialog.style.cssText = `
    background: white; padding: 24px; border-radius: 8px;
    box-shadow: 0 10px 25px rgba(0,0,0,0.2); max-width: 400px; margin: 20px;
  `

  const button = document.createElement("button")
  button.textContent = "OK"
  button.style.cssText = `
    background: #3b82f6; color: white; border: none; padding: 8px 16px;
    border-radius: 4px; margin-top: 16px; cursor: pointer; font-size: 14px;
  `
  button.onclick = () => document.body.removeChild(overlay)

  dialog.appendChild(alertDiv)
  dialog.appendChild(button)
  overlay.appendChild(dialog)
  document.body.appendChild(overlay)
}
