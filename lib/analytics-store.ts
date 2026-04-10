interface AnalyticsEvent {
  id: string
  event: string
  properties: Record<string, any>
  timestamp: string
  userId: string
}

interface AnalyticsData {
  events: AnalyticsEvent[]
  users: Set<string>
  dailyUsers: Map<string, Set<string>>
}

class AnalyticsStore {
  private static instance: AnalyticsStore
  private data: AnalyticsData

  private constructor() {
    this.data = {
      events: [],
      users: new Set(),
      dailyUsers: new Map(),
    }
  }

  static getInstance(): AnalyticsStore {
    if (!AnalyticsStore.instance) {
      AnalyticsStore.instance = new AnalyticsStore()
    }
    return AnalyticsStore.instance
  }

  addEvent(event: string, properties: Record<string, any> = {}) {
    const userId = this.generateUserId()
    const timestamp = new Date().toISOString()
    const today = new Date().toISOString().split("T")[0]

    const analyticsEvent: AnalyticsEvent = {
      id: Math.random().toString(36).substr(2, 9),
      event,
      properties,
      timestamp,
      userId,
    }

    this.data.events.push(analyticsEvent)
    this.data.users.add(userId)

    if (!this.data.dailyUsers.has(today)) {
      this.data.dailyUsers.set(today, new Set())
    }
    this.data.dailyUsers.get(today)!.add(userId)

    // Keep only last 100 events to prevent memory issues
    if (this.data.events.length > 100) {
      this.data.events = this.data.events.slice(-100)
    }

    return analyticsEvent
  }

  getAnalytics() {
    const today = new Date().toISOString().split("T")[0]
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date()
      date.setDate(date.getDate() - i)
      return date.toISOString().split("T")[0]
    }).reverse()

    const dailyStats = last7Days.map((date) => ({
      date,
      users: this.data.dailyUsers.get(date)?.size || 0,
    }))

    return {
      totalUsers: this.data.users.size,
      dailyUsers: this.data.dailyUsers.get(today)?.size || 0,
      totalEvents: this.data.events.length,
      recentEvents: this.data.events.slice(-10).reverse(),
      dailyStats,
    }
  }

  private generateUserId(): string {
    return Math.random().toString(36).substr(2, 9)
  }
}

export default AnalyticsStore
