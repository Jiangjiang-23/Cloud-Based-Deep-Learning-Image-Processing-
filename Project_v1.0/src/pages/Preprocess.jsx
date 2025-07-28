import React, { useState, useEffect } from 'react';
import {
  Box, Button, Typography, Container, Grid,
  AppBar, Toolbar, Avatar, Paper, FormControl,
  InputLabel, Select, MenuItem, Slider
} from '@mui/material';
import { useNavigate, useLocation } from 'react-router-dom';
import Logout from '../pages/Logout.jsx';
import TiffCanvas from '../components/TiffCanvas.jsx';
import axios from 'axios';

const FILE_HOST = window.location.origin;
const imageBoxSize = 420;

export default function Preprocess({ token: propToken, setToken }) {
  const navigate  = useNavigate();
  const location  = useLocation();

  const [token]   = useState(() => propToken || localStorage.getItem('token') || '');
  const [avatar, setAvatar] = useState(localStorage.getItem('avatar') || '');
  const [option, setOption] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // 图片状态
  const [lrImages, setLrImages] = useState([]);
  const [hrImages, setHrImages] = useState([]);
  // 索引（拖条切图）
  const [idxLR, setIdxLR] = useState(0);
  const [idxHR, setIdxHR] = useState(0);

  // 获取 history_id
  const historyId = new URLSearchParams(location.search).get('history_id') || '';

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
    axios.get(`/api/upload-preview?history_id=${historyId}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => {
      const abs = p => (p.startsWith('http') ? p : FILE_HOST + p);
      setLrImages((res.data.lr_images || []).map(abs));
      setHrImages((res.data.hr_images || []).map(abs));
      setIdxLR(0);
      setIdxHR(0);
    })
    .catch(err => setError('Failed to load preview images.'));
  }, [token, historyId]);

  // 继续处理，结束后直接跳 /TrainAndInfer
  const handleContinue = async () => {
    setLoading(true);
    setError('');
    try {
      await axios.post('/api/run_preprocess', { history_id: historyId }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      navigate('/TrainAndInfer');
    } catch (err) {
      const msg = err.response?.data?.error || 'Preprocess failed.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  // 图片面板（带拖条切图，无亮度对比度）
  const ImageBox = ({ title, images, idx, setIdx }) => (
    <Paper
      elevation={4}
      sx={{
        minHeight: 300,
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'flex-start',
        p: 2, borderRadius: 4,
        width: imageBoxSize + 20, // 保证框宽一致
        mx: 'auto',
      }}
    >
      <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>{title}</Typography>
      <Box sx={{
        width: imageBoxSize, height: imageBoxSize, borderRadius: 4, bgcolor: '#222',
        my: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative'
      }}>
        {images.length > 0 ? (
          <TiffCanvas url={images[idx]} />
        ) : (
          <Typography sx={{ color: 'grey.600' }}>No TIFF</Typography>
        )}
      </Box>
      {images.length > 0 && (
        <Slider
          sx={{ width: imageBoxSize - 60, mb: 1 }}
          value={idx}
          min={0}
          max={images.length - 1}
          step={1}
          marks={images.map((_, i) => ({ value: i, label: `${i + 1}` }))}
          onChange={(_, v) => setIdx(v)}
        />
      )}
    </Paper>
  );

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f8fafc' }}>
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

      {/* 居中大标题 */}
      <Container maxWidth="md" sx={{ mt: 7, mb: 0, textAlign: 'center' }}>
        <Typography variant="h4" fontWeight={700} gutterBottom>
          Preprocessing
        </Typography>
        <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
          {/* Statement for registration function, help user get it clear *** 28 JUL 6:05am */}
          This step performs image registration preprocessing, aligning high-resolution and low-resolution scan volumes for further training and inference.
          (Includes normalization, center slice extraction, threshold-based ROI detection, circle fitting, voxel-space alignment, and 3D cube cropping.)
        </Typography>
      </Container>

      {/* 图片框区域，整体居中 */}
      <Container maxWidth="lg" sx={{ mt: 2, mb: 0 }}>
        <Grid container spacing={5} justifyContent="center" alignItems="stretch">
          <Grid item xs={12} md={6} lg={5}>
            {/* Debug: Low, High concepts! *** 28 JUL 1:05am */}
            <ImageBox title="High Resolution Image" images={lrImages} idx={idxLR} setIdx={setIdxLR} />
          </Grid>
          <Grid item xs={12} md={6} lg={5}>
            {/* Debug: Low, High concepts! *** 28 JUL 1:05am */}
            <ImageBox title="Low Resolution Image" images={hrImages} idx={idxHR} setIdx={setIdxHR} />
          </Grid>
        </Grid>
      </Container>

      {/* 选项下拉+按钮 */}
      <Container maxWidth="md" sx={{ mt: 5, mb: 8 }}>
        <Box sx={{ mt: 3, display: 'flex', justifyContent: 'center' }}>
          <FormControl sx={{ minWidth: 200 }}>
            <InputLabel id="preprocess-option-label">Option</InputLabel>
            <Select
              labelId="preprocess-option-label"
              value={option}
              label="Option"
              onChange={e => setOption(e.target.value)}
            >
              <MenuItem value="opt1">Option 1</MenuItem>
              <MenuItem value="opt2">Option 2</MenuItem>
              <MenuItem value="opt3">Option 3</MenuItem>
            </Select>
          </FormControl>
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <Button variant="contained" onClick={handleContinue} disabled={loading}>
            {loading ? 'Processing...' : 'Continue'}
          </Button>
        </Box>
        {error && (
          <Typography color="error" align="center" sx={{ mt: 2 }}>
            {error}
          </Typography>
        )}
      </Container>
    </Box>
  );
}
