/**
 * Sources Page
 *
 * Manage scraper sources – add, edit, delete, and trigger scrapes.
 * Shows source cards with status and action buttons.
 */

import { useState, useEffect } from 'react';
import SourceCard from '../components/SourceCard';
import { sourceApi, scraperApi } from '../services/api';
import './Sources.css';

export default function Sources() {
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scrapingSources, setScrapingSources] = useState({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [toast, setToast] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    url: '',
    scraperType: 'generic',
    category: 'General',
    state: 'All India',
  });

  useEffect(() => {
    loadSources();
  }, []);

  async function loadSources() {
    setLoading(true);
    try {
      const res = await sourceApi.getAll();
      setSources(res.data || []);
    } catch (error) {
      console.error('Failed to load sources:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleAddSource(e) {
    e.preventDefault();
    try {
      await sourceApi.create(formData);
      showToast('Source added successfully!', 'success');
      setFormData({ name: '', url: '', scraperType: 'generic', category: 'General', state: 'All India' });
      setShowAddForm(false);
      loadSources();
    } catch (error) {
      showToast(`Failed: ${error.message}`, 'error');
    }
  }

  async function handleScrape(sourceId) {
    if (scrapingSources[sourceId]) return;

    setScrapingSources((prev) => ({ ...prev, [sourceId]: true }));

    try {
      await scraperApi.runOne(sourceId);
      showToast('Scrape completed!', 'success');
      loadSources();
    } catch (error) {
      showToast(`Scrape failed: ${error.message}`, 'error');
    } finally {
      setScrapingSources((prev) => ({ ...prev, [sourceId]: false }));
    }
  }

  async function handleDelete(sourceId) {
    if (!confirm('Delete this source?')) return;
    try {
      await sourceApi.delete(sourceId);
      showToast('Source deleted', 'info');
      loadSources();
    } catch (error) {
      showToast(`Delete failed: ${error.message}`, 'error');
    }
  }

  async function handleToggle(sourceId, currentStatus) {
    try {
      const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
      await sourceApi.update(sourceId, { status: newStatus });
      showToast(`Source ${newStatus === 'active' ? 'activated' : 'paused'}`, 'success');
      loadSources();
    } catch (error) {
      showToast(`Update failed: ${error.message}`, 'error');
    }
  }

  function showToast(message, type) {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }

  return (
    <div className="sources-page" id="sources-page">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1>Sources</h1>
            <p>Manage government websites to monitor for opportunities</p>
          </div>
          <button
            className="btn btn-primary"
            onClick={() => setShowAddForm(!showAddForm)}
            id="btn-add-source"
          >
            {showAddForm ? '✕ Cancel' : '+ Add Source'}
          </button>
        </div>
      </div>

      {/* Add Source Form */}
      {showAddForm && (
        <form className="add-source-form glass-card animate-in" onSubmit={handleAddSource} id="add-source-form">
          <h3 className="form-title">Add New Source</h3>
          <div className="form-grid">
            <div className="form-group">
              <label>Name</label>
              <input
                className="input"
                placeholder="e.g., UPSC Notifications"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>URL</label>
              <input
                className="input"
                placeholder="https://..."
                type="url"
                value={formData.url}
                onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Scraper Type</label>
              <select
                className="input"
                value={formData.scraperType}
                onChange={(e) => setFormData({ ...formData, scraperType: e.target.value })}
              >
                <option value="generic">Generic</option>
                <option value="upsc">UPSC</option>
                <option value="ssc">SSC</option>
              </select>
            </div>
            <div className="form-group">
              <label>Category</label>
              <select
                className="input"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              >
                <option value="General">General</option>
                <option value="UPSC">UPSC</option>
                <option value="SSC">SSC</option>
                <option value="Banking">Banking</option>
                <option value="State">State</option>
              </select>
            </div>
          </div>
          <button type="submit" className="btn btn-success" id="btn-submit-source">
            ✅ Add Source
          </button>
        </form>
      )}

      {/* Source List */}
      {loading ? (
        <div className="spinner" />
      ) : sources.length === 0 ? (
        <div className="empty-state glass-card">
          <span className="emoji">🔗</span>
          <p>No sources configured. Add one to start monitoring!</p>
        </div>
      ) : (
        <div className="source-grid">
          {sources.map((source) => (
            <SourceCard
              key={source.id}
              source={source}
              onScrape={handleScrape}
              onDelete={handleDelete}
              onToggle={handleToggle}
              scraping={Boolean(scrapingSources[source.id])}
            />
          ))}
        </div>
      )}

      {toast && (
        <div className={`toast toast-${toast.type}`}>{toast.message}</div>
      )}
    </div>
  );
}
