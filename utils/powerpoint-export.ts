export const exportToPowerPoint = async (allTabsData: any[], presentationName: string) => {
  try {
    const response = await fetch("/api/export-powerpoint", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      },
      body: JSON.stringify({
        title: presentationName,
        generatedAt: new Date().toISOString(),
        tabs: allTabsData,
        // Add export configuration for high-resolution output
        exportConfig: {
          aspectRatio: "16:9",
          resolution: "high",
          scaleFactor: 1.0,
          optimizeForPrint: true,
        },
      }),
    })

    if (!response.ok) {
      let errorData
      try {
        errorData = await response.json()
      } catch {
        errorData = { error: `HTTP ${response.status}: ${response.statusText}` }
      }

      throw new Error(
        `HTTP error! status: ${response.status}, message: ${errorData.error || "Unknown error"}${
          errorData.details ? ` - ${errorData.details}` : ""
        }`,
      )
    }

    // Get the blob from the response
    const blob = await response.blob()

    // Verify the blob is valid
    if (blob.size === 0) {
      throw new Error("Generated PowerPoint file is empty")
    }

    // Create download link with proper MIME type
    const url = window.URL.createObjectURL(
      new Blob([blob], {
        type: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      }),
    )

    const link = document.createElement("a")
    link.href = url
    link.download = `${presentationName}_${new Date().toISOString().split("T")[0]}.pptx`

    // Add attributes for better download handling
    link.setAttribute("target", "_blank")
    link.setAttribute("rel", "noopener noreferrer")

    // Trigger download
    document.body.appendChild(link)
    link.click()

    // Cleanup with delay to ensure download starts
    setTimeout(() => {
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    }, 100)

    return true
  } catch (error) {
    console.error("PowerPoint export failed:", error)
    throw error
  }
}
