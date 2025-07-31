// src/pages/TrainingStage2.jsx
// 更新：NEXT 按钮只有在点击 STOP 后才可用
// 通过 isStopped 状态控制；点击 STOP -> isStopped = true，开始/继续训练会重置为 false

import React, { useEffect, useRef, useState } from "react";
import {
  AppBar,
  Toolbar,
  Avatar,
  Box,
  Button,
  Typography,
  Paper,
  LinearProgress
} from "@mui/material";
import { useNavigate, useLocation } from "react-router-dom";
import Logout from "./Logout.jsx";
import axios from "axios";

function TrainingStage2({ token: propToken, setToken }) {
  const navigate = useNavigate();
  const location = useLocation();

  /* ------------------------- Auth / Avatar ------------------------ */
  const [token] = useState(() => propToken || localStorage.getItem("token") || "");
  const [avatar, setAvatar] = useState(localStorage.getItem("avatar") || "");
  const historyId = new URLSearchParams(location.search).get("history_id") || "";

  useEffect(() => {
    const fetchAvatar = async () => {
      try {
        const res = await axios.get("/api/profile", {
          headers: { Authorization: `Bearer ${token}` }
        });
        setAvatar(res.data.avatarUrl || "");
        localStorage.setItem("avatar", res.data.avatarUrl || "");
      } catch (err) {
        console.error("Failed to fetch avatar", err);
      }
    };
    if (token) fetchAvatar();
  }, [token]);

  /* ------------------------- Training State ----------------------- */
  const maxEpoch = 100;
  const [epoch, setEpoch] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isStopped, setIsStopped] = useState(false); // NEW
  const timerRef = useRef(null);

  const startInterval = () => {
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setEpoch((prev) => {
        if (prev >= maxEpoch) {
          clearInterval(timerRef.current);
          setIsRunning(false);
          setIsStopped(true); // 训练自动结束也算“停”
          return maxEpoch;
        }
        return prev + 1;
      });
    }, 100);
  };

  const callApi = async (path) => {
    try {
      await axios.post(path, { historyId }, { headers: { Authorization: `Bearer ${token}` } });
    } catch (err) {
      console.error(`${path} error`, err);
    }
  };

  const handleStop = async () => {
    clearInterval(timerRef.current);
    setIsRunning(false);
    setIsStopped(true);
    await callApi("/api/train/stage2/stop");
  };

  const handleContinue = async () => {
    if (!isRunning && epoch < maxEpoch) {
      setIsRunning(true);
      setIsStopped(false);
      startInterval();
      await callApi("/api/train/stage2/continue");
    }
  };

  const handleNext = () => {
    const target = historyId ? `/TrainAndInfer?history_id=${historyId}` : "/TrainAndInfer";
    navigate(target);
  };

  /* ------------------------- Auto‑start on mount ------------------ */
  useEffect(() => {
    const initTraining = async () => {
      setIsRunning(true);
      setIsStopped(false);
      startInterval();
      await callApi("/api/train/stage2/start");
    };
    initTraining();

    return () => clearInterval(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------------------------- UI ------------------------------- */
  return (
    <Box>
      {/* 顶部导航栏 */}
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

      {/* 主体 */}
      <Box sx={{ p: 4 }}>
        <Box sx={{ display: "flex", justifyContent: "center" }}>
          <Typography variant="h4" fontWeight="bold" gutterBottom>
            TrainingStage&nbsp;2
          </Typography>
        </Box>

        <Box sx={{ display: "flex", justifyContent: "space-between", gap: 4, my: 4 }}>
          {["LR", "SR", "HR"].map((label) => (
            <Paper
              key={label}
              elevation={3}
              sx={{
                width: 500,
                height: 400,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 18,
                fontWeight: "bold",
                color: "gray"
              }}
            >
              {label}
            </Paper>
          ))}
        </Box>

        <Box sx={{ mb: 3 }}>
          <Typography variant="body1" gutterBottom>
            Epoch Progress: {epoch} / {maxEpoch}
          </Typography>
          <LinearProgress variant="determinate" value={(epoch / maxEpoch) * 100} />
        </Box>

        <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
          <Box sx={{ display: "flex", justifyContent: "center", gap: 4 }}>
            <Button
              variant="contained"
              color="warning"
              sx={{ width: 160, height: 50, fontSize: "16px" }}
              onClick={handleStop}
              disabled={!isRunning}
            >
              STOP
            </Button>
            <Button
              variant="contained"
              color="primary"
              sx={{ width: 160, height: 50, fontSize: "16px" }}
              onClick={handleContinue}
              disabled={isRunning || epoch >= maxEpoch}
            >
              CONTINUE
            </Button>
          </Box>
          <Button
            variant="contained"
            color="primary"
            sx={{ width: 200, height: 56, fontSize: "18px" }}
            onClick={handleNext}
            disabled={!isStopped}
          >
            NEXT
          </Button>
        </Box>
      </Box>
    </Box>
  );
}

export default TrainingStage2;
