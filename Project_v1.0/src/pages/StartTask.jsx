import React, { useEffect, useState } from 'react';
import {
  Container, Typography, Box, Paper, LinearProgress, Grid, Button,
  AppBar, Toolbar, Avatar
} from '@mui/material';
import { useLocation, useNavigate } from 'react-router-dom';
import Logout from '../pages/Logout.jsx';
import axios from 'axios';

const StartTask = ({ token: propToken, setToken }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { lrFolderName, hrFolderName, uploadProgress } = location.state || {};

  const [token] = useState(() => propToken || localStorage.getItem('token') || '');
  const [avatar, setAvatar] = useState(localStorage.getItem('avatar') || '');

  useEffect(() => {
    const fetchAvatar = async () => {
      try {
        const res = await axios.get('http://localhost:5005/api/profile', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const avatarUrl = res.data.avatarUrl || '';
        setAvatar(avatarUrl);
        localStorage.setItem('avatar', avatarUrl);
      } catch (err) {
        console.error("Failed to fetch avatar:", err);
      }
    };
    if (token) fetchAvatar();
  }, [token]);

  return (
    <Box>
      {/* 顶部导航栏 */}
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

      {/* 内容区域 */}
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
    </Box>
  );
};

export default StartTask;
