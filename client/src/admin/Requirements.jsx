import { useEffect, useState } from 'react';
import { listRequirements } from './api';
import { Alert, PageHead } from './ui';

export default function Requirements() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    listRequirements().then(setData).catch((err) => setError(err.message));
  }, []);

  return (
    <>
      <PageHead title="Requirements" text="Employer hiring mandates and requirements." />
      <Alert>{error}</Alert>
      <div className="a-card">
        <div className="a-card-head">
          <h2 className="a-h2">Employer requirements</h2>
        </div>
        <p className="a-empty-line">
          {data ? 'Connected. No employer requirements to display yet.' : 'Loading…'}
        </p>
      </div>
    </>
  );
}
