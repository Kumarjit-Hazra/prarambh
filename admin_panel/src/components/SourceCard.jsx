/**
 * SourceCard Component
 *
 * Displays a scraper source with status, last check time,
 * and action buttons for editing and triggering scrapes.
 */

import './SourceCard.css';

export default function SourceCard({ source, onScrape, onDelete, onToggle, scraping = false }) {
  const {
    id,
    name,
    url,
    scraperType,
    category,
    status,
    lastChecked,
    errorCount,
  } = source;

  const formatDate = (date) => {
    if (!date) return 'Never';
    // Handle Firestore Timestamp objects {_seconds, _nanoseconds}
    if (date._seconds) {
      return new Date(date._seconds * 1000).toLocaleString();
    }
    // Handle ISO strings or other date formats
    const d = new Date(date);
    return d.toString() !== 'Invalid Date' ? d.toLocaleString() : 'Invalid Date';
  };

  return (
    <div className="source-card glass-card animate-in" id={`source-${id}`}>
      <div className="src-header">
        <div className="src-info">
          <h3 className="src-name">{name}</h3>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="src-url"
          >
            {url?.substring(0, 50)}{url?.length > 50 ? '...' : ''}
          </a>
        </div>
        <span className={`badge ${status === 'active' ? 'badge-active' : 'badge-error'}`}>
          {status === 'active' ? '🟢' : '🔴'} {status}
        </span>
      </div>

      <div className="src-meta">
        <span className="badge badge-category">{scraperType}</span>
        <span className="badge badge-category">{category}</span>
        {errorCount > 0 && (
          <span className="badge badge-error">⚠️ {errorCount} errors</span>
        )}
      </div>

      <div className="src-details">
        <span className="src-detail">
          🕐 Last checked: {formatDate(lastChecked)}
        </span>
      </div>

      <div className="src-actions">
        <button
          className="btn btn-primary btn-sm"
          onClick={() => onScrape(id)}
          id={`scrape-${id}`}
          disabled={scraping}
        >
          {scraping ? '⏳ Scraping...' : '⚡ Scrape Now'}
        </button>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => onToggle(id, status)}
          id={`toggle-${id}`}
        >
          {status === 'active' ? '⏸ Pause' : '▶ Activate'}
        </button>
        <button
          className="btn btn-danger btn-sm"
          onClick={() => onDelete(id)}
          id={`delete-source-${id}`}
        >
          🗑
        </button>
      </div>
    </div>
  );
}
