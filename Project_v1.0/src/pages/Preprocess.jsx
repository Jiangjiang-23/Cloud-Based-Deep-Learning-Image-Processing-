import React, { useState, useEffect } from 'react';
import {
  Box, Button, Typography, Container, Grid,
  AppBar, Toolbar, Avatar, Paper, FormControl,
  InputLabel, Select, MenuItem
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import Logout from '../pages/Logout.jsx';
import axios from 'axios';

const Preprocess = ({ token: propToken, setToken }) => {
  const navigate = useNavigate();
  const [token] = useState(() => propToken || localStorage.getItem('token') || '');
  const [avatar, setAvatar] = useState(localStorage.getItem('avatar') || '');

  const [option, setOption] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (token) {
      axios.get('http://localhost:5005/api/profile', {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => {
        const avatarUrl = res.data.avatarUrl || '';
        setAvatar(avatarUrl);
        localStorage.setItem('avatar', avatarUrl);
      })
      .catch(console.error);
    }
  }, [token]);

  const handleOptionChange = (e) => {
    setOption(e.target.value);
  };

  // ✅ 点击 Continue 时先调用 /run_preprocess，再跳转
  const handleContinue = async () => {
    setLoading(true);
    setError('');
    try {
      await axios.post('http://localhost:5005/api/run_preprocess', {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      navigate('/TrainAndInfer');
    } catch (err) {
      const msg = err.response?.data?.error || 'Preprocess failed.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <AppBar position="static" sx={{ bgcolor: '#333' }}>
        <Toolbar>
          <Typography
            variant="h6"
            sx={{ flexGrow: 1, cursor: 'pointer' }}
            onClick={() => navigate('/dashboard')}
          >
            Dashboard
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar
              alt="User Avatar"
              src={avatar || undefined}
              sx={{ cursor: 'pointer', bgcolor: avatar ? 'transparent' : '#eee' }}
              onClick={() => navigate('/profile')}
            />
            {token && <Logout token={token} setToken={setToken} />}
          </Box>
        </Toolbar>
      </AppBar>

      <Container maxWidth="md" sx={{ mt: 8 }}>
        <Grid container spacing={4} justifyContent="center">
          <Grid item xs={12} md={6}>
            <Paper
              elevation={4}
              sx={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <Typography>Preview Box 1</Typography>
            </Paper>
          </Grid>
          <Grid item xs={12} md={6}>
            <Paper
              elevation={4}
              sx={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <Typography>Preview Box 2</Typography>
            </Paper>
          </Grid>
        </Grid>

        {/* 选项选择 */}
        <Box sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}>
          <FormControl sx={{ minWidth: 200 }}>
            <InputLabel id="preprocess-option-label">Option</InputLabel>
            <Select
              labelId="preprocess-option-label"
              value={option}
              label="Option"
              onChange={handleOptionChange}
            >
              <MenuItem value="opt1">Option 1</MenuItem>
              <MenuItem value="opt2">Option 2</MenuItem>
              <MenuItem value="opt3">Option 3</MenuItem>
            </Select>
          </FormControl>
        </Box>

        {/* 继续按钮 */}
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <Button variant="contained" onClick={handleContinue} disabled={loading}>
            {loading ? 'Processing...' : 'Continue'}
          </Button>
        </Box>

        {/* 错误提示 */}
        {error && (
          <Typography color="error" align="center" sx={{ mt: 2 }}>
            {error}
          </Typography>
        )}
      </Container>
    </Box>
  );
};

export default Preprocess;