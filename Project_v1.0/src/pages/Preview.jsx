import React, { useState, useEffect } from 'react';
import {
  Box, Button, Typography, Container, Grid,
  AppBar, Toolbar, Avatar, Paper, Slider
} from '@mui/material';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import Logout from '../pages/Logout.jsx';
import TiffCanvas from '../components/TiffCanvas.jsx';

// 统一配置
const FILE_HOST = 'http://127.0.0.1:5005';
const imageBoxSize = 420;

export default function Preview({ token: propToken, setToken }) {
  const navigate  = useNavigate();
  const location  = useLocation();

  // ====== 关键1：只在这里定义，且每次路由变更都能解析 ======
  const historyId = new URLSearchParams(location.search).get('history_id') || '';
  // Debug输出，开发必备
  useEffect(() => {
    console.log('当前路由:', location.pathname + location.search);
    console.log('historyId:', historyId);
  }, [location, historyId]);

  // token & 头像
  const [token]   = useState(() => propToken || localStorage.getItem('token') || '');
  const [avatar, setAvatar] = useState(localStorage.getItem('avatar') || '');

  // 图片相关状态
  const [lrImages, setLrImages] = useState([]);
  const [hrImages, setHrImages] = useState([]);
  const [idxLR,    setIdxLR]    = useState(0);
  const [idxHR,    setIdxHR]    = useState(0);

  const [bLR, setBLR] = useState(0);
  const [cLR, setCLR] = useState(1);
  const [bHR, setBHR] = useState(0);
  const [cHR, setCHR] = useState(1);

  // 拉头像
  useEffect(() => {
    if (!token) return;
    axios.get('/api/profile', { headers: { Authorization: `Bearer ${token}` } })
      .then(res => {
        const url = res.data.avatarUrl || '';
        setAvatar(url);
        localStorage.setItem('avatar', url);
      })
      .catch(console.error);
  }, [token]);

  // 拉TIFF图像
  useEffect(() => {
    if (!token || !historyId) return;
    // 新
    axios.get(`/api/upload-preview?history_id=${historyId}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => {
      // 服务器返回相对路径，拼成绝对路径
      const abs = p => (p.startsWith('http') ? p : FILE_HOST + p);
      setLrImages((res.data.lr_images || []).map(abs));
      setHrImages((res.data.hr_images || []).map(abs));
      setIdxLR(0);
      setIdxHR(0);
      console.log('Preview Got LR:', res.data.lr_images);
      console.log('Preview Got HR:', res.data.hr_images);
    })
    .catch(err => console.error('Fetch TIFF preview failed:', err));
  }, [token, historyId]);

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f8fafc' }}>
      {/* 顶栏 */}
      <AppBar position="static" sx={{ bgcolor: '#222' }}>
        <Toolbar>
          <Typography
            variant="h6"
            sx={{ flexGrow: 1, fontWeight: 700, cursor: 'pointer' }}
            onClick={() => navigate('/dashboard')}
          >
            Dashboard
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar src={avatar || undefined} onClick={() => navigate('/profile')}
                    sx={{ cursor: 'pointer', bgcolor: avatar ? 'transparent' : '#eee' }} />
            {token && <Logout token={token} setToken={setToken} />}
          </Box>
        </Toolbar>
      </AppBar>

      <Container maxWidth="xl" sx={{ mt: 8, mb: 10 }}>
        <Typography variant="h4" align="center" fontWeight={700} gutterBottom>
          TIFF Image Preview
        </Typography>
        <Grid container spacing={7} justifyContent="center" sx={{ mb: 5 }}>
          <ImagePanel
            title="Low Resolution"
            images={lrImages}
            idx={idxLR}
            setIdx={setIdxLR}
            brightness={bLR}
            contrast={cLR}
            setBrightness={setBLR}
            setContrast={setCLR}
          />
          <ImagePanel
            title="High Resolution"
            images={hrImages}
            idx={idxHR}
            setIdx={setIdxHR}
            brightness={bHR}
            contrast={cHR}
            setBrightness={setBHR}
            setContrast={setCHR}
          />
        </Grid>
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 6 }}>
          <Button
            variant="contained"
            size="large"
            sx={goBtn}
            onClick={() => navigate('/preprocess?history_id=' + historyId)}
            disabled={!historyId}
          >
            GO TO PREPROCESS
          </Button>
        </Box>
      </Container>
    </Box>
  );
}

// 图片面板
function ImagePanel ({
  title, images, idx, setIdx,
  brightness, contrast, setBrightness, setContrast
}) {
  return (
    <Grid item xs={12} md={5} lg={5} xl={4}>
      <Paper sx={paperStyle}>
        <Typography sx={titleStyle}>{title}</Typography>
        <Box sx={canvasStyle}>
          {images.length > 0
            ? <TiffCanvas url={images[idx]} brightness={brightness} contrast={contrast}/>
            : <Box sx={blankBox} />}
          {images.length === 0 && (
            <Typography sx={noTiff}>No TIFF</Typography>
          )}
        </Box>
        <Adjust
          brightness={brightness} contrast={contrast}
          setBrightness={setBrightness} setContrast={setContrast}
        />
        {images.length > 0 && (
          <Slider
            sx={slider}
            value={idx}
            min={0}
            max={images.length - 1}
            step={1}
            marks={images.map((_, i) => ({ value: i, label: `${i + 1}` }))}
            onChange={(_, v) => setIdx(v)}
          />
        )}
      </Paper>
    </Grid>
  );
}

// 亮度对比度调节
function Adjust ({ brightness, contrast, setBrightness, setContrast }) {
  return (
    <Box sx={{ width: imageBoxSize - 60, mb: 1 }}>
      <Typography fontSize={13.5} color="text.secondary" mb={-0.7}>Brightness</Typography>
      <Slider value={brightness} min={-128} max={128} step={1} valueLabelDisplay="auto"
              onChange={(_, v) => setBrightness(v)} sx={{ mt: -1, mb: 1.2 }} />
      <Typography fontSize={13.5} color="text.secondary" mb={-0.7}>Contrast</Typography>
      <Slider value={contrast}  min={0.1} max={3}   step={0.01} valueLabelDisplay="auto"
              onChange={(_, v) => setContrast(v)}  sx={{ mt: -1 }} />
    </Box>
  );
}

// 样式
const paperStyle = {
  borderRadius: 5, boxShadow: 4, py: 2, bgcolor: '#fff',
  minWidth: imageBoxSize + 40, minHeight: imageBoxSize + 120,
  display: 'flex', flexDirection: 'column', alignItems: 'center'
};
const titleStyle = { fontSize: 20, fontWeight: 500, mb: 1, color: 'text.secondary' };
const canvasStyle = {
  width: imageBoxSize, height: imageBoxSize, borderRadius: 4, bgcolor: '#222',
  my: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative'
};
const blankBox = { width: '100%', height: '100%', bgcolor: '#222' };
const noTiff   = { position: 'absolute', left: 24, top: 24, color: 'text.secondary' };
const slider   = { width: imageBoxSize - 60, mb: 1 };
const goBtn    = { px: 5, py: 1.5, fontWeight: 700, fontSize: 18, letterSpacing: 2, boxShadow: 5 };

