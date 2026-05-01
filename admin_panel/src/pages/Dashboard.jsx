/**
 * Dashboard Page
 *
 * Overview page showing key metrics and recent activity.
 * Fetches stats from the API and displays them in animated cards.
 */

import { useState, useEffect } from 'react';
import StatsBar from '../components/StatsBar';
import OpportunityCard from '../components/OpportunityCard';
import { opportunityApi, sourceApi, userApi, scraperApi } from '../services/api';
import './Dashboard.css';

export default function Dashboard() {
  const [stats, setStats] = useState([]);
  const [recentOpps, setRecentOpps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scraping, setScraping] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  async function loadDashboardData() {
    setLoading(true);
    try {
      // Fetch all data in parallel
      const [oppsRes, sourcesRes, usersRes] = await Promise.all([
        opportunityApi.getAll({ limit: 100 }),
        sourceApi.getAll(),
        userApi.getAll(),
      ]);

      const opps = oppsRes.data || [];
      const sources = sourcesRes.data || [];
      const users = usersRes.data || [];

      // Calculate stats
      const verified = opps.filter((o) => o.verified === 'verified').length;
      const pending = opps.filter((o) => o.verified === 'unverified').length;
      const activeSources = sources.filter((s) => s.status === 'active').length;

      setStats([
        { icon: '🎯', label: 'Total Opportunities', value: opps.length, trend: 12, colorClass: 'stat-purple' },
        { icon: '✅', label: 'Verified', value: verified, trend: 8, colorClass: 'stat-green' },
        { icon: '⏳', label: 'Pending Review', value: pending, trend: -3, colorClass: 'stat-yellow' },
        { icon: '🔗', label: 'Active Sources', value: activeSources, colorClass: 'stat-blue' },
        { icon: '👥', label: 'Registered Users', value: users.length, trend: 15, colorClass: 'stat-indigo' },
      ]);

      // Get latest 5 pending opportunities
      setRecentOpps(
        opps
          .filter((o) => o.verified === 'unverified')
          .slice(0, 5)
      );
    } catch (error) {
      console.error('Failed to load dashboard:', error);
      // Set fallback demo data
      setStats([
        { icon: '🎯', label: 'Total Opportunities', value: 0, colorClass: 'stat-purple' },
        { icon: '✅', label: 'Verified', value: 0, colorClass: 'stat-green' },
        { icon: '⏳', label: 'Pending Review', value: 0, colorClass: 'stat-yellow' },
        { icon: '🔗', label: 'Active Sources', value: 0, colorClass: 'stat-blue' },
        { icon: '👥', label: 'Registered Users', value: 0, colorClass: 'stat-indigo' },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function handleScrapeAll() {
    setScraping(true);
    try {
      await scraperApi.runAll(false);
      showToast('Scrape cycle started in background', 'success');
    } catch (error) {
      showToast(`Scrape failed: ${error.message}`, 'error');
    } finally {
      setScraping(false);
    }
  }

  async function handleVerify(id) {
    try {
      await opportunityApi.verify(id);
      showToast('Opportunity verified & notifications sent!', 'success');
      loadDashboardData();
    } catch (error) {
      showToast(`Verification failed: ${error.message}`, 'error');
    }
  }

  async function handleReject(id) {
    try {
      await opportunityApi.reject(id);
      showToast('Opportunity rejected', 'info');
      loadDashboardData();
    } catch (error) {
      showToast(`Rejection failed: ${error.message}`, 'error');
    }
  }

  function showToast(message, type = 'info') {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }

  if (loading) {
    return <div className="spinner" />;
  }

  return (
    <div className="dashboard-page" id="dashboard-page">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1>Dashboard</h1>
            <p>Real-time overview of the Prarambh platform</p>
          </div>
          <button
            className={`btn btn-primary ${scraping ? 'btn-loading' : ''}`}
            onClick={handleScrapeAll}
            disabled={scraping}
            id="btn-scrape-all"
          >
            {scraping ? '⏳ Scraping...' : '⚡ Run Scraper'}
          </button>
        </div>
      </div>

      <StatsBar stats={stats} />

      <section className="dashboard-section">
        <h2 className="section-title">⏳ Pending Verification</h2>
        {recentOpps.length === 0 ? (
          <div className="empty-state glass-card">
            <span className="emoji">🎉</span>
            <p>All caught up! No pending opportunities.</p>
          </div>
        ) : (
          <div className="opp-grid">
            {recentOpps.map((opp) => (
              <OpportunityCard
                key={opp.id}
                opportunity={opp}
                onVerify={handleVerify}
                onReject={handleReject}
              />
            ))}
          </div>
        )}
      </section>

      {toast && (
        <div className={`toast toast-${toast.type}`} id="toast">
          {toast.message}
        </div>
      )}
    </div>
  );
}
