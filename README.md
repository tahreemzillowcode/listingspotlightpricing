# Listing Spotlight Pricing - Exceptions Prototype

An internal tool for Sales to request discounts on large Spotlight purchases with manager approval workflow.

## Overview

This prototype enables:
- Sales reps to submit discount requests for Spotlight deals (≥5 placements, 12-month terms)
- Automatic routing to the rep's manager for approval
- Budget tracking and atomic decrement on approval
- Email notifications to all stakeholders (rep, manager, PM, Sales Director)
- Admin dashboard for monitoring requests and budget

## Project Structure

```
listingspotlightpricing/
├── backend/          # Node.js/Express API server
│   ├── src/
│   │   ├── routes/   # API endpoints
│   │   ├── models/   # Database models
│   │   ├── services/ # Business logic
│   │   └── middleware/ # Auth & validation
│   ├── tests/        # Unit & integration tests
│   ├── config/       # Manager mappings & rate cards
│   └── data/         # SQLite database (gitignored)
├── frontend/         # React frontend
└── shared/           # Shared types/constants
```

## Quick Start

### Prerequisites
- Node.js 16+ and npm
- Git

### Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your configuration
npm run dev
```

The backend server will start on `http://localhost:3000`

### Frontend Setup

```bash
cd frontend
npm install
npm start
```

The frontend will start on `http://localhost:3001`

### Run Tests

```bash
cd backend
npm test
```

## Configuration

### Manager Mapping
Edit `backend/config/manager-mapping.json` to define rep-to-manager relationships:

```json
{
  "salesrep@zillowgroup.com": "manager@zillowgroup.com"
}
```

### Rate Cards
Pricing is stored in `backend/config/rate-cards.json` with two types:
- **Standalone Spotlight**: Full-price Spotlight placements
- **Add-on Spotlight**: Discounted rate for add-on purchases

Rate cards are **not viewable** by sales reps but accessible to authorized managers.

### Environment Variables

Key `.env` settings:
- `PORT`: Backend server port (default: 3000)
- `JWT_SECRET`: Secret for authentication tokens
- `SMTP_*`: Email server configuration
- `PM_EMAIL`: tahreemz@zillowgroup.com (CC on all requests)
- `SALES_DIRECTOR_EMAIL`: kenh@zillowgroup.com (CC on all requests)
- `INITIAL_BUDGET`: Starting discount budget amount

## Business Rules

Discount requests must meet these criteria:
- **Minimum placements**: 5 or more
- **Term length**: Exactly 12 months
- **Rate type**: Must specify Standalone or Add-on

Requests not meeting criteria are rejected with a clear error message.

## Workflow

1. **Submit**: Sales rep fills out discount request form
2. **Validate**: System checks business rules (≥5 placements, 12-month term)
3. **Route**: Request sent to rep's manager (lookup via mapping)
4. **Pending**: Manager receives email notification with approval link
5. **Decide**: Manager approves/denies via UI or secure link
6. **On Approve**:
   - Budget atomically decremented
   - Audit log entry created
   - Notifications sent to: rep, manager, PM, Sales Director
7. **On Deny**:
   - Manager provides reason
   - Notifications sent to all parties

## API Endpoints

### Authentication
- `POST /api/auth/login` - Email-based login
- `POST /api/auth/logout` - Logout

### Requests
- `POST /api/requests` - Submit new discount request
- `GET /api/requests` - Get requests (filtered by role)
- `GET /api/requests/:id` - Get single request details
- `PUT /api/requests/:id/approve` - Approve request (manager only)
- `PUT /api/requests/:id/deny` - Deny request (manager only)

### Admin
- `GET /api/admin/budget` - Get current budget
- `GET /api/admin/requests` - Get all requests with audit logs
- `GET /api/admin/stats` - Get statistics

## Security

- Email-based authentication (prototype; SSO integration planned for production)
- JWT tokens for session management
- Role-based access control (Sales Rep, Manager, Admin)
- Audit logging for all actions
- Rate cards hidden from sales reps

## Testing

### Unit Tests
- Business rule validation
- Budget decrement logic
- Manager lookup

### Integration Test
Full submit → approve → budget decrement flow

Run with: `npm test`

## Deployment

For production deployment:
1. Replace email auth with SSO integration
2. Migrate from SQLite to PostgreSQL
3. Set up proper email service (SendGrid, AWS SES, etc.)
4. Configure environment variables
5. Enable HTTPS
6. Set up monitoring and logging

## Owner

**PM**: Tahreem Zahid (tahreemz@zillowgroup.com)

## Notifications

All request submissions and decisions automatically CC:
- **PM**: tahreemz@zillowgroup.com
- **Sales Director**: kenh@zillowgroup.com

## License

Internal Zillow Group tool - proprietary
