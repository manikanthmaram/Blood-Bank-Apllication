import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Button,
  Avatar,
  Chip,
  LinearProgress,
  Paper,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
} from '@mui/material';
import {
  Bloodtype,
  Event,
  TrendingUp,
  LocalHospital,
  AccessTime,
  CheckCircle,
  Schedule,
  Star,
  Notifications,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const DonorDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [donorStats, setDonorStats] = useState({
    totalDonations: 0,
    lastDonation: null,
    nextEligibleDate: null,
    livesSaved: 0,
    achievementLevel: 'Bronze',
  });
  const [recentDonations, setRecentDonations] = useState([]);
  const [upcomingCamps, setUpcomingCamps] = useState([]);

  useEffect(() => {
    // Mock data - in real app, fetch from API
    setDonorStats({
      totalDonations: 8,
      lastDonation: '2024-01-15',
      nextEligibleDate: '2024-04-15',
      livesSaved: 24,
      achievementLevel: 'Silver',
    });

    setRecentDonations([
      {
        id: 1,
        date: '2024-01-15',
        bloodBank: 'City Blood Bank',
        bloodGroup: 'O+',
        volume: '450ml',
        status: 'completed',
      },
      {
        id: 2,
        date: '2023-10-20',
        bloodBank: 'Regional Hospital',
        bloodGroup: 'O+',
        volume: '450ml',
        status: 'completed',
      },
    ]);

    setUpcomingCamps([
      {
        id: 1,
        date: '2024-02-10',
        location: 'Community Center',
        time: '9:00 AM - 5:00 PM',
        organizer: 'Red Cross',
      },
      {
        id: 2,
        date: '2024-02-25',
        location: 'City Hospital',
        time: '10:00 AM - 4:00 PM',
        organizer: 'City Blood Bank',
      },
    ]);
  }, []);

  const getAchievementColor = (level) => {
    const colors = {
      Bronze: '#cd7f32',
      Silver: '#c0c0c0',
      Gold: '#ffd700',
      Platinum: '#e5e4e2',
    };
    return colors[level] || '#cd7f32';
  };

  const StatCard = ({ icon, title, value, subtitle, color = 'primary' }) => (
    <Card className="card-hover">
      <CardContent>
        <Box display="flex" alignItems="center" gap={2}>
          <Avatar sx={{ bgcolor: `${color}.main`, width: 56, height: 56 }}>
            {icon}
          </Avatar>
          <Box>
            <Typography variant="h4" component="div" color={`${color}.main`}>
              {value}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {title}
            </Typography>
            {subtitle && (
              <Typography variant="caption" color="text.secondary">
                {subtitle}
              </Typography>
            )}
          </Box>
        </Box>
      </CardContent>
    </Card>
  );

  const AchievementBadge = ({ level }) => (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        p: 2,
        bgcolor: getAchievementColor(level) + '20',
        borderRadius: 2,
        border: `2px solid ${getAchievementColor(level)}`,
      }}
    >
      <Star sx={{ color: getAchievementColor(level) }} />
      <Box>
        <Typography variant="h6" fontWeight="bold" color={getAchievementColor(level)}>
          {level} Donor
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Keep up the great work!
        </Typography>
      </Box>
    </Box>
  );

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom fontWeight="bold">
          Welcome back, {user?.name}!
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Your blood donations save lives. Thank you for being a hero!
        </Typography>
      </Box>

      {/* Achievement Badge */}
      <Box sx={{ mb: 4 }}>
        <AchievementBadge level={donorStats.achievementLevel} />
      </Box>

      {/* Statistics Grid */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            icon={<Bloodtype />}
            title="Total Donations"
            value={donorStats.totalDonations}
            color="primary"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            icon={<TrendingUp />}
            title="Lives Saved"
            value={donorStats.livesSaved}
            subtitle="Each donation saves 3 lives"
            color="success"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            icon={<Event />}
            title="Last Donation"
            value={donorStats.lastDonation ? new Date(donorStats.lastDonation).toLocaleDateString() : 'Never'}
            subtitle="Keep the momentum going!"
            color="info"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            icon={<AccessTime />}
            title="Next Eligible"
            value={donorStats.nextEligibleDate ? new Date(donorStats.nextEligibleDate).toLocaleDateString() : 'Check eligibility'}
            subtitle="Mark your calendar!"
            color="warning"
          />
        </Grid>
      </Grid>

      <Grid container spacing={4}>
        {/* Recent Donations */}
        <Grid item xs={12} lg={6}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
              <Typography variant="h6" fontWeight="bold">
                Recent Donations
              </Typography>
              <Button
                variant="outlined"
                size="small"
                onClick={() => navigate('/donor/donations')}
              >
                View All
              </Button>
            </Box>

            {recentDonations.length > 0 ? (
              <List>
                {recentDonations.map((donation, index) => (
                  <React.Fragment key={donation.id}>
                    <ListItem alignItems="flex-start">
                      <ListItemIcon>
                        <Avatar sx={{ bgcolor: 'primary.main' }}>
                          <Bloodtype />
                        </Avatar>
                      </ListItemIcon>
                      <ListItemText
                        primary={
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Typography variant="subtitle1" fontWeight="medium">
                              {donation.bloodBank}
                            </Typography>
                            <Chip
                              label={donation.status}
                              color="success"
                              size="small"
                              icon={<CheckCircle />}
                            />
                          </Box>
                        }
                        secondary={
                          <Box sx={{ mt: 1 }}>
                            <Typography variant="body2" color="text.secondary">
                              {new Date(donation.date).toLocaleDateString()} • {donation.bloodGroup} • {donation.volume}
                            </Typography>
                          </Box>
                        }
                      />
                    </ListItem>
                    {index < recentDonations.length - 1 && <Divider variant="inset" component="li" />}
                  </React.Fragment>
                ))}
              </List>
            ) : (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Bloodtype sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
                <Typography variant="body1" color="text.secondary" gutterBottom>
                  No donations yet
                </Typography>
                <Typography variant="body2" color="text.secondary" paragraph>
                  Your first donation could save up to 3 lives!
                </Typography>
                <Button
                  variant="contained"
                  startIcon={<Schedule />}
                  onClick={() => navigate('/donor/profile')}
                >
                  Schedule Donation
                </Button>
              </Box>
            )}
          </Paper>
        </Grid>

        {/* Upcoming Donation Camps */}
        <Grid item xs={12} lg={6}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
              <Typography variant="h6" fontWeight="bold">
                Upcoming Donation Camps
              </Typography>
              <Button
                variant="outlined"
                size="small"
                startIcon={<Notifications />}
              >
                Notify Me
              </Button>
            </Box>

            {upcomingCamps.length > 0 ? (
              <List>
                {upcomingCamps.map((camp, index) => (
                  <React.Fragment key={camp.id}>
                    <ListItem alignItems="flex-start">
                      <ListItemIcon>
                        <Avatar sx={{ bgcolor: 'secondary.main' }}>
                          <LocalHospital />
                        </Avatar>
                      </ListItemIcon>
                      <ListItemText
                        primary={
                          <Typography variant="subtitle1" fontWeight="medium">
                            {camp.location}
                          </Typography>
                        }
                        secondary={
                          <Box sx={{ mt: 1 }}>
                            <Typography variant="body2" color="text.secondary">
                              {new Date(camp.date).toLocaleDateString()} • {camp.time}
                            </Typography>
                            <Typography variant="body2" color="primary">
                              Organized by {camp.organizer}
                            </Typography>
                          </Box>
                        }
                      />
                    </ListItem>
                    {index < upcomingCamps.length - 1 && <Divider variant="inset" component="li" />}
                  </React.Fragment>
                ))}
              </List>
            ) : (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Event sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
                <Typography variant="body1" color="text.secondary" gutterBottom>
                  No upcoming camps
                </Typography>
                <Typography variant="body2" color="text.secondary" paragraph>
                  Check back soon for new donation opportunities
                </Typography>
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>

      {/* Quick Actions */}
      <Box sx={{ mt: 4 }}>
        <Typography variant="h6" gutterBottom fontWeight="bold">
          Quick Actions
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} md={3}>
            <Button
              variant="contained"
              fullWidth
              size="large"
              startIcon={<Schedule />}
              onClick={() => navigate('/donor/profile')}
              sx={{ py: 2 }}
            >
              Schedule Donation
            </Button>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Button
              variant="outlined"
              fullWidth
              size="large"
              startIcon={<Bloodtype />}
              onClick={() => navigate('/donor/donations')}
              sx={{ py: 2 }}
            >
              Donation History
            </Button>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Button
              variant="outlined"
              fullWidth
              size="large"
              startIcon={<LocalHospital />}
              onClick={() => navigate('/blood-banks')}
              sx={{ py: 2 }}
            >
              Find Blood Banks
            </Button>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Button
              variant="outlined"
              fullWidth
              size="large"
              startIcon={<Notifications />}
              onClick={() => navigate('/donor/profile')}
              sx={{ py: 2 }}
            >
              Update Profile
            </Button>
          </Grid>
        </Grid>
      </Box>
    </Container>
  );
};

export default DonorDashboard;
