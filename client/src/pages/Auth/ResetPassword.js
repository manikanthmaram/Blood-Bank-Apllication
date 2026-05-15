import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { Container, Paper, Box, Button } from '@mui/material';
import PagePlaceholder from '../../components/UI/PagePlaceholder';

const ResetPassword = () => {
  const { token } = useParams();
  return (
    <Container maxWidth="sm" sx={{ py: 6 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <PagePlaceholder title="Reset Password" subtitle={`Token: ${token}`} />
        <Box sx={{ mt: 2, textAlign: 'center' }}>
          <Button component={Link} to="/login" variant="outlined">
            Back to Login
          </Button>
        </Box>
      </Paper>
    </Container>
  );
};

export default ResetPassword;
