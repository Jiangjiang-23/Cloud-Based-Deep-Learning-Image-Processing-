import React, { useState, useEffect } from 'react';
import {
  Box, Button, Typography, Container, Grid,
  AppBar, Toolbar, Avatar, Paper, Slider
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import Logout from '../pages/Logout.jsx';
import axios from 'axios';
import TiffCanvas from "../components/TiffCanvas.jsx";

const imageBoxSize = 420;

const Preview = ({ token: propToken, setToken }) => {
  const navigate = useNavigate();
  const [token] = useState(() => propToken || localStorage.getItem('token') || '');
  const [avatar, setAvatar] = useState(localStorage.getItem('avatar') || '');

  const [lrImages, setLrImages] = useState([]);
  const [hrImages, setHrImages] = useState([]);
  const [images1] = useState([
    '/images/sample1.png', '/images/sample2.png', '/images/sample3.png'
  ]);
  const [images2] = useState([
    '/images/sampleA.png', '/images/sampleB.png', '/images/sampleC.png'
  ]);
  const [index1, setIndex1] = useState(0);
  const [index2, setIndex2] = useState(0);

  // 独立亮度对比度控制
  const [brightnessLR, setBrightnessLR] = useState(0);
  const [contrastLR, setContrastLR] = useState(1);
  const [brightnessHR, setBrightnessHR] = useState(0);
  const [contrastHR, setContrastHR] = useState(1);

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
        setIndex1(0);
        setIndex2(0);
      } catch (err) {
        // eslint-disable-next-line
        console.error('Failed to fetch tiff images:', err);
      }
    };
    if (token) fetchTiffImages();
  }, [token]);

  return (
    <Box sx={{ minHeight: '100vh', background: "#f8fafc" }}>
      <AppBar position="static" sx={{ bgcolor: '#222' }}>
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 'bold', cursor: 'pointer' }} onClick={() => navigate('/dashboard')}>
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

      <Container maxWidth="xl" sx={{ mt: 8, mb: 10 }}>
        <Typography variant="h4" align="center" fontWeight={700} letterSpacing={2} gutterBottom>
          TIFF Image Preview
        </Typography>

        <Grid container spacing={7} justifyContent="center" alignItems="flex-start" sx={{ mb: 5 }}>
          {/* Low Resolution */}
          <Grid item xs={12} md={5} lg={5} xl={4}>
            <Paper
              elevation={5}
              sx={{
                borderRadius: 5, boxShadow: 4, py: 2, background: "#fff",
                minWidth: imageBoxSize + 40, minHeight: imageBoxSize + 120,
                display: "flex", flexDirection: "column", alignItems: "center"
              }}>
              <Typography sx={{ fontSize: 20, fontWeight: 500, mb: 1, color: "text.secondary" }}>Low Resolution</Typography>
              <Box sx={{
                width: imageBoxSize, height: imageBoxSize, borderRadius: 4,
                background: "#222", my: 2, display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                {lrImages.length > 0
                  ? <TiffCanvas url={`http://localhost:5005${lrImages[index1]}`} brightness={brightnessLR} contrast={contrastLR} />
                  : <img src={images1[index1]} alt={`Preview1 ${index1}`} style={{ maxHeight: '100%', maxWidth: '100%' }} />}
                {lrImages.length === 0 &&
                  <Typography color="text.secondary" variant="caption" sx={{ position: 'absolute', left: 24, top: 24 }}>No TIFF</Typography>
                }
              </Box>
              {/* 低分辨率专属调节 */}
              <Box sx={{ width: imageBoxSize - 60, mb: 1 }}>
                <Typography fontSize={13.5} color="text.secondary" mb={-0.7}>Brightness</Typography>
                <Slider
                  value={brightnessLR}
                  min={-128} max={128} step={1}
                  valueLabelDisplay="auto"
                  onChange={(_, v) => setBrightnessLR(v)}
                  sx={{ width: "100%", mt: -1.0, mb: 1.2 }}
                />
                <Typography fontSize={13.5} color="text.secondary" mb={-0.7}>Contrast</Typography>
                <Slider
                  value={contrastLR}
                  min={0.1} max={3} step={0.01}
                  valueLabelDisplay="auto"
                  onChange={(_, v) => setContrastLR(v)}
                  sx={{ width: "100%", mt: -1.0 }}
                />
              </Box>
              <Slider
                sx={{ width: imageBoxSize - 60, mb: 1 }}
                value={index1}
                min={0}
                max={(lrImages.length > 0 ? lrImages.length : images1.length) - 1}
                step={1}
                marks={(lrImages.length > 0 ? lrImages : images1).map((_, i) => ({ value: i, label: `${i + 1}` }))}
                onChange={(_, v) => setIndex1(v)}
              />
            </Paper>
          </Grid>

          {/* High Resolution */}
          <Grid item xs={12} md={5} lg={5} xl={4}>
            <Paper
              elevation={5}
              sx={{
                borderRadius: 5, boxShadow: 4, py: 2, background: "#fff",
                minWidth: imageBoxSize + 40, minHeight: imageBoxSize + 120,
                display: "flex", flexDirection: "column", alignItems: "center"
              }}>
              <Typography sx={{ fontSize: 20, fontWeight: 500, mb: 1, color: "text.secondary" }}>High Resolution</Typography>
              <Box sx={{
                width: imageBoxSize, height: imageBoxSize, borderRadius: 4,
                background: "#222", my: 2, display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                {hrImages.length > 0
                  ? <TiffCanvas url={`http://localhost:5005${hrImages[index2]}`} brightness={brightnessHR} contrast={contrastHR} />
                  : <img src={images2[index2]} alt={`Preview2 ${index2}`} style={{ maxHeight: '100%', maxWidth: '100%' }} />}
                {hrImages.length === 0 &&
                  <Typography color="text.secondary" variant="caption" sx={{ position: 'absolute', left: 24, top: 24 }}>No TIFF</Typography>
                }
              </Box>
              {/* 高分辨率专属调节 */}
              <Box sx={{ width: imageBoxSize - 60, mb: 1 }}>
                <Typography fontSize={13.5} color="text.secondary" mb={-0.7}>Brightness</Typography>
                <Slider
                  value={brightnessHR}
                  min={-128} max={128} step={1}
                  valueLabelDisplay="auto"
                  onChange={(_, v) => setBrightnessHR(v)}
                  sx={{ width: "100%", mt: -1.0, mb: 1.2 }}
                />
                <Typography fontSize={13.5} color="text.secondary" mb={-0.7}>Contrast</Typography>
                <Slider
                  value={contrastHR}
                  min={0.1} max={3} step={0.01}
                  valueLabelDisplay="auto"
                  onChange={(_, v) => setContrastHR(v)}
                  sx={{ width: "100%", mt: -1.0 }}
                />
              </Box>
              <Slider
                sx={{ width: imageBoxSize - 60, mb: 1 }}
                value={index2}
                min={0}
                max={(hrImages.length > 0 ? hrImages.length : images2.length) - 1}
                step={1}
                marks={(hrImages.length > 0 ? hrImages : images2).map((_, i) => ({ value: i, label: `${i + 1}` }))}
                onChange={(_, v) => setIndex2(v)}
              />
            </Paper>
          </Grid>
        </Grid>

        {/* 操作按钮 */}
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 6 }}>
          <Button
            variant="contained"
            size="large"
            sx={{
              px: 5, py: 1.5,
              fontWeight: 700, fontSize: 18,
              borderRadius: 3,
              letterSpacing: 2,
              boxShadow: 5,
              bgcolor: "#1976d2"
            }}
            onClick={() => navigate('/preprocess')}
          >
            GO TO PREPROCESS
          </Button>
        </Box>
      </Container>
    </Box>
  );
};

export default Preview;
