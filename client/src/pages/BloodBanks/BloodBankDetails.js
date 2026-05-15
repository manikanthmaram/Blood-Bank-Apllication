import React from 'react';
import { useParams } from 'react-router-dom';
import PagePlaceholder from '../../components/UI/PagePlaceholder';

const BloodBankDetails = () => {
  const { id } = useParams();
  return <PagePlaceholder title="Blood Bank Details" subtitle={`Blood bank ID: ${id}`} />;
};

export default BloodBankDetails;
