import { useState, useEffect } from 'react';
import { Navigate, Routes, Route, BrowserRouter, useParams } from "react-router-dom";
import Register from "./pages/Register.jsx";
import Login from "./pages/Login.jsx";
import Dashboard from './pages/Dashboard.jsx';
import EditPresentation from './pages/editPresentation.jsx'; // go to the edit presentation page
import PresentationPreview from './pages/presentationPreview.jsx';// go to the presentation page

// redirect the component
function RedirectToFirstSlide() {
  const { id } = useParams();
  return <Navigate to={`/presentation/${id}/slide/1`} replace />;
}

function RedirectToFirstSlidePreview() {
  const { id } = useParams();
  return <Navigate to={`/preview/${id}/slide/1`} replace />;
}

function App() {
  const [token, setToken] = useState(null);

  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    if (savedToken !== null) {
      setToken(savedToken);
      console.log('token found', savedToken);
    } else {
      console.log('no token found');
    }
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/register" replace />} />
        <Route path="/dashboard" element={<Dashboard token={token} setToken={setToken} />} /> 
        <Route path="/register" element={<Register token={token} setTokenFn={setToken} />} />
        <Route path="/login" element={<Login token={token} setTokenFn={setToken} />} />
        
        {/* For the url */}
        <Route 
          path="/presentation/:id/slide/:slideNumber" 
          element={<EditPresentation token={token} setToken={setToken} />} 
        />
        <Route 
          path="/preview/:id/slide/:slideNumber" 
          element={<PresentationPreview token={token} setToken={setToken} />} 
        />

        {/* When there is no slideNumber, use the redirect component */}
        <Route path="/presentation/:id" element={<RedirectToFirstSlide />} />
        <Route path="/preview/:id" element={<RedirectToFirstSlidePreview />} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
