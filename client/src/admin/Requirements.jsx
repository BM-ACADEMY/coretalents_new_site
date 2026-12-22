import { useEffect, useState } from 'react';
import { Plus } from '@phosphor-icons/react';
import { createRequirement, listRequirements, setRequirementStatus, updateRequirement } from './api';
import { Alert, Badge, PageHead } from './ui';

const STATUSES = ['Open', 'In Progress', 'Closed'];
const EMPTY_FORM = {
  title: '',
  openings: 1,
  skills: '',
  experience: '',
  location: '',
  notes: '',
  status: 'Open',
};

export default function Requirements() {
  const [items, setItems] = useState(null);
  const [filterStatus, setFilterStatus] = useState('');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function load(params = { status: filterStatus, search }) {
    setLoading(true);
    try {
      const res = await listRequirements(params);
      setItems(res.requirements || []);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load({ status: filterStatus, search });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterStatus, search]);

  function openNew() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
    setError('');
  }

  function openEdit(item) {
    setEditingId(item.id);
    setForm({
      title: item.title,
      openings: item.openings,
      skills: (item.skills || []).join(', '),
      experience: item.experience || '',
      location: item.location || '',
      notes: item.notes || '',
      status: item.status,
    });
    setShowForm(true);
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editingId) {
        await updateRequirement(editingId, form);
      } else {
        await createRequirement(form);
      }
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(id, nextStatus) {
    setError('');
    try {
      const res = await setRequirementStatus(id, nextStatus);
      setItems((prev) => (prev || []).map((item) => (item.id === id ? res.requirement : item)));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <PageHead title="Requirements" text="Employer hiring mandates and requirements.">
        <button type="button" className="a-btn a-btn-primary" onClick={openNew}>
          <Plus size={16} weight="bold" />New requirement
        </button>
      </PageHead>
      <Alert>{error}</Alert>

      {showForm && (
        <form className="a-card a-card-pad a-requirements-card" onSubmit={handleSubmit}>
          <div className="a-card-head a-card-head-flush">
            <h2 className="a-h2">{editingId ? 'Edit requirement' : 'New requirement'}</h2>
          </div>
          <div className="a-two">
            <label className="a-field">
              <span className="a-label">Title *</span>
              <input
                className="a-input"
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Inside Sales Executive"
              />
            </label>
            <label className="a-field">
              <span className="a-label">Openings *</span>
              <input
                className="a-input"
                type="number"
                min={1}
                required
                value={form.openings}
                onChange={(e) => setForm({ ...form, openings: Number(e.target.value) || 1 })}
              />
            </label>
            <label className="a-field">
              <span className="a-label">Skills (comma-separated)</span>
              <input
                className="a-input"
                type="text"
                value={form.skills}
                onChange={(e) => setForm({ ...form, skills: e.target.value })}
                placeholder="Tamil, English, CRM"
              />
            </label>
            <label className="a-field">
              <span className="a-label">Experience</span>
              <input
                className="a-input"
                type="text"
                value={form.experience}
                onChange={(e) => setForm({ ...form, experience: e.target.value })}
                placeholder="1-3 years"
              />
            </label>
            <label className="a-field">
              <span className="a-label">Location</span>
              <input
                className="a-input"
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Puducherry"
              />
            </label>
            <label className="a-field">
              <span className="a-label">Status</span>
              <select className="a-input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
          </div>
          <label className="a-field">
            <span className="a-label">Notes</span>
            <textarea
              className="a-input a-textarea"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Shift timings, salary band, language notes..."
            />
          </label>
          <div className="a-form-actions">
            <button type="button" className="a-btn a-btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
            <button type="submit" className="a-btn a-btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editingId ? 'Save changes' : 'Create requirement'}
            </button>
          </div>
        </form>
      )}

      <div className="a-card a-requirements-card">
        <div className="a-filters">
          <label className="a-field">
            <span className="a-label">Search</span>
            <input
              className="a-input"
              type="search"
              placeholder="Title, skill, or location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <label className="a-field">
            <span className="a-label">Status</span>
            <select className="a-input" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
              <option value="">All statuses</option>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <div className="a-recruitment-reset">
            <button
              type="button"
              className="a-btn a-btn-outline"
              onClick={() => { setSearch(''); setFilterStatus(''); }}
            >
              Reset filters
            </button>
          </div>
        </div>
      </div>

      <div className="a-card a-requirements-card" aria-busy={loading}>
        <div className="a-card-head">
          <h2 className="a-h2">Requirement records ({items ? items.length : '–'})</h2>
        </div>
        {loading && !items && <p className="a-empty-line" role="status">Loading requirements…</p>}
        {!loading && items && !items.length && (
          <p className="a-empty-line">
            {filterStatus || search ? 'No requirements match the current filters.' : 'No requirements yet.'}
          </p>
        )}
        {!!items?.length && (
          <div className="a-table-wrap" role="region" aria-label="Requirement records table" tabIndex={0}>
            <table className="a-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Openings</th>
                  <th>Skills</th>
                  <th>Experience</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th>Created by</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.title}</strong>
                      {item.notes ? <small className="a-sub">{item.notes}</small> : null}
                    </td>
                    <td>{item.openings}</td>
                    <td>{(item.skills || []).join(', ') || '–'}</td>
                    <td>{item.experience || '–'}</td>
                    <td>{item.location || '–'}</td>
                    <td>
                      <select
                        className="a-input a-select-sm"
                        aria-label={`Status for ${item.title}`}
                        value={item.status}
                        onChange={(e) => handleStatusChange(item.id, e.target.value)}
                      >
                        {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                    <td><Badge>{item.createdBy}</Badge></td>
                    <td>
                      <button type="button" className="a-btn a-btn-outline a-btn-sm" onClick={() => openEdit(item)}>Edit</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
