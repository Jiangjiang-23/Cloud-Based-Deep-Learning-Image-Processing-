import React, { useState } from 'react';
import {
  Box, Button, Typography, Container, Grid,
  AppBar, Toolbar, Avatar, Paper
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import Logout from '../pages/Logout.jsx';

const Dashboard = ({ token: propToken, setToken }) => {
  const navigate = useNavigate();
  const [token] = useState(() => propToken || localStorage.getItem('token') || '');

  const [lrFiles, setLrFiles] = useState(null);
  const [hrFiles, setHrFiles] = useState(null);

  const handleLrUpload = (e) => {
    setLrFiles(e.target.files);
  };

  const handleHrUpload = (e) => {
    setHrFiles(e.target.files);
  };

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
      {/* 顶部导航栏 */}
      <AppBar position="static" sx={{ bgcolor: '#333' }}>
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 'bold' }}>
            Dashboard
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar
              alt="User Avatar"
              src={token ? 'https://i.pravatar.cc/150?img=3' : ''}
              sx={{ cursor: 'pointer', bgcolor: token ? 'default' : '#eee' }}
              onClick={() => navigate('/profile')}
            />
            {token && <Logout token={token} setToken={setToken} />}
          </Box>
        </Toolbar>
      </AppBar>

      {/* 主体内容 */}
      <Container maxWidth="lg" sx={{ mt: 8 }}>
        <Typography variant="h4" align="center" gutterBottom>
          CT Super-Resolution Portal
        </Typography>

        <Typography variant="subtitle1" align="center" sx={{ mb: 6 }}>
          Upload your 3D Tiff stacks below
        </Typography>

        {/* 上传功能块区域 */}
        <Grid container spacing={6} justifyContent="center">
          {/* Low Resolution Upload */}
          <Grid item xs={12} md={6}>
            <Paper elevation={6} sx={{ p: 5, height: 240, borderRadius: 3 }}>
              <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" height="100%" gap={2}>
                <Typography variant="h6">Low Resolution Folder</Typography>
                <input
                  type="file"
                  webkitdirectory="true"
                  directory=""
                  multiple
                  onChange={handleLrUpload}
                />
              </Box>
            </Paper>
          </Grid>

          {/* High Resolution Upload */}
          <Grid item xs={12} md={6}>
            <Paper elevation={6} sx={{ p: 5, height: 240, borderRadius: 3 }}>
              <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" height="100%" gap={2}>
                <Typography variant="h6">High Resolution Folder</Typography>
                <input
                  type="file"
                  webkitdirectory="true"
                  directory=""
                  multiple
                  onChange={handleHrUpload}
                />
              </Box>
            </Paper>
          </Grid>
        </Grid>

        {/* 分隔线或留白 */}
        <Box sx={{ mt: 6 }} />

        {/* 按钮区域 */}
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
