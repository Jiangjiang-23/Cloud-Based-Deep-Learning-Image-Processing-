import { useState } from 'react';
import { Box, Modal, Button, TextField, Typography } from '@mui/material';

// Styling for the modal container
const style = {
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: 400,
  bgcolor: 'background.paper',
  border: '2px solid #000',
  boxShadow: 24,
  pt: 2,
  px: 4,
  pb: 3,
};

// NewPresentDialog component for creating a new presentation
export default function NewPresentDialog({ addNewPresentation }) {
  const [open, setOpen] = useState(false);
  const [newPresentationName, setNewPresentationName] = useState("");
  const [newPresentationDescription, setNewPresentationDescription] = useState("");
  const [newPresentationThumbnail, setNewPresentationThumbnail] = useState("");
  const [error, setError] = useState(false); // Error state for empty name field

  // Function to open the modal
  const handleOpen = () => setOpen(true);

  // Function to close the modal and reset error state
  const handleClose = () => {
    setOpen(false);
    setError(false); // Reset error state
  };

  // Handle the creation of a new presentation
  const handleCreate = () => {
    // Check if the name field is empty, set error state if true
    if (!newPresentationName.trim()) {
      setError(true);
      return;
    }
    
    // Create a new presentation object with default slide content
    const newPresentation = { 
      title: newPresentationName, 
      thumbnail: newPresentationThumbnail, 
      description: newPresentationDescription, 
      slides: {
        "slide1": { content: "" }
      }
    };
    
    console.log("Creating new presentation:", newPresentation);
    addNewPresentation(newPresentation); // Add the new presentation
    setOpen(false);
    setNewPresentationName(""); // Reset form fields
    setNewPresentationDescription("");
    setNewPresentationThumbnail("");
    setError(false); // Reset error state
  };

  return (
    <div>
      {/* Button to open the modal */}
      <Button onClick={handleOpen}>Try New One!</Button>
      <Modal
        open={open}
        onClose={handleClose}
        aria-labelledby="parent-modal-title"
        aria-describedby="parent-modal-description"
      >
        <Box sx={style}>
          <Typography id="parent-modal-title" variant="h6">
            Create a New Presentation
          </Typography>
          {/* Input for presentation name with error handling */}
          <TextField
            label="Presentation Name (displays up to 5 words)"
            value={newPresentationName}
            onChange={(e) => {
              setNewPresentationName(e.target.value);
              if (error) setError(false); // Clear error state on change
            }}
            fullWidth
            margin="normal"
            error={error} // Display red border if error
            helperText={error ? "Presentation name cannot be empty" : ""} // Show error message
          />
          {/* Input for presentation description */}
          <TextField
            label="Description (displays up to 10 words)"
            value={newPresentationDescription}
            onChange={(e) => setNewPresentationDescription(e.target.value)}
            fullWidth
            multiline
            rows={3}
            margin="normal"
          />
          {/* Input for thumbnail URL */}
          <TextField
            label="Thumbnail URL"
            value={newPresentationThumbnail}
            onChange={(e) => setNewPresentationThumbnail(e.target.value)}
            fullWidth
            margin="normal"
          />
          {/* Buttons for creating or closing the modal */}
          <Button onClick={handleCreate} sx={{ mt: 1 }} data-testid="create-button">Create</Button>
          <Button onClick={handleClose} sx={{ mt: 1 }} data-testid="close-button">Close</Button>

        </Box>
      </Modal>
    </div>
  );
}
