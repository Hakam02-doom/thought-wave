import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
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

function App() {
  return (
    <Router>
      <div className="App">
        <Header />
        <div className="main-container">
          <LeftSidebar />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/discover" element={<Discover />} />
            <Route path="/blog" element={<Blog />} />
            <Route path="/group" element={<Group />} />
            <Route path="/activity" element={<Activity />} />
            <Route path="/profile" element={<Profile />} />
          </Routes>
          <RightSidebar />
        </div>
        <BottomNav />
      </div>
    </Router>
  );
}

export default App;

