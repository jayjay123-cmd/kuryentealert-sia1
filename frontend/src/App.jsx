import { useEffect, useMemo, useState } from 'react'
import { api } from './api.js'

const isStaging = window.location.hostname.includes('-dev.')
const PAGE_SIZE = 20

const TEST_ACCOUNTS = [
  {
    label: 'Coop Staff',
    email: 'staff@kuryentealert.local',
    password: 'password123',
  },
  {
    label: 'Resident (Patag)',
    email: 'juan@kuryentealert.local',
    password: 'password123',
  },
]

const emptyFeeder = { id: null, name: '', barangays_served: '' }
const emptyInterruption = {
  id: null,
  feeder_id: '',
  title: '',
  description: '',
  scheduled_date: '',
  status: 'scheduled',
}
const emptyReport = {
  barangay: '',
  details: '',
  interruption_id: '',
}

function paginate(items, page) {
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const start = (safePage - 1) * PAGE_SIZE
  return {
    rows: items.slice(start, start + PAGE_SIZE),
    safePage,
    totalPages,
  }
}

function normalizeBarangay(value) {
  return String(value || '').trim().toLowerCase()
}

export default function App() {
  const [user, setUser] = useState(null)
  const [authChecked, setAuthChecked] = useState(false)

  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [loginBusy, setLoginBusy] = useState(false)

  const [feeders, setFeeders] = useState([])
  const [interruptions, setInterruptions] = useState([])
  const [reports, setReports] = useState([])

  const [selectedBarangay, setSelectedBarangay] = useState('')
  const [onlyCurrentUpcoming, setOnlyCurrentUpcoming] = useState(false)
  const [statusFilter, setStatusFilter] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)

  const [feederForm, setFeederForm] = useState(emptyFeeder)
  const [interruptionForm, setInterruptionForm] = useState(emptyInterruption)
  const [reportForm, setReportForm] = useState(emptyReport)

  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)

  const isStaff = user?.role === 'coop_staff'
  const isLoggedIn = Boolean(user)
  const isGuestView = authChecked && !isLoggedIn

  const bgVariantClass = useMemo(() => {
    if (isGuestView) return 'bg-layer-guest'
    if (isLoggedIn && isStaff) return 'bg-layer-staff'
    if (isLoggedIn) return 'bg-layer-resident'
    return 'bg-layer-guest'
  }, [isGuestView, isLoggedIn, isStaff])

  const barangayOptions = useMemo(() => {
    const set = new Set()
    for (const f of feeders) {
      String(f.barangays_served || '')
        .split(',')
        .map((b) => b.trim())
        .filter(Boolean)
        .forEach((b) => set.add(b))
    }
    if (user?.barangay) set.add(user.barangay)
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [feeders, user])

  const filteredInterruptions = useMemo(() => {
    const q = normalizeBarangay(searchQuery)
    return interruptions
      .filter((item) => {
        if (!q) return true
        const hay = [
          item.title,
          item.description,
          item.feeder_name,
          item.barangays_served,
          item.status,
        ]
          .map((v) => String(v || '').toLowerCase())
          .join(' ')
        return hay.includes(q)
      })
      .map((item) => {
        const linked = reports.filter(
          (r) => Number(r.interruption_id) === Number(item.id)
        )
        return {
          ...item,
          grouped_reports: linked,
        }
      })
  }, [interruptions, reports, searchQuery])

  const barangayResult = useMemo(() => {
    const target = normalizeBarangay(selectedBarangay)
    if (!target) return null
    const groupedOutageReports = reports.filter(
      (r) => normalizeBarangay(r.barangay) === target
    )
    return {
      barangay: selectedBarangay.trim(),
      interruptions: filteredInterruptions,
      grouped_outage_reports: groupedOutageReports,
    }
  }, [selectedBarangay, filteredInterruptions, reports])

  async function loadSession() {
    try {
      const res = await api.get('auth.php')
      setUser(res.user || null)
      if (res.user?.barangay) {
        setReportForm((prev) => ({
          ...prev,
          barangay: prev.barangay || res.user.barangay,
        }))
      }
    } catch {
      setUser(null)
    } finally {
      setAuthChecked(true)
    }
  }

  async function loadPublicData(
    brgy = selectedBarangay,
    upcoming = onlyCurrentUpcoming,
    st = statusFilter
  ) {
    const feederPromise = api.get('feeders.php')
    const params = new URLSearchParams()
    if (brgy.trim()) params.set('barangay', brgy.trim())
    if (upcoming) params.set('scope', 'current_upcoming')
    if (st) params.set('status', st)

    const queryString = params.toString()
    const intPromise = api.get(
      queryString ? `interruptions.php?${queryString}` : 'interruptions.php'
    )

    const [feederRows, intData] = await Promise.all([feederPromise, intPromise])
    setFeeders(Array.isArray(feederRows) ? feederRows : [])

    if (intData && !Array.isArray(intData) && Array.isArray(intData.interruptions)) {
      setInterruptions(intData.interruptions)
    } else {
      setInterruptions(Array.isArray(intData) ? intData : [])
    }
  }

  async function loadReports(activeUser = user) {
    if (!activeUser) {
      setReports([])
      return
    }
    const rows = await api.get('outage_reports.php')
    setReports(Array.isArray(rows) ? rows : [])
  }

  async function refreshAll(targetUser = user) {
    setError('')
    setLoading(true)
    try {
      await loadPublicData()
      await loadReports(targetUser)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    ;(async () => {
      await loadSession()
    })()
  }, [])

  useEffect(() => {
    if (!authChecked) return
    refreshAll(user)
  }, [authChecked, user])

  useEffect(() => {
    if (!authChecked) return
    setPage(1)
    ;(async () => {
      try {
        setError('')
        await loadPublicData(selectedBarangay, onlyCurrentUpcoming, statusFilter)
      } catch (e) {
        setError(e.message)
      }
    })()
  }, [selectedBarangay, onlyCurrentUpcoming, statusFilter])

  function applyTestCredentials(account) {
    setLoginEmail(account.email)
    setLoginPassword(account.password)
    setError('')
    setNotice(`Filled ${account.label} test credentials (${account.email}). Click "Sign in" to log in.`)
  }

  async function handleLogin(e) {
    e.preventDefault()
    setError('')
    setNotice('')
    setLoginBusy(true)
    try {
      const res = await api.post('auth.php', {
        email: loginEmail,
        password: loginPassword,
      })
      const loggedUser = res.user || null
      setUser(loggedUser)
      setLoginEmail('')
      setLoginPassword('')
      if (loggedUser?.barangay) {
        setSelectedBarangay((prev) => prev || loggedUser.barangay)
        setReportForm((prev) => ({ ...prev, barangay: loggedUser.barangay }))
      }
      await loadReports(loggedUser)
      setNotice(`Signed in as ${loggedUser?.full_name} (${loggedUser?.role})`)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoginBusy(false)
    }
  }

  async function handleLogout() {
    setError('')
    setNotice('')
    try {
      await api.post('auth.php', { action: 'logout' })
      setUser(null)
      setReports([])
      setFeederForm(emptyFeeder)
      setInterruptionForm(emptyInterruption)
      setNotice('Signed out.')
    } catch (e) {
      setError(e.message)
    }
  }

  async function saveFeeder(e) {
    e.preventDefault()
    setError('')
    setNotice('')
    try {
      if (feederForm.id) {
        await api.put(`feeders.php?id=${feederForm.id}`, {
          name: feederForm.name,
          barangays_served: feederForm.barangays_served,
        })
        setNotice('Feeder updated.')
      } else {
        await api.post('feeders.php', {
          name: feederForm.name,
          barangays_served: feederForm.barangays_served,
        })
        setNotice('Feeder added.')
      }
      setFeederForm(emptyFeeder)
      await loadPublicData()
    } catch (e) {
      setError(e.message)
    }
  }

  async function deleteFeeder(id) {
    if (!confirm('Delete this feeder?')) return
    setError('')
    setNotice('')
    try {
      await api.del(`feeders.php?id=${id}`)
      if (feederForm.id === id) setFeederForm(emptyFeeder)
      setNotice('Feeder deleted.')
      await loadPublicData()
    } catch (e) {
      setError(e.message)
    }
  }

  async function saveInterruption(e) {
    e.preventDefault()
    setError('')
    setNotice('')
    try {
      const payload = {
        feeder_id: Number(interruptionForm.feeder_id),
        title: interruptionForm.title,
        description: interruptionForm.description,
        scheduled_date: interruptionForm.scheduled_date,
        status: interruptionForm.status,
      }
      if (interruptionForm.id) {
        await api.put(`interruptions.php?id=${interruptionForm.id}`, payload)
        setNotice('Interruption updated.')
      } else {
        await api.post('interruptions.php', payload)
        setNotice('Interruption posted.')
      }
      setInterruptionForm(emptyInterruption)
      await loadPublicData()
    } catch (e) {
      setError(e.message)
    }
  }

  async function quickStatusUpdate(item, nextStatus) {
    setError('')
    setNotice('')
    try {
      await api.put(`interruptions.php?id=${item.id}`, {
        feeder_id: Number(item.feeder_id),
        title: item.title,
        description: item.description || '',
        scheduled_date: item.scheduled_date,
        status: nextStatus,
      })
      setNotice(`Interruption marked as ${nextStatus}.`)
      await loadPublicData()
    } catch (e) {
      setError(e.message)
    }
  }

  async function deleteInterruption(id) {
    if (!confirm('Delete this interruption notice?')) return
    setError('')
    setNotice('')
    try {
      await api.del(`interruptions.php?id=${id}`)
      if (interruptionForm.id === id) setInterruptionForm(emptyInterruption)
      setNotice('Interruption deleted.')
      await loadPublicData()
    } catch (e) {
      setError(e.message)
    }
  }

  async function submitReport(e) {
    e.preventDefault()
    setError('')
    setNotice('')
    try {
      await api.post('outage_reports.php', {
        barangay: reportForm.barangay,
        details: reportForm.details,
        description: reportForm.details,
        interruption_id: reportForm.interruption_id
          ? Number(reportForm.interruption_id)
          : null,
      })
      setReportForm((prev) => ({ ...prev, details: '', interruption_id: '' }))
      setNotice('Outage report submitted.')
      await Promise.all([loadReports(user), loadPublicData()])
    } catch (e) {
      setError(e.message)
    }
  }

  async function updateReportStatus(report, nextStatus) {
    setError('')
    setNotice('')
    try {
      await api.put(`outage_reports.php?id=${report.id}`, {
        barangay: report.barangay,
        details: report.details ?? report.description ?? '',
        description: report.description ?? report.details ?? '',
        interruption_id: report.interruption_id ?? null,
        status: nextStatus,
      })
      setNotice(`Report #${report.id} updated to ${nextStatus}.`)
      await Promise.all([loadReports(user), loadPublicData()])
    } catch (e) {
      setError(e.message)
    }
  }

  async function deleteReport(id) {
    if (!confirm('Delete this outage report?')) return
    setError('')
    setNotice('')
    try {
      await api.del(`outage_reports.php?id=${id}`)
      setNotice('Outage report deleted.')
      await Promise.all([loadReports(user), loadPublicData()])
    } catch (e) {
      setError(e.message)
    }
  }

  const pagedInterruptions = useMemo(
    () => paginate(filteredInterruptions, page),
    [filteredInterruptions, page]
  )

  return (
    <div className={`page ${isGuestView ? 'guest-shell' : 'role-shell'}`}>
      <div className={`fixed-bg-layer ${bgVariantClass}`} aria-hidden="true" />

      <div className="content-layer">
        {isStaging && (
          <div className="banner-staging">
            STAGING: this is your dev branch, not the released version
          </div>
        )}

        <header className="topbar">
          <div className="brand-mark">
            <strong>KURYENTEALERT</strong>
            <span>Barangay Power Advisory</span>
          </div>

          <nav className="nav-links" aria-label="Primary sections">
            <a href="#advisories">Interruptions</a>
            {isLoggedIn && <a href="#reports">Outage Reports</a>}
            {isStaff && <a href="#management">Staff Console</a>}
          </nav>

          <div className="nav-actions">
            {isLoggedIn ? (
              <>
                <span className="user-badge">
                  <strong>{user.full_name}</strong> · {user.role}
                  {user.barangay ? ` · ${user.barangay}` : ''}
                </span>
                <button type="button" className="btn btn-lime btn-sm" onClick={handleLogout}>
                  Sign out
                </button>
              </>
            ) : (
              <span className="user-badge">Guest View</span>
            )}
          </div>
        </header>

        {isLoggedIn && (
          <section className="hero-section role-hero-banner glossy-surface">
            <div className="hero-inner">
              <h1>
                {isStaff
                  ? 'Coop Staff Operations & Feeder Advisory Console'
                  : 'Resident Power Advisory & Outage Reporting'}
              </h1>
              <p>
                {isStaff
                  ? 'Manage Opol feeders, publish scheduled or ongoing power interruptions, and coordinate resident outage reports.'
                  : 'Check active power advisories for your barangay or submit and track your outage reports.'}
              </p>
              <a href="#advisories" className="btn btn-lime">
                Check Area Advisories
              </a>
            </div>
          </section>
        )}

        <main className={`page-container ${isGuestView ? 'guest-main-container' : ''}`}>
          {error && <div className="alert error">{error}</div>}
          {notice && <div className="alert ok">{notice}</div>}

          {isGuestView ? (
            <div className="guest-stage">
              <div className="guest-title-banner glossy-surface">
                <div>
                  <h1>Power Interruption Notices &amp; Barangay Outage Reporting</h1>
                  <p>
                    Check active power advisories per feeder or sign in to file and manage outage reports.
                  </p>
                </div>
              </div>

              <div className="guest-workspace">
                <section className="card login-card glossy-card guest-login-card">
                  <div className="card-title-row">
                    <h2>Account Sign In</h2>
                  </div>
                  <p className="muted">
                    Sign in as Coop Staff to manage advisories and feeders, or as Resident to file and track outage reports.
                  </p>
                  <form onSubmit={handleLogin} className="login-form">
                    <input
                      type="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="Email"
                      required
                    />
                    <input
                      type="password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Password"
                      required
                    />
                    <button type="submit" className="btn btn-lime" disabled={loginBusy}>
                      {loginBusy ? 'Signing in...' : 'Sign in'}
                    </button>
                  </form>
                  <div className="test-credentials">
                    <span className="muted-inline">Test accounts (pre-seeded):</span>
                    {TEST_ACCOUNTS.map((acc) => (
                      <button
                        key={acc.email}
                        type="button"
                        className="btn btn-navy btn-sm"
                        onClick={() => applyTestCredentials(acc)}
                      >
                        Fill {acc.label}: {acc.email} / {acc.password}
                      </button>
                    ))}
                  </div>
                </section>

                <section id="advisories" className="card glossy-card guest-advisories-card">
                  <div className="card-title-row">
                    <div>
                      <h2>Interruptions &amp; Barangay Area Check</h2>
                      <p className="muted">
                        Choose a barangay to check current or upcoming interruptions and view outage reports grouped in that area.
                      </p>
                    </div>
                    {selectedBarangay && (
                      <button
                        type="button"
                        className="btn btn-navy btn-sm"
                        onClick={() => {
                          setSelectedBarangay('')
                          setOnlyCurrentUpcoming(false)
                        }}
                      >
                        Show all barangays
                      </button>
                    )}
                  </div>

                  <div className="filters-grid">
                    <label>
                      Barangay{' '}
                      <select
                        value={selectedBarangay}
                        onChange={(e) => setSelectedBarangay(e.target.value)}
                      >
                        <option value="">All barangays</option>
                        {barangayOptions.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label>
                      Status{' '}
                      <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                        <option value="">All statuses</option>
                        <option value="scheduled">scheduled</option>
                        <option value="ongoing">ongoing</option>
                        <option value="restored">restored</option>
                        <option value="cancelled">cancelled</option>
                      </select>
                    </label>

                    <label>
                      Search{' '}
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value)
                          setPage(1)
                        }}
                        placeholder="Title, feeder, barangay..."
                      />
                    </label>

                    <label className="checkbox-row">
                      <input
                        type="checkbox"
                        checked={onlyCurrentUpcoming}
                        onChange={(e) => setOnlyCurrentUpcoming(e.target.checked)}
                      />
                      <span>Current &amp; upcoming only</span>
                    </label>
                  </div>

                  {barangayResult && (
                    <div className="grouped-panel glossy-subcard">
                      <h3>
                        Area Summary: {barangayResult.barangay} ({barangayResult.grouped_outage_reports.length} report(s) in barangay)
                      </h3>
                      {barangayResult.grouped_outage_reports.length === 0 ? (
                        <p className="muted">No outage reports filed for {barangayResult.barangay}.</p>
                      ) : (
                        <ul className="grouped-list">
                          {barangayResult.grouped_outage_reports.map((rep) => (
                            <li key={rep.id}>
                              <span className={`badge badge-${rep.status}`}>{rep.status}</span>{' '}
                              <strong>{rep.barangay}:</strong> {rep.details ?? rep.description}
                              {rep.interruption_id
                                ? ` (Linked to interruption #${rep.interruption_id})`
                                : ' (Grouped in barangay)'}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  <div className="guest-scroll-list">
                    {loading ? (
                      <p className="muted">Loading interruptions...</p>
                    ) : (
                      <div className="cards-list">
                        {pagedInterruptions.rows.map((item) => (
                          <article key={item.id} className="notice-item glossy-subcard">
                            <div className="notice-top">
                              <div>
                                <h3>{item.title}</h3>
                                <div className="meta">
                                  <span><strong>Feeder:</strong> {item.feeder_name} </span>
                                  <span><strong>Barangays:</strong> {item.barangays_served} </span>
                                  <span><strong>Schedule:</strong> {item.scheduled_date}</span>
                                </div>
                              </div>
                              <span className={`badge badge-${item.status}`}>{item.status}</span>
                            </div>
                            {item.description && <p className="desc">{item.description}</p>}
                          </article>
                        ))}
                        {pagedInterruptions.rows.length === 0 && (
                          <p className="muted">No interruptions match your current filter.</p>
                        )}
                      </div>
                    )}
                  </div>
                </section>
              </div>
            </div>
          ) : (
            <div className="main-grid">
              <section id="advisories" className="card glossy-card">
                <div className="card-title-row">
                  <div>
                    <h2>Interruptions &amp; Barangay Area Check</h2>
                    <p className="muted">
                      Choose a barangay to check current or upcoming interruptions and view outage reports grouped in that area.
                    </p>
                  </div>
                  {selectedBarangay && (
                    <button
                      type="button"
                      className="btn btn-navy btn-sm"
                      onClick={() => {
                        setSelectedBarangay('')
                        setOnlyCurrentUpcoming(false)
                      }}
                    >
                      Show all barangays
                    </button>
                  )}
                </div>

                <div className="filters-grid">
                  <label>
                    Barangay{' '}
                    <select
                      value={selectedBarangay}
                      onChange={(e) => setSelectedBarangay(e.target.value)}
                    >
                      <option value="">All barangays</option>
                      {barangayOptions.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Status{' '}
                    <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                      <option value="">All statuses</option>
                      <option value="scheduled">scheduled</option>
                      <option value="ongoing">ongoing</option>
                      <option value="restored">restored</option>
                      <option value="cancelled">cancelled</option>
                    </select>
                  </label>

                  <label>
                    Search{' '}
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value)
                        setPage(1)
                      }}
                      placeholder="Title, feeder, barangay..."
                    />
                  </label>

                  <label className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={onlyCurrentUpcoming}
                      onChange={(e) => setOnlyCurrentUpcoming(e.target.checked)}
                    />
                    <span>Current &amp; upcoming only</span>
                  </label>
                </div>

                {barangayResult && (
                  <div className="grouped-panel glossy-subcard">
                    <h3>
                      Area Summary: {barangayResult.barangay} ({barangayResult.grouped_outage_reports.length} report(s) in barangay)
                    </h3>
                    {barangayResult.grouped_outage_reports.length === 0 ? (
                      <p className="muted">No outage reports filed for {barangayResult.barangay}.</p>
                    ) : (
                      <ul className="grouped-list">
                        {barangayResult.grouped_outage_reports.map((rep) => (
                          <li key={rep.id}>
                            <span className={`badge badge-${rep.status}`}>{rep.status}</span>{' '}
                            <strong>{rep.barangay}:</strong> {rep.details ?? rep.description}
                            {rep.interruption_id
                              ? ` (Linked to interruption #${rep.interruption_id})`
                              : ' (Grouped in barangay)'}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {loading ? (
                  <p className="muted">Loading interruptions...</p>
                ) : (
                  <>
                    <div className="cards-list">
                      {pagedInterruptions.rows.map((item) => (
                        <article key={item.id} className="notice-item glossy-subcard">
                          <div className="notice-top">
                            <div>
                              <h3>{item.title}</h3>
                              <div className="meta">
                                <span><strong>Feeder:</strong> {item.feeder_name} </span>
                                <span><strong>Barangays:</strong> {item.barangays_served} </span>
                                <span><strong>Schedule:</strong> {item.scheduled_date}</span>
                              </div>
                            </div>
                            <span className={`badge badge-${item.status}`}>{item.status}</span>
                          </div>

                          {item.description && <p className="desc">{item.description}</p>}

                          {Array.isArray(item.grouped_reports) && item.grouped_reports.length > 0 && (
                            <div className="sub-group">
                              <strong>Grouped Outage Reports ({item.grouped_reports.length}):</strong>
                              <ul>
                                {item.grouped_reports.map((gr) => (
                                  <li key={gr.id}>
                                    <span className={`badge badge-${gr.status}`}>{gr.status}</span>{' '}
                                    {gr.details ?? gr.description}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {isStaff && (
                            <div className="actions">
                              <select
                                aria-label={`Status for ${item.title}`}
                                value={item.status}
                                onChange={(e) => quickStatusUpdate(item, e.target.value)}
                              >
                                <option value="scheduled">scheduled</option>
                                <option value="ongoing">ongoing</option>
                                <option value="restored">restored</option>
                                <option value="cancelled">cancelled</option>
                              </select>
                              <button
                                type="button"
                                className="btn btn-navy btn-sm"
                                onClick={() =>
                                  setInterruptionForm({
                                    id: item.id,
                                    feeder_id: String(item.feeder_id),
                                    title: item.title,
                                    description: item.description || '',
                                    scheduled_date: String(item.scheduled_date || '')
                                      .replace(' ', 'T')
                                      .slice(0, 16),
                                    status: item.status,
                                  })
                                }
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="btn btn-navy btn-sm"
                                onClick={() => deleteInterruption(item.id)}
                              >
                                Delete
                              </button>
                            </div>
                          )}
                        </article>
                      ))}
                      {pagedInterruptions.rows.length === 0 && (
                        <p className="muted">No interruptions match your current filter.</p>
                      )}
                    </div>

                    {filteredInterruptions.length > PAGE_SIZE && (
                      <div className="pagination">
                        <button
                          type="button"
                          className="btn btn-navy btn-sm"
                          disabled={pagedInterruptions.safePage <= 1}
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                        >
                          Previous
                        </button>
                        <span>
                          Page {pagedInterruptions.safePage} of {pagedInterruptions.totalPages} (
                          {filteredInterruptions.length} total)
                        </span>
                        <button
                          type="button"
                          className="btn btn-navy btn-sm"
                          disabled={pagedInterruptions.safePage >= pagedInterruptions.totalPages}
                          onClick={() =>
                            setPage((p) => Math.min(pagedInterruptions.totalPages, p + 1))
                          }
                        >
                          Next
                        </button>
                      </div>
                    )}
                  </>
                )}
              </section>

              <div className="side-column">
                {isLoggedIn && (
                  <section id="reports" className="card glossy-card">
                    <div className="card-title-row">
                      <div>
                        <h2>{isStaff ? 'All Outage Reports (Staff)' : 'My Outage Reports (Resident)'}</h2>
                        <p className="muted">
                          {isStaff
                            ? 'Review resident outage reports and update resolution status.'
                            : 'File a report for your barangay and track only your own submitted reports.'}
                        </p>
                      </div>
                    </div>

                    <form onSubmit={submitReport} className="form-grid">
                      <label>
                        Barangay{' '}
                        <input
                          type="text"
                          value={reportForm.barangay}
                          onChange={(e) => setReportForm({ ...reportForm, barangay: e.target.value })}
                          placeholder="e.g., Patag"
                          required
                        />
                      </label>

                      <label>
                        Link to Interruption (optional){' '}
                        <select
                          value={reportForm.interruption_id}
                          onChange={(e) =>
                            setReportForm({ ...reportForm, interruption_id: e.target.value })
                          }
                        >
                          <option value="">Auto-group with ongoing barangay interruption</option>
                          {interruptions.map((intItem) => (
                            <option key={intItem.id} value={intItem.id}>
                              #{intItem.id} - {intItem.title} ({intItem.status})
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="span-2">
                        Outage Details{' '}
                        <input
                          type="text"
                          value={reportForm.details}
                          onChange={(e) => setReportForm({ ...reportForm, details: e.target.value })}
                          placeholder="Describe flickering lights, downed line, or power loss..."
                          required
                        />
                      </label>

                      <div className="span-2 actions">
                        <button type="submit" className="btn btn-lime">
                          Submit Outage Report
                        </button>
                      </div>
                    </form>

                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>ID</th>
                            <th>Barangay</th>
                            <th>Details</th>
                            {isStaff && <th>Reporter</th>}
                            <th>Status</th>
                            {isStaff && <th>Actions</th>}
                          </tr>
                        </thead>
                        <tbody>
                          {reports.map((rep) => (
                            <tr key={rep.id}>
                              <td>#{rep.id}</td>
                              <td>{rep.barangay}</td>
                              <td>{rep.details ?? rep.description}</td>
                              {isStaff && (
                                <td>{rep.reporter_name || `User #${rep.resident_id ?? rep.user_id}`}</td>
                              )}
                              <td>
                                <span className={`badge badge-${rep.status}`}>{rep.status}</span>
                              </td>
                              {isStaff && (
                                <td className="actions">
                                  <select
                                    aria-label={`Report ${rep.id} status`}
                                    value={rep.status}
                                    onChange={(e) => updateReportStatus(rep, e.target.value)}
                                  >
                                    <option value="open">open</option>
                                    <option value="linked_to_interruption">linked_to_interruption</option>
                                    <option value="resolved">resolved</option>
                                  </select>
                                  <button
                                    type="button"
                                    className="btn btn-navy btn-sm"
                                    onClick={() => deleteReport(rep.id)}
                                  >
                                    Delete
                                  </button>
                                </td>
                              )}
                            </tr>
                          ))}
                          {reports.length === 0 && (
                            <tr>
                              <td colSpan={isStaff ? 6 : 4} className="muted">
                                No outage reports to display.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}

                {isStaff && (
                  <div id="management">
                    <section className="card glossy-card">
                      <div className="card-title-row">
                        <h2>{interruptionForm.id ? 'Edit Interruption' : 'Post Interruption Notice'}</h2>
                      </div>
                      <form onSubmit={saveInterruption} className="form-grid">
                        <label>
                          Feeder{' '}
                          <select
                            value={interruptionForm.feeder_id}
                            onChange={(e) =>
                              setInterruptionForm({ ...interruptionForm, feeder_id: e.target.value })
                            }
                            required
                          >
                            <option value="">Select feeder...</option>
                            {feeders.map((f) => (
                              <option key={f.id} value={f.id}>
                                {f.name} ({f.barangays_served})
                              </option>
                            ))}
                          </select>
                        </label>

                        <label>
                          Status{' '}
                          <select
                            value={interruptionForm.status}
                            onChange={(e) =>
                              setInterruptionForm({ ...interruptionForm, status: e.target.value })
                            }
                          >
                            <option value="scheduled">scheduled</option>
                            <option value="ongoing">ongoing</option>
                            <option value="restored">restored</option>
                            <option value="cancelled">cancelled</option>
                          </select>
                        </label>

                        <label className="span-2">
                          Title{' '}
                          <input
                            type="text"
                            value={interruptionForm.title}
                            onChange={(e) =>
                              setInterruptionForm({ ...interruptionForm, title: e.target.value })
                            }
                            placeholder="e.g., Feeder 1 Line Maintenance"
                            required
                          />
                        </label>

                        <label>
                          Scheduled Date / Time{' '}
                          <input
                            type="datetime-local"
                            value={interruptionForm.scheduled_date}
                            onChange={(e) =>
                              setInterruptionForm({ ...interruptionForm, scheduled_date: e.target.value })
                            }
                            required
                          />
                        </label>

                        <label>
                          Description{' '}
                          <input
                            type="text"
                            value={interruptionForm.description}
                            onChange={(e) =>
                              setInterruptionForm({ ...interruptionForm, description: e.target.value })
                            }
                            placeholder="Optional work summary"
                          />
                        </label>

                        <div className="span-2 actions">
                          <button type="submit" className="btn btn-lime">
                            {interruptionForm.id ? 'Save Changes' : 'Publish Notice'}
                          </button>
                          {interruptionForm.id && (
                            <button
                              type="button"
                              className="btn btn-navy"
                              onClick={() => setInterruptionForm(emptyInterruption)}
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </form>
                    </section>

                    <section className="card glossy-card">
                      <div className="card-title-row">
                        <h2>{feederForm.id ? 'Edit Feeder' : 'Manage Feeders'}</h2>
                      </div>
                      <form onSubmit={saveFeeder} className="form-grid">
                        <label>
                          Feeder Name{' '}
                          <input
                            type="text"
                            value={feederForm.name}
                            onChange={(e) => setFeederForm({ ...feederForm, name: e.target.value })}
                            placeholder="e.g., Feeder 2"
                            required
                          />
                        </label>

                        <label>
                          Barangays Served (comma-separated){' '}
                          <input
                            type="text"
                            value={feederForm.barangays_served}
                            onChange={(e) =>
                              setFeederForm({ ...feederForm, barangays_served: e.target.value })
                            }
                            placeholder="e.g., Patag, Igpit, Poblacion"
                            required
                          />
                        </label>

                        <div className="span-2 actions">
                          <button type="submit" className="btn btn-lime">
                            {feederForm.id ? 'Update Feeder' : 'Add Feeder'}
                          </button>
                          {feederForm.id && (
                            <button
                              type="button"
                              className="btn btn-navy"
                              onClick={() => setFeederForm(emptyFeeder)}
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </form>

                      <ul className="feeder-list">
                        {feeders.map((f) => (
                          <li key={f.id}>
                            <div>
                              <strong>{f.name}</strong>
                              <div className="muted">{f.barangays_served}</div>
                            </div>
                            <div className="actions">
                              <button
                                type="button"
                                className="btn btn-navy btn-sm"
                                onClick={() =>
                                  setFeederForm({
                                    id: f.id,
                                    name: f.name,
                                    barangays_served: f.barangays_served,
                                  })
                                }
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="btn btn-navy btn-sm"
                                onClick={() => deleteFeeder(f.id)}
                              >
                                Delete
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </section>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}