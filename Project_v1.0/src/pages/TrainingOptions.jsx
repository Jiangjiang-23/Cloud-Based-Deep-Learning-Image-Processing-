// src/pages/TrainingOptions.jsx
import React, { useEffect, useState } from "react";
import {
  AppBar,
  Toolbar,
  Avatar,
  Box,
  Button,
  Typography,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Paper
} from "@mui/material";
import { useNavigate, useLocation } from "react-router-dom";
import Logout from "./Logout.jsx"; // adjust path if needed
import axios from "axios";

function TrainingOptions({ token: propToken, setToken }) {
  const navigate = useNavigate();
  const location = useLocation();

  /* ------------------------------------------------------------------
   * Auth & user avatar (keeps behaviour consistent with other pages)
   * ------------------------------------------------------------------ */
  const [token] = useState(() => propToken || localStorage.getItem("token") || "");
  const [avatar, setAvatar] = useState(localStorage.getItem("avatar") || "");
  const historyId = new URLSearchParams(location.search).get("history_id") || "";

  useEffect(() => {
    const fetchAvatar = async () => {
      try {
        const res = await axios.get("/api/profile", {
          headers: { Authorization: `Bearer ${token}` }
        });
        const avatarUrl = res.data.avatarUrl || "";
        setAvatar(avatarUrl);
        localStorage.setItem("avatar", avatarUrl);
      } catch (err) {
        console.error("Failed to fetch avatar:", err);
      }
    };
    if (token) fetchAvatar();
  }, [token]);

  /* ------------------------------------------------------------------
   * Option state (placeholder until backend schema is finalised)
   * ------------------------------------------------------------------ */
  const [formData, setFormData] = useState({
    option1: "",
    option2: "",
    option3: "",
    option4: ""
  });

  const handleChange = (field) => (e) => {
    setFormData({ ...formData, [field]: e.target.value });
  };

  /* ------------------------------------------------------------------
   * Submit selected options and move to the next stage
   * ------------------------------------------------------------------ */
  const handleGo = async () => {
    try {
      // TODO: replace with real endpoint once backend contract is ready
      // await axios.post("/api/train/options", { ...formData, historyId }, { headers: { Authorization: `Bearer ${token}` } });
      const target = historyId ? `/TrainingStage1?history_id=${historyId}` : "/TrainingStage1";
      navigate(target);
    } catch (err) {
      console.error("Failed to submit training options:", err);
    }
  };

  /* ------------------------------------------------------------------
   * UI
   * ------------------------------------------------------------------ */
  return (
    <Box>
      {/* ----------------------------- Top Nav ------------------------------ */}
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

      {/* ----------------------------- Main Card ---------------------------- */}
      <Box
        sx={{
          height: "calc(100vh - 64px)",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          bgcolor: "#f5f7fa"
        }}
      >
        <Paper elevation={4} sx={{ p: 6, borderRadius: 4, minWidth: 480 }}> {/* card */}
          <Typography variant="h4" fontWeight="bold" align="center" gutterBottom>
            Options
          </Typography>

          {/* Form Fields */}
          <Box sx={{ display: "flex", flexDirection: "column", gap: 3, my: 4 }}>
            {/* Text inputs */}
            <TextField
              label="Option 1 (placeholder)"
              variant="outlined"
              value={formData.option1}
              onChange={handleChange("option1")}
              fullWidth
            />
            <TextField
              label="Option 2 (placeholder)"
              variant="outlined"
              value={formData.option2}
              onChange={handleChange("option2")}
              fullWidth
            />

            {/* Select inputs */}
            <FormControl fullWidth>
              <InputLabel id="opt3-label">Option 3</InputLabel>
              <Select
                labelId="opt3-label"
                label="Option 3"
                value={formData.option3}
                onChange={handleChange("option3")}
              >
                <MenuItem value="A">A</MenuItem>
                <MenuItem value="B">B</MenuItem>
                <MenuItem value="C">C</MenuItem>
              </Select>
            </FormControl>

            <FormControl fullWidth>
              <InputLabel id="opt4-label">Option 4</InputLabel>
              <Select
                labelId="opt4-label"
                label="Option 4"
                value={formData.option4}
                onChange={handleChange("option4")}
              >
                <MenuItem value="X">X</MenuItem>
                <MenuItem value="Y">Y</MenuItem>
                <MenuItem value="Z">Z</MenuItem>
              </Select>
            </FormControl>
          </Box>

          {/* GO button */}
          <Box sx={{ display: "flex", justifyContent: "center" }}>
            <Button variant="contained" color="primary" size="large" onClick={handleGo}>
              GO
            </Button>
          </Box>
        </Paper>
      </Box>
    </Box>
  );
}

export default TrainingOptions;
