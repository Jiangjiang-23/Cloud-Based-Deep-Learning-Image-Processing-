import React, { useState, useEffect, useRef } from 'react';
import {
  Container, Typography, Box, Paper, LinearProgress, Grid, Button,
  AppBar, Toolbar, Avatar
} from '@mui/material';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import FolderOpenIcon from '@mui/icons-material/FolderOpen';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Logout from '../pages/Logout.jsx';

const StartTask = ({ token: propToken }) => {
  const navigate = useNavigate();
  const lrInputRef = useRef();
  const hrInputRef = useRef();

  const [tokenState, setTokenState] = useState(() => propToken || localStorage.getItem('token') || '');
  const [avatar, setAvatar] = useState(localStorage.getItem('avatar') || '');
  const [lrFiles, setLrFiles] = useState(null);
  const [hrFiles, setHrFiles] = useState(null);
  const [lrProgress, setLrProgress] = useState(0);
  const [hrProgress, setHrProgress] = useState(0);
  const [lrFolderName, setLrFolderName] = useState('');
  const [hrFolderName, setHrFolderName] = useState('');
  const [isUploading, setIsUploading] = useState(false);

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
    if (!files || files.length === 0) return '';
    const fullPath = files[0].webkitRelativePath || files[0].name;
    const parts = fullPath.split('/');
    return parts.length > 1 ? parts[0] : files.length + ' files';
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
      setIsUploading(false);
      navigate(`/preview?history_id=${historyId}`);
    } catch (err) {
      alert('Upload failed.');
      setIsUploading(false);
      setLrProgress(0);
      setHrProgress(0);
      console.error('Upload error:', err);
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
    setIsUploading(true);
    await uploadAllFiles(lrFiles, hrFiles);
  };

  // 样式变量
  const uploadBtnStyle = {
    width: '100%',
    bgcolor: '#1976d2',
    color: '#fff',
    px: 2.5, py: 1.3,
    fontWeight: 700,
    borderRadius: 2.5,
    letterSpacing: 1.2,
    boxShadow: 2,
    mb: 1.5,
    '&:hover': { bgcolor: '#1565c0' },
    justifyContent: 'center',
    gap: 1.2
  };
  const folderNameStyle = {
    textAlign: 'center',
    fontWeight: 600,
    color: lrFolderName ? '#388e3c' : '#888',
    mt: 1, fontSize: 17, letterSpacing: 1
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
        <Typography variant="body2" align="center" sx={{ display: 'block', mt: -2, mb: 4, color: 'text.secondary' }}>
          • includes "TIFF files" and "scan settings.txt"
        </Typography>
        <Grid container spacing={6} justifyContent="center" alignItems="stretch" sx={{ mt: 6 }}>
          {/* Low Resolution */}
          <Grid item xs={12} md={5}>
            <Paper elevation={8} sx={{ p: 5, minHeight: 310, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <Typography variant="h5" gutterBottom>
                Low Resolution Folder
              </Typography>
              <Typography variant="body2" sx={{ fontSize: '0.75rem', mt: -1 }}>
                -- including "10um TIFF files" and "scan settings.txt"
              </Typography>
              <Button
                variant="contained"
                sx={uploadBtnStyle}
                startIcon={<FolderOpenIcon />}
                component="span"
                disabled={isUploading}
                onClick={() => lrInputRef.current && lrInputRef.current.click()}
              >
                {lrFolderName ? "Change Folder" : "Select Folder"}
              </Button>
              <input
                ref={lrInputRef}
                type="file"
                webkitdirectory="true"
                directory=""
                multiple
                onChange={handleLrChange}
                style={{ display: 'none' }}
                disabled={isUploading}
              />
              <Typography sx={folderNameStyle}>
                {lrFolderName || 'No folder selected'}
              </Typography>
              {isUploading && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="body2" sx={{ mb: 1 }}>
                    Processing
                  </Typography>
                  <LinearProgress variant="determinate" value={lrProgress} />
                </Box>
              )}
            </Paper>
          </Grid>

          {/* High Resolution */}
          <Grid item xs={12} md={5}>
            <Paper elevation={8} sx={{ p: 5, minHeight: 310, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <Typography variant="h5" gutterBottom>
                High Resolution Image Folder
              </Typography>
              <Typography variant="body2" sx={{ fontSize: '0.75rem', mt: -1 }}>
                -- including "2.4um TIFF files" and "scan settings.txt"
              </Typography>
              <Button
                variant="contained"
                sx={uploadBtnStyle}
                startIcon={<FolderOpenIcon />}
                component="span"
                disabled={isUploading}
                onClick={() => hrInputRef.current && hrInputRef.current.click()}
              >
                {hrFolderName ? "Change Folder" : "Select Folder"}
              </Button>
              <input
                ref={hrInputRef}
                type="file"
                webkitdirectory="true"
                directory=""
                multiple
                onChange={handleHrChange}
                style={{ display: 'none' }}
                disabled={isUploading}
              />
              <Typography sx={{
                ...folderNameStyle,
                color: hrFolderName ? '#388e3c' : '#888'
              }}>
                {hrFolderName || 'No folder selected'}
              </Typography>
              {isUploading && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="body2" sx={{ mb: 1 }}>
                    Processing
                  </Typography>
                  <LinearProgress variant="determinate" value={hrProgress} />
                </Box>
              )}
            </Paper>
          </Grid>
        </Grid>

        <Box display="flex" justifyContent="center" gap={4} mt={8}>
          <Button
            variant="contained"
            size="large"
            sx={{ px: 6, py: 1.8, fontSize: '1.2rem' }}
            onClick={handleStartUpload}
            disabled={isUploading}
            startIcon={<UploadFileIcon />}
          >
            {isUploading ? "Uploading..." : "UPLOAD FILES"}
          </Button>

          <Button
            variant="outlined"
            size="large"
            sx={{ px: 6, py: 1.8, fontSize: '1.2rem', borderWidth: 2 }}
            onClick={() => navigate('/history')}
            disabled={isUploading}
          >
            View History
          </Button>
        </Box>
      </Container>
    </Box>
  );
};

export default StartTask;
