# Blood Bank Management System - Setup Guide

## Overview

This is a modern blood bank management system inspired by eRaktkosh with enhanced features and improved user experience. The system includes comprehensive donor management, blood inventory tracking, request processing, and analytics.

## System Architecture

### Backend (Node.js + Express + MongoDB)
- **Authentication**: JWT-based with role-based access control
- **Database**: MongoDB with Mongoose ODM
- **API**: RESTful API with comprehensive validation
- **Security**: Helmet, rate limiting, input validation

### Frontend (React + Material-UI)
- **Framework**: React 18 with modern hooks
- **UI Library**: Material-UI (MUI) for responsive design
- **State Management**: React Context + React Query
- **Routing**: React Router v6
- **Charts**: Chart.js for analytics

## Key Features

### Core Features
✅ **User Authentication**: Multi-role system (Donor, Blood Bank Staff, Hospital Staff, Admin)
✅ **Donor Management**: Registration, health screening, donation history
✅ **Blood Inventory**: Real-time stock tracking across blood banks
✅ **Blood Requests**: Emergency and routine blood requests
✅ **Analytics**: Comprehensive reporting and dashboards
✅ **Mobile Responsive**: PWA-ready design

### Enhanced Features (Improvements over eRaktkosh)
🆕 **Modern UI/UX**: Intuitive Material-UI interface
🆕 **Real-time Notifications**: SMS/email alerts system
🆕 **Advanced Analytics**: Visual charts and insights
🆕 **Emergency Requests**: Priority blood request system
🆕 **Donor Rewards**: Gamification and achievement system
🆕 **Mobile PWA**: Progressive Web App support

## Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (v4.4 or higher)
- Git

### Step 1: Clone and Install Dependencies
```bash
cd "Blood Bank Application"
npm install
cd client
npm install
```

### Step 2: Environment Configuration
1. Copy `.env.example` to `.env` (already created)
2. Update the following variables:
   - `MONGODB_URI`: Your MongoDB connection string
   - `JWT_SECRET`: Your JWT secret key
   - Email and SMS configuration details

### Step 3: Start the Application

#### Development Mode
```bash
# Start backend server
npm run dev

# In a new terminal, start frontend
cd client
npm start
```

#### Production Mode
```bash
npm start
```

## Database Schema

### User Model
- Authentication and authorization
- Role-based access control
- Profile management

### Donor Model
- Personal and medical information
- Donation history
- Eligibility tracking
- Achievements and rewards

### BloodBank Model
- Blood bank information
- Inventory management
- Staff management
- Equipment tracking

### BloodRequest Model
- Patient information
- Blood requirements
- Urgency levels
- Status tracking

### Donation Model
- Donation records
- Health screening
- Testing results
- Component separation

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `POST /api/auth/forgot-password` - Password recovery

### Donors
- `GET /api/donors` - Get all donors
- `POST /api/donors` - Create/update donor profile
- `GET /api/donors/:id` - Get donor details
- `GET /api/donors/:id/donations` - Get donation history

### Blood Banks
- `GET /api/bloodbanks` - Get all blood banks
- `POST /api/bloodbanks` - Create blood bank
- `GET /api/bloodbanks/:id/inventory` - Get inventory
- `PUT /api/bloodbanks/:id/inventory` - Update inventory

### Blood Requests
- `GET /api/requests` - Get all requests
- `POST /api/requests` - Create blood request
- `PUT /api/requests/:id/assign` - Assign to blood bank
- `PUT /api/requests/:id/status` - Update status

### Donations
- `GET /api/donations` - Get all donations
- `POST /api/donations` - Record donation
- `PUT /api/donations/:id/testing` - Update testing results
- `PUT /api/donations/:id/issue` - Issue blood components

### Reports
- `GET /api/reports/dashboard` - Get dashboard statistics
- `GET /api/reports/bloodbank/:id` - Blood bank reports
- `GET /api/reports/donors` - Donor statistics
- `GET /api/reports/inventory` - Inventory reports

## User Roles & Permissions

### Donor
- View and update profile
- View donation history
- Schedule donations
- View achievements

### Blood Bank Staff
- Manage donations
- Process blood requests
- Update inventory
- View blood bank reports

### Hospital Staff
- Create blood requests
- View request status
- Manage patient information

### Admin
- Full system access
- User management
- Blood bank management
- Comprehensive reports

## Security Features

- JWT-based authentication
- Role-based access control
- Input validation and sanitization
- Rate limiting
- Password encryption
- CORS protection
- Helmet security headers

## Testing

### Backend Testing
```bash
npm test
```

### Frontend Testing
```bash
cd client
npm test
```

## Deployment

### Production Build
```bash
npm run build
```

### Environment Variables for Production
- `NODE_ENV=production`
- `MONGODB_URI` - Production MongoDB URL
- `JWT_SECRET` - Production JWT secret
- Email/SMS service credentials

## Monitoring & Maintenance

### Logs
- Application logs in console
- Error tracking with detailed messages
- Performance monitoring

### Database Maintenance
- Regular backups recommended
- Index optimization
- Data archiving for old records

## Future Enhancements

1. **Mobile Apps**: Native iOS/Android applications
2. **AI Integration**: Predictive analytics for blood demand
3. **Blockchain**: Blood donation tracking
4. **IoT Integration**: Smart blood storage monitoring
5. **Telemedicine**: Virtual donor consultations

## Support

For technical support:
- Check the console logs for errors
- Verify MongoDB connection
- Ensure all environment variables are set
- Check network connectivity

## License

MIT License - See LICENSE file for details

---

## Quick Start Commands

```bash
# Install dependencies
npm install && cd client && npm install && cd ..

# Start development servers
npm run dev  # Backend on port 5000
cd client && npm start  # Frontend on port 3000

# Access the application
# Frontend: http://localhost:3000
# Backend API: http://localhost:5000/api
```

## Demo Accounts

For testing purposes, you can use these demo accounts:

### Donor Account
- Email: donor@example.com
- Password: password123
- Role: Donor

### Blood Bank Staff
- Email: staff@example.com
- Password: password123
- Role: Blood Bank Staff

### Hospital Staff
- Email: hospital@example.com
- Password: password123
- Role: Hospital Staff

### Admin
- Email: admin@example.com
- Password: password123
- Role: Administrator

---

**Note**: This is a comprehensive blood bank management system that improves upon the eRaktkosh platform with modern technology stack, enhanced user experience, and additional features for better blood donation management.
