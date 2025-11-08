import React, { useContext } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Header from './components/Header';
import LeftSidebar from './components/LeftSidebar';
import RightSidebar from './components/RightSidebar';
import Home from './pages/Home';
import Discover from './pages/Discover';
import Blog from './pages/Blog';
import Group from './pages/Group';
import Activity from './pages/Activity';
import './App.css';
import BottomNav from './components/BottomNav';
import Profile from './pages/Profile';
import UserProfile from './pages/UserProfile';
import ReelsDemo from './components/ReelsDemo';
import Reels from './pages/Reels';
import Login from './pages/Login';
import Signup from './pages/Signup';
import { AuthContext } from './context/AuthContext';
import Chat from './pages/Chat';

function Protected({ children }) {
  const { token } = useContext(AuthContext);
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

function App() {
  const location = useLocation();
  const isAuth = location.pathname === '/login' || location.pathname === '/signup';
  return (
    <div className="App">
      {!isAuth && <Header />}
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route
          path="/*"
          element={
            <Protected>
              <div className="main-container">
                <LeftSidebar />
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/discover" element={<Discover />} />
                  <Route path="/blog" element={<Blog />} />
                  <Route path="/group" element={<Group />} />
                  <Route path="/activity" element={<Activity />} />
                  <Route path="/chat" element={<Chat />} />
                  <Route path="/profile" element={<Profile />} />
                  <Route path="/u/:username" element={<UserProfile />} />
                  <Route path="/reels-demo" element={<ReelsDemo />} />
                  <Route path="/reels" element={<Reels />} />
                </Routes>
                <RightSidebar />
              </div>
              {!isAuth && <BottomNav />}
            </Protected>
          }
        />
      </Routes>
    </div>
  );
}

export default App;

