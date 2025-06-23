import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  FormControlLabel,
  Checkbox,
} from '@mui/material';

// VideoControl component for managing video properties
export default function VideoControl({ open, onClose, onSave, initialData }) {
  const [width, setWidth] = useState(initialData?.width || 50); // Default width percentage
  const [height, setHeight] = useState(initialData?.height || 30); // Default height percentage
  const [videoUrl, setVideoUrl] = useState(initialData?.videoUrl || ''); // Video URL
  const [autoPlay, setAutoPlay] = useState(initialData?.autoPlay || false); // Autoplay option
  const [left, setLeft] = useState(initialData?.left || 0); // Left position percentage
  const [top, setTop] = useState(initialData?.top || 0); // Top position percentage
  const [zIndex, setZIndex] = useState(initialData?.zIndex || 1); // Z-index for layering
  const [error, setError] = useState({ width: '', height: '', left: '', top: '', url: '', zIndex: '' }); // Error messages

  // Update state with initial data when it changes
  useEffect(() => {
    if (initialData) {
      setWidth(initialData.width);
      setHeight(initialData.height);
      setVideoUrl(initialData.videoUrl);
      setAutoPlay(initialData.autoPlay);
      setLeft(initialData.left || 0);
      setTop(initialData.top || 0);
      setZIndex(initialData.zIndex || 1);
    }
  }, [initialData]);

  // Handle saving and validating the video data
  const handleSave = () => {
    const errors = {};
    const embedUrl = convertToEmbedUrl(videoUrl, autoPlay);
    // Validate YouTube URL
    if (!embedUrl) {
      errors.url = 'Please enter a valid YouTube video URL.';
    }
    if (width < 0 || width > 100) {
      errors.width = 'Width must be between 0 and 100%.';
    }
    if (height < 0 || height > 100) {
      errors.height = 'Height must be between 0 and 100%.';
    }
    if (left < 0 || left > 100) {
      errors.left = 'Left position must be between 0 and 100%.';
    }
    if (top < 0 || top > 100) {
      errors.top = 'Top position must be between 0 and 100%.';
    }
    if (zIndex < 1) {
      errors.zIndex = 'Z-Index must be at least 1.';
    }

    // If any errors, set error state and do not save
    if (Object.keys(errors).length > 0) {
      setError(errors);
      return;
    }
    // Save video properties and close dialog
    onSave({
      key: initialData?.key,
      width: Number(width),
      height: Number(height),
      videoUrl: embedUrl,
      autoPlay,
      left: Number(left),
      top: Number(top),
      zIndex: Number(zIndex),
    });
    onClose();
  };
  // Convert YouTube video URL to embeddable format
  const convertToEmbedUrl = (url, autoPlay) => {
    try {
      const parsedUrl = new URL(url);
      let videoId = '';

      // Extract video ID based on YouTube URL patterns
      if (parsedUrl.searchParams.has('v')) {
        videoId = parsedUrl.searchParams.get('v');
      } else if (parsedUrl.hostname === 'youtu.be') {
        videoId = parsedUrl.pathname.substring(1);
      } else if (parsedUrl.hostname === 'www.youtube.com' && parsedUrl.pathname.startsWith('/embed/')) {
        videoId = parsedUrl.pathname.split('/embed/')[1];
      } else {
        return null;
      }
      // Generate embed URL with autoplay option if enabled
      let embedUrl = `https://www.youtube.com/embed/${videoId}`;
      if (autoPlay) {
        embedUrl += '?autoplay=1&mute=1';
      }
      return embedUrl;
    } catch {
      return null;
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{initialData ? 'Edit Video' : 'Add Video'}</DialogTitle>
      <DialogContent>
        {/* Width input */}
        <TextField
          autoFocus
          margin="dense"
          label="Width (%)"
          type="number"
          inputProps={{ min: 0, max: 100, step: 1 }}
          fullWidth
          value={width}
          onChange={(e) => setWidth(e.target.value)}
          error={!!error.width}
          helperText={error.width}
        />
        {/* Height input */}
        <TextField
          margin="dense"
          label="Height (%)"
          type="number"
          inputProps={{ min: 0, max: 100, step: 1 }}
          fullWidth
          value={height}
          onChange={(e) => setHeight(e.target.value)}
          error={!!error.height}
          helperText={error.height}
        />
        {/* Left position input */}
        <TextField
          margin="dense"
          label="Left (%)(X)"
          type="number"
          inputProps={{ min: 0, max: 100, step: 1 }}
          fullWidth
          value={left}
          onChange={(e) => setLeft(e.target.value)}
          error={!!error.left}
          helperText={error.left}
        />
        {/* Top position input */}
        <TextField
          margin="dense"
          label="Top (%)(Y)"
          type="number"
          inputProps={{ min: 0, max: 100, step: 1 }}
          fullWidth
          value={top}
          onChange={(e) => setTop(e.target.value)}
          error={!!error.top}
          helperText={error.top}
        />
        {/* YouTube video URL input */}
        <TextField
          margin="dense"
          label="YouTube Video URL"
          type="text"
          fullWidth
          value={videoUrl}
          onChange={(e) => setVideoUrl(e.target.value)}
          helperText={error.url || "Enter a YouTube video URL, e.g., https://www.youtube.com/watch?v=dQw4w9WgXcQ"}
          error={!!error.url}
        />
        {/* Autoplay option */}
        <FormControlLabel
          control={
            <Checkbox
              checked={autoPlay}
              data-testid="auto-play-checkbox"
              onChange={(e) => setAutoPlay(e.target.checked)}
            />
          }
          label="Auto Play"
        />
      </DialogContent>
      
      {/* Dialog actions for canceling or saving */}
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={handleSave} color="primary" data-testid="auto-play-save">
          {initialData ? 'Save Changes' : 'Add Video'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
