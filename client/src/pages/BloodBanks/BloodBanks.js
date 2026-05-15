import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Chip,
  Grid,
  InputAdornment,
  TextField,
  Typography,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Rating,
} from '@mui/material';
import {
  Search,
  LocationOn,
  Phone,
  AccessTime,
  Bloodtype,
  ArrowForward,
} from '@mui/icons-material';
import { bloodBanks } from '../../data/mockData';

const BloodBanks = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('all');

  const states = useMemo(
    () => [...new Set(bloodBanks.map((b) => b.state))].sort(),
    []
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bloodBanks.filter((bank) => {
      const matchesState = stateFilter === 'all' || bank.state === stateFilter;
      const matchesSearch =
        !q ||
        bank.name.toLowerCase().includes(q) ||
        bank.city.toLowerCase().includes(q) ||
        bank.state.toLowerCase().includes(q) ||
        bank.address.toLowerCase().includes(q);
      return matchesState && matchesSearch;
    });
  }, [search, stateFilter]);

  const totalUnits = (bank) =>
    bank.inventory.reduce((sum, item) => sum + item.units, 0);

  return (
    <Box>
      <Typography variant="h4" fontWeight="bold" gutterBottom>
        Blood Banks Across India
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        {bloodBanks.length} registered blood banks with live stock indicators
      </Typography>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} md={8}>
          <TextField
            fullWidth
            placeholder="Search by name, city, or address..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search color="action" />
                </InputAdornment>
              ),
            }}
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <FormControl fullWidth>
            <InputLabel>State</InputLabel>
            <Select
              value={stateFilter}
              label="State"
              onChange={(e) => setStateFilter(e.target.value)}
            >
              <MenuItem value="all">All states</MenuItem>
              {states.map((state) => (
                <MenuItem key={state} value={state}>
                  {state}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
      </Grid>

      {filtered.length === 0 ? (
        <Typography color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>
          No blood banks match your search.
        </Typography>
      ) : (
        <Grid container spacing={3}>
          {filtered.map((bank) => (
            <Grid item xs={12} md={6} key={bank.id}>
              <Card
                sx={{
                  height: '100%',
                  transition: 'box-shadow 0.2s',
                  '&:hover': { boxShadow: 4 },
                }}
              >
                <CardContent>
                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      mb: 1,
                    }}
                  >
                    <Typography variant="h6" fontWeight="bold">
                      {bank.name}
                    </Typography>
                    {bank.is24x7 && (
                      <Chip label="24×7" size="small" color="error" />
                    )}
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
                    <Rating value={bank.rating} precision={0.1} readOnly size="small" />
                    <Typography variant="caption" color="text.secondary">
                      ({bank.rating})
                    </Typography>
                  </Box>

                  <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', mb: 1 }}>
                    <LocationOn fontSize="small" color="primary" sx={{ mt: 0.3 }} />
                    <Typography variant="body2" color="text.secondary">
                      {bank.address}, {bank.city}, {bank.state} – {bank.pincode}
                    </Typography>
                  </Box>

                  <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Phone fontSize="small" color="action" />
                      <Typography variant="body2">{bank.phone}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <AccessTime fontSize="small" color="action" />
                      <Typography variant="body2">{bank.hours}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Bloodtype fontSize="small" color="error" />
                      <Typography variant="body2" fontWeight="medium">
                        {totalUnits(bank)} units in stock
                      </Typography>
                    </Box>
                  </Box>

                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 2 }}>
                    {bank.inventory.slice(0, 4).map((item) => (
                      <Chip
                        key={item.bloodGroup}
                        label={`${item.bloodGroup}: ${item.units}`}
                        size="small"
                        variant="outlined"
                      />
                    ))}
                    <Chip label="+4 more" size="small" variant="outlined" />
                  </Box>

                  <Button
                    endIcon={<ArrowForward />}
                    onClick={() => navigate(`/blood-banks/${bank.id}`)}
                  >
                    View details & inventory
                  </Button>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
};

export default BloodBanks;
