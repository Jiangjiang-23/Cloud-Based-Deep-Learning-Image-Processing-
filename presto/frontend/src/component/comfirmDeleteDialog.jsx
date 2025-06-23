import { Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions, Button } from '@mui/material';

// ConfirmDeleteDialog component for confirming deletion actions
function ConfirmDeleteDialog({ open, onClose, onConfirm, message }) {
  return (
    <Dialog open={open} onClose={onClose}>
      {/* Dialog title */}
      <DialogTitle>Confirm Delete</DialogTitle>
      
      {/* Dialog content displaying the confirmation message */}
      <DialogContent>
        <DialogContentText>
          {message}
        </DialogContentText>
      </DialogContent>
      
      {/* Dialog actions with Cancel and Delete buttons */}
      <DialogActions>
        {/* Close the dialog without deleting */}
        <Button onClick={onClose}>Cancel</Button>
        
        {/* Confirm deletion and trigger onConfirm */}
        <Button onClick={onConfirm} color="error" data-testid="Delete-presentation">Delete</Button>
      </DialogActions>
    </Dialog>
  );
}

export default ConfirmDeleteDialog;
