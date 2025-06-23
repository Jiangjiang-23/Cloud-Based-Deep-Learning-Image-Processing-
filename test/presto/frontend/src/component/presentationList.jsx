import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Grid, Card, CardContent, Typography, Button } from '@mui/material';
import EditDialog from './editDialog';

// PresentationList component for displaying a list of presentations
export default function PresentationList({ presentations, updatePresentation, deletePresentation }) {
  const [selectedPresentation, setSelectedPresentation] = useState(null);
  const navigate = useNavigate();

  // Handle editing a presentation by setting the selected presentation for the edit dialog
  const handleEdit = (presentation) => {
    setSelectedPresentation(presentation);
  };

  // Close the edit dialog
  const handleClose = () => {
    setSelectedPresentation(null);
  };

  // Navigate to a single presentation view
  const goToSingle = (id) => {
    navigate(`/presentation/${id}`);
  };

  return (
    <Box sx={{ flexGrow: 1, marginTop: 4, padding: 2 }}>
      {/* Grid container for presentation cards */}
      <Grid container spacing={3} justifyContent="center">
        {presentations
          .filter(presentation => presentation.id) // Filter out presentations without an ID
          .map((presentation) => (
            <Grid item key={presentation.id}>
              <Card 
                sx={{ 
                  width: 400, 
                  height: 200, 
                  display: 'flex', 
                  flexDirection: 'column', 
                  justifyContent: 'space-between', 
                  boxShadow: 2, 
                  borderRadius: 2,
                  overflow: 'hidden',
                  transition: 'transform 0.3s ease-in-out',
                  '&:hover': {
                    transform: 'scale(1.05)', // Scale effect on hover
                  },
                }}
              >
                <CardContent 
                  sx={{ 
                    display: 'flex', 
                    flexDirection: 'column', 
                    alignItems: 'center', 
                    justifyContent: 'space-between', 
                    height: '100%',
                    padding: 2 
                  }}
                >
                  {/* Display the presentation title, truncated to 5 words */}
                  <Typography
                    variant="h6"
                    sx={{ fontWeight: 'bold', color: 'text.primary', mb: 1 }}
                  >
                    {presentation.title
                      ? presentation.title.split(' ').slice(0, 5).join(' ') + (presentation.title.split(' ').length > 5 ? '...' : '')
                      : ''}
                  </Typography>

                  {/* Thumbnail area */}
                  <Box
                    sx={{
                      width: '90%',
                      height: '40px', // Fixed height for the thumbnail area
                      backgroundColor: presentation.thumbnail ? 'transparent' : 'grey.300',
                      borderRadius: 1,
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 2,
                    }}
                  >
                    {presentation.thumbnail && (
                      <img
                        src={presentation.thumbnail}
                        alt={presentation.title}
                        style={{ width: '100%', height: '100%', objectFit: 'contain' }} // Set to 'contain' to maintain aspect ratio
                      />
                    )}
                  </Box>

                  {/* Display the presentation description, truncated to 10 words */}
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 1, textAlign: 'center' }}
                  >
                    {presentation.description
                      ? presentation.description.split(' ').slice(0, 10).join(' ') + (presentation.description.split(' ').length > 10 ? '...' : '')
                      : ''}
                  </Typography>

                  {/* Display the slide count */}
                  <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
                    Slides: {presentation.slides ? Object.keys(presentation.slides).length : 0}
                  </Typography>
                  
                  {/* Action buttons: Edit, Open, and Delete */}
                  <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
                    <Button
                      variant="contained"
                      color="primary"
                      size="small"
                      onClick={() => handleEdit(presentation)}
                      sx={{ fontWeight: 'bold' }}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="outlined"
                      color="primary"
                      size="small"
                      onClick={() => goToSingle(presentation.id)}
                      sx={{ fontWeight: 'bold' }}
                    >
                      Open
                    </Button>
                    <Button
                      variant="contained"
                      color="error"
                      size="small"
                      onClick={() => deletePresentation(presentation.id)}
                      sx={{ fontWeight: 'bold' }}
                    >
                      Delete
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
      </Grid>

      {/* EditDialog component for editing the selected presentation */}
      {selectedPresentation && (
        <EditDialog
          presentation={selectedPresentation}
          open={Boolean(selectedPresentation)}
          onClose={handleClose}
          updatePresentation={updatePresentation}
        />
      )}
    </Box>
  );
}



