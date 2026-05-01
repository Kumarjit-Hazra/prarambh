/**
 * Users Page
 *
 * View registered users and their notification preferences.
 * Displays users in a responsive data table.
 */

import { useState, useEffect } from 'react';
import { userApi } from '../services/api';
import './Users.css';

export default function Users() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUsers();
  }, []);

  async function loadUsers() {
    setLoading(true);
    try {
      const res = await userApi.getAll();
      setUsers(res.data || []);
    } catch (error) {
      console.error('Failed to load users:', error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="users-page" id="users-page">
      <div className="page-header">
        <h1>Users</h1>
        <p>Registered users and their notification preferences</p>
      </div>

      {loading ? (
        <div className="spinner" />
      ) : users.length === 0 ? (
        <div className="empty-state glass-card">
          <span className="emoji">👥</span>
          <p>No registered users yet.</p>
        </div>
      ) : (
        <div className="glass-card users-table-wrapper">
          <table className="data-table" id="users-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Categories</th>
                <th>States</th>
                <th>Notifications</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} id={`user-${user.id}`}>
                  <td>
                    <div className="user-name">
                      <span className="user-avatar">
                        {user.name?.charAt(0)?.toUpperCase() || '?'}
                      </span>
                      {user.name}
                    </div>
                  </td>
                  <td>{user.email}</td>
                  <td>
                    <div className="tag-list">
                      {(user.preferences?.categories || []).map((cat) => (
                        <span key={cat} className="badge badge-category">{cat}</span>
                      ))}
                    </div>
                  </td>
                  <td>
                    <div className="tag-list">
                      {(user.preferences?.states || []).map((state) => (
                        <span key={state} className="badge badge-ghost">{state}</span>
                      ))}
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${user.notificationsEnabled ? 'badge-active' : 'badge-error'}`}>
                      {user.notificationsEnabled ? '🔔 On' : '🔕 Off'}
                    </span>
                  </td>
                  <td className="text-muted">
                    {user.createdAt
                      ? new Date(user.createdAt).toLocaleDateString()
                      : '—'
                    }
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
