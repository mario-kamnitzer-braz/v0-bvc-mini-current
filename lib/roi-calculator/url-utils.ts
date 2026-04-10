import { DEFAULT_INPUTS, type ROIInputs } from "./constants"

export interface TabsEnabled {
  conversion: boolean
  auth: boolean
  fraud: boolean
  billing: boolean
  threeDS: boolean
}

export const encodeProjectToURL = (
  inputs: ROIInputs,
  tabsEnabled: TabsEnabled,
  chartMetric: string,
  activeTab: string
) => {
  const projectData = {
    inputs,
    tabsEnabled,
    chartMetric,
    activeTab,
  }

  const compressed = btoa(JSON.stringify(projectData))
  const currentURL = new URL(window.location.href)
  currentURL.searchParams.set("project", compressed)
  return currentURL.toString()
}

export const loadProjectFromURL = (
  setInputs: (inputs: ROIInputs) => void,
  setTabsEnabled: (tabs: TabsEnabled) => void,
  setChartMetric: (metric: string) => void,
  setActiveTab: (tab: string) => void
) => {
  if (typeof window === "undefined") return false

  let urlParams: URLSearchParams

  // Method 1: Try window.location.search
  if (window.location.search) {
    urlParams = new URLSearchParams(window.location.search)
  }
  // Method 2: Try window.location.href parsing
  else if (window.location.href.includes("?")) {
    const queryString = window.location.href.split("?")[1]
    urlParams = new URLSearchParams(queryString)
  }
  // Method 3: Fallback to empty URLSearchParams
  else {
    urlParams = new URLSearchParams()
  }

  const projectParam = urlParams.get("project")

  if (projectParam) {
    try {
      const projectData = JSON.parse(atob(projectParam))

      if (projectData.inputs) {
        setInputs({ ...DEFAULT_INPUTS, ...projectData.inputs })
      }
      if (projectData.tabsEnabled) {
        setTabsEnabled(projectData.tabsEnabled)
      }
      if (projectData.chartMetric) {
        setChartMetric(projectData.chartMetric)
      }
      if (projectData.activeTab) {
        setActiveTab(projectData.activeTab)
      }

      return true
    } catch (error) {
      console.error("Failed to load project from URL:", error)
      return false
    }
  }

  const individualParams: Partial<ROIInputs> = {}
  let hasIndividualParams = false

  // Check for individual parameters that match our input field names
  for (const [key, value] of urlParams.entries()) {
    if (key in DEFAULT_INPUTS) {
      const defaultValue = DEFAULT_INPUTS[key as keyof ROIInputs]

      if (typeof defaultValue === "string") {
        ;(individualParams as any)[key] = value
      } else if (typeof defaultValue === "number") {
        const numValue = Number(value)
        if (!isNaN(numValue)) {
          ;(individualParams as any)[key] = numValue
        }
      }
      hasIndividualParams = true
    }
  }

  if (hasIndividualParams) {
    const newInputs = { ...DEFAULT_INPUTS, ...individualParams }
    setInputs(newInputs)
    return true
  }

  return false
}

export const copyProjectURL = async (
  inputs: ROIInputs,
  tabsEnabled: TabsEnabled,
  chartMetric: string,
  activeTab: string
) => {
  const projectURL = encodeProjectToURL(inputs, tabsEnabled, chartMetric, activeTab)

  try {
    await navigator.clipboard.writeText(projectURL)
    alert("Project URL copied to clipboard! Share this link to let others view your calculator settings.")
  } catch (error) {
    // Fallback for browsers that don't support clipboard API
    const textArea = document.createElement("textarea")
    textArea.value = projectURL
    document.body.appendChild(textArea)
    textArea.select()
    document.execCommand("copy")
    document.body.removeChild(textArea)
    alert("Project URL copied to clipboard! Share this link to let others view your calculator settings.")
  }
}
