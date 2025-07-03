import React, { useState, useEffect } from 'react';
import {
  Box, Button, Typography, Container, Grid,
  AppBar, Toolbar, Avatar, Paper
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import Logout from '../pages/Logout.jsx';
import axios from 'axios';

const Dashboard = ({ token: propToken, setToken }) => {
  const navigate = useNavigate();

  const [token] = useState(() => propToken || localStorage.getItem('token') || '');
  const [avatar, setAvatar] = useState(localStorage.getItem('avatar') || '');

  const [lrFiles, setLrFiles] = useState(null);
  const [hrFiles, setHrFiles] = useState(null);

  // ✅ 拉取 profile 获取 avatarUrl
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

  const handleLrUpload = (e) => setLrFiles(e.target.files);
  const handleHrUpload = (e) => setHrFiles(e.target.files);

  const extractFolderName = (files) => {
    if (!files || files.length === 0) return 'Unknown';
    const fullPath = files[0].webkitRelativePath || files[0].name;
    const parts = fullPath.split('/');
    return parts.length > 1 ? parts[0] : 'Unknown';
  };

  const handleStart = () => {
    if (!lrFiles || !hrFiles) {
      alert('Please upload both LR and HR folders before starting.');
      return;
    }

    const lrFolderName = extractFolderName(lrFiles);
    const hrFolderName = extractFolderName(hrFiles);
    const uploadProgress = 100;

    navigate('/start', {
      state: { lrFolderName, hrFolderName, uploadProgress }
    });
  };

  return (
    <Box>
      <AppBar position="static" sx={{ bgcolor: '#333' }}>
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 'bold' }}>
            Dashboard
          </Typography>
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

      <Container maxWidth="lg" sx={{ mt: 8 }}>
        <Typography variant="h4" align="center" gutterBottom>
          CT Super-Resolution Portal
        </Typography>
        <Typography variant="subtitle1" align="center" sx={{ mb: 6 }}>
          Upload your 3D Tiff stacks below
        </Typography>

        <Grid container spacing={6} justifyContent="center">
          <Grid item xs={12} md={6}>
            <Paper elevation={6} sx={{ p: 5, height: 240, borderRadius: 3 }}>
              <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" height="100%" gap={2}>
                <Typography variant="h6">Low Resolution Folder</Typography>
                <input type="file" webkitdirectory="true" directory="" multiple onChange={handleLrUpload} />
              </Box>
            </Paper>
          </Grid>

          <Grid item xs={12} md={6}>
            <Paper elevation={6} sx={{ p: 5, height: 240, borderRadius: 3 }}>
              <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" height="100%" gap={2}>
                <Typography variant="h6">High Resolution Folder</Typography>
                <input type="file" webkitdirectory="true" directory="" multiple onChange={handleHrUpload} />
              </Box>
            </Paper>
          </Grid>
        </Grid>

        <Box sx={{ mt: 6 }} />
        <Box display="flex" justifyContent="center" gap={5}>
          <Button
            variant="outlined"
            onClick={() => navigate('/history')}
            sx={{ px: 4, py: 1.5, fontSize: '1rem' }}
          >
            View Training History
          </Button>
          <Button
            variant="contained"
            onClick={handleStart}
            sx={{ px: 4, py: 1.5, fontSize: '1rem' }}
          >
            Start Super-Resolution
          </Button>
        </Box>
      </Container>
    </Box>
  );
};

export default Dashboard;
