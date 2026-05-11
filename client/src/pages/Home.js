import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  Box,
  Paper,
  Avatar,
  Chip,
  LinearProgress,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import {
  Bloodtype,
  LocalHospital,
  People,
  TrendingUp,
  LocationOn,
  Phone,
  Email,
  AccessTime,
  Emergency,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const Home = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalDonors: 0,
    activeBloodBanks: 0,
    monthlyDonations: 0,
    bloodRequests: 0,
  });
  const [inventory, setInventory] = useState([]);

  useEffect(() => {
    // Fetch dashboard stats (mock data for now)
    setStats({
      totalDonors: 15420,
      activeBloodBanks: 234,
      monthlyDonations: 892,
      bloodRequests: 156,
    });

    // Mock inventory data
    setInventory([
      { bloodGroup: 'A+', units: 45, percentage: 75 },
      { bloodGroup: 'A-', units: 12, percentage: 40 },
      { bloodGroup: 'B+', units: 38, percentage: 63 },
      { bloodGroup: 'B-', units: 8, percentage: 27 },
      { bloodGroup: 'AB+', units: 22, percentage: 55 },
      { bloodGroup: 'AB-', units: 5, percentage: 25 },
      { bloodGroup: 'O+', units: 67, percentage: 84 },
      { bloodGroup: 'O-', units: 15, percentage: 50 },
    ]);
  }, []);

  const getBloodGroupColor = (bloodGroup) => {
    const colors = {
      'A+': '#f44336',
      'A-': '#9c27b0',
      'B+': '#2196f3',
      'B-': '#3f51b5',
      'AB+': '#4caf50',
      'AB-': '#ff9800',
      'O+': '#ff5722',
      'O-': '#795548',
    };
    return colors[bloodGroup] || '#666';
  };

  const features = [
    {
      icon: <Bloodtype sx={{ fontSize: 40, color: 'primary.main' }} />,
      title: 'Easy Blood Donation',
      description: 'Register as a donor and schedule your donations easily. Track your donation history and impact.',
    },
    {
      icon: <LocalHospital sx={{ fontSize: 40, color: 'primary.main' }} />,
      title: 'Quick Blood Requests',
      description: 'Hospitals can request blood quickly with our streamlined request system.',
    },
    {
      icon: <People sx={{ fontSize: 40, color: 'primary.main' }} />,
      title: 'Donor Management',
      description: 'Comprehensive donor management with health screening and eligibility tracking.',
    },
    {
      icon: <TrendingUp sx={{ fontSize: 40, color: 'primary.main' }} />,
      title: 'Real-time Analytics',
      description: 'Track inventory, donations, and requests with real-time analytics and reporting.',
    },
  ];

  const StatCard = ({ icon, title, value, color = 'primary' }) => (
    <Card className="card-hover">
      <CardContent>
        <Box display="flex" alignItems="center" gap={2}>
          <Avatar sx={{ bgcolor: `${color}.main`, width: 56, height: 56 }}>
            {icon}
          </Avatar>
          <Box>
            <Typography variant="h4" component="div" color={`${color}.main`}>
              {value.toLocaleString()}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {title}
            </Typography>
          </Box>
        </Box>
      </CardContent>
    </Card>
  );

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      {/* Hero Section */}
      <Box
        sx={{
          background: 'linear-gradient(135deg, #d32f2f 0%, #ff6659 100%)',
          color: 'white',
          p: 6,
          borderRadius: 3,
          mb: 6,
          textAlign: 'center',
        }}
      >
        <Typography variant="h2" component="h1" gutterBottom fontWeight="bold">
          Save Lives, Donate Blood
        </Typography>
        <Typography variant="h5" paragraph sx={{ mb: 4, opacity: 0.9 }}>
          Join our mission to ensure blood availability for everyone in need
        </Typography>
        
        {!user && (
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Button
              variant="contained"
              size="large"
              onClick={() => navigate('/register')}
              sx={{
                bgcolor: 'white',
                color: 'primary.main',
                '&:hover': { bgcolor: 'grey.100' },
                px: 4,
              }}
            >
              Become a Donor
            </Button>
            <Button
              variant="outlined"
              size="large"
              onClick={() => navigate('/blood-banks')}
              sx={{
                borderColor: 'white',
                color: 'white',
                '&:hover': { borderColor: 'white', bgcolor: 'rgba(255,255,255,0.1)' },
                px: 4,
              }}
            >
              Find Blood Banks
            </Button>
          </Box>
        )}

        {user && (
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Button
              variant="contained"
              size="large"
              onClick={() => {
                const dashboards = {
                  donor: '/donor/dashboard',
                  bloodbank_staff: '/staff/dashboard',
                  hospital_staff: '/hospital/dashboard',
                  admin: '/admin/dashboard',
                };
                navigate(dashboards[user.role] || '/');
              }}
              sx={{
                bgcolor: 'white',
                color: 'primary.main',
                '&:hover': { bgcolor: 'grey.100' },
                px: 4,
              }}
            >
              Go to Dashboard
            </Button>
          </Box>
        )}
      </Box>

      {/* Statistics Section */}
      <Grid container spacing={3} sx={{ mb: 6 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            icon={<People />}
            title="Registered Donors"
            value={stats.totalDonors}
            color="primary"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            icon={<LocationOn />}
            title="Active Blood Banks"
            value={stats.activeBloodBanks}
            color="secondary"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            icon={<Bloodtype />}
            title="Monthly Donations"
            value={stats.monthlyDonations}
            color="success"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            icon={<Emergency />}
            title="Blood Requests"
            value={stats.bloodRequests}
            color="warning"
          />
        </Grid>
      </Grid>

      <Grid container spacing={4}>
        {/* Blood Inventory Status */}
        <Grid item xs={12} lg={6}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" gutterBottom fontWeight="bold">
              Current Blood Inventory Status
            </Typography>
            <Box sx={{ mt: 3 }}>
              {inventory.map((item) => (
                <Box key={item.bloodGroup} sx={{ mb: 2 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Typography variant="body2" fontWeight="medium">
                      {item.bloodGroup}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {item.units} units
                    </Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={item.percentage}
                    sx={{
                      height: 8,
                      borderRadius: 4,
                      bgcolor: 'grey.200',
                      '& .MuiLinearProgress-bar': {
                        bgcolor: getBloodGroupColor(item.bloodGroup),
                      },
                    }}
                  />
                </Box>
              ))}
            </Box>
            <Box sx={{ mt: 3, textAlign: 'center' }}>
              <Button
                variant="outlined"
                onClick={() => navigate('/inventory')}
                fullWidth
              >
                View Full Inventory
              </Button>
            </Box>
          </Paper>
        </Grid>

        {/* Emergency Requests */}
        <Grid item xs={12} lg={6}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" gutterBottom fontWeight="bold">
              Emergency Blood Requests
            </Typography>
            <Box sx={{ mt: 3 }}>
              {[
                { id: 1, bloodGroup: 'O+', units: 2, hospital: 'City Hospital', urgency: 'Emergency' },
                { id: 2, bloodGroup: 'A-', units: 1, hospital: 'Medical Center', urgency: 'Urgent' },
                { id: 3, bloodGroup: 'AB+', units: 3, hospital: 'General Hospital', urgency: 'Emergency' },
              ].map((request) => (
                <Box
                  key={request.id}
                  sx={{
                    p: 2,
                    mb: 2,
                    border: 1,
                    borderColor: 'divider',
                    borderRadius: 2,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <Box>
                    <Typography variant="body2" fontWeight="medium">
                      {request.bloodGroup} - {request.units} units
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {request.hospital}
                    </Typography>
                  </Box>
                  <Chip
                    label={request.urgency}
                    color={request.urgency === 'Emergency' ? 'error' : 'warning'}
                    size="small"
                    className={request.urgency === 'Emergency' ? 'emergency-pulse' : ''}
                  />
                </Box>
              ))}
            </Box>
            <Box sx={{ mt: 3, textAlign: 'center' }}>
              <Button
                variant="contained"
                color="error"
                onClick={() => user ? navigate('/hospital/request-blood') : navigate('/login')}
                fullWidth
              >
                Request Emergency Blood
              </Button>
            </Box>
          </Paper>
        </Grid>
      </Grid>

      {/* Features Section */}
      <Box sx={{ mt: 6, mb: 4 }}>
        <Typography variant="h4" component="h2" gutterBottom textAlign="center" fontWeight="bold">
          Why Choose Our Blood Bank System?
        </Typography>
        <Typography variant="body1" textAlign="center" color="text.secondary" paragraph>
          Modern, efficient, and life-saving blood management for everyone
        </Typography>
      </Box>

      <Grid container spacing={4} sx={{ mb: 6 }}>
        {features.map((feature, index) => (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <Card sx={{ height: '100%', textAlign: 'center', p: 2 }}>
              <CardContent>
                <Box sx={{ mb: 2 }}>{feature.icon}</Box>
                <Typography variant="h6" gutterBottom fontWeight="bold">
                  {feature.title}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {feature.description}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Call to Action */}
      <Paper
        sx={{
          p: 4,
          textAlign: 'center',
          background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
          color: 'white',
        }}
      >
        <Typography variant="h4" gutterBottom fontWeight="bold">
          Ready to Make a Difference?
        </Typography>
        <Typography variant="body1" paragraph sx={{ mb: 3 }}>
          Join thousands of donors and healthcare professionals in our mission to save lives.
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Button
            variant="contained"
            size="large"
            onClick={() => navigate('/register')}
            sx={{
              bgcolor: 'white',
              color: 'primary.main',
              '&:hover': { bgcolor: 'grey.100' },
            }}
          >
            Register Now
          </Button>
          <Button
            variant="outlined"
            size="large"
            onClick={() => navigate('/about')}
            sx={{
              borderColor: 'white',
              color: 'white',
              '&:hover': { borderColor: 'white', bgcolor: 'rgba(255,255,255,0.1)' },
            }}
          >
            Learn More
          </Button>
        </Box>
      </Paper>
    </Container>
  );
};

export default Home;
