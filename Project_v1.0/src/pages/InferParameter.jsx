import React, { useState } from 'react';
import {
  Box,
  Typography,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  LinearProgress,
  Button,
  Paper
} from '@mui/material';

function InferParameter() {
  const [progress, setProgress] = useState(0);

  // Start simulated inference
  const handleStartInfer = () => {
    setProgress(0);
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 1;
      });
    }, 80); // Simulate progress increase
  };

  return (
<Box sx={{ p: 4 }}>
  {/* Title */}
    <Box sx={{ display: 'flex', justifyContent: 'center' }}>
        <Typography variant="h4" fontWeight="bold" gutterBottom>
        Infer Parameter
        </Typography>
    </Box>

    {/* Limit max width and center content */}
    <Box sx={{ maxWidth: 600, mx: 'auto' }}>
        {/* Container 1: Weight dropdown menu */}
        <FormControl fullWidth sx={{ mb: 3 }}>
        <InputLabel id="weight-label">Weight</InputLabel>
        <Select
            labelId="weight-label"
            label="Weight"
            defaultValue=""
        >
            <MenuItem value="option1">Option 1</MenuItem>
            <MenuItem value="option2">Option 2</MenuItem>
        </Select>
        </FormControl>

        {/* Container 2: Select LR */}
        <FormControl fullWidth sx={{ mb: 3 }}>
        <InputLabel id="lr-label">Select LR</InputLabel>
        <Select
            labelId="lr-label"
            label="Select LR"
            defaultValue=""
        >
            <MenuItem value="lr1">LR 1</MenuItem>
            <MenuItem value="lr2">LR 2</MenuItem>
        </Select>
        </FormControl>

        {/* Container 3: Placeholder */}
        <Paper
        elevation={2}
        sx={{
            height: 100,
            mb: 4,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'gray',
            fontWeight: 'bold',
        }}
        >
        Placeholder for Container 3
        </Paper>

        {/* Progress bar area */}
        <Box sx={{ mb: 2 }}>
        <Typography textAlign="center" variant="body1" gutterBottom>
            Inference Progress: {progress}%
        </Typography>
        <LinearProgress variant="determinate" value={progress} />
        </Box>
    </Box>

    {/* Centered button (unchanged) */}
    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
        <Button
        variant="contained"
        color="primary"
        size="large"
        sx={{
            width: 220,
            height: 56,
            fontSize: '18px',
            fontWeight: 'bold',
        }}
        onClick={handleStartInfer}
        >
        Start Infer
        </Button>
    </Box>
</Box>
  );
}

export default InferParameter;
