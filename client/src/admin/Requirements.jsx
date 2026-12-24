import { useEffect, useState } from 'react';
import { Plus } from '@phosphor-icons/react';
import { API_URL } from '../lib/api';
import {
  addToShortlist,
  createRequirement,
  listRequirementMatches,
  listRequirements,
  listShortlist,
  removeFromShortlist,
  setRequirementStatus,
  updateRequirement,
} from './api';
import { signedResumeHref } from './recruitmentLinks.js';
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

  const [selectedReq, setSelectedReq] = useState(null);
  const [activeTab, setActiveTab] = useState('matches');
  const [matches, setMatches] = useState([]);
  const [shortlist, setShortlist] = useState([]);
  const [candidatesLoading, setCandidatesLoading] = useState(false);
  const [noteByCandidate, setNoteByCandidate] = useState({});
  const [busyCandidateId, setBusyCandidateId] = useState('');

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

  async function loadCandidates(reqItem) {
    if (!reqItem) return;
    setCandidatesLoading(true);
    setError('');
    try {
      const [mRes, sRes] = await Promise.all([
        listRequirementMatches(reqItem.id),
        listShortlist(reqItem.id),
      ]);
      setMatches(mRes.matches || []);
      setShortlist(sRes.shortlist || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setCandidatesLoading(false);
    }
  }

  function openCandidates(reqItem, tab = 'matches') {
    setSelectedReq(reqItem);
    setActiveTab(tab);
    loadCandidates(reqItem);
  }

  async function handleShortlist(candidateId) {
    if (!selectedReq || busyCandidateId) return;
    setBusyCandidateId(candidateId);
    setError('');
    try {
      const note = noteByCandidate[candidateId] || '';
      await addToShortlist(selectedReq.id, candidateId, note);
      setNoteByCandidate((prev) => ({ ...prev, [candidateId]: '' }));
      await loadCandidates(selectedReq);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyCandidateId('');
    }
  }

  async function handleRemoveShortlist(candidateId) {
    if (!selectedReq || busyCandidateId) return;
    setBusyCandidateId(candidateId);
    setError('');
    try {
      await removeFromShortlist(selectedReq.id, candidateId);
      await loadCandidates(selectedReq);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyCandidateId('');
    }
  }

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
                      <div className="a-row-actions">
                        <button type="button" className="a-btn a-btn-outline a-btn-sm" onClick={() => openCandidates(item, 'matches')}>
                          Candidates
                        </button>
                        <button type="button" className="a-btn a-btn-outline a-btn-sm" onClick={() => openEdit(item)}>
                          Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedReq && (
        <div className="a-card a-requirements-card" aria-busy={candidatesLoading}>
          <div className="a-card-head">
            <div>
              <h2 className="a-h2">Candidates for {selectedReq.title}</h2>
              <small className="a-sub">
                {[
                  (selectedReq.skills || []).join(', '),
                  selectedReq.experience,
                  selectedReq.location,
                ].filter(Boolean).join(' · ') || 'All profiles'}
              </small>
            </div>
            <button type="button" className="a-btn a-btn-outline a-btn-sm" onClick={() => setSelectedReq(null)}>
              Close
            </button>
          </div>

          <div className="a-tabs" role="tablist" aria-label="Candidate views">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'matches'}
              className="a-chip"
              aria-pressed={activeTab === 'matches'}
              onClick={() => setActiveTab('matches')}
            >
              Matches ({matches.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'shortlisted'}
              className="a-chip"
              aria-pressed={activeTab === 'shortlisted'}
              onClick={() => setActiveTab('shortlisted')}
            >
              Shortlisted ({shortlist.length})
            </button>
          </div>

          {candidatesLoading && <p className="a-empty-line" role="status">Loading candidates…</p>}

          {!candidatesLoading && activeTab === 'matches' && (
            !matches.length
              ? <p className="a-empty-line">No matching job seeker profiles found.</p>
              : (
                <div className="a-table-wrap" role="region" aria-label="Matched candidates table" tabIndex={0}>
                  <table className="a-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Phone</th>
                        <th>Skills</th>
                        <th>Experience</th>
                        <th>Score</th>
                        <th>Resume</th>
                        <th>Shortlist</th>
                      </tr>
                    </thead>
                    <tbody>
                      {matches.map((m) => {
                        const resumeHref = signedResumeHref(m.resumeUrl, API_URL);
                        return (
                          <tr key={m.id}>
                            <td>
                              <strong>{m.name}</strong>
                              {m.location ? <small className="a-sub">{m.location}</small> : null}
                            </td>
                            <td>{m.phone}</td>
                            <td>{(m.skills || []).join(', ') || '–'}</td>
                            <td>{m.experienceLevel || '–'}</td>
                            <td><Badge>{m.score}</Badge></td>
                            <td>
                              {resumeHref ? (
                                <a className="a-link" href={resumeHref} target="_blank" rel="noopener noreferrer">View resume</a>
                              ) : '–'}
                            </td>
                            <td>
                              {m.shortlisted ? (
                                <Badge tone="live">Shortlisted</Badge>
                              ) : (
                                <div className="a-shortlist-act">
                                  <input
                                    className="a-input a-note-input"
                                    type="text"
                                    aria-label={`Note for ${m.name}`}
                                    placeholder="Shortlist note..."
                                    value={noteByCandidate[m.id] || ''}
                                    onChange={(e) => setNoteByCandidate((prev) => ({ ...prev, [m.id]: e.target.value }))}
                                  />
                                  <button
                                    type="button"
                                    className="a-btn a-btn-primary a-btn-sm"
                                    disabled={busyCandidateId === m.id}
                                    onClick={() => handleShortlist(m.id)}
                                  >
                                    {busyCandidateId === m.id ? 'Adding…' : 'Shortlist'}
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )
          )}

          {!candidatesLoading && activeTab === 'shortlisted' && (
            !shortlist.length
              ? <p className="a-empty-line">No candidates shortlisted yet.</p>
              : (
                <div className="a-table-wrap" role="region" aria-label="Shortlisted candidates table" tabIndex={0}>
                  <table className="a-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Phone</th>
                        <th>Skills</th>
                        <th>Note</th>
                        <th>Added by</th>
                        <th>Resume</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shortlist.map((entry) => {
                        const cand = entry.candidate;
                        const resumeHref = signedResumeHref(cand?.resumeUrl, API_URL);
                        return (
                          <tr key={entry.id}>
                            <td>
                              <strong>{cand?.name || entry.candidateId}</strong>
                              {cand?.location ? <small className="a-sub">{cand.location}</small> : null}
                            </td>
                            <td>{cand?.phone || '–'}</td>
                            <td>{(cand?.skills || []).join(', ') || '–'}</td>
                            <td>{entry.note || '–'}</td>
                            <td><Badge>{entry.addedBy}</Badge></td>
                            <td>
                              {resumeHref ? (
                                <a className="a-link" href={resumeHref} target="_blank" rel="noopener noreferrer">View resume</a>
                              ) : '–'}
                            </td>
                            <td>
                              <button
                                type="button"
                                className="a-btn a-btn-outline a-btn-sm"
                                disabled={busyCandidateId === entry.candidateId}
                                onClick={() => handleRemoveShortlist(entry.candidateId)}
                              >
                                {busyCandidateId === entry.candidateId ? 'Removing…' : 'Remove'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )
          )}
        </div>
      )}
    </>
  );
}
