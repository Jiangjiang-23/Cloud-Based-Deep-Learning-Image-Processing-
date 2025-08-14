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
import ProgressBar from "../components/ProgressBar.jsx";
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

  /* -------------------- state -------------------- */
  const [isRunning, setIsRunning]   = useState(false);
  const [isStopped, setIsStopped]   = useState(false);

  const [previewImage,  setPreviewImage]  = useState("");
  const [previewError,  setPreviewError]  = useState("");
  const [previewLoading, setPreviewLoading] = useState(true);

  const [lastLog, setLastLog] = useState("");

  // only Stage1 inference UI (NEXT)
  const [inferRunning, setInferRunning] = useState(false);
  const [inferPlane, setInferPlane] = useState(""); // "YZ"/"XZ"
  const [inferLog, setInferLog] = useState("");

  const esRef = useRef(null); // save SSE instance, for cleanup

  /* -------------------- control command -------------------- */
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
    setIsRunning(true); // trigger re-connection SSE
  };

  /* -------------------- log (SSE, only display log) -------------------- */
  useEffect(() => {
    if (!token || !historyId) return;

    // only connect when running; do not connect when not running, to avoid 404
    if (!isRunning) {
      // clean up old SSE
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
      // connected means backend is training
      setIsRunning(true);
    };

    es.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data);
        const line = data?.line || "";
        if (!line) return;

        // directly display the last line of the log
        setLastLog(line);

        // training/inference end/error mark (if your backend sends these)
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

        // inference assistant (NEXT button process)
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

  /* -------------------- preview image (still kept) -------------------- */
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

  /* -------------------- enter page: detect if running -------------------- */
  useEffect(() => {
    if (!token || !historyId) return;
    // lightweight detection: if the process is running, the backend usually has a queue, and SSE can be connected;
    // here we first ask /api/train-progress to only check running (not dependent on total/epoch)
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

  /* -------------------- NEXT = trigger inference -------------------- */
  const handleNext = async () => {
    try {
      setInferRunning(true);
      setInferPlane("");
      setInferLog("");

      // reuse existing SSE (or open a short SSE) to display inference log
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
            <ProgressBar currentStage="train stage 1" />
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
          TrainingStage&nbsp;1
        </Typography>

        {/* preview image */}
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

        {/* only display log */}
        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
            Latest Log
          </Typography>
          <Paper variant="outlined" sx={{ p: 2, fontFamily: "monospace", whiteSpace: "pre-wrap" }}>
            {lastLog || "—"}
          </Paper>
        </Box>

        {/* inference log (after NEXT) */}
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

        {/* control buttons */}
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