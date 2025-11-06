import React, { useState } from 'react';
import './Blog.css';

function Blog() {
  const [activeFilter, setActiveFilter] = useState('All stories');

  const filters = ['All stories', 'Childhood', 'Journey', 'Tradition'];

  const archives = [
    {
      id: 1,
      image: 'https://images.unsplash.com/photo-1549923746-c502d488b3ea?w=800&auto=format&fit=crop&q=60',
      title: 'The Beauty of Getting Lost',
      excerpt:
        "GPS makes life efficient, but it also erased a kind of wonder. There was a time when getting lost meant discovering hidden bookstores...",
      date: 'May 17, 2024',
      read: '4 min read',
    },
    {
      id: 2,
      image: '',
      title: 'The art of Handwritten letters',
      excerpt:
        "In an age of instant messages, there's something magical about receiving a handwritten letter. The weight of the...",
      date: 'May 17, 2024',
      read: '4 min read',
    },
    {
      id: 3,
      image: '',
      title: 'A Journey through Vintage Cameras',
      excerpt:
        'Exploring the golden age of photography through the lens of classic cameras. From Polaroid to... ',
      date: 'May 15, 2024',
      read: '5 min read',
    },
  ];

  return (
    <main className="blog-container">
      <section className="blog-hero">
        <div className="hero-top-line">
          <span className="star">★</span>
        </div>
        <h1 className="blog-title">Stories You Crave</h1>
        <p className="blog-subtitle">Instantly , in one click.</p>
        <div className="hero-bottom-line">
          <i className="fas fa-book-open"></i>
        </div>
      </section>

      <section className="blog-filters">
        {filters.map((f) => (
          <button
            key={f}
            className={`filter-pill ${activeFilter === f ? 'active' : ''}`}
            onClick={() => setActiveFilter(f)}
          >
            {f}
          </button>
        ))}
      </section>

      <div className="featured-label">FEATURED TALE</div>

      <section className="featured-tale">
        <div className="featured-media">
          <img
            src="https://images.unsplash.com/photo-1520975894738-36a2488af5bf?w=900&auto=format&fit=crop&q=60"
            alt="Featured"
          />
        </div>
        <div className="featured-content">
          <div className="category-pill">Health</div>
          <h2 className="featured-title">
            The Journey of Self-Discovery
            <br />
            Through Ancient
            <br />
            Paths
          </h2>
          <p className="featured-excerpt">
            Every step on these cobblestone streets tells a story of those who walked before us. In the quiet...
          </p>
          <div className="featured-author">
            <img src="https://i.pravatar.cc/64?img=68" alt="Elenor Mac" className="author-avatar" />
            <div className="author-meta">
              <span className="author-name">Elenor Mac</span>
              <span className="author-date">12 November, 2021</span>
            </div>
          </div>
        </div>
        <span className="corner corner-tl"></span>
        <span className="corner corner-tr"></span>
        <span className="corner corner-bl"></span>
        <span className="corner corner-br"></span>
      </section>

      <div className="section-divider">
        <i className="fas fa-book"></i>
      </div>

      <section className="archives">
        <h3 className="archives-title">From the Archives</h3>
        <p className="archives-subtitle">Stories preserved through times</p>

        <div className="archive-grid">
          {archives.map((a) => (
            <article key={a.id} className="archive-card">
              <div className="archive-media">
                {a.image ? (
                  <img src={a.image} alt={a.title} />
                ) : (
                  <div className="media-placeholder"></div>
                )}
              </div>
              <h4 className="archive-card-title">{a.title}</h4>
              <p className="archive-excerpt">{a.excerpt}</p>
              <div className="archive-meta">
                <span className="meta-item"><i className="far fa-calendar"></i> {a.date}</span>
                <span className="dot">•</span>
                <span className="meta-item"><i className="far fa-clock"></i> {a.read}</span>
                <span className="spacer" />
                <i className="far fa-bookmark"></i>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

export default Blog;


