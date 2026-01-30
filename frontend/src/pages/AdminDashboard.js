import React, { useState, useEffect } from 'react';
import { adminAPI, requestsAPI } from '../services/api';

function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [budget, setBudget] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsRes, budgetRes, requestsRes] = await Promise.all([
        adminAPI.getStats(),
        adminAPI.getBudget(),
        adminAPI.getRequests()
      ]);
      setStats(statsRes.data.stats);
      setBudget(budgetRes.data.budget);
      setRequests(requestsRes.data.requests);
    } catch (err) {
      setError('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="container">
        <div className="loading">
          <div className="loading-spinner"></div>
          Loading...
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="card">
        <h2>Admin Dashboard</h2>
        {error && <div className="alert alert-error">{error}</div>}

        {budget && (
          <div>
            <h3 style={{marginBottom: '1rem'}}>Budget Status</h3>
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-label">Remaining Budget</div>
                <div className="stat-value">${budget.remaining.toLocaleString()}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Initial Budget</div>
                <div className="stat-value">${budget.initial.toLocaleString()}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Budget Used</div>
                <div className="stat-value">${budget.used.toLocaleString()}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Percent Used</div>
                <div className="stat-value">{budget.percentUsed}%</div>
              </div>
            </div>
          </div>
        )}

        {stats && (
          <div style={{marginTop: '2rem'}}>
            <h3 style={{marginBottom: '1rem'}}>Request Statistics</h3>
            <div className="stats-grid">
              <div className="stat-card" style={{background: 'linear-gradient(135deg, #6c757d 0%, #5a6268 100%)'}}>
                <div className="stat-label">Total Requests</div>
                <div className="stat-value">{stats.requests.total}</div>
              </div>
              <div className="stat-card" style={{background: 'linear-gradient(135deg, #ffc107 0%, #e0a800 100%)'}}>
                <div className="stat-label">Pending</div>
                <div className="stat-value">{stats.requests.pending}</div>
              </div>
              <div className="stat-card" style={{background: 'linear-gradient(135deg, #28a745 0%, #218838 100%)'}}>
                <div className="stat-label">Approved</div>
                <div className="stat-value">{stats.requests.approved}</div>
              </div>
              <div className="stat-card" style={{background: 'linear-gradient(135deg, #dc3545 0%, #c82333 100%)'}}>
                <div className="stat-label">Denied</div>
                <div className="stat-value">{stats.requests.denied}</div>
              </div>
            </div>
            <div style={{marginTop: '1rem', textAlign: 'center', fontSize: '1.1rem'}}>
              <strong>Approval Rate:</strong> {stats.approvalRate}%
            </div>
          </div>
        )}

        <div style={{marginTop: '2rem'}}>
          <h3 style={{marginBottom: '1rem'}}>All Requests</h3>
          <div className="request-list">
            {requests.map(request => (
              <div key={request.id} className="request-item">
                <div className="request-header">
                  <div>
                    <div className="request-title">{request.customer_name}</div>
                    <div className="request-meta">
                      Rep: {request.sales_rep_email} • Manager: {request.manager_email}
                    </div>
                    <div className="request-meta">
                      Created: {new Date(request.created_at).toLocaleString()}
                    </div>
                  </div>
                  <span className={`status-badge status-${request.status}`}>{request.status}</span>
                </div>
                <div className="request-details">
                  <div className="detail-item">
                    <div className="detail-label">Placements</div>
                    <div className="detail-value">{request.num_placements}</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Term</div>
                    <div className="detail-value">{request.term_months} months</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Rate Type</div>
                    <div className="detail-value">{request.rate_type}</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Discount</div>
                    <div className="detail-value">{request.requested_discount_percent}%</div>
                  </div>
                </div>
                {request.deal_description && (
                  <div style={{marginTop: '1rem', fontSize: '0.9rem', color: '#666'}}>
                    <strong>Description:</strong> {request.deal_description}
                  </div>
                )}
                {request.manager_decision_reason && (
                  <div style={{marginTop: '1rem', padding: '0.75rem', background: '#f8d7da', borderRadius: '4px', fontSize: '0.9rem'}}>
                    <strong>Decision Reason:</strong> {request.manager_decision_reason}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
