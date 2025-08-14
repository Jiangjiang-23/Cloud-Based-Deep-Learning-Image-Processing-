// src/pages/Preprocess.jsx
import React, { useState, useEffect, useRef } from 'react';
import {
  Box, Button, Typography, Container, Grid,
  AppBar, Toolbar, Avatar, Paper, Slider, ToggleButton, ToggleButtonGroup, CircularProgress, LinearProgress
} from '@mui/material';
import { useNavigate, useLocation } from 'react-router-dom';
import Logout from '../pages/Logout.jsx';
import ProgressBar from '../components/ProgressBar.jsx';
import axios from 'axios';

const imageBoxSize = 420;

const axisOptions = [
  { label: 'X', value: 'x' },
  { label: 'Y', value: 'y' },
  { label: 'Z', value: 'z' }
];

// axis -> dimension mapping for (D, H, W)
const axisToDim = { x: 2, y: 1, z: 0 };

export default function Preprocess({ token: propToken, setToken }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [token] = useState(() => propToken || localStorage.getItem('token') || '');
  const [avatar, setAvatar] = useState(localStorage.getItem('avatar') || '');

  const historyId = new URLSearchParams(location.search).get('history_id') || '';

  const [lrH5Path, setLrH5Path] = useState('');
  const [hrH5Path, setHrH5Path] = useState('');

  const [lrAxis, setLrAxis] = useState('z');
  const [lrShape, setLrShape] = useState([1, 1, 1]);
  const [lrSlice, setLrSlice] = useState(0);
  const [lrImg, setLrImg] = useState('');

  const [hrAxis, setHrAxis] = useState('z');
  const [hrShape, setHrShape] = useState([1, 1, 1]);
  const [hrSlice, setHrSlice] = useState(0);
  const [hrImg, setHrImg] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // progress state
  const [pp, setPp] = useState({ status: 'idle', percent: 0, message: '' });
  const [showProgress, setShowProgress] = useState(false);
  const pollRef = useRef(null);

  useEffect(() => {
    if (!token) return;
    axios.get('/api/profile', {
      headers: { Authorization: `Bearer ${token}` }
    }).then(res => {
      const url = res.data.avatarUrl || '';
      setAvatar(url);
      localStorage.setItem('avatar', url);
    }).catch(() => {});
  }, [token]);

  // initial preview paths (do not auto-start progress)
  useEffect(() => {
    if (!token || !historyId) return;
    (async () => {
      try {
        const res = await axios.get(`/api/preprocess-preview?history_id=${historyId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setLrH5Path(res.data.lr_h5);
        setHrH5Path(res.data.hr_h5);
      } catch (_) {
        // ignore; may not be available yet
      }
    })();
    // eslint-disable-next-line
  }, [token, historyId]);

  // fetch meta only when h5 path changes (axis change does not affect shape)
  useEffect(() => {
    if (!lrH5Path) return;
    axios.get('/api/h5-meta', {
      params: { h5_path: lrH5Path, history_id: historyId },
      headers: { Authorization: `Bearer ${token}` }
    }).then(res => {
      setLrShape(res.data.shape || [1, 1, 1]);
      setLrSlice(0);
    }).catch(() => setLrShape([1, 1, 1]));
  }, [lrH5Path, token, historyId]);

  useEffect(() => {
    if (!hrH5Path) return;
    axios.get('/api/h5-meta', {
      params: { h5_path: hrH5Path, history_id: historyId },
      headers: { Authorization: `Bearer ${token}` }
    }).then(res => {
      setHrShape(res.data.shape || [1, 1, 1]);
      setHrSlice(0);
    }).catch(() => setHrShape([1, 1, 1]));
  }, [hrH5Path, token, historyId]);

  // keep slice index valid when axis or shape changes
  useEffect(() => {
    const dim = axisToDim[lrAxis] ?? 0;
    const max = Math.max(0, (lrShape?.[dim] ?? 1) - 1);
    if (lrSlice > max) setLrSlice(0);
  }, [lrAxis, lrShape, lrSlice]);

  useEffect(() => {
    const dim = axisToDim[hrAxis] ?? 0;
    const max = Math.max(0, (hrShape?.[dim] ?? 1) - 1);
    if (hrSlice > max) setHrSlice(0);
  }, [hrAxis, hrShape, hrSlice]);

  // fetch slice images
  useEffect(() => {
    if (!lrH5Path) return setLrImg('');
    fetchSliceImage(lrH5Path, lrAxis, lrSlice, setLrImg);
    // eslint-disable-next-line
  }, [lrH5Path, lrAxis, lrSlice, token, historyId]);

  useEffect(() => {
    if (!hrH5Path) return setHrImg('');
    fetchSliceImage(hrH5Path, hrAxis, hrSlice, setHrImg);
    // eslint-disable-next-line
  }, [hrH5Path, hrAxis, hrSlice, token, historyId]);

  async function fetchSliceImage(h5Path, axis, sliceIdx, setImg) {
    try {
      const res = await axios.get('/api/h5-slice', {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob',
        params: {
          axis,
          index: sliceIdx,
          // DO NOT double-encode; axios will encode params
          h5_path: h5Path,
          history_id: historyId
        }
      });
      setImg(URL.createObjectURL(res.data));
    } catch {
      setImg('');
    }
  }

  const fetchProgress = async () => {
    try {
      const res = await axios.get('/api/preprocess-progress', {
        headers: { Authorization: `Bearer ${token}` },
        params: { history_id: historyId }
      });
      const data = res.data || {};
      setPp(data);

      if (data.status === 'done' || data.status === 'error') {
        if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
        if (data.status === 'done') {
          try {
            const r = await axios.get(`/api/preprocess-preview?history_id=${historyId}`, {
              headers: { Authorization: `Bearer ${token}` }
            });
            setLrH5Path(r.data.lr_h5);
            setHrH5Path(r.data.hr_h5);
            setLrAxis('z'); setHrAxis('z');
            setLrSlice(0); setHrSlice(0);
          } catch (_) {}
        }
      }
    } catch (_) {
      // ignore polling errors
    }
  };

  const startPolling = () => {
    if (pollRef.current) return;
    pollRef.current = setInterval(fetchProgress, 800);
    fetchProgress();
  };

  useEffect(() => {
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, []);

  const runPreprocess = async () => {
    setError('');
    setLoading(true);
    try {
      await axios.post('/api/run_preprocess', { history_id: historyId }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // show progress only after user action
      setShowProgress(true);
      // reset progress baseline
      setPp({ status: 'running', percent: 0, message: 'Queued' });
      startPolling();
    } catch (err) {
      setError(err.response?.data?.error || 'Preprocess failed');
    }
    setLoading(false);
  };

  const handleGoToTrain = () => {
    navigate(`/TrainAndInfer?history_id=${historyId}`);
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f8fafc' }}>
      <AppBar position="static" sx={{ 
        background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 25%, #90caf9 50%, #bbdefb 75%, #e3f2fd 100%)',
        borderBottom: '1px solid #1976d2',
        minHeight: '60px'
      }}>
        <Toolbar sx={{ display: 'flex', alignItems: 'center', py: 0.5, minHeight: '60px' }}>
          <Typography
            variant="h6"
            sx={{ fontWeight: 700, cursor: 'pointer', color: 'white' }}
            onClick={() => navigate('/dashboard')}
          >
            Dashboard
          </Typography>
          
          {/* Progress bar in the center */}
          <Box sx={{ flexGrow: 1, display: 'flex', justifyContent: 'center' }}>
            <ProgressBar currentStage="preprocess" />
          </Box>
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar
              alt="User Avatar"
              src={avatar || undefined}
              sx={{ cursor: 'pointer', bgcolor: avatar ? 'transparent' : '#eee' }}
              onClick={() => navigate('/profile')}
            />
            <Box sx={{ 
              '& .MuiButton-root': {
                color: '#000000',
                borderColor: '#000000',
                '&:hover': {
                  backgroundColor: 'rgba(0, 0, 0, 0.04)',
                  borderColor: '#000000'
                }
              }
            }}>
              {token && <Logout token={token} setToken={setToken} />}
            </Box>
          </Box>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ mt: 6, mb: 6 }}>
        <Typography variant="h4" align="center" fontWeight={700} gutterBottom>
          Preprocessing Result
        </Typography>
        <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
          This step performs image registration preprocessing, aligning high-resolution and low-resolution scan volumes for further training and inference.
          (Includes normalization, center slice extraction, threshold-based ROI detection, circle fitting, voxel-space alignment, and 3D cube cropping.)
        </Typography>

        <Grid container spacing={6} justifyContent="center">
          <SliceBox
            title="Low Resolution"
            axis={lrAxis}
            setAxis={setLrAxis}
            shape={lrShape}
            slice={lrSlice}
            setSlice={setLrSlice}
            imgSrc={lrImg}
          />
          <SliceBox
            title="High Resolution"
            axis={hrAxis}
            setAxis={setHrAxis}
            shape={hrShape}
            slice={hrSlice}
            setSlice={setHrSlice}
            imgSrc={hrImg}
          />
        </Grid>

        <Box sx={{ mt: 4, display: 'flex', justifyContent: 'center', gap: 3 }}>
          <Button
            variant="contained"
            onClick={runPreprocess}
            disabled={loading}
          >
            {loading ? <CircularProgress size={24} /> : 'Run Preprocessing'}
          </Button>
          <Button variant="outlined" onClick={handleGoToTrain}>
            Go to Train & Infer
          </Button>
        </Box>

        {/* progress area at the bottom; only visible after clicking the button */}
        {showProgress && (
          <Box sx={{ mt: 4 }}>
            <Typography variant="subtitle1" align="center" sx={{ mb: 1 }}>
              {pp.status === 'running' && `Preprocessing...`}
              {pp.status === 'done' && 'Preprocessing completed'}
              {pp.status === 'error' && `Error: ${pp.message || ''}`}
              {pp.status === 'idle' && 'Preprocessing not started'}
            </Typography>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <LinearProgress
                variant="determinate"
                value={pp.status === 'done' ? 100 : (pp.percent || 0)}
                sx={{ height: 10, borderRadius: 2, flex: 1 }}
              />
              <Typography variant="body2" sx={{ minWidth: 48, textAlign: 'right' }}>
                {(pp.status === 'done' ? 100 : (pp.percent || 0))}%
              </Typography>
            </Box>

            {pp.message && pp.status !== 'error' && (
              <Typography variant="caption" align="center" display="block" sx={{ mt: 0.5, color: 'text.secondary' }}>
                {pp.message}
              </Typography>
            )}
          </Box>
        )}

        {error && (
          <Typography color="error" align="center" sx={{ mt: 2 }}>
            {error}
          </Typography>
        )}
      </Container>
    </Box>
  );
}

function SliceBox({ title, axis, setAxis, shape, slice, setSlice, imgSrc }) {
  const dim = axisToDim[axis] ?? 0;
  const numSlices = (shape && shape[dim]) ? shape[dim] : 1;

  return (
    <Grid item xs={12} md={6} lg={5}>
      <Paper sx={paperStyle}>
        <Typography sx={titleStyle}>{title}</Typography>
        <Box sx={canvasStyle}>
          {imgSrc
            ? <img src={imgSrc} alt="slice" style={{ maxWidth: '100%', maxHeight: '100%' }} />
            : <Typography sx={{ color: '#444', position: 'absolute', left: 24, top: 24 }}>No Image</Typography>
          }
        </Box>
        <Box sx={{
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', width: '100%', mt: 1, mb: 1
        }}>
          <Box sx={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2, mb: 1, mt: 1, width: '100%'
          }}>
            <Typography fontWeight={700} sx={{ mr: 1, minWidth: 48 }}>Axis:</Typography>
            <ToggleButtonGroup
              value={axis}
              exclusive
              onChange={(_, v) => v && setAxis(v)}
              size="small"
            >
              {axisOptions.map(opt => (
                <ToggleButton key={opt.value} value={opt.value}>{opt.label}</ToggleButton>
              ))}
            </ToggleButtonGroup>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', width: '94%', mt: 1 }}>
            <Typography sx={{ fontWeight: 500, mr: 2, minWidth: 44 }}>Slice</Typography>
            <Slider
              value={slice}
              min={0}
              max={Math.max(0, numSlices - 1)}
              step={1}
              valueLabelDisplay="auto"
              // only request image when user releases the slider
              onChangeCommitted={(_, v) => setSlice(v)}
              sx={{ flex: 1 }}
            />
            <Typography sx={{ ml: 2, minWidth: 54 }}>
              {numSlices === 0 ? '0/0' : `${(slice ?? 0) + 1} / ${numSlices}`}
            </Typography>
          </Box>
        </Box>
      </Paper>
    </Grid>
  );
}

const paperStyle = {
  borderRadius: 5, boxShadow: 4, py: 2, bgcolor: '#fff',
  minWidth: imageBoxSize + 40, minHeight: imageBoxSize + 120,
  display: 'flex', flexDirection: 'column', alignItems: 'center'
};
const titleStyle = { fontSize: 24, fontWeight: 500, mb: 1, color: 'text.secondary' };
const canvasStyle = {
  width: imageBoxSize, height: imageBoxSize, borderRadius: 4, bgcolor: '#222',
  my: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative'
};