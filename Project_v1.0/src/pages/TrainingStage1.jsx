// import React, { useEffect, useState } from "react";
// import {
//   AppBar,
//   Toolbar,
//   Avatar,
//   Box,
//   Button,
//   Typography,
//   Paper,
//   LinearProgress,
//   CircularProgress
// } from "@mui/material";
// import { useNavigate, useLocation } from "react-router-dom";
// import Logout from "./Logout.jsx";
// import axios from "axios";

// function TrainingStage1({ token: propToken, setToken }) {
//   const navigate   = useNavigate();
//   const location   = useLocation();

//   /* -------------------- Auth -------------------- */
//   const [token]  = useState(() => propToken || localStorage.getItem("token") || "");
//   const [avatar, setAvatar] = useState(localStorage.getItem("avatar") || "");
//   const historyId = new URLSearchParams(location.search).get("history_id") || "";

//   useEffect(() => {
//     if (!token) return;
//     axios
//       .get("/api/profile", { headers: { Authorization: `Bearer ${token}` } })
//       .then(({ data }) => {
//         setAvatar(data.avatarUrl || "");
//         localStorage.setItem("avatar", data.avatarUrl || "");
//       })
//       .catch((err) => console.error("fetch avatar error", err));
//   }, [token]);

//   /* -------------------- Progress -------------------- */
//   const [epoch, setEpoch] = useState(0);
//   const [maxEpoch, setMaxEpoch] = useState(100);
//   const [iter, setIter] = useState(0);            // 实际表示 Batch 序号
//   const [iterTotal, setIterTotal] = useState(0);  // 实际表示 Batch 总数
//   const [isRunning, setIsRunning] = useState(false);
//   const [isStopped, setIsStopped] = useState(false);

//   /* -------------------- Preview -------------------- */
//   const [previewImage,  setPreviewImage]  = useState("");
//   const [previewError,  setPreviewError]  = useState("");
//   const [previewLoading, setPreviewLoading] = useState(true);

//   /* -------------------- Logs -------------------- */
//   const [lastLog, setLastLog] = useState("");

//   /* ---- Inference 状态 ---- */
//   const [inferRunning, setInferRunning] = useState(false);
//   const [inferPlane, setInferPlane] = useState("");      // "YZ" / "XZ" / ""
//   const [inferProgress, setInferProgress] = useState(0); // 0~100
//   const [inferLog, setInferLog] = useState("");
//   const [inferStep, setInferStep] = useState(0);         // 当前步数（分子）
//   const [inferTotal, setInferTotal] = useState(0);       // 总步数（分母）

//   /* -------------------- helpers -------------------- */

//   // 仅发送控制命令；不在本页发起训练（避免覆盖 TrainingOptions 中提交的手动参数）
//   const callControl = async (path) => {
//     try {
//       await axios.post(
//         path,
//         { history_id: historyId, stage: "stage1" },
//         { headers: { Authorization: `Bearer ${token}` } }
//       );
//     } catch (err) {
//       console.error(`${path} error`, err);
//     }
//   };

//   /* -------------------- lifecycle -------------------- */

//   // 1) 进入页面先探测一次当前训练状态，决定是否处于 running
//   useEffect(() => {
//     if (!token || !historyId) return;

//     const probe = async () => {
//       try {
//         const { data } = await axios.get("/api/train-progress", {
//           params: { history_id: historyId, stage: "stage1" },
//           headers: { Authorization: `Bearer ${token}` }
//         });

//         if (data.current_epoch != null) setEpoch(data.current_epoch);
//         if (data.total_epoch != null)  setMaxEpoch(data.total_epoch);
//         if (data.current_iter != null) setIter(data.current_iter);
//         if (data.total_iter != null)   setIterTotal(data.total_iter);
//         if (data.last_log)             setLastLog(data.last_log);

//         const running = typeof data.running === 'boolean'
//           ? data.running
//           : (data.total_epoch ? data.current_epoch < data.total_epoch : false);

//         setIsRunning(running);
//         setIsStopped(!running || (data.total_epoch && data.current_epoch >= data.total_epoch));
//       } catch (err) {
//         console.error("probe progress error", err);
//         setIsRunning(false);
//         setIsStopped(true);
//       }
//     };

//     probe();
//   }, [token, historyId]);

//   // 2) 轮询训练进度（epoch / batch），并同步 last_log（若后端返回）
//   useEffect(() => {
//     if (!isRunning) return;
//     let timer;

//     const fetchProgress = async () => {
//       try {
//         const { data } = await axios.get("/api/train-progress", {
//           params: { history_id: historyId, stage: "stage1" },
//           headers: { Authorization: `Bearer ${token}` }
//         });

//         if (data.current_epoch != null) setEpoch(data.current_epoch);
//         if (data.total_epoch != null)  setMaxEpoch(data.total_epoch);
//         if (data.current_iter != null) setIter(data.current_iter);
//         if (data.total_iter != null)   setIterTotal(data.total_iter);
//         if (data.last_log)             setLastLog(data.last_log);

//         if (data.total_epoch && data.current_epoch >= data.total_epoch) {
//           setIsRunning(false);
//           setIsStopped(true);
//           clearInterval(timer);
//         }
//       } catch (err) {
//         if (err.response?.status === 401) {
//           console.error("JWT expired");
//           setIsRunning(false);
//         } else {
//           console.error("progress poll error", err);
//         }
//       }
//     };

//     fetchProgress();
//     timer = setInterval(fetchProgress, 2500);
//     return () => clearInterval(timer);
//   }, [isRunning, token, historyId]);

//   // 3) 订阅 SSE 日志，只在 running 时连接
//   useEffect(() => {
//     if (!isRunning || !historyId) return;

//     const url = `/api/train-stream?history_id=${encodeURIComponent(historyId)}&token=${encodeURIComponent(token)}`;
//     const es = new EventSource(url);

//     const regexes = [
//       /Epoch\s+(\d+)\s*\/\s*(\d+).*?(Iter|Batch|Step)\s+(\d+)\s*\/\s*(\d+)/i,
//       /epoch[:\s]+(\d+)\s*\/\s*(\d+).*?batch[:\s]+(\d+)\s*\/\s*(\d+)/i,
//       /epoch\s+(\d+)\s+of\s+(\d+).*?step\s+(\d+)\s*\/\s*(\d+)/i,
//     ];
//     const iterationsOnly = /\[\s*Iterations?\s+(\d+)\s*\]/i;

//     es.onmessage = (ev) => {
//       try {
//         const { line } = JSON.parse(ev.data);
//         if (line) setLastLog(line);

//         let matched = false;
//         for (const re of regexes) {
//           const m = line.match(re);
//           if (m) {
//             const e   = Number(m[1]);
//             const et  = Number(m[2]);
//             const it  = Number(m[4]);
//             const itt = Number(m[5]);
//             if (!Number.isNaN(e))   setEpoch(e);
//             if (!Number.isNaN(et))  setMaxEpoch(et);
//             if (!Number.isNaN(it))  setIter(it);
//             if (!Number.isNaN(itt)) setIterTotal(itt);
//             matched = true;
//             break;
//           }
//         }
//         if (!matched) {
//           const m2 = line.match(iterationsOnly);
//           if (m2) {
//             const it = Number(m2[1]);
//             if (!Number.isNaN(it)) setIter(it);
//           }
//         }
//       } catch {}
//     };

//     es.addEventListener("end", () => es.close());
//     es.onerror = (e) => {
//       console.error("SSE error", e);
//     };
//     return () => es.close();
//   }, [isRunning, historyId, token]);

//   // 4) 轮询最新测试图像
//   useEffect(() => {
//     if (!isRunning) return;

//     const fetchPreview = async () => {
//       try {
//         const response = await fetch("/api/get-latest-test-image", {
//           method: "POST",
//           headers: {
//             "Content-Type": "application/json",
//             "Authorization": `Bearer ${token}`,
//           },
//           body: JSON.stringify({
//             history_id: historyId,
//             stage: "stage1",
//           }),
//         });

//         const data = await response.json();

//         if (response.ok && data.image_base64) {
//           setPreviewImage(data.image_base64);
//           setPreviewError("");
//         } else {
//           setPreviewImage("");
//           setPreviewError(data.error || "Image not available yet");
//         }
//       } catch (error) {
//         setPreviewImage("");
//         setPreviewError("Failed to fetch preview image");
//       } finally {
//         setPreviewLoading(false);
//       }
//     };

//     setPreviewLoading(true);
//     fetchPreview();
//     const timer = setInterval(fetchPreview, 3000);
//     return () => clearInterval(timer);
//   }, [isRunning, historyId, token]);

//   /* -------------------- controls -------------------- */
//   const handleStop = async () => {
//     await callControl("/api/stop-training");
//     setIsRunning(false);
//     setIsStopped(true);
//   };

//   const handleContinue = async () => {
//     await callControl("/api/resume-training");
//     setIsRunning(true);
//   };

//   const handleNext = async () => {
//     try {
//       setInferRunning(true);
//       setInferPlane("");
//       setInferProgress(0);
//       setInferLog("");
//       setInferStep(0);
//       setInferTotal(0);

//       const es = new EventSource(
//         `/api/train-stream?history_id=${encodeURIComponent(historyId)}&token=${encodeURIComponent(token)}`
//       );

//       es.onmessage = (ev) => {
//         try {
//           const { line } = JSON.parse(ev.data);
//           if (!line) return;

//           setInferLog(line);

//           const p = line.match(/Starting inference for the\s+(yz|xz)\s+plane/i);
//           if (p) {
//             setInferPlane(p[1].toUpperCase());
//             setInferProgress(0);
//             setInferStep(0);
//             setInferTotal(0);
//           }

//           const m = line.match(/\((\d+(?:\.\d+)?)%\)/);
//           if (m) {
//             const v = parseFloat(m[1]);
//             if (!Number.isNaN(v)) setInferProgress(Math.max(0, Math.min(100, v)));
//           }

//           const step = line.match(/\b(\d+)\s*\/\s*(\d+)\b(?:\s*\((\d+(?:\.\d+)?)%\))?/);
//           if (step) {
//             const cur = Number(step[1]);
//             const tot = Number(step[2]) || 0;
//             setInferStep(cur);
//             setInferTotal(tot);
//             if (tot) setInferProgress(Math.min(100, (cur / tot) * 100));
//             if (/yz/i.test(line)) setInferPlane("YZ");
//             if (/xz/i.test(line)) setInferPlane("XZ");
//           }

//           const tq = line.match(/\b(\d+)\s*\/\s*(\d+)\b\s*\(\d+(?:\.\d+)?%/);
//           if (tq) {
//             const cur = Number(tq[1]);
//             const tot = Number(tq[2]) || 0;
//             setInferStep(cur);
//             setInferTotal(tot);
//             if (tot) setInferProgress(Math.min(100, (cur / tot) * 100));
//           }

//           if (line === "__TRAIN_DONE__" || line === "__INFER_DONE__") {
//             es.close();
//             setInferRunning(false);
//             const confirmed = window.confirm("Stage1 Inference Completed!\nClick OK to continue to Stage2.");
//             if (confirmed) navigate(`/TrainingStage2?history_id=${historyId}`);
//           }

//           if (line.startsWith("__TRAIN_ERROR__")) {
//             es.close();
//             setInferRunning(false);
//             alert(`Inference error: ${line.replace("__TRAIN_ERROR__:", "")}`);
//           }
//         } catch {}
//       };

//       es.addEventListener("end", () => es.close());
//       es.onerror = () => {};

//       axios.post(
//         "/api/inference",
//         { history_id: historyId, stage: "stage1" },
//         { headers: { Authorization: `Bearer ${token}` } }
//       ).catch((err) => {
//         es.close();
//         setInferRunning(false);
//         console.error("Inference start error", err);
//         alert("Failed to start inference.");
//       });

//     } catch (err) {
//       setInferRunning(false);
//       console.error("Inference error", err);
//       alert("Inference failed to start.");
//     }
//   };

//   /* -------------------- UI -------------------- */
//   return (
//     <Box>
//       <AppBar position="static" sx={{ bgcolor: "#333" }}>
//         <Toolbar>
//           <Button
//             onClick={() => navigate("/dashboard")}
//             sx={{ color: "white", fontWeight: "bold", textTransform: "none", fontSize: "1.2rem" }}
//           >
//             Dashboard
//           </Button>
//           <Box sx={{ flexGrow: 1 }} />
//           <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
//             <Avatar
//               alt="User Avatar"
//               src={avatar || undefined}
//               sx={{ cursor: "pointer", bgcolor: avatar ? "transparent" : "#eee" }}
//               onClick={() => navigate("/profile")}
//             />
//             {token && <Logout token={token} setToken={setToken} />}
//           </Box>
//         </Toolbar>
//       </AppBar>

//       <Box sx={{ p: 4 }}>
//         <Typography variant="h4" align="center" fontWeight="bold" gutterBottom>
//           TrainingStage&nbsp;1
//         </Typography>

//         <Box sx={{ display: "flex", justifyContent: "center", my: 2 }}>
//           <Paper
//             elevation={3}
//             sx={{
//               width: 1300,
//               maxWidth: "100%",
//               height: 300,
//               display: "flex",
//               alignItems: "center",
//               justifyContent: "center",
//               overflow: "hidden",
//               bgcolor: "#000"
//             }}
//           >
//             {epoch < 2 ? (
//               <Typography color="gray">Generating…</Typography>
//             ) : previewLoading ? (
//               <CircularProgress />
//             ) : previewImage ? (
//               <img
//                 src={previewImage}
//                 alt="SR preview"
//                 style={{ maxWidth: "100%", height: "100%", objectFit: "contain" }}
//               />
//             ) : (
//               <Typography color="gray">{previewError}</Typography>
//             )}
//           </Paper>
//         </Box>

//         <Box
//           sx={{
//             display: "flex",
//             justifyContent: "space-between",
//             width: 1300,
//             maxWidth: "100%",
//             mx: "auto",
//             mb: 4
//           }}
//         >
//           {["LR", "SR", "HR"].map((l) => (
//             <Typography key={l} variant="subtitle1" fontWeight="bold" color="text.secondary">
//               {l}
//             </Typography>
//           ))}
//         </Box>

//         <Box sx={{ mb: 3 }}>
//           <Typography variant="body1" gutterBottom>
//             Epoch Progress: {epoch} / {maxEpoch}
//           </Typography>
//           <LinearProgress variant="determinate" value={Math.min(100, (epoch / maxEpoch) * 100)} />

//           <Typography variant="body2" sx={{ mt: 1 }}>
//             Batch: {iterTotal ? `${iter} / ${iterTotal}` : (iter ? `${iter}` : "—")}
//           </Typography>
//           <LinearProgress
//             variant={iterTotal ? "determinate" : "indeterminate"}
//             value={iterTotal ? Math.min(100, (iter / iterTotal) * 100) : undefined}
//             sx={{ height: 6, borderRadius: 4 }}
//           />

//           {lastLog && (
//             <Typography variant="body2" sx={{ mt: 1.5, fontFamily: 'monospace', whiteSpace: 'pre-wrap' }}>
//               {lastLog}
//             </Typography>
//           )}
//         </Box>

//         {inferRunning && (
//           <Box sx={{ mt: 3 }}>
//             <Typography variant="h6" gutterBottom>
//               Inference Progress {inferPlane ? `(${inferPlane} plane)` : ""}
//             </Typography>

//             <LinearProgress variant="determinate" value={inferProgress} sx={{ height: 10, borderRadius: 4 }} />
//             <Typography variant="body2" sx={{ mt: 1 }}>
//               {inferStep} / {inferTotal ?? "?"} ({inferProgress.toFixed(2)}%)
//             </Typography>

//             {inferLog && (
//               <Typography
//                 variant="body2"
//                 sx={{ mt: 1.5, fontFamily: "monospace", whiteSpace: "pre-wrap" }}
//               >
//                 {inferLog}
//               </Typography>
//             )}
//           </Box>
//         )}

//         <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
//           <Box sx={{ display: "flex", gap: 4 }}>
//             <Button
//               variant="contained"
//               color="warning"
//               sx={{ width: 160, height: 50, fontSize: 16 }}
//               onClick={handleStop}
//               disabled={!isRunning}
//             >
//               STOP
//             </Button>
//             <Button
//               variant="contained"
//               color="primary"
//               sx={{ width: 160, height: 50, fontSize: 16 }}
//               onClick={handleContinue}
//               disabled={isRunning || epoch >= maxEpoch}
//             >
//               CONTINUE
//             </Button>
//           </Box>
//           <Button
//             variant="contained"
//             color="primary"
//             sx={{ width: 200, height: 56, fontSize: 18 }}
//             onClick={handleNext}
//             disabled={!isStopped || inferRunning}
//           >
//             NEXT
//           </Button>
//         </Box>
//       </Box>
//     </Box>
//   );
// }

// export default TrainingStage1;

import React, { useEffect, useState, useRef } from "react";
import {
  AppBar,
  Toolbar,
  Avatar,
  Box,
  Button,
  Typography,
  Paper,
  CircularProgress,
} from "@mui/material";
import { useNavigate, useLocation } from "react-router-dom";
import Logout from "./Logout.jsx";
import axios from "axios";

function TrainingStage1({ token: propToken, setToken }) {
  const navigate   = useNavigate();
  const location   = useLocation();

  /* -------------------- Auth -------------------- */
  const [token]  = useState(() => propToken || localStorage.getItem("token") || "");
  const [avatar, setAvatar] = useState(localStorage.getItem("avatar") || "");
  const historyId = new URLSearchParams(location.search).get("history_id") || "";

  useEffect(() => {
    if (!token) return;
    axios
      .get("/api/profile", { headers: { Authorization: `Bearer ${token}` } })
      .then(({ data }) => {
        setAvatar(data.avatarUrl || "");
        localStorage.setItem("avatar", data.avatarUrl || "");
      })
      .catch((err) => console.error("fetch avatar error", err));
  }, [token]);

  /* -------------------- 状态 -------------------- */
  const [isRunning, setIsRunning]   = useState(false);
  const [isStopped, setIsStopped]   = useState(false);

  const [previewImage,  setPreviewImage]  = useState("");
  const [previewError,  setPreviewError]  = useState("");
  const [previewLoading, setPreviewLoading] = useState(true);

  const [lastLog, setLastLog] = useState("");

  // 仅 Stage1 推理 UI（NEXT）
  const [inferRunning, setInferRunning] = useState(false);
  const [inferPlane, setInferPlane] = useState(""); // "YZ"/"XZ"
  const [inferLog, setInferLog] = useState("");

  const esRef = useRef(null); // 保存 SSE 实例，便于清理

  /* -------------------- 控制命令 -------------------- */
  const callControl = async (path) => {
    try {
      await axios.post(
        path,
        { history_id: historyId, stage: "stage1" },
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (err) {
      console.error(`${path} error`, err);
    }
  };

  const handleStop = async () => {
    await callControl("/api/stop-training");
    setIsRunning(false);
    setIsStopped(true);
  };

  const handleContinue = async () => {
    await callControl("/api/resume-training");
    setIsRunning(true); // 触发重新连接 SSE
  };

  /* -------------------- 日志（SSE，仅显示 log） -------------------- */
  useEffect(() => {
    if (!token || !historyId) return;

    // 只有在运行时才连；未运行就不连，以免 404
    if (!isRunning) {
      // 清理旧的 SSE
      if (esRef.current) {
        try { esRef.current.close(); } catch {}
        esRef.current = null;
      }
      return;
    }

    const url = `/api/train-stream?history_id=${encodeURIComponent(historyId)}&token=${encodeURIComponent(token)}`;
    const es  = new EventSource(url);
    esRef.current = es;

    es.onopen = () => {
      setIsStopped(false);
      // 连接上说明后端正在训练
      setIsRunning(true);
    };

    es.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data);
        const line = data?.line || "";
        if (!line) return;

        // 直接显示日志最后一行
        setLastLog(line);

        // 训练/推理的结束/错误标记（如果你的后端会发这些）
        if (line === "__TRAIN_DONE__") {
          setIsRunning(false);
          setIsStopped(true);
          try { es.close(); } catch {}
        }
        if (line.startsWith("__TRAIN_ERROR__")) {
          setIsRunning(false);
          setIsStopped(true);
          try { es.close(); } catch {}
        }

        // 推理辅助（NEXT 按钮流程）
        const p = line.match(/Starting inference for the\s+(yz|xz)\s+plane/i);
        if (p) setInferPlane(p[1].toUpperCase());
        setInferLog(line);
        if (line === "__INFER_DONE__") {
          try { es.close(); } catch {}
          setInferRunning(false);
          const confirmed = window.confirm("Stage1 Inference Completed!\nClick OK to continue to Stage2.");
          if (confirmed) navigate(`/TrainingStage2?history_id=${historyId}`);
        }
      } catch {}
    };

    es.addEventListener("end", () => {
      try { es.close(); } catch {}
      setIsRunning(false);
      setIsStopped(true);
    });

    es.onerror = (e) => {
      console.error("SSE error", e);
      try { es.close(); } catch {}
      setIsRunning(false);
      setIsStopped(true);
    };

    return () => {
      try { es.close(); } catch {}
      esRef.current = null;
    };
  }, [isRunning, token, historyId, navigate]);

  /* -------------------- 预览图（仍然保留） -------------------- */
  useEffect(() => {
    if (!isRunning) return;

    const fetchPreview = async () => {
      try {
        const response = await fetch("/api/get-latest-test-image", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ history_id: historyId, stage: "stage1" }),
        });
        const data = await response.json();
        if (response.ok && data.image_base64) {
          setPreviewImage(data.image_base64);
          setPreviewError("");
        } else {
          setPreviewImage("");
          setPreviewError(data.error || "Image not available yet");
        }
      } catch (error) {
        setPreviewImage("");
        setPreviewError("Failed to fetch preview image");
      } finally {
        setPreviewLoading(false);
      }
    };

    setPreviewLoading(true);
    fetchPreview();
    const t = setInterval(fetchPreview, 3000);
    return () => clearInterval(t);
  }, [isRunning, historyId, token]);

  /* -------------------- 进入页面：探测是否在跑 -------------------- */
  useEffect(() => {
    if (!token || !historyId) return;
    // 轻量探测：如果进程在跑，后端通常会有队列，SSE能连上；
    // 这里先问一下 /api/train-progress 仅仅判断 running（不依赖 total/epoch）
    axios
      .get("/api/train-progress", {
        params: { history_id: historyId, stage: "stage1" },
        headers: { Authorization: `Bearer ${token}` },
      })
      .then(({ data }) => {
        const running =
          typeof data.running === "boolean"
            ? data.running
            : false;
        setIsRunning(running);
        setIsStopped(!running);
        if (data.last_log) setLastLog(data.last_log);
      })
      .catch(() => {
        setIsRunning(false);
        setIsStopped(true);
      });
  }, [token, historyId]);

  /* -------------------- NEXT = 触发推理 -------------------- */
  const handleNext = async () => {
    try {
      setInferRunning(true);
      setInferPlane("");
      setInferLog("");

      // 复用现有 SSE（或新开一个短 SSE）显示推理 log
      const es = new EventSource(
        `/api/train-stream?history_id=${encodeURIComponent(historyId)}&token=${encodeURIComponent(token)}`
      );

      es.onmessage = (ev) => {
        try {
          const { line } = JSON.parse(ev.data);
          if (!line) return;
          setInferLog(line);
          const p = line.match(/Starting inference for the\s+(yz|xz)\s+plane/i);
          if (p) setInferPlane(p[1].toUpperCase());
          if (line === "__INFER_DONE__" || line === "__TRAIN_DONE__") {
            try { es.close(); } catch {}
            setInferRunning(false);
            const ok = window.confirm("Stage1 Inference Completed!\nClick OK to continue to Stage2.");
            if (ok) navigate(`/TrainingStage2?history_id=${historyId}`);
          }
          if (line.startsWith("__TRAIN_ERROR__")) {
            try { es.close(); } catch {}
            setInferRunning(false);
            alert(`Inference error: ${line.replace("__TRAIN_ERROR__:", "")}`);
          }
        } catch {}
      };

      es.addEventListener("end", () => { try { es.close(); } catch {} });
      es.onerror = () => { try { es.close(); } catch {} };

      axios.post(
        "/api/inference",
        { history_id: historyId, stage: "stage1" },
        { headers: { Authorization: `Bearer ${token}` } }
      ).catch((err) => {
        try { es.close(); } catch {}
        setInferRunning(false);
        console.error("Inference start error", err);
        alert("Failed to start inference.");
      });

    } catch (err) {
      setInferRunning(false);
      console.error("Inference error", err);
      alert("Inference failed to start.");
    }
  };

  /* -------------------- UI -------------------- */
  return (
    <Box>
      <AppBar position="static" sx={{ bgcolor: "#333" }}>
        <Toolbar>
          <Button
            onClick={() => navigate("/dashboard")}
            sx={{ color: "white", fontWeight: "bold", textTransform: "none", fontSize: "1.2rem" }}
          >
            Dashboard
          </Button>
          <Box sx={{ flexGrow: 1 }} />
          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <Avatar
              alt="User Avatar"
              src={avatar || undefined}
              sx={{ cursor: "pointer", bgcolor: avatar ? "transparent" : "#eee" }}
              onClick={() => navigate("/profile")}
            />
            {token && <Logout token={token} setToken={setToken} />}
          </Box>
        </Toolbar>
      </AppBar>

      <Box sx={{ p: 4 }}>
        <Typography variant="h4" align="center" fontWeight="bold" gutterBottom>
          TrainingStage&nbsp;1
        </Typography>

        {/* 预览图 */}
        <Box sx={{ display: "flex", justifyContent: "center", my: 2 }}>
          <Paper
            elevation={3}
            sx={{
              width: 1300,
              maxWidth: "100%",
              height: 300,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
              bgcolor: "#000",
            }}
          >
            {!isRunning && !previewImage ? (
              <Typography color="gray">Not running</Typography>
            ) : previewLoading ? (
              <CircularProgress />
            ) : previewImage ? (
              <img
                src={previewImage}
                alt="SR preview"
                style={{ maxWidth: "100%", height: "100%", objectFit: "contain" }}
              />
            ) : (
              <Typography color="gray">{previewError}</Typography>
            )}
          </Paper>
        </Box>

        {/* 只显示日志 */}
        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
            Latest Log
          </Typography>
          <Paper variant="outlined" sx={{ p: 2, fontFamily: "monospace", whiteSpace: "pre-wrap" }}>
            {lastLog || "—"}
          </Paper>
        </Box>

        {/* 推理日志（NEXT 后） */}
        {inferRunning && (
          <Box sx={{ mb: 3 }}>
            <Typography variant="h6" gutterBottom>
              Inference {inferPlane ? `(${inferPlane} plane)` : ""}
            </Typography>
            <Paper variant="outlined" sx={{ p: 2, fontFamily: "monospace", whiteSpace: "pre-wrap" }}>
              {inferLog || "—"}
            </Paper>
          </Box>
        )}

        {/* 控制按钮 */}
        <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
          <Box sx={{ display: "flex", gap: 4 }}>
            <Button
              variant="contained"
              color="warning"
              sx={{ width: 160, height: 50, fontSize: 16 }}
              onClick={handleStop}
              disabled={!isRunning}
            >
              STOP
            </Button>
            <Button
              variant="contained"
              color="primary"
              sx={{ width: 160, height: 50, fontSize: 16 }}
              onClick={handleContinue}
              disabled={isRunning}
            >
              CONTINUE
            </Button>
          </Box>
          <Button
            variant="contained"
            color="primary"
            sx={{ width: 200, height: 56, fontSize: 18 }}
            onClick={handleNext}
            disabled={!isStopped || inferRunning}
          >
            NEXT
          </Button>
        </Box>
      </Box>
    </Box>
  );
}

export default TrainingStage1;