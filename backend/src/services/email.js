const nodemailer = require('nodemailer');

const PM_EMAIL = process.env.PM_EMAIL || 'tahreemz@zillowgroup.com';
const SALES_DIRECTOR_EMAIL = process.env.SALES_DIRECTOR_EMAIL || 'kenh@zillowgroup.com';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3001';

// Create email transporter
function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
}

// Send email notification for new request
async function sendNewRequestNotification(request) {
  const transporter = createTransporter();
  
  const approveLink = `${FRONTEND_URL}/manager/requests/${request.id}`;
  
  const mailOptions = {
    from: process.env.SMTP_USER,
    to: request.manager_email,
    cc: [PM_EMAIL, SALES_DIRECTOR_EMAIL].join(','),
    subject: `New Discount Request: ${request.customer_name}`,
    html: `
      <h2>New Spotlight Discount Request</h2>
      <p>A new discount request has been submitted and requires your approval.</p>
      
      <h3>Request Details:</h3>
      <ul>
        <li><strong>Sales Rep:</strong> ${request.sales_rep_email}</li>
        <li><strong>Customer:</strong> ${request.customer_name}</li>
        <li><strong>Placements:</strong> ${request.num_placements}</li>
        <li><strong>Term:</strong> ${request.term_months} months</li>
        <li><strong>Rate Type:</strong> ${request.rate_type === 'standalone' ? 'Standalone Spotlight' : 'Add-on Spotlight'}</li>
        <li><strong>Requested Discount:</strong> ${request.requested_discount_percent}%</li>
        <li><strong>Description:</strong> ${request.deal_description || 'N/A'}</li>
      </ul>
      
      <p><a href="${approveLink}" style="background-color: #0066cc; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Review Request</a></p>
      
      <p style="color: #666; font-size: 12px;">Request ID: ${request.id}</p>
    `
  };
  
  try {
    await transporter.sendMail(mailOptions);
    console.log('New request notification sent:', request.id);
  } catch (error) {
    console.error('Error sending new request notification:', error);
    throw error;
  }
}

// Send email notification for approved request
async function sendApprovalNotification(request, approverEmail) {
  const transporter = createTransporter();
  
  const mailOptions = {
    from: process.env.SMTP_USER,
    to: request.sales_rep_email,
    cc: [request.manager_email, PM_EMAIL, SALES_DIRECTOR_EMAIL].join(','),
    subject: `Discount Request Approved: ${request.customer_name}`,
    html: `
      <h2>Discount Request Approved</h2>
      <p>Your discount request has been approved by ${approverEmail}.</p>
      
      <h3>Request Details:</h3>
      <ul>
        <li><strong>Customer:</strong> ${request.customer_name}</li>
        <li><strong>Placements:</strong> ${request.num_placements}</li>
        <li><strong>Term:</strong> ${request.term_months} months</li>
        <li><strong>Rate Type:</strong> ${request.rate_type === 'standalone' ? 'Standalone Spotlight' : 'Add-on Spotlight'}</li>
        <li><strong>Approved Discount:</strong> ${request.requested_discount_percent}%</li>
      </ul>
      
      <p style="color: green; font-weight: bold;">Status: APPROVED</p>
      
      <p style="color: #666; font-size: 12px;">Request ID: ${request.id}</p>
    `
  };
  
  try {
    await transporter.sendMail(mailOptions);
    console.log('Approval notification sent:', request.id);
  } catch (error) {
    console.error('Error sending approval notification:', error);
    throw error;
  }
}

// Send email notification for denied request
async function sendDenialNotification(request, denierEmail, reason) {
  const transporter = createTransporter();
  
  const mailOptions = {
    from: process.env.SMTP_USER,
    to: request.sales_rep_email,
    cc: [request.manager_email, PM_EMAIL, SALES_DIRECTOR_EMAIL].join(','),
    subject: `Discount Request Denied: ${request.customer_name}`,
    html: `
      <h2>Discount Request Denied</h2>
      <p>Your discount request has been denied by ${denierEmail}.</p>
      
      <h3>Request Details:</h3>
      <ul>
        <li><strong>Customer:</strong> ${request.customer_name}</li>
        <li><strong>Placements:</strong> ${request.num_placements}</li>
        <li><strong>Term:</strong> ${request.term_months} months</li>
        <li><strong>Rate Type:</strong> ${request.rate_type === 'standalone' ? 'Standalone Spotlight' : 'Add-on Spotlight'}</li>
        <li><strong>Requested Discount:</strong> ${request.requested_discount_percent}%</li>
      </ul>
      
      <p><strong>Reason:</strong> ${reason}</p>
      
      <p style="color: red; font-weight: bold;">Status: DENIED</p>
      
      <p style="color: #666; font-size: 12px;">Request ID: ${request.id}</p>
    `
  };
  
  try {
    await transporter.sendMail(mailOptions);
    console.log('Denial notification sent:', request.id);
  } catch (error) {
    console.error('Error sending denial notification:', error);
    throw error;
  }
}

module.exports = {
  sendNewRequestNotification,
  sendApprovalNotification,
  sendDenialNotification
};
