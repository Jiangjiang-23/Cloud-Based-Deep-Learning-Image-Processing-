import React from 'react';
import {
  Container, Typography, Box, Paper, LinearProgress, Grid, Button
} from '@mui/material';
import { useLocation, useNavigate } from 'react-router-dom';

const StartTask = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { lrFolderName, hrFolderName, uploadProgress } = location.state || {};

  return (
    <Container maxWidth="xl" sx={{ mt: 8 }}>
      <Typography variant="h3" align="center" gutterBottom>
        Upload Summary
      </Typography>

      <Grid container spacing={6} justifyContent="center" alignItems="stretch" sx={{ mt: 6 }}>
        {/* LR Block */}
        <Grid item xs={12} md={5}>
          <Paper elevation={8} sx={{ p: 5, minHeight: 250, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <Box>
              <Typography variant="h5" gutterBottom>
                Low Resolution Folder
              </Typography>
              <Typography variant="body1" sx={{ mb: 3 }}>
                {lrFolderName || 'N/A'}
              </Typography>
            </Box>
            <Box>
              <Typography variant="body2" sx={{ mb: 1 }}>
                Upload Progress
              </Typography>
              <LinearProgress variant="determinate" value={uploadProgress || 100} />
            </Box>
          </Paper>
        </Grid>

        {/* HR Block */}
        <Grid item xs={12} md={5}>
          <Paper elevation={8} sx={{ p: 5, minHeight: 250, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <Box>
              <Typography variant="h5" gutterBottom>
                High Resolution Folder
              </Typography>
              <Typography variant="body1" sx={{ mb: 3 }}>
                {hrFolderName || 'N/A'}
              </Typography>
            </Box>
            <Box>
              <Typography variant="body2" sx={{ mb: 1 }}>
                Upload Progress
              </Typography>
              <LinearProgress variant="determinate" value={uploadProgress || 100} />
            </Box>
          </Paper>
        </Grid>
      </Grid>

      {/* Start Preview Button */}
      <Box display="flex" justifyContent="center" mt={8}>
        <Button
          variant="contained"
          size="large"
          sx={{ px: 6, py: 1.8, fontSize: '1.2rem' }}
          onClick={() => navigate('/preview')}
        >
          START PREVIEW
        </Button>
      </Box>
    </Container>
  );
};

export default StartTask;
