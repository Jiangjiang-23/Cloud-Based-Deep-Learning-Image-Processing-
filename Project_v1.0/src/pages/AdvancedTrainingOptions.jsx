import React, { useEffect, useState } from "react";
import {
  AppBar,
  Toolbar,
  Avatar,
  Box,
  Button,
  Typography,
  TextField,
  Checkbox,
  FormControlLabel,
  Paper
} from "@mui/material";
import { useNavigate, useLocation } from "react-router-dom";
import Logout from "./Logout.jsx";
import axios from "axios";

function AdvancedTrainingOptions({ token: propToken, setToken }) {
  const navigate = useNavigate();
  const location = useLocation();

  /* -------------------- Auth & avatar -------------------- */
  const [token] = useState(() => propToken || localStorage.getItem("token") || "");
  const [avatar, setAvatar] = useState(localStorage.getItem("avatar") || "");
  const historyId = new URLSearchParams(location.search).get("history_id") || "";

  useEffect(() => {
    const fetchAvatar = async () => {
      try {
        const { data } = await axios.get("/api/profile", { headers: { Authorization: `Bearer ${token}` } });
        setAvatar(data.avatarUrl || "");
        localStorage.setItem("avatar", data.avatarUrl || "");
      } catch (err) {
        console.error("Failed to fetch avatar", err);
      }
    };
    if (token) fetchAvatar();
  }, [token]);

  const defaultStage1 = {
    n_epochs: 100,
    crop_size: 64,
    num_crops: 2600,
    gen_lr: 0.00005,
    disc_lr: 0.00005,
    w_cycle_loss: 8.0,
    w_identity_loss: 0.0,
    train_batch_size: 4,
    test_batch_size: 4,
    gen_numResBlocks: 6,
    disc_numInterBlocks: 2,
    stage: "stage1",
  };
  const defaultStage2 = {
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
    stage: "stage2",
  };

  const optionMeta = [
    { key: "n_epochs", label: "Epochs", type: "int", tooltip: "Total number of training epochs" },
    { key: "crop_size", label: "Crop Size", type: "int", tooltip: "Patch size (3D cube)" },
    { key: "num_crops", label: "Num Crops", type: "int", tooltip: "Number of patches cropped from original image" },
    { key: "gen_lr", label: "Generator LR", type: "float", tooltip: "Generator learning rate" },
    { key: "disc_lr", label: "Discriminator LR", type: "float", tooltip: "Discriminator learning rate" },
    { key: "w_cycle_loss", label: "Cycle Loss Weight", type: "float", tooltip: "Cycle consistency loss weight" },
    { key: "w_identity_loss", label: "Identity Loss Weight", type: "float", tooltip: "Identity loss weight" },
    { key: "train_batch_size", label: "Train Batch Size", type: "int", tooltip: "Training batch size" },
    { key: "test_batch_size", label: "Test Batch Size", type: "int", tooltip: "Test batch size" },
    { key: "gen_numResBlocks", label: "Generator ResBlocks", type: "int", tooltip: "Number of residual blocks in generator" },
    { key: "disc_numInterBlocks", label: "Discriminator InterBlocks", type: "int", tooltip: "Number of intermediate blocks in discriminator" },
  ];

  const [stage1, setStage1] = useState(defaultStage1);
  const [stage2, setStage2] = useState(defaultStage2);
  const [trainAll, setTrainAll] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (stageSetter) => (key) => (e) => {
    const value = e.target.value;
    stageSetter((prev) => ({ ...prev, [key]: value }));
  };

  // 数值化（避免把字符串传给后端）
  const normalize = (obj) => {
    const intKeys = ["n_epochs","crop_size","num_crops","train_batch_size","test_batch_size","gen_numResBlocks","disc_numInterBlocks"];
    const floatKeys = ["gen_lr","disc_lr","w_cycle_loss","w_identity_loss"];
    const out = { ...obj };
    intKeys.forEach(k => { if (out[k] !== "" && out[k] != null) out[k] = parseInt(out[k], 10); });
    floatKeys.forEach(k => { if (out[k] !== "" && out[k] != null) out[k] = parseFloat(out[k]); });
    return out;
  };

  const handleStartTraining = async () => {
    setLoading(true);
    try {
      // 1) 把两阶段参数都保存到 sessionStorage（供后续页面用）
      sessionStorage.setItem("trainOptions", JSON.stringify({
        stage1: normalize(stage1),
        stage2: normalize(stage2),
        trainAll: !!trainAll,
      }));

      // 2) 只启动 Stage1（无论是否勾选 Train all，都不要在这里启动 Stage2）
      await axios.post(
        "/api/train-stage",
        { ...normalize(stage1), history_id: historyId, stage: "stage1" },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // 3) 跳到 Stage1 页面
      navigate(historyId ? `/TrainingStage1?history_id=${historyId}` : "/TrainingStage1");
    } catch (err) {
      alert("Failed to start training: " + (err?.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <AppBar position="static" sx={{ bgcolor: "#333" }}>
        <Toolbar>
          <Button onClick={() => navigate("/dashboard")} sx={{ color: "white", fontWeight: "bold", textTransform: "none", fontSize: "1.2rem" }}>
            Dashboard
          </Button>
          <Box sx={{ flexGrow: 1 }} />
          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <Avatar alt="User Avatar" src={avatar || undefined} sx={{ cursor: "pointer", bgcolor: avatar ? "transparent" : "#eee" }} onClick={() => navigate("/profile")} />
            {token && <Logout token={token} setToken={setToken} />}
          </Box>
        </Toolbar>
      </AppBar>

      <Box sx={{ minHeight: "calc(100vh - 64px)", display: "flex", justifyContent: "center", alignItems: "flex-start", bgcolor: "#f5f7fa", p: 3, overflow: "auto" }}>
        <Paper elevation={4} sx={{ p: 4, borderRadius: 4, width: "95%", maxWidth: 1400, minHeight: "fit-content", my: 2 }}>
          <Typography variant="h4" fontWeight="bold" align="center" gutterBottom sx={{ mb: 4 }}>
            Advanced Training Options
          </Typography>

          <Box sx={{ display: "flex", gap: 4, flexWrap: "wrap", justifyContent: "center" }}>
            {/* Stage 1 */}
            <Box sx={{ flex: "1 1 500px", minWidth: 500, maxWidth: 600 }}>
              <Typography variant="h6" gutterBottom sx={{ mb: 3 }}>Stage 1</Typography>
              <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                {optionMeta.map(opt => (
                  <TextField
                    key={opt.key}
                    label={opt.label}
                    type={opt.type === "int" ? "number" : "text"}
                    value={stage1[opt.key] || ""}
                    onChange={handleChange(setStage1)(opt.key)}
                    fullWidth
                    size="small"
                    placeholder={opt.tooltip}
                    inputProps={opt.type === "int" ? { min: 1 } : {}}
                    sx={{ mb: 1 }}
                  />
                ))}
              </Box>
            </Box>

            {/* Stage 2 */}
            <Box sx={{ flex: "1 1 500px", minWidth: 500, maxWidth: 600 }}>
              <Typography variant="h6" gutterBottom sx={{ mb: 3 }}>Stage 2</Typography>
              <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                {optionMeta.map(opt => (
                  <TextField
                    key={opt.key}
                    label={opt.label}
                    type={opt.type === "int" ? "number" : "text"}
                    value={stage2[opt.key] || ""}
                    onChange={handleChange(setStage2)(opt.key)}
                    fullWidth
                    size="small"
                    placeholder={opt.tooltip}
                    inputProps={opt.type === "int" ? { min: 1 } : {}}
                    sx={{ mb: 1 }}
                  />
                ))}
              </Box>
            </Box>
          </Box>

          <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 4, mb: 2 }}>
            <FormControlLabel
              control={<Checkbox checked={trainAll} onChange={(e) => setTrainAll(e.target.checked)} />}
              label="Train all"
            />
          </Box>

          <Box sx={{ display: "flex", justifyContent: "center", gap: 3, mt: 4, flexWrap: "wrap" }}>
            {/* <Button
              variant="outlined"
              color="primary"
              size="large"
              onClick={() => navigate("/TrainingOptions" + (historyId ? `?history_id=${historyId}` : ""))}
              disabled={loading}
              sx={{ px: 4, py: 1.5 }}
            >
              Back to Normal Options
            </Button> */}
            <Button
              variant="contained"
              color="primary"
              size="large"
              onClick={handleStartTraining}
              disabled={loading}
              sx={{ px: 4, py: 1.5 }}
            >
              Start Training
            </Button>
          </Box>
        </Paper>
      </Box>
    </Box>
  );
}

export default AdvancedTrainingOptions;