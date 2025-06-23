import { useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, TextField, Button } from '@mui/material';

// EditDialog component for editing presentation details
export default function EditDialog({ presentation, open, onClose, updatePresentation }) {
  // Local state for title and description
  const [title, setTitle] = useState(presentation.title);
  const [description, setDescription] = useState(presentation.description);

  // Handle save action, updating the presentation details and closing the dialog
  const handleSave = () => {
    const updatedPresentation = { ...presentation, title, description };
    updatePresentation(updatedPresentation);
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose}>
      {/* Dialog title */}
      <DialogTitle>Edit Presentation</DialogTitle>
      
      {/* Dialog content for editing title and description */}
      <DialogContent>
        {/* Title input field with a 5-word display limit */}
        <TextField
          label="Title (displays up to 5 words)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          fullWidth
          margin="normal"
        />
        
        {/* Description input field with a 10-word display limit */}
        <TextField
          label="Description (displays up to 10 words)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          fullWidth
          margin="normal"
        />
      </DialogContent>

      {/* Dialog actions for cancel and save */}
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={handleSave}>
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}
