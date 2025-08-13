import React, { useEffect, useRef, useState } from "react";
import {
  AppBar,
  Toolbar,
  Avatar,
  Box,
  Button,
  Typography,
  Paper,
  CircularProgress,
  Snackbar,
  Alert,
} from "@mui/material";
import { useNavigate, useLocation } from "react-router-dom";
import Logout from "./Logout.jsx";
import ProgressBar from "../components/ProgressBar.jsx";
import axios from "axios";

function TrainingStage2({ token: propToken, setToken }) {
  const navigate = useNavigate();
  const location = useLocation();

  /* -------------------- Auth -------------------- */
  const [token] = useState(() => propToken || localStorage.getItem("token") || "");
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
      .catch(() => {});
  }, [token]);

  /* -------------------- UI state -------------------- */
  const [isRunning, setIsRunning]   = useState(false);
  const [isStopped, setIsStopped]   = useState(true);
  const [lastLog, setLastLog]       = useState("");

  // preview image (optional)
  const [previewImage, setPreviewImage]   = useState("");
  const [previewError, setPreviewError]   = useState("");
  const [previewLoading, setPreviewLoading] = useState(false);

  // message
  const [msg, setMsg]       = useState("");
  const [msgOpen, setMsgOpen] = useState(false);

  // event source & auto start protection
  const esRef = useRef(null);
  const autoStartGuard = useRef(false);

  /* -------------------- parameter reading & numericalization (from AdvancedTrainingOptions saved sessionStorage) -------------------- */
  const getStage2Payload = () => {
    const saved = JSON.parse(sessionStorage.getItem("trainOptions") || "{}");
    const s2 = saved?.stage2 || {};
    const def = {
      n_epochs: 100,
      crop_size: 96,
      num_crops: 2600,
      gen_lr: 0.00006,
      disc_lr: 0.00006,
      w_cycle_loss: 8.0,
      w_identity_loss: 0.0,
      train_batch_size: 4,
      test_batch_size: 2,
      gen_numResBlocks: 4,
      disc_numInterBlocks: 2,
    };
    const out = { ...def, ...s2 };
    const intKeys = ["n_epochs","crop_size","num_crops","train_batch_size","test_batch_size","gen_numResBlocks","disc_numInterBlocks"];
    const floatKeys = ["gen_lr","disc_lr","w_cycle_loss","w_identity_loss"];
    intKeys.forEach(k => { if (out[k] !== "" && out[k] != null) out[k] = parseInt(out[k], 10); });
    floatKeys.forEach(k => { if (out[k] !== "" && out[k] != null) out[k] = parseFloat(out[k]); });
    return out;
  };

  /* -------------------- control command -------------------- */
  const callControl = async (path) => {
    try {
      await axios.post(
        path,
        { history_id: historyId, stage: "stage2" },
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (err) {
      setMsg(`Request failed: ${path}`);
      setMsgOpen(true);
    }
  };

  const handleStop = async () => {
    await callControl("/api/stop-training");
    setIsRunning(false);
    setIsStopped(true);
  };

  const handleContinue = async () => {
    await callControl("/api/resume-training");
    setIsRunning(true);
    setIsStopped(false);
  };

  /* -------------------- enter page: directly auto start Stage2 (only trigger once) -------------------- */
  useEffect(() => {
    if (!token || !historyId) return;
    const autoStart = async () => {
      if (autoStartGuard.current) return;
      autoStartGuard.current = true;
      try {
        const payload = getStage2Payload();
        await axios.post(
          "/api/train-stage",
          { ...payload, history_id: historyId, stage: "stage2" },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setIsRunning(true);
        setIsStopped(false);
      } catch (e) {
        // if already running, the backend will return a case other than 200/409, all of which are considered failure prompts
        setMsg("Failed to start Stage 2: " + (e?.response?.data?.error || e.message));
        setMsgOpen(true);
        setIsRunning(false);
        setIsStopped(true);
      }
    };
    autoStart();
  }, [token, historyId]);

  /* -------------------- SSE: only display log (consistent with backend: use user_id+history_id as key, no need to pass stage) -------------------- */
  useEffect(() => {
    if (!token || !historyId) return;

    if (!isRunning) {
      if (esRef.current) { try { esRef.current.close(); } catch {} esRef.current = null; }
      return;
    }

    const url = `/api/train-stream?history_id=${encodeURIComponent(historyId)}&token=${encodeURIComponent(token)}`;
    const es  = new EventSource(url);
    esRef.current = es;

    es.onopen = () => {
      setIsRunning(true);
      setIsStopped(false);
    };

    es.onmessage = (ev) => {
      try {
        const payload = JSON.parse(ev.data || "{}");
        const line = payload?.line || "";
        if (!line) return;

        setLastLog(line);

        if (line.startsWith("__TRAIN_ERROR__")) {
          try { es.close(); } catch {};
          setIsRunning(false);
          setIsStopped(true);
          setMsg(line.replace("__TRAIN_ERROR__:", "") || "Training error");
          setMsgOpen(true);
        }
        if (line === "__TRAIN_DONE__") {
          try { es.close(); } catch {};
          setIsRunning(false);
          setIsStopped(true);
        }
      } catch {}
    };

    es.addEventListener("end", () => {
      try { es.close(); } catch {};
      setIsRunning(false);
      setIsStopped(true);
    });

    es.onerror = () => {
      try { es.close(); } catch {};
      setIsRunning(false);
      setIsStopped(true);
    };

    return () => {
      try { es.close(); } catch {};
      esRef.current = null;
    };
  }, [isRunning, token, historyId]);

  /* -------------------- preview image: polling (optional) -------------------- */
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
          body: JSON.stringify({ history_id: historyId, stage: "stage2" }),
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

  /* -------------------- UI -------------------- */
  return (
    <Box>
      <AppBar position="static" sx={{ 
        background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 25%, #90caf9 50%, #bbdefb 75%, #e3f2fd 100%)',
        borderBottom: '1px solid #1976d2',
        minHeight: '60px'
      }}>
        <Toolbar sx={{ display: 'flex', alignItems: 'center', py: 0.5, minHeight: '60px' }}>
          <Button
            onClick={() => navigate("/dashboard")}
            sx={{ color: "white", fontWeight: "bold", textTransform: "none", fontSize: "1.2rem" }}
          >
            Dashboard
          </Button>
          
          {/* Progress bar in the center */}
          <Box sx={{ flexGrow: 1, display: 'flex', justifyContent: 'center' }}>
            <ProgressBar currentStage="train stage 2" />
          </Box>
          
          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <Avatar
              alt="User Avatar"
              src={avatar || undefined}
              sx={{ cursor: "pointer", bgcolor: avatar ? "transparent" : "#eee" }}
              onClick={() => navigate("/profile")}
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

      <Box sx={{ p: 4 }}>
        <Typography variant="h4" align="center" fontWeight="bold" gutterBottom>
          TrainingStage 2
        </Typography>

        {/* preview image (optional) */}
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
                alt="preview"
                style={{ maxWidth: "100%", height: "100%", objectFit: "contain" }}
              />
            ) : (
              <Typography color="gray">{previewError}</Typography>
            )}
          </Paper>
        </Box>

        {/* only display log */}
        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
            Latest Log
          </Typography>
          <Paper variant="outlined" sx={{ p: 2, fontFamily: "monospace", whiteSpace: "pre-wrap" }}>
            {lastLog || "—"}
          </Paper>
        </Box>

        {/* control buttons (no START; auto start when page entered) */}
        <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
          <Box sx={{ display: "flex", gap: 4, flexWrap: "wrap", justifyContent: "center" }}>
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
            onClick={() => navigate(`/TrainAndInfer`)}
            disabled={!isStopped}
          >
            NEXT
          </Button>
        </Box>
      </Box>

      <Snackbar open={msgOpen} autoHideDuration={4000} onClose={() => setMsgOpen(false)}>
        <Alert severity="info" onClose={() => setMsgOpen(false)}>
          {msg}
        </Alert>
      </Snackbar>
    </Box>
  );
}

export default TrainingStage2;