import { useEffect, useState } from 'react';
import { listRecruitment } from './api';
import { Alert, PageHead } from './ui';

export default function Recruitment() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    listRecruitment().then(setData).catch((err) => setError(err.message));
  }, []);

  return (
    <>
      <PageHead title="Recruitment" text="Candidate and recruitment pipeline overview." />
      <Alert>{error}</Alert>
      <div className="a-card">
        <div className="a-card-head">
          <h2 className="a-h2">Recruitment records</h2>
        </div>
        <p className="a-empty-line">
          {data ? 'Connected. No recruitment records to display yet.' : 'Loading…'}
        </p>
      </div>
    </>
  );
}
