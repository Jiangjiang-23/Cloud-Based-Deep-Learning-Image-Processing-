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
  LinearProgress
} from "@mui/material";
import axios from "axios";

/* 仅用于读取 history 列表 */
const api = axios.create({ baseURL: "/api" });
api.interceptors.request.use((c) => {
  const t = localStorage.getItem("token");
  if (t) c.headers.Authorization = `Bearer ${t}`;
  return c;
});

export default function DownloadStage2() {
  const [history, setHistory] = useState([]);
  const [hid, setHid] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0); // 0-100，0 表 indeterminate

  /* 1. 获取历史列表 */
  useEffect(() => {
    api
      .get("/history")
      .then(({ data }) => setHistory(data))
      .catch((e) => console.error("load history:", e));
  }, []);

  /* 2. 单文件流式下载并汇报进度 */
  const streamDownload = async (
    url,
    fileHandle,
    // 回调：已完成百分比 (0-100)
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

  /* 3. 点击下载（两个文件串行） */
  // const handleDownload = async () => {
  //   if (!hid) return;
  //   setDownloading(true);
  //   setProgress(0);

  //   try {
  //     const dir = await window.showDirectoryPicker({ id: "stage2-result" });
  //     const h5Handle = await dir.getFileHandle("3D_Final.h5", { create: true });
  //     const tifHandle = await dir.getFileHandle("3D_Final.tif", { create: true });

  //     const base = `/api/download-stage2-result?history_id=${encodeURIComponent(hid)}`;

  //     /* 3-1 下载 .h5（0-50%） */
  //     await streamDownload(`${base}&fname=3D_Final.h5`, h5Handle, (p) =>
  //       setProgress(p * 0.5)
  //     );

  //     /* 3-2 下载 .tif（50-100%） */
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
      // 1) 如果支持 showDirectoryPicker 且在 https/localhost，走原逻辑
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

      // 2) 否则降级：下载 ZIP
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/download-stage2-zip?history_id=${encodeURIComponent(hid)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(res.statusText);

      // 有 Content-Length 就显示进度；没有就 indeterminate
      const total = Number(res.headers.get("content-length") || 0);
      if (!res.body) throw new Error("ReadableStream not supported");
      const reader = res.body.getReader();
      const chunks = [];
      let received = 0;
      setProgress(total ? 1 : 0); // 有长度就先给 1%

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


  /* 4. 渲染 */
  return (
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

      {/* 进度条：确定型 / 不确定型 */}
      {downloading && (
        <LinearProgress
          sx={{ mt: 2 }}
          variant={progress ? "determinate" : "indeterminate"}
          value={progress}
        />
      )}
    </Box>
  );
}