import React, { useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Chip,
  Grid,
  LinearProgress,
  Paper,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Link,
} from '@mui/material';
import { Bloodtype, Warning } from '@mui/icons-material';
import {
  BLOOD_GROUPS,
  bloodGroupColors,
  getNationalInventory,
  getInventoryByCity,
  getStockStatus,
} from '../../data/mockData';

const Inventory = () => {
  const [tab, setTab] = useState(0);
  const national = useMemo(() => getNationalInventory(), []);
  const byCity = useMemo(() => getInventoryByCity(), []);

  const totalUnits = national.reduce((s, i) => s + i.units, 0);
  const criticalGroups = national.filter((i) => i.percentage < 30);

  return (
    <Box>
      <Typography variant="h4" fontWeight="bold" gutterBottom>
        Blood Inventory
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Nationwide stock aggregated from {byCity.length} blood banks across India
      </Typography>

      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={4}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <Bloodtype sx={{ fontSize: 40, color: 'error.main', mb: 1 }} />
              <Typography variant="h4" fontWeight="bold">
                {totalUnits.toLocaleString()}
              </Typography>
              <Typography color="text.secondary">Total units nationwide</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <Typography variant="h4" fontWeight="bold" color="success.main">
                {BLOOD_GROUPS.length}
              </Typography>
              <Typography color="text.secondary">Blood groups tracked</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card sx={{ bgcolor: criticalGroups.length ? 'error.light' : 'background.paper' }}>
            <CardContent sx={{ textAlign: 'center' }}>
              <Warning sx={{ fontSize: 40, color: 'error.main', mb: 1 }} />
              <Typography variant="h4" fontWeight="bold" color="error.main">
                {criticalGroups.length}
              </Typography>
              <Typography color="text.secondary">Groups at critical level</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Paper sx={{ mb: 3 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)}>
          <Tab label="National summary" />
          <Tab label="By blood bank" />
        </Tabs>
      </Paper>

      {tab === 0 && (
        <Grid container spacing={3}>
          {national.map((item) => {
            const status = getStockStatus(item.percentage);
            return (
              <Grid item xs={12} sm={6} md={3} key={item.bloodGroup}>
                <Card sx={{ height: '100%' }}>
                  <CardContent>
                    <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        mb: 1,
                      }}
                    >
                      <Typography variant="h5" fontWeight="bold">
                        {item.bloodGroup}
                      </Typography>
                      <Chip label={status.label} size="small" color={status.color} />
                    </Box>
                    <Typography variant="h4" fontWeight="bold" sx={{ mb: 0.5 }}>
                      {item.units}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      of {item.capacity} capacity ({item.percentage}%)
                    </Typography>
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
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}

      {tab === 1 && (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Blood bank</TableCell>
                <TableCell>City</TableCell>
                <TableCell>State</TableCell>
                <TableCell align="right">Total units</TableCell>
                {BLOOD_GROUPS.map((g) => (
                  <TableCell key={g} align="center" sx={{ minWidth: 48 }}>
                    {g}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {byCity.map((row) => (
                <TableRow key={row.id} hover>
                  <TableCell>
                    <Link component={RouterLink} to={`/blood-banks/${row.id}`} underline="hover">
                      {row.name}
                    </Link>
                  </TableCell>
                  <TableCell>{row.city}</TableCell>
                  <TableCell>{row.state}</TableCell>
                  <TableCell align="right">
                    <strong>{row.totalUnits}</strong>
                  </TableCell>
                  {row.inventory.map((item) => {
                    const status = getStockStatus(item.percentage);
                    return (
                      <TableCell key={item.bloodGroup} align="center">
                        <Chip
                          label={item.units}
                          size="small"
                          color={status.color}
                          variant={item.percentage < 30 ? 'filled' : 'outlined'}
                        />
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
};

export default Inventory;
