import { useEffect, useState } from 'react';
import { API_URL } from '../lib/api';
import { listApplications } from './api';
import { Alert, Badge, PageHead } from './ui';

const STATUSES = ['', 'new', 'screening', 'shortlisted', 'interview', 'offered', 'hired', 'rejected'];

function formatDate(value) {
  if (!value) return '–';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '–' : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function Recruitment() {
  const [filters, setFilters] = useState({
    search: '',
    jobTitle: '',
    status: '',
    location: '',
    from: '',
    to: '',
    sortBy: 'appliedDate',
    sortOrder: 'desc',
    page: 1,
    limit: 20,
  });
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    listApplications(filters)
      .then((res) => { if (active) { setData(res); setError(''); } })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [filters]);

  function updateFilter(key, value) {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  }

  const rows = data?.applications || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };

  return (
    <>
      <PageHead title="Recruitment" text="Read-only candidate applications list. Every view is logged." />
      <Alert>{error}</Alert>

      <div className="a-card">
        <div className="a-filters">
          <label className="a-field">
            <span>Search (name or phone)</span>
            <input
              type="search"
              placeholder="Name or phone..."
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
            />
          </label>
          <label className="a-field">
            <span>Job title</span>
            <input
              type="text"
              placeholder="e.g. Sales Executive"
              value={filters.jobTitle}
              onChange={(e) => updateFilter('jobTitle', e.target.value)}
            />
          </label>
          <label className="a-field">
            <span>Location</span>
            <input
              type="text"
              placeholder="City or area"
              value={filters.location}
              onChange={(e) => updateFilter('location', e.target.value)}
            />
          </label>
          <label className="a-field">
            <span>Status</span>
            <select value={filters.status} onChange={(e) => updateFilter('status', e.target.value)}>
              {STATUSES.map((s) => (
                <option key={s || 'all'} value={s}>{s ? s[0].toUpperCase() + s.slice(1) : 'All statuses'}</option>
              ))}
            </select>
          </label>
          <label className="a-field">
            <span>From date</span>
            <input type="date" value={filters.from} onChange={(e) => updateFilter('from', e.target.value)} />
          </label>
          <label className="a-field">
            <span>To date</span>
            <input type="date" value={filters.to} onChange={(e) => updateFilter('to', e.target.value)} />
          </label>
          <label className="a-field">
            <span>Sort by</span>
            <select value={filters.sortBy} onChange={(e) => updateFilter('sortBy', e.target.value)}>
              <option value="appliedDate">Applied date</option>
              <option value="name">Name</option>
              <option value="jobTitle">Job title</option>
              <option value="status">Status</option>
            </select>
          </label>
          <label className="a-field">
            <span>Order</span>
            <select value={filters.sortOrder} onChange={(e) => updateFilter('sortOrder', e.target.value)}>
              <option value="desc">Newest / Z–A</option>
              <option value="asc">Oldest / A–Z</option>
            </select>
          </label>
        </div>
      </div>

      <div className="a-card">
        <div className="a-card-head">
          <h2 className="a-h2">Applications ({pagination.total})</h2>
        </div>

        {loading && !data && <p className="a-empty-line">Loading applications…</p>}
        {!loading && !rows.length && <p className="a-empty-line">No applications match the current filters.</p>}

        {!!rows.length && (
          <div className="a-table-wrap">
            <table className="a-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Email</th>
                  <th>Job</th>
                  <th>Applied</th>
                  <th>Status</th>
                  <th>Resume</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td><strong>{row.name}</strong>{row.location ? <small className="a-sub">{row.location}</small> : null}</td>
                    <td>{row.phone}</td>
                    <td>{row.email}</td>
                    <td>{row.job}</td>
                    <td>{formatDate(row.appliedDate)}</td>
                    <td><Badge>{row.status}</Badge></td>
                    <td>
                      {row.resumeUrl ? (
                        <a className="a-link" href={`${API_URL}${row.resumeUrl}`} target="_blank" rel="noopener noreferrer">
                          View resume
                        </a>
                      ) : '–'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="a-pager">
            <button
              type="button"
              className="a-btn"
              disabled={pagination.page <= 1}
              onClick={() => setFilters((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
            >
              Previous
            </button>
            <span className="a-hint">Page {pagination.page} of {pagination.totalPages}</span>
            <button
              type="button"
              className="a-btn"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </>
  );
}
