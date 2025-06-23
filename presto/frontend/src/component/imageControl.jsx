import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  InputLabel,
  FormControl,
  Select,
  MenuItem,
  Typography
} from '@mui/material';

// ImageControl component for configuring image settings including overlay text
export default function ImageControl({ open, onClose, onSave, initialData }) {
  // State variables for image settings
  const [width, setWidth] = useState(initialData?.width || 25);
  const [height, setHeight] = useState(initialData?.height || 20);
  const [altText, setAltText] = useState(initialData?.altText || '');
  const [sourceType, setSourceType] = useState(initialData?.sourceType || 'url');
  const [imageUrl, setImageUrl] = useState(initialData?.imageUrl || '');
  const [imageFile, setImageFile] = useState(null);
  const [left, setLeft] = useState(initialData?.left || 0);
  const [top, setTop] = useState(initialData?.top || 0);
  const [zIndex, setZIndex] = useState(initialData?.zIndex || 1);
  
  // State variables for overlay text and positioning
  const [overlayText, setOverlayText] = useState(initialData?.overlayText || '');
  const [textColor, setTextColor] = useState(initialData?.textColor || '#000000');
  const [textLeft, setTextLeft] = useState(initialData?.textLeft || 0);
  const [textTop, setTextTop] = useState(initialData?.textTop || 0);
  
  // State for handling validation errors
  const [error, setError] = useState({ 
    width: '', 
    height: '', 
    url: '', 
    file: '', 
    textLeft: '', 
    textTop: '' 
  });

  // Set initial data when the component mounts or when initialData changes
  useEffect(() => {
    if (initialData) {
      setWidth(initialData.width);
      setHeight(initialData.height);
      setAltText(initialData.altText || '');
      setSourceType(initialData.sourceType || 'url');
      setImageUrl(initialData.imageUrl || '');
      setLeft(initialData.left || 0);
      setTop(initialData.top || 0);
      setZIndex(initialData.zIndex || 1);
      setOverlayText(initialData.overlayText || '');
      setTextColor(initialData.textColor || '#000000');
      setTextLeft(initialData.textLeft || 0);
      setTextTop(initialData.textTop || 0);
    }
  }, [initialData]);

  // Save the configured settings and validate inputs
  const handleSave = () => {
    const errors = {};
    if (sourceType === 'url' && !imageUrl.trim()) {
      errors.url = 'Please enter a valid image URL.';
    }
    if (sourceType === 'file' && !imageFile) {
      errors.file = 'Please upload an image file.';
    }
    if (width < 0 || width > 100) {
      errors.width = 'Width must be between 0 and 100%.';
    }
    if (height < 0 || height > 100) {
      errors.height = 'Height must be between 0 and 100%.';
    }
    if (textLeft < 0 || textLeft > 100) {
      errors.textLeft = 'Text Left position must be between 0 and 100%.';
    }
    if (textTop < 0 || textTop > 100) {
      errors.textTop = 'Text Top position must be between 0 and 100%.';
    }

    // Display errors if any
    if (Object.keys(errors).length > 0) {
      setError(errors);
      return;
    }

    // Prepare data to be saved
    const saveData = {
      key: initialData?.key,
      width: Number(width),
      height: Number(height),
      altText,
      sourceType,
      left: Number(left),
      top: Number(top),
      zIndex: Number(zIndex),
      overlayText,
      textColor,
      textLeft: Number(textLeft),
      textTop: Number(textTop),
    };

    // If the image source is a file, convert it to a base64 string before saving
    if (sourceType === 'file' && imageFile) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result;
        saveData.imageUrl = base64String;
        console.log('Saving data with file:', saveData); // Debug log
        onSave(saveData);
        onClose();
      };
      reader.readAsDataURL(imageFile);
      return;
    }

    saveData.imageUrl = imageUrl;
    console.log('Saving data with URL:', saveData); // Debug log
    onSave(saveData);
    onClose();
  };

  // Handle file selection for uploading an image
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setImageFile(file);
    setError(prev => ({ ...prev, file: '' }));
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{initialData ? 'Edit Image' : 'Add Image'}</DialogTitle>
      <DialogContent>
        {/* Input fields for width and height */}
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

        {/* Select source type: URL or file */}
        <FormControl fullWidth margin="dense">
          <InputLabel>Image Source</InputLabel>
          <Select
            value={sourceType}
            onChange={(e) => setSourceType(e.target.value)}
            label="Image Source"
          >
            <MenuItem value="url">URL</MenuItem>
            <MenuItem value="file">File</MenuItem>
          </Select>
        </FormControl>
        
        {/* Image URL input or file upload based on sourceType */}
        {sourceType === 'url' ? (
          <TextField
            margin="dense"
            label="Image URL"
            type="text"
            fullWidth
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            helperText={error.url || "Enter the image URL, e.g., https://example.com/image.jpg"}
            error={!!error.url}
          />
        ) : (
          <>
            <Button variant="contained" component="label" sx={{ mt: 2 }}>
              Upload Image
              <input type="file" accept="image/*" hidden onChange={handleFileChange} />
            </Button>
            {error.file && (
              <Typography color="error" variant="body2" sx={{ mt: 1 }}>
                {error.file}
              </Typography>
            )}
            {sourceType === 'file' && imageFile && (
              <Typography variant="body2" sx={{ mt: 1 }}>
                Selected File: {imageFile.name}
              </Typography>
            )}
          </>
        )}

        {/* Overlay text settings */}
        <TextField
          margin="dense"
          label="Overlay Text"
          type="text"
          fullWidth
          value={overlayText}
          onChange={(e) => setOverlayText(e.target.value)}
        />
        <TextField
          margin="dense"
          label="Text Color"
          type="color"
          fullWidth
          value={textColor}
          onChange={(e) => setTextColor(e.target.value)}
          InputLabelProps={{
            shrink: true,
          }}
        />
        <TextField
          margin="dense"
          label="Text Left (%)"
          type="number"
          inputProps={{ min: 0, max: 100, step: 1 }}
          fullWidth
          value={textLeft}
          onChange={(e) => setTextLeft(e.target.value)}
          error={!!error.textLeft}
          helperText={error.textLeft}
        />
        <TextField
          margin="dense"
          label="Text Top (%)"
          type="number"
          inputProps={{ min: 0, max: 100, step: 1 }}
          fullWidth
          value={textTop}
          onChange={(e) => setTextTop(e.target.value)}
          error={!!error.textTop}
          helperText={error.textTop}
        />

        {/* Positioning for the image */}
        <TextField
          margin="dense"
          label="Left (%)(X)"
          type="number"
          inputProps={{ min: 0, max: 100, step: 1 }}
          fullWidth
          value={left}
          onChange={(e) => setLeft(e.target.value)}
        />
        <TextField
          margin="dense"
          label="Top (%)(Y)"
          type="number"
          inputProps={{ min: 0, max: 100, step: 1 }}
          fullWidth
          value={top}
          onChange={(e) => setTop(e.target.value)}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={handleSave} color="primary" data-testid="Save-the-new-image">
          {initialData ? 'Save Changes' : 'Add Image'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
