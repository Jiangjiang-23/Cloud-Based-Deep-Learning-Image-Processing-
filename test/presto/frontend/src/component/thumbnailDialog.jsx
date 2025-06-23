import { useState } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, TextField, Typography, Box
} from '@mui/material';

// ThumbnailDialog component for updating a presentation thumbnail
export default function ThumbnailDialog({ open, onClose, onSave, initialData }) {
  const [thumbnailUrl, setThumbnailUrl] = useState(initialData || '');

  // Handle saving the thumbnail URL
  const handleSave = () => {
    onSave(thumbnailUrl);
  };

  // Handle file upload, converting file to a data URL for preview and storage
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setThumbnailUrl(reader.result); // Set the uploaded image as data URL
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <Dialog open={open} onClose={onClose}>
      <DialogTitle>Update Thumbnail</DialogTitle>
      <DialogContent>
        {/* Instructions for thumbnail input */}
        <Typography variant="body2">
          You can enter an image URL or upload an image file as the thumbnail.
        </Typography>
        
        {/* Input for direct URL entry */}
        <TextField
          margin="dense"
          label="Thumbnail URL"
          type="text"
          fullWidth
          value={thumbnailUrl}
          onChange={(e) => setThumbnailUrl(e.target.value)}
          data-testid="thumbnail-url-input"
        />
        
        {/* Divider text */}
        <Typography variant="body2" align="center" mt={2}>
          OR
        </Typography>
        
        {/* Button for uploading an image file */}
        <Button variant="contained" component="label" fullWidth sx={{ mt: 2 }}>
          Upload Image
          <input type="file" hidden accept="image/*" onChange={handleFileChange} />
        </Button>
        
        {/* Preview of the thumbnail if a URL or file is provided */}
        {thumbnailUrl && (
          <Box mt={2} display="flex" justifyContent="center">
            <img
              src={thumbnailUrl}
              alt="Thumbnail Preview"
              style={{ maxWidth: '100%', maxHeight: 200 }}
            />
          </Box>
        )}
      </DialogContent>
      
      {/* Action buttons for saving or canceling */}
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={handleSave} color="primary" data-testid="save-button">
          Save Thumbnail
        </Button>
      </DialogActions>
    </Dialog>
  );
}
