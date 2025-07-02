import React, { useState } from 'react';
import {
  Box,
  Typography,
  Button,
  LinearProgress,
  Paper
} from '@mui/material';

function TrainPreview() {
  const [epoch, setEpoch] = useState(0); // Current epoch
  const maxEpoch = 100; // Maximum epoch, can be adjusted as needed

  // Simulate training progress (can be replaced with actual request logic)
  const handleStartTraining = () => {
    setEpoch(0);
    const interval = setInterval(() => {
      setEpoch((prev) => {
        if (prev >= maxEpoch) {
          clearInterval(interval);
          return maxEpoch;
        }
        return prev + 1;
      });
    }, 100); // Increase one epoch every 100ms
  };

  return (
    <Box sx={{ p: 4 }}>
      {/* Title */}
      {/* <Typography variant="h4" fontWeight="bold" gutterBottom>
        Training Preview
      </Typography> */}
        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
            <Typography variant="h4" fontWeight="bold" gutterBottom>
                Training Preview
            </Typography>
        </Box>

      {/* Image container area */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: 4,
          my: 4,
        }}
      >
        {/* Single container component (LR, SR, HR) */}
        {['LR', 'SR', 'HR'].map((label) => (
          <Paper
            key={label}
            elevation={3}
            sx={{
              // flex: 1,
              width: 500,
              height: 400,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 18,
              fontWeight: 'bold',
              color: 'gray',
            }}
          >
            {label}
          </Paper>
        ))}
      </Box>

      {/* Training progress display */}
      <Box sx={{ mb: 2 }}>
        <Typography variant="body1" gutterBottom>
          Epoch Progress: {epoch} / {maxEpoch}
        </Typography>
        <LinearProgress
          variant="determinate"
          value={(epoch / maxEpoch) * 100}
        />
      </Box>

      {/* Start training button */}
      {/* <Button
        variant="contained"
        color="primary"
        onClick={handleStartTraining}
      >
        Training Start
      </Button> */}
      <Box sx={{ display: 'flex', justifyContent: 'center' }}>
        <Button variant="contained" color="primary" onClick={handleStartTraining}
        sx={{
            width: 200,
            height: 56,
            fontSize: '18px',
          }}
        >
            Training Start
        </Button>
      </Box>

    </Box>
  );
}

export default TrainPreview;
