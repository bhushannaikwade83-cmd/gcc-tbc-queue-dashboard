import { useState, useEffect } from 'react'
import axios from 'axios'
import './App.css'

function App() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [adminKey, setAdminKey] = useState('')

  const API_BASE = import.meta.env.MODE === 'development'
    ? '/api'
    : 'https://api1.digitrixmedia.com/MSCE_EXAM_APP/api'

  useEffect(() => {
    const interval = setInterval(fetchStats, 5000) // Refresh every 5 seconds
    fetchStats()
    return () => clearInterval(interval)
  }, [])

  const fetchStats = async () => {
    try {
      console.log('📡 Fetching stats from:', `${API_BASE}/stats.php`)
      const response = await axios.get(`${API_BASE}/stats.php`)
      console.log('✅ Response status:', response.status)
      console.log('✅ Response data:', response.data)

      if (response.data.ok) {
        setStats(response.data)
        setError(null)
      } else {
        const errorMsg = response.data.error || 'Failed to fetch stats'
        console.error('❌ Backend error:', errorMsg)
        setError(errorMsg)
      }
    } catch (err) {
      console.error('❌ Network/Request error:', err)
      console.error('Response data:', err.response?.data)
      console.error('Response status:', err.response?.status)
      const errorMsg = err.response?.data?.error || err.message || 'Unknown error'
      setError('Error connecting to API: ' + errorMsg)
    } finally {
      setLoading(false)
    }
  }

  const retryEntry = async (failedId) => {
    if (!adminKey) {
      alert('Please enter admin key first')
      return
    }

    if (!window.confirm('Retry this failed entry?')) return

    try {
      const response = await axios.post(`${API_BASE}/retry.php`,
        { failed_entry_id: failedId },
        { headers: { 'X-Admin-Key': adminKey } }
      )

      if (response.data.ok) {
        alert('✅ Entry moved back to queue!')
        fetchStats()
      } else {
        alert('❌ ' + response.data.error)
      }
    } catch (err) {
      alert('Error: ' + err.message)
    }
  }

  if (loading) {
    return (
      <div className="container">
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading dashboard...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container">
        <div className="alert alert-error">❌ {error}</div>
      </div>
    )
  }

  if (!stats) {
    return <div className="container"><p>No data available</p></div>
  }

  const successRate = parseFloat(stats.daily.success_rate)
  const queueHealthy = stats.health.queue_healthy

  return (
    <div className="app">
      <header className="header">
        <h1>📊 Queue System Dashboard</h1>
        <p>Real-time monitoring of entry processing queue</p>
      </header>

      <div className="container">
        {!queueHealthy && (
          <div className="alert alert-warning">
            ⚠️ Queue has {stats.queue.pending} pending entries. Consider increasing processor batch size.
          </div>
        )}

        {/* Stats Grid */}
        <div className="stats-grid">
          <div className="stat-card pending">
            <h3>Pending</h3>
            <div className="stat-number">{stats.queue.pending}</div>
            <p className="stat-label">Waiting to process</p>
          </div>

          <div className="stat-card processing">
            <h3>Processing</h3>
            <div className="stat-number">{stats.queue.processing}</div>
            <p className="stat-label">Currently processing</p>
          </div>

          <div className="stat-card completed">
            <h3>Completed Today</h3>
            <div className="stat-number">{stats.daily.completed_today}</div>
            <p className="stat-label">Successfully processed</p>
          </div>

          <div className="stat-card failed">
            <h3>Failed</h3>
            <div className="stat-number">{stats.queue.failed_total}</div>
            <p className="stat-label">Need manual retry</p>
          </div>
        </div>

        {/* Success Rate */}
        <div className="success-rate-section">
          <h2>Success Rate</h2>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${successRate}%` }}>
              {successRate.toFixed(1)}%
            </div>
          </div>
          <p className="health-status">
            Status: {queueHealthy ? '✅ Healthy' : '⚠️ Needs Attention'}
          </p>
        </div>

        {/* Failed Entries Table */}
        {stats.latest_failures && stats.latest_failures.length > 0 && (
          <div className="table-section">
            <h2>Recent Failed Entries</h2>

            {adminKey === '' && (
              <div className="admin-key-input">
                <input
                  type="password"
                  placeholder="Enter admin key to retry entries"
                  value={adminKey}
                  onChange={(e) => setAdminKey(e.target.value)}
                />
              </div>
            )}

            <table>
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Centre</th>
                  <th>Error</th>
                  <th>Failed At</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {stats.latest_failures.map((failure) => (
                  <tr key={failure.id}>
                    <td>{failure.student_id}</td>
                    <td>{failure.centre_id}</td>
                    <td className="error-text">{failure.error_message.substring(0, 50)}...</td>
                    <td>{new Date(failure.failed_at).toLocaleString()}</td>
                    <td>
                      <button
                        className="retry-btn"
                        onClick={() => retryEntry(failure.id)}
                        disabled={!adminKey}
                      >
                        Retry
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Info */}
        <div className="info-section">
          <p className="last-updated">Last updated: {stats.timestamp}</p>
          <button className="refresh-btn" onClick={fetchStats}>🔄 Refresh Now</button>
        </div>
      </div>
    </div>
  )
}

export default App
