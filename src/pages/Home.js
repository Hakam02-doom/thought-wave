import React, { useEffect, useState } from 'react';
import './Home.css';
import Stories from '../components/Stories';
import { apiGet, apiPost } from '../lib/api';
import getSocket from '../lib/socket';

function Home() {
  function formatRelativeTime(input) {
    const date = new Date(input);
    if (Number.isNaN(date.getTime())) return '';
    const diffMs = Date.now() - date.getTime();
    const sec = Math.floor(diffMs / 1000);
    if (sec < 5) return 'just now';
    if (sec < 60) return `${sec}s ago`;
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}m ago`;
    const hrs = Math.floor(min / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days}d ago`;
    return date.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  }
  const [likedPosts, setLikedPosts] = useState({});
  const [shareInput, setShareInput] = useState('');
  const [pendingImages, setPendingImages] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [progress, setProgress] = useState({});
  const [commentsByPostId, setCommentsByPostId] = useState({});
  const [loadingComments, setLoadingComments] = useState({});
  const [followStatus, setFollowStatus] = useState({});

  const handleLike = (postId) => {
    // Prevent multiple likes; do nothing if already liked
    setLikedPosts((prev) => {
      if (prev[postId]) return prev;
      return { ...prev, [postId]: true };
    });
  };

  const handleShare = async () => {
    if (!shareInput.trim() && pendingImages.length === 0) return;
    try {
      let imageUrls = [];
      if (pendingImages.length) {
        const uploads = await Promise.all(pendingImages.map((file, idx) => uploadFileWithProgress(file, (p) => {
          setProgress((prev) => ({ ...prev, [idx]: p }));
        })));
        imageUrls = uploads.filter(Boolean);
      }
      await apiPost('/posts', { text: shareInput, imageUrls });
      setShareInput('');
      setPendingImages([]);
      setPreviews([]);
      setProgress({});
    } catch {}
  };

  function addFiles(files) {
    const arr = Array.from(files || []);
    if (!arr.length) return;
    setPendingImages((prev) => prev.concat(arr));
    const urls = arr.map((f) => URL.createObjectURL(f));
    setPreviews((prev) => prev.concat(urls));
  }

  function uploadFileWithProgress(file, onProgress) {
    return new Promise((resolve) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/upload');
      const token = localStorage.getItem('tw_token');
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && onProgress) {
          const percent = Math.round((e.loaded / e.total) * 100);
          onProgress(percent);
        }
      };
      xhr.onload = () => {
        try {
          const data = JSON.parse(xhr.responseText || '{}');
          resolve(data.url);
        } catch {
          resolve(null);
        }
      };
      xhr.onerror = () => resolve(null);
      const form = new FormData();
      form.append('file', file);
      xhr.send(form);
    });
  }

  const [posts, setPosts] = useState([]);

  useEffect(() => {
    let mounted = true;
    const socket = getSocket();
    const onPostNew = (p) => {
      setPosts((prev) => [{
        id: p.id,
        name: p.author?.name || 'User',
        avatar: p.author?.avatarUrl || 'https://i.pravatar.cc/150?img=12',
        time: formatRelativeTime(p.createdAt || Date.now()),
        location: p.author?.location || '—',
        text: p.text,
        hasImage: Boolean((p.images && p.images.length) || p.imageUrl),
        imageUrl: p.imageUrl,
        images: (p.images || []).map((img) => img.url),
        likes: p.likes,
        likedByMe: false,
        authorId: p.author?.id,
        comments: 0,
        shares: 0
      }, ...prev]);
    };
    const onPostLike = ({ id, likes }) => {
      setPosts((prev) => prev.map((x) => x.id === id ? { ...x, likes } : x));
    };
    const onCommentNew = ({ postId, comment }) => {
      setCommentsByPostId((map) => {
        const list = map[postId] || [];
        if (list.some((c) => c.id === comment.id)) return map; // dedupe
        return { ...map, [postId]: [...list, comment] };
      });
      setPosts((prev) => prev.map((p) => p.id === postId ? { ...p, comments: (p.comments || 0) + 1 } : p));
    };
    socket.on('post:new', onPostNew);
    socket.on('post:like', onPostLike);
    socket.on('comment:new', onCommentNew);
    apiGet('/posts')
      .then((data) => {
        if (!mounted) return;
        const mapped = data.map((p) => ({
          id: p.id,
          name: p.author?.name ?? 'User',
          avatar: p.author?.avatarUrl ?? 'https://i.pravatar.cc/150?img=12',
          time: formatRelativeTime(p.createdAt),
          location: p.author?.location ?? '—',
          text: p.text,
          hasImage: Boolean((p.images && p.images.length) || p.imageUrl),
          imageUrl: p.imageUrl,
          images: (p.images || []).map((img) => img.url),
          likes: p.likes,
          likedByMe: Boolean(p.likedByMe),
          authorId: p.author?.id,
          comments: p._count?.comments ?? 0,
          shares: 0
        }));
        setPosts(mapped);
        const likedMap = {};
        for (const p of mapped) {
          if (p.likedByMe) likedMap[p.id] = true;
        }
        setLikedPosts(likedMap);
      })
      .catch(() => {});
    return () => {
      mounted = false;
      socket.off('post:new', onPostNew);
      socket.off('post:like', onPostLike);
      socket.off('comment:new', onCommentNew);
    };
  }, []);

  async function openComments(postId) {
    // Toggle showComment and fetch when opening
    setPosts((prev) => {
      const wasOpen = prev.find((p) => p.id === postId)?.showComment;
      const next = prev.map((p) => p.id === postId ? { ...p, showComment: !p.showComment } : p);
      // If it was closed and we are opening now, fetch if not loaded
      const opening = !wasOpen;
      if (opening && commentsByPostId[postId] === undefined && !loadingComments[postId]) {
        setLoadingComments((m) => ({ ...m, [postId]: true }));
        apiGet(`/posts/${postId}/comments`).then((list) => {
          setCommentsByPostId((map) => ({ ...map, [postId]: list }));
        }).finally(() => setLoadingComments((m) => {
          const n = { ...m }; delete n[postId]; return n;
        }));
      }
      return next;
    });
  }

  const toggleFollow = async (userId) => {
    if (!userId) return;
    try {
      const res = await apiPost('/follow/toggle', { userId });
      setFollowStatus((prev) => ({ ...prev, [userId]: Boolean(res.following) }));
    } catch {
      setFollowStatus((prev) => ({ ...prev, [userId]: !prev[userId] }));
    }
  };

  return (
    <main className="feed-container">
      <Stories />

      <div
        className="share-memory-card"
        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
        onDrop={(e) => { e.preventDefault(); addFiles(e.dataTransfer.files); }}
      >
        <div className="share-header">
          <div className="user-avatar">
            {(() => {
              let me = {};
              try { me = JSON.parse(localStorage.getItem('tw_user') || '{}'); } catch {}
              const src = me?.avatarUrl || 'https://i.pravatar.cc/150?img=12';
              return <img src={src} alt="User" className="avatar-img" />;
            })()}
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
          <button className="share-action-btn" onClick={() => document.getElementById('upload-input').click()}>
            <i className="fas fa-camera"></i>
            <span>Photo</span>
          </button>
          <input id="upload-input" type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={(e) => addFiles(e.target.files)} />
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
        {previews.length > 0 && (
          <div className="upload-previews">
            {previews.map((url, idx) => (
              <div key={idx} className="preview-item">
                <img src={url} alt="preview" className="preview-img" />
                <button className="preview-remove" onClick={() => {
                  setPendingImages((prev) => prev.filter((_, i) => i !== idx));
                  setPreviews((prev) => prev.filter((_, i) => i !== idx));
                  setProgress((prev) => {
                    const { [idx]: _, ...rest } = prev;
                    return rest;
                  });
                }}>×</button>
                <div className="preview-progress" style={{ width: `${progress[idx] || 0}%` }} />
              </div>
            ))}
          </div>
        )}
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
          {(() => {
            let me = {};
            try { me = JSON.parse(localStorage.getItem('tw_user') || '{}'); } catch {}
            const isMe = Number(me?.id) === Number(post.authorId);
            if (isMe || !post.authorId) return null;
            const isFollowing = Boolean(followStatus[post.authorId]);
            return (
              <button
                className={`follow-btn ${isFollowing ? 'following' : ''}`}
                onClick={() => toggleFollow(post.authorId)}
              >
                {isFollowing ? 'Following' : 'Follow'}
              </button>
            );
          })()}
            </div>
            <div className="post-content">
              <p className="post-text">{post.text}</p>
              {post.images && post.images.length > 0 ? (
                <div className="post-image">
                  {post.images.map((url, idx) => (
                    <img key={idx} src={url} alt="Post" className="post-img" loading="lazy" />
                  ))}
                </div>
              ) : (post.hasImage && post.imageUrl) ? (
                <div className="post-image"><img src={post.imageUrl} alt="Post" className="post-img" loading="lazy" /></div>
              ) : null}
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
                  if (!likedPosts[post.id]) {
                    apiPost(`/posts/${post.id}/like`, {}).catch(() => {});
                  }
                }}
              >
                <i className={likedPosts[post.id] ? 'fas fa-heart' : 'far fa-heart'} 
                   style={{ color: likedPosts[post.id] ? '#e91e63' : '#666' }}></i>
                <span>Like</span>
              </button>
              <button className="post-action-btn" onClick={() => openComments(post.id)}>
                <i className="far fa-comment"></i>
                <span>Comment</span>
              </button>
              <button className="post-action-btn">
                <i className="fas fa-share"></i>
                <span>Share</span>
              </button>
            </div>
            <div className={`comment-box ${post.showComment ? 'show' : ''}`}>
              <input className="comment-input" placeholder="Write a comment..." onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const text = e.currentTarget.value.trim();
                  if (!text) return;
                  const me = (() => { try { return JSON.parse(localStorage.getItem('tw_user') || '{}'); } catch { return {}; } })();
                  const authorId = Number(me?.id) || 1;
                  apiPost(`/posts/${post.id}/comments`, { authorId, text }).then(() => {
                    e.currentTarget.value = '';
                  }).catch(() => {});
                }
              }} />
              <button className="comment-send" onClick={(e) => {
                const input = e.currentTarget.previousSibling;
                const text = input.value.trim();
                if (!text) return;
                const me = (() => { try { return JSON.parse(localStorage.getItem('tw_user') || '{}'); } catch { return {}; } })();
                const authorId = Number(me?.id) || 1;
                apiPost(`/posts/${post.id}/comments`, { authorId, text }).then(() => {
                  input.value = '';
                }).catch(() => {});
              }}>Send</button>
              <div className="comments-list">
                {loadingComments[post.id] && <div style={{ color: '#666', fontSize: '0.9rem' }}>Loading comments…</div>}
                {Array.isArray(commentsByPostId[post.id]) && commentsByPostId[post.id].length === 0 && !loadingComments[post.id] && (
                  <div style={{ color: '#666', fontSize: '0.9rem' }}>No comments yet</div>
                )}
                {(commentsByPostId[post.id] || []).map((c) => (
                  <div key={c.id} className="comment-row">
                    <img src={c.author?.avatarUrl || 'https://i.pravatar.cc/150?img=13'} alt="" className="comment-avatar" />
                    <div className="comment-bubble">
                      <div className="comment-author">{c.author?.name || `User ${c.authorId}`}</div>
                      <div className="comment-text">{c.text}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}

export default Home;

