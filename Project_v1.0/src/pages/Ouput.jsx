// DownloadStage2.jsx
import React, { useEffect, useState } from "react";
import {
  Box,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Typography,
  LinearProgress,
  AppBar,
  Toolbar,
  Avatar
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import Logout from "../pages/Logout.jsx";
import ProgressBar from "../components/ProgressBar.jsx";
import axios from "axios";

/* only for reading history list */
const api = axios.create({ baseURL: "/api" });
api.interceptors.request.use((c) => {
  const t = localStorage.getItem("token");
  if (t) c.headers.Authorization = `Bearer ${t}`;
  return c;
});

export default function DownloadStage2({ token: propToken, setToken }) {
  const navigate = useNavigate();
  const [token] = useState(() => propToken || localStorage.getItem('token') || '');
  const [avatar, setAvatar] = useState(localStorage.getItem('avatar') || '');
  const [history, setHistory] = useState([]);
  const [hid, setHid] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0); // 0-100, 0 means indeterminate

  /* Avatar fetch */
  useEffect(() => {
    if (!token) return;
    axios.get('/api/profile', {
      headers: { Authorization: `Bearer ${token}` }
    }).then(res => {
      const avatarUrl = res.data.avatarUrl || '';
      setAvatar(avatarUrl);
      localStorage.setItem('avatar', avatarUrl);
    }).catch(() => {});
  }, [token]);

  /* 1. get the history list */
  useEffect(() => {
    api
      .get("/history")
      .then(({ data }) => setHistory(data))
      .catch((e) => console.error("load history:", e));
  }, []);

  /* 2. single file streaming download and report progress */
  const streamDownload = async (
    url,
    fileHandle,
    // callback: completed percentage (0-100)
    onProgress
  ) => {
    const token = localStorage.getItem("token");
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(res.statusText);

    const total = Number(res.headers.get("content-length") || 0);
    const reader = res.body.getReader();
    const writable = await fileHandle.createWritable();

    let received = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      await writable.write(value);
      received += value.length;
      if (total) onProgress((received / total) * 100); // 0-100
    }
    await writable.close();
    onProgress(100);
  };

  /* 3. click download (two files in series) */
  // const handleDownload = async () => {
  //   if (!hid) return;
  //   setDownloading(true);
  //   setProgress(0);

  //   try {
  //     const dir = await window.showDirectoryPicker({ id: "stage2-result" });
  //     const h5Handle = await dir.getFileHandle("3D_Final.h5", { create: true });
  //     const tifHandle = await dir.getFileHandle("3D_Final.tif", { create: true });

  //     const base = `/api/download-stage2-result?history_id=${encodeURIComponent(hid)}`;

  //     /* 3-1 download .h5 (0-50%) */
  //     await streamDownload(`${base}&fname=3D_Final.h5`, h5Handle, (p) =>
  //       setProgress(p * 0.5)
  //     );

  //     /* 3-2 download .tif (50-100%) */
  //     await streamDownload(`${base}&fname=3D_Final.tif`, tifHandle, (p) =>
  //       setProgress(50 + p * 0.5)
  //     );

  //     alert("Finish!");
  //   } catch (err) {
  //     if (err.name !== "AbortError") {
  //       console.error("download failed:", err);
  //       alert("Failed");
  //     }
  //   } finally {
  //     setDownloading(false);
  //     setProgress(0);
  //   }
  // };

  const handleDownload = async () => {
    if (!hid) return;
    setDownloading(true);
    setProgress(0);
    try {
      // 1) if support showDirectoryPicker and in https/localhost, use the original logic
      if ('showDirectoryPicker' in window) {
        const dir = await window.showDirectoryPicker({ id: "stage2-result" });
        const h5Handle = await dir.getFileHandle("3D_Final.h5", { create: true });
        const tifHandle = await dir.getFileHandle("3D_Final.tif", { create: true });
        const base = `/api/download-stage2-result?history_id=${encodeURIComponent(hid)}`;

        await streamDownload(`${base}&fname=3D_Final.h5`, h5Handle, (p) => setProgress(p * 0.5));
        await streamDownload(`${base}&fname=3D_Final.tif`, tifHandle, (p) => setProgress(50 + p * 0.5));
        alert("Finish!");
        return;
      }

      // 2) otherwise downgrade: download ZIP
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/download-stage2-zip?history_id=${encodeURIComponent(hid)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(res.statusText);

      // if there is Content-Length, show progress; otherwise indeterminate
      const total = Number(res.headers.get("content-length") || 0);
      if (!res.body) throw new Error("ReadableStream not supported");
      const reader = res.body.getReader();
      const chunks = [];
      let received = 0;
      setProgress(total ? 1 : 0); // if there is length, give 1% first

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        received += value.length;
        if (total) setProgress(Math.min(99, Math.floor((received / total) * 100)));
      }

      const blob = new Blob(chunks, { type: "application/zip" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${hid}_stage2_results.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setProgress(100);
      alert("Finish!");
    } catch (err) {
      console.error("download failed:", err);
      alert("Failed");
    } finally {
      setDownloading(false);
      setProgress(0);
    }
  };


  /* 4. render */
  return (
    <Box>
      <AppBar position="static" sx={{ 
        background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 25%, #90caf9 50%, #bbdefb 75%, #e3f2fd 100%)',
        borderBottom: '1px solid #1976d2',
        minHeight: '60px'
      }}>
        <Toolbar sx={{ display: 'flex', alignItems: 'center', py: 0.5, minHeight: '60px' }}>
          <Button
            onClick={() => navigate('/dashboard')}
            sx={{ color: 'white', fontWeight: 'bold', textTransform: 'none', fontSize: '1.2rem' }}
          >
            Dashboard
          </Button>
          
          {/* Progress bar in the center */}
          <Box sx={{ flexGrow: 1, display: 'flex', justifyContent: 'center' }}>
            <ProgressBar currentStage="download" />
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

      <Box sx={{ p: 4, maxWidth: 460, mx: "auto" }}>
      <Typography variant="h6" gutterBottom>
        Stage-2 result Download
      </Typography>

      <FormControl fullWidth sx={{ mb: 3 }}>
        <InputLabel id="hid-label">History ID</InputLabel>
        <Select
          labelId="hid-label"
          value={hid}
          label="History ID"
          onChange={(e) => setHid(e.target.value)}
        >
          {history.map(({ history_id }) => (
            <MenuItem key={history_id} value={history_id}>
              {history_id}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <Button
        variant="contained"
        disabled={!hid || downloading}
        fullWidth
        onClick={handleDownload}
      >
        {downloading ? "Downloading…" : "Choose & Download"}
      </Button>

      {/* progress bar: determinate / indeterminate */}
      {downloading && (
        <LinearProgress
          sx={{ mt: 2 }}
          variant={progress ? "determinate" : "indeterminate"}
          value={progress}
        />
      )}
      </Box>
    </Box>
  );
}