import type { ROIInputs } from "./constants"
import type { ROIResults } from "./calculations"
import type { TabsEnabled } from "./url-utils"
import { formatCurrency, formatPercentage, formatCurrencyActuals } from "./formatters"

export interface ExportData {
  [key: string]: any
}

export function buildExportData(
  inputs: ROIInputs,
  results: ROIResults,
  tabsEnabled: TabsEnabled,
  userEmail: string,
  displayFormat: "actuals" | "millions" = "actuals",
): ExportData {
  const now = new Date()
  const formattedDate = now.toISOString().split("T")[0]
  
  // Use millions format based on displayFormat setting
  const useMillions = displayFormat === "millions"
  // Helper for formatting currency that respects notation
  const fc = (value: number) => formatCurrency(value, inputs, useMillions)
  // Helper for values that should always be actuals (AOV, cost per dispute, etc.)
  const fcActuals = (value: number) => formatCurrencyActuals(value, inputs)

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
    PROJECT_ID: inputs.userName || "Untitled Project",
    USER_EMAIL: userEmail.trim(),
    DATE: formattedDate,
    CURRENCY: inputs.currency || "USD",
    
    // ========================================
    // GLOBAL INPUTS
    // ========================================
    PIV: fc(inputs.annualRevenue || 0),
    PIV_CARDS: formatPercentage(inputs.pivCardsPercentage || 0),
    PIV_IS_CARDS: formatPercentage(inputs.pivCardsPercentage || 0),
    
    // ========================================
    // CHECKOUT CONVERSION
    // ========================================
    CONV_VOLUME: formatPercentage(inputs.checkoutSessionVolume || 0),
    CONV_UPLIFT: formatPercentage(inputs.checkoutConversionUplift || 0),
    CONVERSION_UPLIFT: formatPercentage(inputs.checkoutConversionUplift || 0),
    CONV_REVENUE: fc(results.checkout.revenue),
    CONVERSION_PROFIT: fc(results.checkout.profit),

    // ========================================
    // AUTHORIZATION OPTIMIZATION
    // ========================================
    AUTH_CURRENT_RATE: formatPercentage(inputs.currentAuthRate || 0),
    CURRENT_AUTH_NONREC: formatPercentage(inputs.currentAuthRate || 0),
    AUTH_UPLIFT: formatPercentage(inputs.authRateUplift || 0),
    AUTH_UPLIFT_NONREC: formatPercentage(inputs.authRateUplift || 0),
    AUTH_NON_REC_VOL: formatPercentage(inputs.nonRecurringPaymentVolume || 0),
    NON_REC_VOL: formatPercentage(inputs.nonRecurringPaymentVolume || 0),
    AUTH_REVENUE: fc(results.auth.revenue),
    AUTH_NETWORK_COST_SAVINGS_RATE: formatPercentage(inputs.networkCostSavingsRate || 0),
    AUTH_NETWORK_COST_SAVINGS: fc(results.auth?.networkCostSavings || 0),
    NT_SAVINGS: fc(results.auth?.networkCostSavings || 0),
    NT_SAVINGS_PCT: formatPercentage(inputs.networkCostSavingsRate || 0),
    tokens_savings_pct: formatPercentage(inputs.networkCostSavingsRate || 0),
    AUTH_PROFIT_TOTAL: fc(results.auth.profit),
    AB_SAVING_AMT: fc(results.checkout?.revenue || 0),
    CART_ABANDON: formatPercentage(inputs.checkoutSessionVolume || 0),

    // ========================================
    // FRAUD & DISPUTES - INPUTS
    // ========================================
    FRAUD_CURRENT_RATE: formatPercentage(inputs.currentFraudRate || 0),
    current_fraud_rate: formatPercentage(inputs.currentFraudRate || 0),
    FRAUD_RATE_REDUCTION: formatPercentage(inputs.fraudRateReduction || 0),
    FRAUD_UPLIFT: formatPercentage(inputs.fraudRateReduction || 0),
    FRAUD_BLOCK_CURRENT: formatPercentage(inputs.fraudBlockRate || 0),
    block_current: formatPercentage(inputs.fraudBlockRate || 0),
    FRAUD_BLOCK_PRECISION_INCREASE: formatPercentage(inputs.fraudBlockReduction || 0),
    BLOCK_PRECISION: formatPercentage(inputs.fraudBlockReduction || 0),
    FRAUD_AOV: fcActuals(inputs.aov || 0),
    DISPUTE_CURRENT_RATE: formatPercentage(inputs.currentDisputeRate || 0),
    current_disp_rate: formatPercentage(inputs.currentDisputeRate || 0),
    DISPUTE_RATE_REDUCTION: formatPercentage(inputs.disputeRateReduction || 0),
    DISPUTE_UPLIFT: formatPercentage(inputs.disputeRateReduction || 0),
    DISPUTE_COST_PER: fcActuals(inputs.costPerDispute || 0),
    
    // ========================================
    // FRAUD & DISPUTES - OUTPUTS
    // ========================================
    FRAUD_DISPUTE_COST_SAVINGS: fc(results.fraud.disputeCostSavings),
    DISPUTE_COST: fc(results.fraud.disputeCostSavings),
    FRAUD_LOSS_PREVENTED: fc(results.fraud.fraudLossPrevented),
    FRAUD_REVENUE: fc(results.fraud.fraudLossPrevented),
    FRAUD_COST: fc(results.fraud.fraudLossPrevented),
    FRAUD_REVENUE_UPLIFT_PRECISION: fc(results.fraud.fraudBlockRevenueRecovered),
    FRAUD_REVENUE_COST_SAVINGS_TOTAL: fc(results.fraud.profit),
    RADAR_VALUE: fc(results.fraud.profit),
    DISPFRAUD_PROFIT: fc(results.fraud.profit),

    // ========================================
    // BILLING - INPUTS
    // ========================================
    BILLING_REC_REV_FRACTION: formatPercentage(inputs.recurringRevenueFraction || 0),
    BILLING_FREQUENCY: inputs.billingFrequency || "monthly",
    BILLING_AOV: fcActuals((results.billing.arpu || 0) / 12),
    BILLING_CURRENT_AUTH_RATE: formatPercentage(results.billing.effectiveBillingCurrentAuthRate || 0),
    BILLING_TARGET_AUTH_RATE: formatPercentage(results.billing.effectiveBillingTargetAuthRate || 0),
    BILLING_CURRENT_RECOVERY_RATE: formatPercentage(results.billing.currentFailedPaymentRecoveryRate || 0),
    C_REC: formatPercentage(results.billing.currentFailedPaymentRecoveryRate || 0),
    BILLING_STRIPE_RECOVERY_RATE: formatPercentage(results.billing.stripeFailedPaymentRecoveryRate || 0),
    S_REC: formatPercentage(results.billing.stripeFailedPaymentRecoveryRate || 0),
    
    // ========================================
    // BILLING - PSR (PAYMENT SUCCESS RATE)
    // ========================================
    BILLING_BASELINE_PSR: formatPercentage(results.billing.currentPSR || 0),
    BILLING_AUTH_UPLIFT_PSR: formatPercentage(results.billing.authUpliftPSR || 0),
    BILLING_RECOVERY_UPLIFT_PSR: formatPercentage(results.billing.recoveryUpliftPSR || 0),
    
    // ========================================
    // BILLING - BASELINE RETENTION-ADJUSTED REVENUE (12-MONTH)
    // ========================================
    BILLING_MRR: fc(results.billing.monthlyRecurringRevenue || 0),
    BILLING_BASELINE_RETENTION_ADJ_REV: fc(results.billing.arrAtRisk || 0),
    
    // ========================================
    // BILLING - PRO-FORMA RETENTION-ADJUSTED REVENUE
    // ========================================
    BILLING_PROFORMA_RETENTION_ADJ_REV_AUTH: fc(results.billing.lifetimeRevenueAuthUplift || 0),
    BILLING_PROFORMA_RETENTION_ADJ_REV_RECOVERY: fc(results.billing.lifetimeRevenueRecoveryUplift || 0),
    
    // ========================================
    // BILLING - 12-MONTH RETENTION-ADJUSTED REVENUE UPLIFT
    // ========================================
    BILLING_12M_RETENTION_ADJ_UPLIFT_TOTAL: fc(results.billing.lifetimeAdjustedRevenueUplift || 0),
    Billing_Protected: fc(results.billing.lifetimeAdjustedRevenueUplift || 0),
    BILLING_PROTECTED: fc(results.billing.lifetimeAdjustedRevenueUplift || 0),
    BILLING_12M_RETENTION_ADJ_UPLIFT_AUTH: fc(results.billing.lifetimeUpliftAuthAttribution || 0),
    Billing_Protected_Auth: fc(results.billing.lifetimeUpliftAuthAttribution || 0),
    BILLING_PROTECTED_AUTH: fc(results.billing.lifetimeUpliftAuthAttribution || 0),
    BILLING_12M_RETENTION_ADJ_UPLIFT_RECOVERY: fc(results.billing.lifetimeUpliftRecoveryAttribution || 0),
    Billing_Protected_Rec: fc(results.billing.lifetimeUpliftRecoveryAttribution || 0),
    BILLING_PROTECTED_REC: fc(results.billing.lifetimeUpliftRecoveryAttribution || 0),
    
    // ========================================
    // BILLING - REVENUE UPLIFT (PRIMARY METRIC)
    // ========================================
    BILLING_REVENUE_UPLIFT: fc(results.billing.revenue),
    BILLING_REVENUE: fc(results.billing.revenue),
    
    // ========================================
    // BILLING - ADDITIONAL METRICS
    // ========================================
    BILLING_ARPU: fcActuals(results.billing.arpu || 0),
    BILLING_NUM_SUBSCRIBERS: Math.round(results.billing.numberOfSubscribers || 0),
    BILLING_NUM_Subscribers: Math.round(results.billing.numberOfSubscribers || 0),
    BILLING_ARR_PROTECTED: fc(results.billing.arrProtected || 0),
    BILLING_INVOLUNTARY_CHURN_REDUCTION_MONTHLY: formatPercentage(results.billing.involuntaryChurnReductionMonthly || 0),
    Churn_m: formatPercentage(results.billing.involuntaryChurnReductionMonthly || 0),
    BILLING_PROFIT: fc(results.billing.profit),
    Billing_Rev_Ratio: results.billing.revenue > 0 
      ? `$${Math.round((results.billing.lifetimeAdjustedRevenueUplift / results.billing.revenue) * 10) / 10}`
      : "N/A",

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
    SCA_REVENUE: fc(results.threeDS.revenue),

    // ========================================
    // SUMMARY TOTALS
    // ========================================
    SUMMARY_CONVERSION: fc(results.checkout.revenue),
    SUMMARY_AUTH: fc(authRevenueTotal),
    SUMMARY_FRAUD: fc(fraudSummaryValue),
    SUMMARY_BILLING_INCREMENTAL: fc((results.billing.authAttribution || 0) + (results.billing.recoveryAttribution || 0)),
    SUMMARY_BILLING_LIFETIME_ADJ: fc(results.billing.lifetimeAdjustedRevenueUplift || 0),
    SUMMARY_SCA: fc(results.threeDS.revenue),
    SUMMARY_REVENUE: fc(results.total.revenue),
    REV_TOTAL: fc(results.total.revenue),
    SUMMARY_COST_SAVINGS: fc(results.total.profit - results.total.revenue),
    COSTS_TOTAL: fc(results.total.profit - results.total.revenue),
    SUMMARY_TOTAL: fc(results.total.profit),
    TOTAL_VALUE: fc(results.total.profit),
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
