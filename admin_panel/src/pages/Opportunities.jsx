/**
 * Opportunities Page
 *
 * Full list of opportunities with status filters (all/pending/verified/rejected).
 * Admin can verify or reject individual opportunities.
 */

import { useState, useEffect } from 'react';
import OpportunityCard from '../components/OpportunityCard';
import { opportunityApi } from '../services/api';
import './Opportunities.css';

const FILTERS = [
  { key: 'all', label: 'All', icon: '📋' },
  { key: 'unverified', label: 'Pending', icon: '⏳' },
  { key: 'verified', label: 'Verified', icon: '✅' },
  { key: 'rejected', label: 'Rejected', icon: '❌' },
];

export default function Opportunities() {
  const [opportunities, setOpportunities] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    loadOpportunities();
  }, [filter]);

  async function loadOpportunities() {
    setLoading(true);
    try {
      const params = {};
      if (filter !== 'all') params.verified = filter;
      const res = await opportunityApi.getAll(params);
      setOpportunities(res.data || []);
    } catch (error) {
      console.error('Failed to load opportunities:', error);
      setOpportunities([]);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(id) {
    try {
      await opportunityApi.verify(id);
      showToast('Opportunity verified successfully!', 'success');
      loadOpportunities();
    } catch (error) {
      showToast(`Failed: ${error.message}`, 'error');
    }
  }

  async function handleReject(id) {
    try {
      await opportunityApi.reject(id);
      showToast('Opportunity rejected', 'info');
      loadOpportunities();
    } catch (error) {
      showToast(`Failed: ${error.message}`, 'error');
    }
  }

  function showToast(message, type) {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }

  return (
    <div className="opportunities-page" id="opportunities-page">
      <div className="page-header">
        <h1>Opportunities</h1>
        <p>Manage and verify scraped government opportunities</p>
      </div>

      {/* Filter Tabs */}
      <div className="filter-tabs" id="filter-tabs">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            className={`filter-tab ${filter === f.key ? 'active' : ''}`}
            onClick={() => setFilter(f.key)}
            id={`filter-${f.key}`}
          >
            {f.icon} {f.label}
            {filter === f.key && <span className="tab-indicator" />}
          </button>
        ))}
      </div>

      {/* Content */}
      {loading ? (
        <div className="spinner" />
      ) : opportunities.length === 0 ? (
        <div className="empty-state glass-card">
          <span className="emoji">📭</span>
          <p>No opportunities found for this filter.</p>
        </div>
      ) : (
        <div className="opp-list">
          {opportunities.map((opp) => (
            <OpportunityCard
              key={opp.id}
              opportunity={opp}
              onVerify={handleVerify}
              onReject={handleReject}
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
