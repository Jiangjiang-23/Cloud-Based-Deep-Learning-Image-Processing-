import React, { useState, useEffect } from 'react';
import {
  Box, Button, Typography, Container, Grid,
  AppBar, Toolbar, Avatar, Paper, Slider
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import Logout from '../pages/Logout.jsx';
import axios from 'axios';
import TiffCanvas from "../components/TiffCanvas.jsx";

const Preview = ({ token: propToken, setToken }) => {
  const navigate = useNavigate();
  const [token] = useState(() => propToken || localStorage.getItem('token') || '');
  const [avatar, setAvatar] = useState(localStorage.getItem('avatar') || '');

  // tiff图片路径（低分辨率/高分辨率），初始空
  const [lrImages, setLrImages] = useState([]);
  const [hrImages, setHrImages] = useState([]);
  // 静态示例图片，作为无数据时fallback
  const [images1] = useState([
    '/images/sample1.png', '/images/sample2.png', '/images/sample3.png'
  ]);
  const [images2] = useState([
    '/images/sampleA.png', '/images/sampleB.png', '/images/sampleC.png'
  ]);
  const [index1, setIndex1] = useState(0);
  const [index2, setIndex2] = useState(0);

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
        // eslint-disable-next-line
        console.error('Failed to fetch avatar:', err);
      }
    };
    if (token) fetchAvatar();
  }, [token]);

  // 拉取tiff图片URL
  useEffect(() => {
    const fetchTiffImages = async () => {
      try {
        const res = await axios.get('http://localhost:5005/api/upload-preview', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setLrImages(res.data.lr_images || []);
        setHrImages(res.data.hr_images || []);
        setIndex1(0); // 切换数据时归零
        setIndex2(0);
      } catch (err) {
        // eslint-disable-next-line
        console.error('Failed to fetch tiff images:', err);
      }
    };
    if (token) fetchTiffImages();
  }, [token]);

  const handleSlider1 = (_, value) => setIndex1(value);
  const handleSlider2 = (_, value) => setIndex2(value);

  return (
    <Box>
      <AppBar position="static" sx={{ bgcolor: '#333' }}>
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 'bold' }} onClick={() => navigate('/dashboard')}>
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

        <Grid container spacing={4} justifyContent="center">
          {/* 第一组：低分辨率 tiff */}
          <Grid item xs={12} md={6}>
            <Box>
              <Paper elevation={4} sx={{ p: 2, height: 300, textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {lrImages.length > 0
                  ? <TiffCanvas url={`http://localhost:5005${lrImages[index1]}`} />
                  : <img src={images1[index1]} alt={`Preview1 ${index1}`} style={{ maxHeight: '100%', maxWidth: '100%' }} />}
                {lrImages.length === 0 &&
                  <Typography color="text.secondary" variant="caption" sx={{ position: 'absolute', left: 24, top: 24 }}>暂无TIFF</Typography>
                }
              </Paper>
              <Slider
                sx={{ mt: 2 }}
                value={index1}
                min={0}
                max={(lrImages.length > 0 ? lrImages.length : images1.length) - 1}
                step={1}
                marks={(lrImages.length > 0 ? lrImages : images1).map((_, i) => ({ value: i, label: i + 1 }))}
                onChange={handleSlider1}
              />
            </Box>
          </Grid>

          {/* 第二组：高分辨率 tiff */}
          <Grid item xs={12} md={6}>
            <Box>
              <Paper elevation={4} sx={{ p: 2, height: 300, textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {hrImages.length > 0
                  ? <TiffCanvas url={`http://localhost:5005${hrImages[index2]}`} />
                  : <img src={images2[index2]} alt={`Preview2 ${index2}`} style={{ maxHeight: '100%', maxWidth: '100%' }} />}
                {hrImages.length === 0 &&
                  <Typography color="text.secondary" variant="caption" sx={{ position: 'absolute', left: 24, top: 24 }}>暂无TIFF</Typography>
                }
              </Paper>
              <Slider
                sx={{ mt: 2 }}
                value={index2}
                min={0}
                max={(hrImages.length > 0 ? hrImages.length : images2.length) - 1}
                step={1}
                marks={(hrImages.length > 0 ? hrImages : images2).map((_, i) => ({ value: i, label: i + 1 }))}
                onChange={handleSlider2}
              />
            </Box>
          </Grid>
        </Grid>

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
