import React, { useState, useEffect } from 'react';
import {
  Box, Button, Typography, Container, Grid,
  AppBar, Toolbar, Avatar, Paper, Slider
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import Logout from '../pages/Logout.jsx';
import axios from 'axios';

const Preview = ({ token: propToken, setToken }) => {
  const navigate = useNavigate();
  const [token] = useState(() => propToken || localStorage.getItem('token') || '');
  const [avatar, setAvatar] = useState(localStorage.getItem('avatar') || '');

  // 示例图片列表，可替换为实际数据
  const [images1] = useState([
    '/images/sample1.png',
    '/images/sample2.png',
    '/images/sample3.png'
  ]);
  const [images2] = useState([
    '/images/sampleA.png',
    '/images/sampleB.png',
    '/images/sampleC.png'
  ]);

  const [index1, setIndex1] = useState(0);
  const [index2, setIndex2] = useState(0);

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
        console.error('Failed to fetch avatar:', err);
      }
    };
    if (token) fetchAvatar();
  }, [token]);

  const handleSlider1 = (_, value) => setIndex1(value);
  const handleSlider2 = (_, value) => setIndex2(value);

  return (
    <Box>
      <AppBar position="static" sx={{ bgcolor: '#333' }}>
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 'bold' }} onClick = {() => navigate('/dashboard')}>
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

      <Container maxWidth="lg" sx={{ mt: 8 }}>
        <Typography variant="h4" align="center" gutterBottom>
          Preview
        </Typography>

        {/* 每个展示框下方各自的滑轨 */}
        <Grid container spacing={4} justifyContent="center">
          {/* 第一组 */}
          <Grid item xs={12} md={6}>
            <Box>
              <Paper elevation={4} sx={{ p: 2, height: 300, textAlign: 'center' }}>
                <img
                  src={images1[index1]}
                  alt={`Preview1 ${index1}`}
                  style={{ maxHeight: '100%', maxWidth: '100%' }}
                />
              </Paper>
              <Slider
                sx={{ mt: 2 }}
                value={index1}
                min={0}
                max={images1.length - 1}
                step={1}
                marks={images1.map((_, i) => ({ value: i, label: i + 1 }))}
                onChange={handleSlider1}
              />
            </Box>
          </Grid>

          {/* 第二组 */}
          <Grid item xs={12} md={6}>
            <Box>
              <Paper elevation={4} sx={{ p: 2, height: 300, textAlign: 'center' }}>
                <img
                  src={images2[index2]}
                  alt={`Preview2 ${index2}`}
                  style={{ maxHeight: '100%', maxWidth: '100%' }}
                />
              </Paper>
              <Slider
                sx={{ mt: 2 }}
                value={index2}
                min={0}
                max={images2.length - 1}
                step={1}
                marks={images2.map((_, i) => ({ value: i, label: i + 1 }))}
                onChange={handleSlider2}
              />
            </Box>
          </Grid>
        </Grid>

        {/* 前往 preprocess 按钮 */}
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 6 }}>
          <Button variant="contained" onClick={() => navigate('/preprocess')}>
            Go to Preprocess
          </Button>
        </Box>
      </Container>
    </Box>
  );
};

export default Preview;
