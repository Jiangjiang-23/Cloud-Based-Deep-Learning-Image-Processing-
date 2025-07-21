// import { useState } from 'react'
// import reactLogo from './assets/react.svg'
// import viteLogo from '/vite.svg'
// import './App.css'

// function App() {
//   const [count, setCount] = useState(0)

//   return (
//     <>
//       <div>
//         <a href="https://vite.dev" target="_blank">
//           <img src={viteLogo} className="logo" alt="Vite logo" />
//         </a>
//         <a href="https://react.dev" target="_blank">
//           <img src={reactLogo} className="logo react" alt="React logo" />
//         </a>
//       </div>
//       <h1>Vite + React</h1>
//       <div className="card">
//         <button onClick={() => setCount((count) => count + 1)}>
//           count is {count}
//         </button>
//         <p>
//           Edit <code>src/App.jsx</code> and save to test HMR
//         </p>
//       </div>
//       <p className="read-the-docs">
//         Click on the Vite and React logos to learn more
//       </p>
//     </>
//   )
// }

// export default App


import { useState, useEffect } from 'react';
import { Navigate, Routes, Route, BrowserRouter, useParams } from "react-router-dom";
import Register from "./pages/Register.jsx";
import Login from "./pages/Login.jsx";
import Dashboard from './pages/Dashboard.jsx';

import TrainAndInfer from './pages/TrainAndInfer.jsx';
import TrainPreview from './pages/TrainPreview.jsx';
import InferParameter from './pages/InferParameter.jsx';
import History from './pages/History.jsx';
import StartTask from './pages/StartTask.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';

// import EditPresentation from './pages/editPresentation.jsx'; // go to the edit presentation page
// import PresentationPreview from './pages/presentationPreview.jsx';// go to the presentation page

// // redirect the component
// function RedirectToFirstSlide() {
//   const { id } = useParams();
//   return <Navigate to={`/presentation/${id}/slide/1`} replace />;
// }

// function RedirectToFirstSlidePreview() {
//   const { id } = useParams();
//   return <Navigate to={`/preview/${id}/slide/1`} replace />;
// }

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

        <Route path="/TrainAndInfer" element={<TrainAndInfer />} />
        <Route path="/TrainPreview" element={<TrainPreview />} /> 
        <Route path="/InferParameter" element={<InferParameter />} />
        <Route path="/history" element={<History />} />
        <Route path="/start" element={<StartTask />} />

        <Route path="/admin/*" element={<AdminDashboard />} />

        
      
        {/* For the url */}
        {/* <Route 
          path="/presentation/:id/slide/:slideNumber" 
          element={<EditPresentation token={token} setToken={setToken} />} 
        />
        <Route 
          path="/preview/:id/slide/:slideNumber" 
          element={<PresentationPreview token={token} setToken={setToken} />} 
        /> */}

        {/* When there is no slideNumber, use the redirect component
        <Route path="/presentation/:id" element={<RedirectToFirstSlide />} />
        <Route path="/preview/:id" element={<RedirectToFirstSlidePreview />} /> */}

      </Routes>
    </BrowserRouter>
  );
}

export default App;

