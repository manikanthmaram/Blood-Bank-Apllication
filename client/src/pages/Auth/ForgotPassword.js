import React from 'react';
import { Link } from 'react-router-dom';
import { Container, Paper, Box, Typography, Button } from '@mui/material';
import PagePlaceholder from '../../components/UI/PagePlaceholder';

const ForgotPassword = () => (
  <Container maxWidth="sm" sx={{ py: 6 }}>
    <Paper elevation={3} sx={{ p: 4 }}>
      <PagePlaceholder title="Forgot Password" subtitle="Password reset will be available soon." />
      <Box sx={{ mt: 2, textAlign: 'center' }}>
        <Button component={Link} to="/login" variant="outlined">
          Back to Login
        </Button>
      </Box>
    </Paper>
  </Container>
);

export default ForgotPassword;
