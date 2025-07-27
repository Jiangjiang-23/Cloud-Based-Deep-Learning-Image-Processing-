import React, { useState, useEffect } from 'react';
import {
  Container, Typography, Box, Paper, LinearProgress, Grid, Button,
  AppBar, Toolbar, Avatar
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Logout from '../pages/Logout.jsx';

const StartTask = ({ token: propToken }) => {
  const navigate = useNavigate();


  const [tokenState, setTokenState] = useState(() => propToken || localStorage.getItem('token') || '');
  const [avatar, setAvatar] = useState(localStorage.getItem('avatar') || '');
  const [lrFiles, setLrFiles] = useState(null);
  const [hrFiles, setHrFiles] = useState(null);
  const [lrProgress, setLrProgress] = useState(0);
  const [hrProgress, setHrProgress] = useState(0);
  const [lrFolderName, setLrFolderName] = useState('');
  const [hrFolderName, setHrFolderName] = useState('');

  useEffect(() => {
    if (!tokenState) {
      navigate('/login');
    }
  }, [tokenState, navigate]);

  useEffect(() => {
    const fetchAvatar = async () => {
      try {
        const res = await axios.get('/api/profile', {
          headers: { Authorization: `Bearer ${tokenState}` }
        });
        const avatarUrl = res.data.avatarUrl || '';
        setAvatar(avatarUrl);
        localStorage.setItem('avatar', avatarUrl);
      } catch (err) {
        console.error("Failed to fetch avatar:", err);
      }
    };
    if (tokenState) fetchAvatar();
  }, [tokenState]);

  const extractFolderName = (files) => {
    if (!files || files.length === 0) return 'Unknown';
    const fullPath = files[0].webkitRelativePath || files[0].name;
    const parts = fullPath.split('/');
    return parts.length > 1 ? parts[0] : 'Unknown';
  };

  const uploadAllFiles = async (lrFiles, hrFiles) => {
    const formData = new FormData();
    if (lrFiles) for (let file of lrFiles) formData.append('lr', file);
    if (hrFiles) for (let file of hrFiles) formData.append('hr', file);

    try {
      const res = await axios.post('/api/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${tokenState}`
        },
        onUploadProgress: (event) => {
          const percent = Math.round((event.loaded * 100) / event.total);
          setLrProgress(percent);
          setHrProgress(percent);
        }
      });
      const historyId = res.data.history_id;
      alert('Upload successful!');
      navigate(`/preview?history_id=${historyId}`);
    } catch (err) {
      alert('Upload failed.');
      console.error('Upload error:', err);
      setLrProgress(0);
      setHrProgress(0);
    }
  };

  const handleLrChange = (e) => {
    const files = e.target.files;
    setLrFiles(files);
    setLrFolderName(extractFolderName(files));
    setLrProgress(0);
  };

  const handleHrChange = (e) => {
    const files = e.target.files;
    setHrFiles(files);
    setHrFolderName(extractFolderName(files));
    setHrProgress(0);
  };

  const handleStartUpload = async () => {
    if (!lrFiles || !hrFiles) {
      alert('Please select both LR and HR folders before uploading.');
      return;
    }
    setLrProgress(0);
    setHrProgress(0);
    await uploadAllFiles(lrFiles, hrFiles);
  };

  return (
    <Box>
      <AppBar position="static" sx={{ bgcolor: '#333' }}>
        <Toolbar>
          <Box
            sx={{ flexGrow: 1, cursor: 'pointer' }}
            onClick={() => navigate('/dashboard')}
            role="button"
            tabIndex={0}
            onKeyPress={e => {
              if (e.key === 'Enter' || e.key === ' ') navigate('/dashboard');
            }}
          >
            <Typography variant="h6" sx={{ fontWeight: 'bold', userSelect: 'none' }}>
              Dashboard
            </Typography>
          </Box>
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
            {tokenState && <Logout token={tokenState} setToken={setTokenState} />}
          </Box>
        </Toolbar>
      </AppBar>

      <Container maxWidth="xl" sx={{ mt: 8 }}>
        <Typography variant="h3" align="center" gutterBottom>
          Upload TIFF Folders
        </Typography>

        <Grid container spacing={6} justifyContent="center" alignItems="stretch" sx={{ mt: 6 }}>
          <Grid item xs={12} md={5}>
            <Paper elevation={8} sx={{ p: 5, minHeight: 300, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <Box>
                <Typography variant="h5" gutterBottom>
                  High Resolution Image Folder
                </Typography>
                <Typography variant="body2" sx={{ fontSize: '0.75rem', mt: -1 }}>
                  -- including "2.4um TIFF files" and "scan settings.txt"
                </Typography>
                <input
                  type="file"
                  webkitdirectory="true"
                  directory=""
                  multiple
                  onChange={handleLrChange}
                />
                <Typography variant="body1" sx={{ mt: 2 }}>
                  {lrFolderName || 'No folder selected'}
                </Typography>
              </Box>
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" sx={{ mb: 1 }}>
                  Upload Progress
                </Typography>
                <LinearProgress variant="determinate" value={lrProgress} />
              </Box>
            </Paper>
          </Grid>

          <Grid item xs={12} md={5}>
            <Paper elevation={8} sx={{ p: 5, minHeight: 300, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <Box>
                <Typography variant="h5" gutterBottom>
                  Low Resolution Image Folder
                </Typography>
                <Typography variant="body2" sx={{ fontSize: '0.75rem', mt: -1 }}>
                  -- including "10um TIFF files" and "scan settings.txt"
                </Typography>
                <input
                  type="file"
                  webkitdirectory="true"
                  directory=""
                  multiple
                  onChange={handleHrChange}
                />
                <Typography variant="body1" sx={{ mt: 2 }}>
                  {hrFolderName || 'No folder selected'}
                </Typography>
              </Box>
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" sx={{ mb: 1 }}>
                  Upload Progress
                </Typography>
                <LinearProgress variant="determinate" value={hrProgress} />
              </Box>
            </Paper>
          </Grid>
        </Grid>

        <Box display="flex" justifyContent="center" gap={4} mt={8}>
          <Button
            variant="contained"
            size="large"
            sx={{ px: 6, py: 1.8, fontSize: '1.2rem' }}
            onClick={handleStartUpload}
          >
            UPLOAD FILES
          </Button>

          <Button
            variant="outlined"
            size="large"
            sx={{ px: 6, py: 1.8, fontSize: '1.2rem', borderWidth: 2 }}
            onClick={() => navigate('/history')}
          >
            View History
          </Button>
        </Box>
      </Container>
    </Box>
  );
};

export default StartTask;
