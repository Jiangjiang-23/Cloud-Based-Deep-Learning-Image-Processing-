import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
// import NewPresentDialog from '../component/NewPresentDialog.jsx';
// import PresentationList from '../component/presentationList.jsx';
import Logout from '../pages/Logout.jsx';
// import { getStore, pushStore } from '../component/storeService.jsx';
import { AppBar, Toolbar, Typography, Container } from '@mui/material';

// Dashboard component to display all presentations and handle data fetching and manipulation
function Dashboard({ token, setToken }) {
  const navigate = useNavigate();
  const [storeData, setStoreData] = useState({}); // Store data for all presentations

  // Function to fetch data from the backend and update the store
  const fetchStoreData = () => {
    getStore(new Date().getTime())  // Pass a timestamp to prevent caching
      .then((data) => {
        console.log("Fetched data from backend:", data.store); // Log fetched data for debugging
        if (data && data.store) {
          setStoreData(data.store); // Update storeData if data exists
        } else {
          setStoreData({});
        }
      })
      .catch((error) => {
        console.error("Error fetching store data:", error);
      });
  };  

  // useEffect hook to check for token and fetch data on component mount
  // 这里删除的代码用于直接检测是否能够进入dashboard 页面
//   useEffect(() => {
//     const token = localStorage.getItem('token');
//     if (!token) {
//       navigate('/login');  // Redirect to login if token is missing
//     } else {
//       fetchStoreData(); // Fetch data on page load
//     }
//   }, [navigate]);

  // Function to add a new presentation to the store
//   const addNewPresentation = (newPresentation) => {
//     const newId = Date.now();  // Use timestamp as a unique ID
    
//     // Add ID to the new presentation object
//     const updatedPresentation = { ...newPresentation, id: newId }; 
  
//     // Update store data with the new presentation
//     const updatedStoreData = {
//       ...storeData,
//       [newId]: updatedPresentation,
//     };
  
//     pushStore(updatedStoreData)
//       .then(() => {
//         fetchStoreData(); // Refetch data after updating
//       })
//       .catch((error) => {
//         console.error("Error adding data:", error);
//       });
//   };
  
  // Function to update an existing presentation
//   const updatePresentation = (updatedPresentation) => {
//     console.log("Attempting to update ID:", updatedPresentation.id); // Log ID to be updated
//     console.log("Current store data:", storeData); // Log current store data for debugging
  
//     // Update store data with modified fields
//     const updatedStoreData = {
//       ...storeData,
//       [updatedPresentation.id]: {
//         ...storeData[updatedPresentation.id], // Retain existing data
//         title: updatedPresentation.title,
//         description: updatedPresentation.description,
//         // Add other fields to be updated here if needed
//       },
//     };
  
//     pushStore(updatedStoreData)
//       .then(() => {
//         fetchStoreData(); // Refetch data after updating
//       })
//       .catch((error) => {
//         console.error("Error updating data:", error);
//       });
//   };
  
  // Function to delete a presentation by its ID
//   const deletePresentation = (presentationId) => {
//     console.log("Attempting to delete ID:", presentationId); // Log ID to be deleted
//     console.log("Store data:", storeData); // Log current store data for debugging
    
//     // Remove presentation from store data
//     const updatedStoreData = { ...storeData };
//     delete updatedStoreData[presentationId];

    
//     pushStore(updatedStoreData)
//       .then(() => {
//         fetchStoreData(); // Refetch data after deletion
//       })
//       .catch((error) => {
//         console.error("Error deleting data:", error);
//       });
//   };
  
  // Render the dashboard with AppBar, new presentation dialog, and presentation list
  return (
    <div>
      {/* AppBar with Logout button */}
      <AppBar position="static" sx={{ bgcolor: '#333', color: 'white' }}>
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1, fontWeight: 'bold' }}>
            Dashboard
          </Typography>
          {token && <Logout token={token} setToken={setToken} />}
        </Toolbar>
      </AppBar>

      {/* Container for presentations and controls */}
      <Container sx={{ textAlign: 'center'}}>
        <Typography variant="h4" sx={{ textAlign: 'center', color: 'text.primary', mb: 4, mt:10 }}>
          All Presentations. Take your pick.
        </Typography>
        
        {/* Dialog to add a new presentation */}
        {/* <NewPresentDialog addNewPresentation={addNewPresentation}/> */}
        
        {/* List of all presentations */}
        {/* <PresentationList 
          presentations={Object.values(storeData)} 
          updatePresentation={updatePresentation} 
          deletePresentation={deletePresentation} 
        /> */}
      </Container>
    </div>
  );
}

export default Dashboard;
