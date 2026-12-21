import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from '@phosphor-icons/react';
import { listPopups } from './api';
import { useAuth } from './auth';
import { hasPermission, PERMISSIONS } from './permissions';
import { Alert, Badge, PageHead } from './ui';
import { triggerText } from './popupText';

export default function Dashboard() {
  const { admin } = useAuth();
  const isAdmin = admin?.role === 'admin';
  const [popups, setPopups] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAdmin) return;
    listPopups().then(setPopups).catch((err) => setError(err.message));
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <>
        <PageHead title="Dashboard" text="Quick access to your assigned CoreTalents tools." />
        <div className="a-card">
          <div className="a-card-head">
            <h2 className="a-h2">Assigned sections</h2>
          </div>
          {hasPermission(admin, PERMISSIONS.CT_RECRUITMENT_VIEW) && (
            <Link className="a-row" to="/admin/recruitment">
              <span className="a-row-main"><strong>Recruitment</strong><small>View recruitment records</small></span>
            </Link>
          )}
          {hasPermission(admin, PERMISSIONS.CT_REQUIREMENT_MANAGE) && (
            <Link className="a-row" to="/admin/requirements">
              <span className="a-row-main"><strong>Requirements</strong><small>Manage employer requirements</small></span>
            </Link>
          )}
        </div>
      </>
    );
  }

  const list = popups || [];
  const live = list.filter((p) => p.active);
  const stats = [
    { label: 'Popups', value: list.length, note: 'created in total' },
    { label: 'Live now', value: live.length, note: 'switched on and showing on the site' },
    { label: 'Image popups', value: list.filter((p) => p.type === 'image').length, note: 'click-through images' },
    { label: 'Content popups', value: list.filter((p) => p.type === 'content').length, note: 'heading, text and a button' },
  ];

  return (
    <>
      <PageHead title="Dashboard" text="What is showing on the site right now.">
        <Link className="a-btn a-btn-primary" to="/admin/popups/new"><Plus size={16} weight="bold" />New popup</Link>
      </PageHead>
      <Alert>{error}</Alert>

      <div className="a-stats">
        {stats.map((s) => (
          <div className="a-card a-stat" key={s.label}>
            <p className="a-stat-label">{s.label}</p>
            <p className="a-stat-value">{popups ? s.value : '–'}</p>
            <p className="a-hint">{s.note}</p>
          </div>
        ))}
      </div>

      <div className="a-card">
        <div className="a-card-head">
          <h2 className="a-h2">Live popups</h2>
          <Link className="a-link" to="/admin/popups">Manage all</Link>
        </div>
        {popups && !live.length && (
          <p className="a-empty-line">No popup is switched on. Visitors will not see one until you turn a popup on.</p>
        )}
        {live.map((p) => (
          <Link className="a-row" to={`/admin/popups/${p.id}`} key={p.id}>
            <span className="a-row-main"><strong>{p.name}</strong><small>{triggerText(p)}</small></span>
            <Badge>{p.type === 'image' ? 'Image' : 'Content'}</Badge>
            <Badge tone="live">Live</Badge>
          </Link>
        ))}
      </div>
    </>
  );
}
