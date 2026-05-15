import React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  LinearProgress,
  Typography,
  Rating,
  Divider,
} from '@mui/material';
import {
  ArrowBack,
  LocationOn,
  Phone,
  Email,
  AccessTime,
  Bloodtype,
} from '@mui/icons-material';
import {
  getBloodBankById,
  bloodGroupColors,
  getStockStatus,
} from '../../data/mockData';

const BloodBankDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const bank = getBloodBankById(id);

  if (!bank) {
    return (
      <Box sx={{ textAlign: 'center', py: 6 }}>
        <Typography variant="h5" gutterBottom>
          Blood bank not found
        </Typography>
        <Button component={Link} to="/blood-banks" startIcon={<ArrowBack />}>
          Back to blood banks
        </Button>
      </Box>
    );
  }

  const totalUnits = bank.inventory.reduce((s, i) => s + i.units, 0);

  return (
    <Box>
      <Button
        startIcon={<ArrowBack />}
        onClick={() => navigate('/blood-banks')}
        sx={{ mb: 2 }}
      >
        Back to blood banks
      </Button>

      <Grid container spacing={3}>
        <Grid item xs={12} md={5}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="h5" fontWeight="bold">
                  {bank.name}
                </Typography>
                {bank.is24x7 && <Chip label="24×7" color="error" size="small" />}
              </Box>

              <Rating value={bank.rating} precision={0.1} readOnly sx={{ mb: 2 }} />

              <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', mb: 1.5 }}>
                <LocationOn color="primary" />
                <Typography variant="body2" color="text.secondary">
                  {bank.address}
                  <br />
                  {bank.city}, {bank.state} – {bank.pincode}
                  <br />
                  India
                </Typography>
              </Box>

              <Divider sx={{ my: 2 }} />

              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mb: 1 }}>
                <Phone fontSize="small" />
                <Typography variant="body2">{bank.phone}</Typography>
              </Box>
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mb: 1 }}>
                <Email fontSize="small" />
                <Typography variant="body2">{bank.email}</Typography>
              </Box>
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mb: 1 }}>
                <AccessTime fontSize="small" />
                <Typography variant="body2">{bank.hours}</Typography>
              </Box>
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                <Bloodtype fontSize="small" color="error" />
                <Typography variant="body2" fontWeight="medium">
                  {totalUnits} total units available
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={7}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight="bold" gutterBottom>
                Blood inventory at this centre
              </Typography>
              {bank.inventory.map((item) => {
                const status = getStockStatus(item.percentage);
                return (
                  <Box key={item.bloodGroup} sx={{ mb: 2.5 }}>
                    <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        mb: 0.5,
                      }}
                    >
                      <Typography fontWeight="medium">{item.bloodGroup}</Typography>
                      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                        <Typography variant="body2" color="text.secondary">
                          {item.units} / {item.capacity} units
                        </Typography>
                        <Chip label={status.label} size="small" color={status.color} />
                      </Box>
                    </Box>
                    <LinearProgress
                      variant="determinate"
                      value={item.percentage}
                      sx={{
                        height: 10,
                        borderRadius: 5,
                        bgcolor: 'grey.200',
                        '& .MuiLinearProgress-bar': {
                          bgcolor: bloodGroupColors[item.bloodGroup],
                        },
                      }}
                    />
                  </Box>
                );
              })}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default BloodBankDetails;
