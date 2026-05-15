import React from 'react';
import { Container, Typography, Box } from '@mui/material';

const PagePlaceholder = ({ title, subtitle }) => (
  <Container maxWidth="lg" sx={{ py: 4 }}>
    <Box>
      <Typography variant="h4" component="h1" gutterBottom>
        {title}
      </Typography>
      <Typography color="text.secondary">
        {subtitle || 'This section is under development.'}
      </Typography>
    </Box>
  </Container>
);

export default PagePlaceholder;
