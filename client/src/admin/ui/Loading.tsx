import './ui.css';

/** Placeholder while loading, or the error if loading failed. */
export function Loading({ error }: { error?: string }) {
  if (error) return <p role="alert" className="admin-error">{error}</p>;
  return (
    <div className="admin-loading" role="status" aria-label="Loading">
      <div className="skeleton admin-loading__line" />
      <div className="skeleton admin-loading__block" />
    </div>
  );
}
