import React, { useState, useEffect } from 'react';
import {
  Container, Typography, Box, Paper, LinearProgress, Grid, Button,
  AppBar, Toolbar, Avatar
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Logout from '../pages/Logout.jsx';

const StartTask = ({ token: propToken, setToken }) => {
  const navigate = useNavigate();
  const [token] = useState(() => propToken || localStorage.getItem('token') || '');
  const [avatar, setAvatar] = useState(localStorage.getItem('avatar') || '');

  // 拉取头像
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

  const [lrFiles, setLrFiles] = useState(null);
  const [hrFiles, setHrFiles] = useState(null);

  const [lrProgress, setLrProgress] = useState(0);
  const [hrProgress, setHrProgress] = useState(0);

  const [lrFolderName, setLrFolderName] = useState('');
  const [hrFolderName, setHrFolderName] = useState('');

  const extractFolderName = (files) => {
    if (!files || files.length === 0) return 'Unknown';
    const fullPath = files[0].webkitRelativePath || files[0].name;
    const parts = fullPath.split('/');
    return parts.length > 1 ? parts[0] : 'Unknown';
  };

  const uploadAllFiles = async (lrFiles, hrFiles) => {
    const formData = new FormData();
    if (lrFiles) {
      for (let file of lrFiles) {
        formData.append('lr', file);
      }
    }
    if (hrFiles) {
      for (let file of hrFiles) {
        formData.append('hr', file);
      }
    }

    try {
      await axios.post('http://localhost:5005/api/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`
        },
        onUploadProgress: (event) => {
          const percent = Math.round((event.loaded * 100) / event.total);
          // 同时更新 LR 和 HR 进度条（简单起见）
          setLrProgress(percent);
          setHrProgress(percent);
        }
      });
      alert('Upload successful!');
      // 上传成功后跳转预览页
      navigate('/preview', { state: { lrFolderName, hrFolderName } });
    } catch (err) {
      console.error('Upload failed:', err);
      alert('Upload failed.');
      setLrProgress(0);
      setHrProgress(0);
    }
  };

  const handleLrChange = (e) => {
    const files = e.target.files;
    setLrFiles(files);
    const folderName = extractFolderName(files);
    setLrFolderName(folderName);
    setLrProgress(0);
  };

  const handleHrChange = (e) => {
    const files = e.target.files;
    setHrFiles(files);
    const folderName = extractFolderName(files);
    setHrFolderName(folderName);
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
      {/* 顶部导航栏 */}
      <AppBar position="static" sx={{ bgcolor: '#333' }}>
        <Toolbar>
          <Box
            sx={{ flexGrow: 1, cursor: 'pointer' }}
            onClick={() => navigate('/dashboard')}
            role="button"
            tabIndex={0}
            onKeyPress={(e) => {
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
            {token && <Logout token={token} setToken={setToken} />}
          </Box>
        </Toolbar>
      </AppBar>

      {/* 主体内容 */}
      <Container maxWidth="xl" sx={{ mt: 8 }}>
        <Typography variant="h3" align="center" gutterBottom>
          Upload TIFF Folders
        </Typography>

        <Grid container spacing={6} justifyContent="center" alignItems="stretch" sx={{ mt: 6 }}>
          {/* LR Block */}
          <Grid item xs={12} md={5}>
            <Paper elevation={8} sx={{ p: 5, minHeight: 300, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <Box>
                <Typography variant="h5" gutterBottom>
                  Low Resolution Folder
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

          {/* HR Block */}
          <Grid item xs={12} md={5}>
            <Paper elevation={8} sx={{ p: 5, minHeight: 300, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <Box>
                <Typography variant="h5" gutterBottom>
                  High Resolution Folder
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

        {/* 上传按钮 */}
        <Box display="flex" justifyContent="center" mt={8}>
          <Button
            variant="contained"
            size="large"
            sx={{ px: 6, py: 1.8, fontSize: '1.2rem' }}
            onClick={handleStartUpload}
          >
            UPLOAD FILES
          </Button>
        </Box>
      </Container>
    </Box>
  );
};

export default StartTask;