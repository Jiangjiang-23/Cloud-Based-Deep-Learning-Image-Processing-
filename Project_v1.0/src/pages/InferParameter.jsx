import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  LinearProgress,
  Button,
  Paper,
  AppBar,
  Toolbar,
  Avatar
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import Logout from '../pages/Logout.jsx';
import axios from 'axios';

function InferParameter({ token: propToken, setToken }) {
  const navigate = useNavigate();
  const [token] = useState(() => propToken || localStorage.getItem('token') || '');
  const [avatar, setAvatar] = useState(localStorage.getItem('avatar') || '');
  const [progress, setProgress] = useState(0);

  // Available history list and selected history
  const [histories, setHistories] = useState([]);
  const [selectedHistory, setSelectedHistory] = useState('');

  // Available Stage2 checkpoint files and selected file
  const [checkpoints, setCheckpoints] = useState([]);
  const [selectedCheckpoint, setSelectedCheckpoint] = useState('');

  // Fetch user avatar
  useEffect(() => {
    if (!token) return;
    axios.get('/api/profile', {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => {
      const avatarUrl = res.data.avatarUrl || '';
      setAvatar(avatarUrl);
      localStorage.setItem('avatar', avatarUrl);
    })
    .catch(err => console.error('Failed to fetch avatar:', err));
  }, [token]);

  // Fetch histories on mount
  useEffect(() => {
    if (!token) return;
    axios.get('/api/history-list', {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => setHistories(res.data.histories || []))
    .catch(err => console.error('Failed to fetch histories:', err));
  }, [token]);

  // Fetch Stage2 checkpoints when history changes
  useEffect(() => {
    if (!token || !selectedHistory) {
      setCheckpoints([]);
      return;
    }
    axios.get('/api/list-checkpoints', {
      headers: { Authorization: `Bearer ${token}` },
      params: { history_id: selectedHistory }
    })
    .then(res => setCheckpoints(res.data.checkpoints || []))
    .catch(err => console.error('Failed to fetch checkpoints:', err));
  }, [token, selectedHistory]);

  // Start Stage2 inference
  const handleStartInfer = () => {
    setProgress(0);
    const epoch = parseInt(selectedCheckpoint.replace('.pt', ''), 10);
    axios.post('/api/inference', {
      stage: 'stage2',
      history_id: selectedHistory,
      checkpoint_epoch: epoch
    }, {
      headers: { Authorization: `Bearer ${token}` }
    })
    .catch(err => console.error('Failed to start Stage2 inference:', err));

    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 1;
      });
    }, 80);
  };

  return (
    <Box>
      <AppBar position="static" sx={{ bgcolor: '#333' }}>
        <Toolbar>
          <Button
            onClick={() => navigate('/dashboard')}
            sx={{
              color: 'white',
              fontWeight: 'bold',
              textTransform: 'none',
              fontSize: '1.2rem'
            }}
          >
            Dashboard
          </Button>
          <Box sx={{ flexGrow: 1 }} />
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar
              alt="User Avatar"
              src={avatar || undefined}
              sx={{
                cursor: 'pointer',
                bgcolor: avatar ? 'transparent' : '#eee'
              }}
              onClick={() => navigate('/profile')}
            />
            {token && <Logout token={token} setToken={setToken} />}
          </Box>
        </Toolbar>
      </AppBar>

      <Box sx={{ p: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <Typography variant="h4" fontWeight="bold" gutterBottom>
            Infer Stage2 Parameters
          </Typography>
        </Box>

        <Box sx={{ maxWidth: 600, mx: 'auto' }}>
          {/* Select history first */}
          <FormControl fullWidth sx={{ mb: 3 }}>
            <InputLabel id="history-label">History</InputLabel>
            <Select
              labelId="history-label"
              value={selectedHistory}
              label="History"
              onChange={e => setSelectedHistory(e.target.value)}
            >
              {histories.map(h => (
                <MenuItem key={h} value={h}>
                  {h}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {/* Then select Stage2 checkpoint file */}
          <FormControl fullWidth sx={{ mb: 3 }}>
            <InputLabel id="checkpoint-label">Stage2 Checkpoint</InputLabel>
            <Select
              labelId="checkpoint-label"
              value={selectedCheckpoint}
              label="Stage2 Checkpoint"
              onChange={e => setSelectedCheckpoint(e.target.value)}
              disabled={!selectedHistory}
            >
              {checkpoints.map(cp => (
                <MenuItem key={cp} value={cp}>
                  {cp}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {/* Show selected .pt file */}
          {selectedCheckpoint && (
            <Typography textAlign="center" sx={{ mb: 2 }}>
              Selected file: {selectedCheckpoint}
            </Typography>
          )}

          <Paper
            elevation={2}
            sx={{
              height: 100,
              mb: 4,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'gray',
              fontWeight: 'bold'
            }}
          >
            Start Stage2 inference after selecting .pt file
          </Paper>

          <Box sx={{ mb: 2 }}>
            <Typography textAlign="center" variant="body1" gutterBottom>
              Inference Progress: {progress}%
            </Typography>
            <LinearProgress variant="determinate" value={progress} />
          </Box>

          <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2 }}>
            <Button
              variant="contained"
              size="large"
              sx={{
                width: 200,
                height: 56,
                fontSize: '18px',
                fontWeight: 'bold'
              }}
              onClick={handleStartInfer}
              disabled={!selectedHistory || !selectedCheckpoint}
            >
              Start Stage2 Inference
            </Button>
            <Button
              variant="contained"
              size="large"
              sx={{
                width: 200,
                height: 56,
                fontSize: '18px',
                fontWeight: 'bold'
              }}
              onClick={() => navigate('/TrainAndInfer')}
            >
              Back
            </Button>
            <Button
              variant="contained"
              size="large"
              sx={{
                width: 200,
                height: 56,
                fontSize: '18px',
                fontWeight: 'bold'
              }}
              onClick={() => navigate('/output')}
            >
              Continue
            </Button>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

export default InferParameter;
