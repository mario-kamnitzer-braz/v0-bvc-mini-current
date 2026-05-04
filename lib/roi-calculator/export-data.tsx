import type { ROIInputs } from "./constants"
import type { ROIResults } from "./calculations"
import type { TabsEnabled } from "./url-utils"
import { formatCurrency, formatPercentage } from "./formatters"

export interface ExportData {
  [key: string]: any
}

export function buildExportData(
  inputs: ROIInputs,
  results: ROIResults,
  tabsEnabled: TabsEnabled,
  userEmail: string,
): ExportData {
  const now = new Date()
  const formattedDate = now.toISOString().split("T")[0]

  const authRevenueTotal =
    (tabsEnabled.auth ? (results.auth?.revenue || 0) + (results.auth?.networkCostSavings || 0) : 0) +
    (tabsEnabled.billing ? results.billing?.authAttribution || 0 : 0)

  const fraudSummaryValue =
    results.fraud.revenue + results.fraud.disputeCostSavings + results.fraud.fraudLossPrevented

  return {
    // ========================================
    // GLOBAL / PROJECT INFO
    // ========================================
    PROJ_NAME: inputs.userName || "Untitled Project",
    USER_EMAIL: userEmail.trim(),
    DATE: formattedDate,
    CURRENCY: inputs.currency || "USD",
    
    // ========================================
    // GLOBAL INPUTS
    // ========================================
    PIV: formatCurrency(inputs.annualRevenue || 0, inputs),
    PIV_CARDS: formatPercentage(inputs.pivCardsPercentage || 0),
    
    // ========================================
    // CHECKOUT CONVERSION
    // ========================================
    CONV_VOLUME: formatPercentage(inputs.checkoutSessionVolume || 0),
    CONV_UPLIFT: formatPercentage(inputs.checkoutConversionUplift || 0),
    CONV_REVENUE: formatCurrency(results.checkout.revenue, inputs),

    // ========================================
    // AUTHORIZATION OPTIMIZATION
    // ========================================
    AUTH_CURRENT_RATE: formatPercentage(inputs.currentAuthRate || 0),
    AUTH_UPLIFT: formatPercentage(inputs.authRateUplift || 0),
    AUTH_NON_REC_VOL: formatPercentage(inputs.nonRecurringPaymentVolume || 0),
    AUTH_REVENUE: formatCurrency(results.auth.revenue, inputs),
    AUTH_NETWORK_COST_SAVINGS_RATE: formatPercentage(inputs.networkCostSavingsRate || 0),
    AUTH_NETWORK_COST_SAVINGS: formatCurrency(results.auth?.networkCostSavings || 0, inputs),

    // ========================================
    // FRAUD & DISPUTES
    // ========================================
    FRAUD_CURRENT_RATE: formatPercentage(inputs.currentFraudRate || 0),
    FRAUD_RATE_REDUCTION: formatPercentage(inputs.fraudRateReduction || 0),
    FRAUD_BLOCK_CURRENT: formatPercentage(inputs.fraudBlockRate || 0),
    FRAUD_BLOCK_REDUCTION: formatPercentage(inputs.fraudBlockReduction || 0),
    FRAUD_AOV: formatCurrency(inputs.aov || 0, inputs),
    DISPUTE_CURRENT_RATE: formatPercentage(inputs.currentDisputeRate || 0),
    DISPUTE_RATE_REDUCTION: formatPercentage(inputs.disputeRateReduction || 0),
    DISPUTE_COST_PER: formatCurrency(inputs.costPerDispute || 0, inputs),
    FRAUD_REVENUE: formatCurrency(results.fraud.revenue, inputs),
    FRAUD_LOSS_PREVENTED: formatCurrency(results.fraud.fraudLossPrevented, inputs),
    FRAUD_DISPUTE_SAVINGS: formatCurrency(results.fraud.disputeCostSavings, inputs),

    // ========================================
    // BILLING - INPUTS
    // ========================================
    BILLING_REC_REV_FRACTION: formatPercentage(inputs.recurringRevenueFraction || 0),
    BILLING_CURRENT_AUTH_RATE: formatPercentage(results.billing.effectiveBillingCurrentAuthRate || 0),
    BILLING_TARGET_AUTH_RATE: formatPercentage(results.billing.effectiveBillingTargetAuthRate || 0),
    BILLING_CURRENT_RECOVERY_RATE: formatPercentage(results.billing.currentFailedPaymentRecoveryRate || 0),
    BILLING_STRIPE_RECOVERY_RATE: formatPercentage(results.billing.stripeFailedPaymentRecoveryRate || 0),
    
    // ========================================
    // BILLING - PSR (PAYMENT SUCCESS RATE)
    // ========================================
    BILLING_BASELINE_PSR: formatPercentage(results.billing.currentPSR || 0),
    BILLING_AUTH_UPLIFT_PSR: formatPercentage(results.billing.authUpliftPSR || 0),
    BILLING_RECOVERY_UPLIFT_PSR: formatPercentage(results.billing.recoveryUpliftPSR || 0),
    
    // ========================================
    // BILLING - BASELINE LIFETIME ADJUSTED REVENUE (12-MONTH)
    // ========================================
    BILLING_MRR: formatCurrency(results.billing.monthlyRecurringRevenue || 0, inputs),
    BILLING_BASELINE_LIFETIME_ADJ_REV: formatCurrency(results.billing.arrAtRisk || 0, inputs),
    
    // ========================================
    // BILLING - PRO-FORMA LIFETIME ADJUSTED REVENUE
    // ========================================
    BILLING_PROFORMA_LIFETIME_ADJ_REV_AUTH: formatCurrency(results.billing.lifetimeRevenueAuthUplift || 0, inputs),
    BILLING_PROFORMA_LIFETIME_ADJ_REV_RECOVERY: formatCurrency(results.billing.lifetimeRevenueRecoveryUplift || 0, inputs),
    
    // ========================================
    // BILLING - INCREMENTAL REVENUE (LINEAR / MONTHLY ANNUALIZED)
    // ========================================
    BILLING_INCREMENTAL_REVENUE_TOTAL: formatCurrency((results.billing.authAttribution || 0) + (results.billing.recoveryAttribution || 0), inputs),
    BILLING_INCREMENTAL_AUTH_ATTRIBUTION: formatCurrency(results.billing.authAttribution || 0, inputs),
    BILLING_INCREMENTAL_RECOVERY_ATTRIBUTION: formatCurrency(results.billing.recoveryAttribution || 0, inputs),
    
    // ========================================
    // BILLING - LIFETIME ADJUSTED REVENUE UPLIFT (COMPOUNDING)
    // ========================================
    BILLING_LIFETIME_ADJ_REV_UPLIFT_TOTAL: formatCurrency(results.billing.lifetimeAdjustedRevenueUplift || 0, inputs),
    BILLING_LIFETIME_ADJ_REV_UPLIFT_AUTH: formatCurrency(results.billing.lifetimeUpliftAuthAttribution || 0, inputs),
    BILLING_LIFETIME_ADJ_REV_UPLIFT_RECOVERY: formatCurrency(results.billing.lifetimeUpliftRecoveryAttribution || 0, inputs),
    
    // ========================================
    // BILLING - REVENUE UPLIFT (PRIMARY METRIC)
    // ========================================
    BILLING_REVENUE_UPLIFT: formatCurrency(results.billing.revenue, inputs),
    
    // ========================================
    // BILLING - ADDITIONAL METRICS
    // ========================================
    BILLING_ARPU: formatCurrency(results.billing.arpu || 0, inputs),
    BILLING_NUM_SUBSCRIBERS: Math.round(results.billing.numberOfSubscribers || 0),
    BILLING_SUBSCRIBERS_SAVED_MONTHLY: Math.round(results.billing.subscribersSavedPerMonth || 0),
    BILLING_ARR_PROTECTED: formatCurrency(results.billing.arrProtected || 0, inputs),
    BILLING_CLV_PROTECTED: formatCurrency(results.billing.clvProtected || 0, inputs),
    BILLING_INVOLUNTARY_CHURN_REDUCTION_MONTHLY: formatPercentage(results.billing.involuntaryChurnReductionMonthly || 0),

    // ========================================
    // SCA / 3DS
    // ========================================
    SCA_PIV_SUBJECT: formatPercentage(inputs.SCAPIVSubjectToSCA || 0),
    SCA_CURRENT_AUTH_ATTEMPT: formatPercentage(inputs.SCACurrentAuthentication || 0),
    SCA_STRIPE_AUTH_ATTEMPT: formatPercentage(inputs.SCAStripeAuthentication || 0),
    SCA_CURRENT_SUCCESS: formatPercentage(inputs.SCACurrentSuccess || 0),
    SCA_STRIPE_SUCCESS: formatPercentage(inputs.SCAStripeSuccess || 0),
    SCA_STRIPE_AUTH: formatPercentage(inputs.SCAStripeAuth || 0),
    SCA_CONVERSION_UPLIFT: formatPercentage(results.threeDS.calc.SCAtotalConversionUplift || 0),
    SCA_REVENUE: formatCurrency(results.threeDS.revenue, inputs),

    // ========================================
    // SUMMARY TOTALS
    // ========================================
    SUMMARY_CONVERSION: formatCurrency(results.checkout.revenue, inputs),
    SUMMARY_AUTH: formatCurrency(authRevenueTotal, inputs),
    SUMMARY_FRAUD: formatCurrency(fraudSummaryValue, inputs),
    SUMMARY_BILLING_INCREMENTAL: formatCurrency((results.billing.authAttribution || 0) + (results.billing.recoveryAttribution || 0), inputs),
    SUMMARY_BILLING_LIFETIME_ADJ: formatCurrency(results.billing.lifetimeAdjustedRevenueUplift || 0, inputs),
    SUMMARY_SCA: formatCurrency(results.threeDS.revenue, inputs),
    SUMMARY_TOTAL: formatCurrency(results.total.revenue, inputs),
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
