import React, { useEffect, useState } from 'react';
import './Home.css';
import { apiGet, apiPost } from '../lib/api';

function Home() {
  const [likedPosts, setLikedPosts] = useState({});
  const [shareInput, setShareInput] = useState('');

  const handleLike = (postId) => {
    setLikedPosts(prev => ({
      ...prev,
      [postId]: !prev[postId]
    }));
  };

  const handleShare = () => {
    if (shareInput.trim()) {
      alert('Memory shared!');
      setShareInput('');
    }
  };

  const [posts, setPosts] = useState([
    {
      id: 1,
      name: 'Emma Thompson',
      avatar: 'https://i.pravatar.cc/150?img=47',
      time: '2 hours ago',
      location: 'Central Park, NYC',
      text: "Found this beautiful vintage camera at the flea market today! It reminds me of my grandfather's old Leica. Sometimes the best memories come from unexpected discoveries.",
      hasImage: false,
      imageUrl: null,
      likes: 24,
      comments: 8,
      shares: 6,
    },
    {
      id: 2,
      name: 'Noah Bennett',
      avatar: 'https://i.pravatar.cc/150?img=33',
      time: '12 hours ago',
      location: 'Downtown Chicago',
      text: '"Found a cozy corner in an old bookstore. The smell of paper and dust instantly took me back to simpler days."',
      hasImage: true,
      imageUrl: 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=800&h=400&fit=crop',
      likes: 124,
      comments: 18,
      shares: 16,
    },
    {
      id: 3,
      name: 'Ava Thompson',
      avatar: 'https://i.pravatar.cc/150?img=45',
      time: '1 hours ago',
      location: 'Downtown Chicago',
      text: 'Went for a run this morning after weeks of procrastination. The first step was hard, but the sunrise made it worth it. Progress begins quietly — one step, one breath at a time.',
      hasImage: false,
      imageUrl: null,
      likes: 89,
      comments: 12,
      shares: 5,
    },
  ]);

  useEffect(() => {
    let mounted = true;
    apiGet('/posts')
      .then((data) => {
        if (!mounted) return;
        const mapped = data.map((p) => ({
          id: p.id,
          name: p.author?.name ?? 'User',
          avatar: p.author?.avatarUrl ?? 'https://i.pravatar.cc/150?img=12',
          time: 'just now',
          location: p.author?.location ?? '—',
          text: p.text,
          hasImage: Boolean(p.imageUrl),
          imageUrl: p.imageUrl,
          likes: p.likes,
          comments: 0,
          shares: 0
        }));
        setPosts(mapped);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <main className="feed-container">
      <div className="avatars-row">
        <div className="avatar-item">
          <div className="avatar-circle you-avatar">
            <i className="fas fa-camera"></i>
          </div>
          <span className="avatar-label">You</span>
        </div>
        <div className="avatar-item">
          <div className="avatar-circle">
            <span>E</span>
          </div>
          <span className="avatar-label">Emma</span>
        </div>
        <div className="avatar-item">
          <div className="avatar-circle">
            <span>M</span>
          </div>
          <span className="avatar-label">Mack</span>
        </div>
        <div className="avatar-item">
          <div className="avatar-circle">
            <span>S</span>
          </div>
          <span className="avatar-label">Suzain</span>
        </div>
      </div>

      <div className="share-memory-card">
        <div className="share-header">
          <div className="user-avatar">
            <img src="https://i.pravatar.cc/150?img=12" alt="User" className="avatar-img" />
          </div>
          <input
            type="text"
            placeholder="What memory would you like to share?"
            className="share-input"
            value={shareInput}
            onChange={(e) => setShareInput(e.target.value)}
          />
        </div>
        <div className="share-actions">
          <button className="share-action-btn">
            <i className="fas fa-camera"></i>
            <span>Photo</span>
          </button>
          <button className="share-action-btn">
            <i className="fas fa-play"></i>
            <span>Video</span>
          </button>
          <button className="share-action-btn">
            <i className="fas fa-smile"></i>
            <span>Mood</span>
          </button>
          <button className="share-action-btn">
            <i className="fas fa-map-marker-alt"></i>
            <span>Location</span>
          </button>
          <button className="share-memory-btn" onClick={handleShare}>
            Share memory
          </button>
        </div>
      </div>

      <div className="posts-container">
        {posts.map((post) => (
          <div key={post.id} className="post-card">
            <div className="post-header">
              <div className="post-user-info">
                <img src={post.avatar} alt={post.name} className="post-avatar" />
                <div className="post-user-details">
                  <span className="post-username">{post.name}</span>
                  <div className="post-meta">
                    <span className="post-time">{post.time}</span>
                    <span className="post-location">{post.location}</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="post-content">
              <p className="post-text">{post.text}</p>
              {post.hasImage ? (
                <div className="post-image">
                  <img src={post.imageUrl} alt="Post" className="post-img" />
                </div>
              ) : (
                <div className="post-image-placeholder"></div>
              )}
            </div>
            <div className="post-engagement">
              <span>{post.likes} likes</span>
              <span>{post.comments} comments</span>
              <span>{post.shares} share</span>
            </div>
            <div className="post-actions">
              <button
                className="post-action-btn"
                onClick={() => {
                  handleLike(post.id);
                  apiPost(`/posts/${post.id}/like`, {}).catch(() => {});
                }}
              >
                <i className={likedPosts[post.id] ? 'fas fa-heart' : 'far fa-heart'} 
                   style={{ color: likedPosts[post.id] ? '#e91e63' : '#666' }}></i>
                <span>Like</span>
              </button>
              <button className="post-action-btn">
                <i className="far fa-comment"></i>
                <span>Comment</span>
              </button>
              <button className="post-action-btn">
                <i className="fas fa-share"></i>
                <span>Share</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}

export default Home;

