/**
 * OpportunityCard Component
 *
 * Displays a single opportunity with verification status,
 * category badge, and action buttons for admin verification.
 */

import './OpportunityCard.css';

export default function OpportunityCard({ opportunity, onVerify, onReject }) {
  const {
    id,
    title,
    officialUrl,
    postedDate,
    category,
    state,
    verified,
    createdAt,
  } = opportunity;

  const statusConfig = {
    verified: { label: 'Verified', class: 'badge-verified', icon: '✅' },
    unverified: { label: 'Pending', class: 'badge-unverified', icon: '⏳' },
    rejected: { label: 'Rejected', class: 'badge-rejected', icon: '❌' },
  };

  const status = statusConfig[verified] || statusConfig.unverified;

  return (
    <div className="opportunity-card glass-card animate-in" id={`opportunity-${id}`}>
      <div className="opp-header">
        <div className="opp-badges">
          <span className={`badge ${status.class}`}>
            {status.icon} {status.label}
          </span>
          <span className="badge badge-category">{category}</span>
          {state && <span className="badge badge-ghost">{state}</span>}
        </div>
        {postedDate && (
          <span className="opp-date">📅 {postedDate}</span>
        )}
      </div>

      <h3 className="opp-title">{title}</h3>

      {officialUrl && (
        <a
          href={officialUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="opp-link"
        >
          🔗 View Official Posting →
        </a>
      )}

      {verified === 'unverified' && (
        <div className="opp-actions">
          <button
            className="btn btn-success btn-sm"
            onClick={() => onVerify(id)}
            id={`verify-${id}`}
          >
            ✅ Verify
          </button>
          <button
            className="btn btn-danger btn-sm"
            onClick={() => onReject(id)}
            id={`reject-${id}`}
          >
            ❌ Reject
          </button>
        </div>
      )}

      <div className="opp-footer">
        <span className="opp-meta">
          Added {createdAt ? new Date(createdAt).toLocaleDateString() : 'recently'}
        </span>
      </div>
    </div>
  );
}
