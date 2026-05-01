/**
 * StatsBar Component
 *
 * Displays a row of stat cards with animated counters.
 * Used on the Dashboard page for at-a-glance metrics.
 */

import { useState, useEffect } from 'react';
import './StatsBar.css';

export default function StatsBar({ stats }) {
  return (
    <div className="stats-bar" id="stats-bar">
      {stats.map((stat, index) => (
        <StatCard key={stat.label} stat={stat} delay={index * 100} />
      ))}
    </div>
  );
}

function StatCard({ stat, delay }) {
  const [displayValue, setDisplayValue] = useState(0);

  // Animated counter effect
  useEffect(() => {
    const target = stat.value;
    const duration = 800;
    const start = Date.now();

    const timer = setTimeout(() => {
      const animate = () => {
        const elapsed = Date.now() - start;
        const progress = Math.min(elapsed / duration, 1);
        // Ease out cubic
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplayValue(Math.round(target * eased));

        if (progress < 1) {
          requestAnimationFrame(animate);
        }
      };
      requestAnimationFrame(animate);
    }, delay);

    return () => clearTimeout(timer);
  }, [stat.value, delay]);

  return (
    <div
      className={`stat-card glass-card ${stat.colorClass || ''}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="stat-icon">{stat.icon}</div>
      <div className="stat-content">
        <div className="stat-value">{displayValue.toLocaleString()}</div>
        <div className="stat-label">{stat.label}</div>
      </div>
      {stat.trend && (
        <div className={`stat-trend ${stat.trend > 0 ? 'up' : 'down'}`}>
          {stat.trend > 0 ? '↑' : '↓'} {Math.abs(stat.trend)}%
        </div>
      )}
    </div>
  );
}
