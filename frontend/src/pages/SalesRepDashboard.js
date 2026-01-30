import React, { useState, useEffect } from 'react';
import { requestsAPI } from '../services/api';

function SalesRepDashboard() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    num_placements: '',
    term_months: 12,
    rate_type: 'standalone',
    requested_discount_percent: '',
    customer_name: '',
    deal_description: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    try {
      const response = await requestsAPI.getAll();
      setRequests(response.data.requests);
    } catch (err) {
      setError('Failed to load requests');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      await requestsAPI.submit(formData);
      setSuccess('Request submitted successfully! Your manager will be notified.');
      setShowForm(false);
      setFormData({
        num_placements: '',
        term_months: 12,
        rate_type: 'standalone',
        requested_discount_percent: '',
        customer_name: '',
        deal_description: ''
      });
      loadRequests();
    } catch (err) {
      const errorMsg = err.response?.data?.error || 'Failed to submit request';
      const details = err.response?.data?.details;
      setError(details ? `${errorMsg}: ${details.join(', ')}` : errorMsg);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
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
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem'}}>
          <h2>My Discount Requests</h2>
          <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
            {showForm ? 'Cancel' : 'New Request'}
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        {showForm && (
          <form onSubmit={handleSubmit} style={{marginBottom: '2rem', padding: '1.5rem', background: '#f9f9f9', borderRadius: '6px'}}>
            <h3 style={{marginBottom: '1rem'}}>Submit Discount Request</h3>
            
            <div className="form-group">
              <label>Customer Name *</label>
              <input
                type="text"
                name="customer_name"
                value={formData.customer_name}
                onChange={handleChange}
                required
                placeholder="Enter customer/company name"
              />
            </div>

            <div className="form-group">
              <label>Number of Placements * (min: 5)</label>
              <input
                type="number"
                name="num_placements"
                value={formData.num_placements}
                onChange={handleChange}
                required
                min="5"
                placeholder="Enter number of placements"
              />
              <div className="form-hint">Must be 5 or more placements</div>
            </div>

            <div className="form-group">
              <label>Term (Months) *</label>
              <input
                type="number"
                name="term_months"
                value={formData.term_months}
                onChange={handleChange}
                required
                readOnly
                style={{background: '#e9ecef'}}
              />
              <div className="form-hint">Must be exactly 12 months</div>
            </div>

            <div className="form-group">
              <label>Rate Type *</label>
              <select name="rate_type" value={formData.rate_type} onChange={handleChange} required>
                <option value="standalone">Standalone Spotlight</option>
                <option value="addon">Add-on Spotlight</option>
              </select>
            </div>

            <div className="form-group">
              <label>Requested Discount (%) *</label>
              <input
                type="number"
                name="requested_discount_percent"
                value={formData.requested_discount_percent}
                onChange={handleChange}
                required
                min="1"
                max="100"
                step="0.1"
                placeholder="Enter discount percentage"
              />
            </div>

            <div className="form-group">
              <label>Deal Description</label>
              <textarea
                name="deal_description"
                value={formData.deal_description}
                onChange={handleChange}
                placeholder="Provide details about this deal..."
              />
            </div>

            <button type="submit" className="btn btn-primary">Submit Request</button>
          </form>
        )}

        <div className="request-list">
          {requests.length === 0 ? (
            <div style={{textAlign: 'center', padding: '3rem', color: '#666'}}>
              No requests yet. Click "New Request" to submit one.
            </div>
          ) : (
            requests.map(request => (
              <div key={request.id} className="request-item">
                <div className="request-header">
                  <div>
                    <div className="request-title">{request.customer_name}</div>
                    <div className="request-meta">{new Date(request.created_at).toLocaleString()}</div>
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
                    <div className="detail-value">{request.rate_type === 'standalone' ? 'Standalone' : 'Add-on'}</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Discount</div>
                    <div className="detail-value">{request.requested_discount_percent}%</div>
                  </div>
                </div>
                {request.deal_description && (
                  <div style={{marginTop: '1rem', fontSize: '0.9rem', color: '#666'}}>
                    {request.deal_description}
                  </div>
                )}
                {request.manager_decision_reason && (
                  <div style={{marginTop: '1rem', padding: '0.75rem', background: '#f8d7da', borderRadius: '4px', fontSize: '0.9rem'}}>
                    <strong>Reason:</strong> {request.manager_decision_reason}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default SalesRepDashboard;
