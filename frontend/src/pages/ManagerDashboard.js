import React, { useState, useEffect } from 'react';
import { requestsAPI, adminAPI } from '../services/api';

function ManagerDashboard() {
  const [requests, setRequests] = useState([]);
  const [rateCards, setRateCards] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [denyReason, setDenyReason] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [requestsRes, rateCardsRes] = await Promise.all([
        requestsAPI.getAll(),
        adminAPI.getRateCards()
      ]);
      setRequests(requestsRes.data.requests);
      setRateCards(rateCardsRes.data.rateCards);
    } catch (err) {
      setError('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (requestId) => {
    if (!window.confirm('Are you sure you want to approve this request?')) return;

    setError('');
    setSuccess('');
    
    try {
      await requestsAPI.approve(requestId);
      setSuccess('Request approved successfully! Notifications sent to all parties.');
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to approve request');
    }
  };

  const handleDenyClick = (request) => {
    setSelectedRequest(request);
    setDenyReason('');
  };

  const handleDenySubmit = async () => {
    if (!denyReason.trim()) {
      alert('Please provide a reason for denial');
      return;
    }

    setError('');
    setSuccess('');
    
    try {
      await requestsAPI.deny(selectedRequest.id, denyReason);
      setSuccess('Request denied. Notifications sent to all parties.');
      setSelectedRequest(null);
      setDenyReason('');
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to deny request');
    }
  };

  const calculateDiscountAmount = (request) => {
    if (!rateCards) return null;
    const baseRate = rateCards[request.rate_type].baseRate;
    const totalBeforeDiscount = request.num_placements * request.term_months * baseRate;
    const discountAmount = totalBeforeDiscount * (request.requested_discount_percent / 100);
    return {
      baseRate,
      totalBeforeDiscount,
      discountAmount,
      totalAfterDiscount: totalBeforeDiscount - discountAmount
    };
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

  const pendingRequests = requests.filter(r => r.status === 'pending');
  const processedRequests = requests.filter(r => r.status !== 'pending');

  return (
    <div className="container">
      <div className="card">
        <h2>Manager Dashboard</h2>
        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <div className="tabs">
          <button className="tab active">Pending ({pendingRequests.length})</button>
          <button className="tab">Processed ({processedRequests.length})</button>
        </div>

        {pendingRequests.length === 0 ? (
          <div style={{textAlign: 'center', padding: '3rem', color: '#666'}}>
            No pending requests
          </div>
        ) : (
          <div className="request-list">
            {pendingRequests.map(request => {
              const calculation = calculateDiscountAmount(request);
              return (
                <div key={request.id} className="request-item">
                  <div className="request-header">
                    <div>
                      <div className="request-title">{request.customer_name}</div>
                      <div className="request-meta">
                        From: {request.sales_rep_email} • {new Date(request.created_at).toLocaleString()}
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
                      <div className="detail-value">
                        {request.rate_type === 'standalone' ? 'Standalone' : 'Add-on'}
                      </div>
                    </div>
                    <div className="detail-item">
                      <div className="detail-label">Discount %</div>
                      <div className="detail-value">{request.requested_discount_percent}%</div>
                    </div>
                  </div>

                  {calculation && (
                    <div style={{marginTop: '1rem', padding: '1rem', background: '#f9f9f9', borderRadius: '4px'}}>
                      <div style={{fontSize: '0.9rem', marginBottom: '0.5rem'}}>
                        <strong>Financial Impact:</strong>
                      </div>
                      <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.5rem', fontSize: '0.85rem'}}>
                        <div>Base Rate: ${calculation.baseRate}/placement/month</div>
                        <div>Total Before: ${calculation.totalBeforeDiscount.toLocaleString()}</div>
                        <div>Discount Amount: ${calculation.discountAmount.toLocaleString()}</div>
                        <div>Total After: ${calculation.totalAfterDiscount.toLocaleString()}</div>
                      </div>
                    </div>
                  )}

                  {request.deal_description && (
                    <div style={{marginTop: '1rem', fontSize: '0.9rem', color: '#666'}}>
                      <strong>Description:</strong> {request.deal_description}
                    </div>
                  )}

                  <div className="request-actions">
                    <button className="btn btn-success" onClick={() => handleApprove(request.id)}>
                      Approve
                    </button>
                    <button className="btn btn-danger" onClick={() => handleDenyClick(request)}>
                      Deny
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {processedRequests.length > 0 && (
          <div style={{marginTop: '2rem'}}>
            <h3 style={{marginBottom: '1rem'}}>Recently Processed</h3>
            <div className="request-list">
              {processedRequests.slice(0, 5).map(request => (
                <div key={request.id} className="request-item">
                  <div className="request-header">
                    <div>
                      <div className="request-title">{request.customer_name}</div>
                      <div className="request-meta">
                        From: {request.sales_rep_email} • {new Date(request.updated_at).toLocaleString()}
                      </div>
                    </div>
                    <span className={`status-badge status-${request.status}`}>{request.status}</span>
                  </div>
                  {request.manager_decision_reason && (
                    <div style={{marginTop: '1rem', fontSize: '0.9rem', color: '#666'}}>
                      <strong>Reason:</strong> {request.manager_decision_reason}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {selectedRequest && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: 'white',
            padding: '2rem',
            borderRadius: '8px',
            maxWidth: '500px',
            width: '90%'
          }}>
            <h3 style={{marginBottom: '1rem'}}>Deny Request</h3>
            <p style={{marginBottom: '1rem', color: '#666'}}>
              Please provide a reason for denying this request for <strong>{selectedRequest.customer_name}</strong>
            </p>
            <textarea
              value={denyReason}
              onChange={(e) => setDenyReason(e.target.value)}
              placeholder="Enter denial reason..."
              style={{
                width: '100%',
                minHeight: '100px',
                padding: '0.75rem',
                border: '1px solid #ddd',
                borderRadius: '4px',
                marginBottom: '1rem'
              }}
            />
            <div style={{display: 'flex', gap: '0.5rem', justifyContent: 'flex-end'}}>
              <button className="btn btn-secondary" onClick={() => setSelectedRequest(null)}>
                Cancel
              </button>
              <button className="btn btn-danger" onClick={handleDenySubmit}>
                Confirm Denial
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ManagerDashboard;
