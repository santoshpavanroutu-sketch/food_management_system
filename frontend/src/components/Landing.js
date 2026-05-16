import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './LandingPage.css';
import logo from '../assets/logo.png';


const Landing = () => {
  const navigate = useNavigate();

  useEffect(() => {
    // Add scroll animation class
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('animate-up');
        }
      });
    }, { threshold: 0.1 });

    document.querySelectorAll('.lp-card').forEach(card => observer.observe(card));
    return () => observer.disconnect();
  }, []);

  const modules = [
    {
      title: 'Food Management',
      description: 'Bridging the gap between surplus food and those in need. Real-time matching with AI-driven logistics.',
      icon: '🍲',
      color: 'var(--primary-blue)',
      path: '/auth?mode=register&type=food'
    },
    {
      title: 'Oil Management',
      description: 'Transform used cooking oil into sustainable bio-energy. Scheduled collections and market reporting.',
      icon: '🛢️',
      color: '#f59e0b',
      path: '/auth?type=oil'
    }
  ];

  const features = [
    {
      title: 'AI Smart Redistribution',
      description: 'Our proprietary algorithms match surplus food with the nearest donation banks in real-time, optimizing logistics and reducing carbon footprint.',
      icon: '🧠'
    },
    {
      title: 'Resource Lifecycle',
      description: 'Transform used resources like cooking oil into high-value bio-energy. We bridge the gap between waste generators and industrial recyclers.',
      icon: '♻️'
    },
    {
      title: 'Impact Analytics',
      description: 'Visualize your contribution with detailed impact reports. Track kg of food saved and liters of oil recycled with precision.',
      icon: '📊'
    }
  ];

  const [expandedFeature, setExpandedFeature] = React.useState(null);

  const toggleFeature = (idx) => {
    if (expandedFeature === idx) {
      setExpandedFeature(null);
    } else {
      setExpandedFeature(idx);
    }
  };

  return (
    <div className="lp-container">
      <div className="lp-glow-1"></div>
      <div className="lp-glow-2"></div>

      <nav className="lp-navbar">
        <div className="lp-logo" onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
          <img src={logo} alt="FoodBridge Logo" style={{ height: '40px', objectFit: 'contain' }} />
        </div>

        <div className="lp-nav-links">
          <a href="#platform" className="lp-nav-link">Platform</a>
          <a href="#solutions" className="lp-nav-link">Solutions</a>
          <a href="#impact" className="lp-nav-link">Impact</a>
          <a href="#company" className="lp-nav-link">Company</a>
        </div>
        <div>
          <button className="lp-btn-primary" style={{ padding: '10px 24px', fontSize: '0.9rem' }} onClick={() => navigate('/auth?mode=login')}>Login</button>
        </div>
      </nav>

      <main>
        <section id="home" className="lp-hero">
          <div className="lp-hero-content">
            <div className="lp-hero-badge animate-up">Now Powered by Next-Gen AI</div>
            <div className="hero-title-wrapper">
              <div className="hero-sticker s-left-top animate-float">🌱</div>
              <div className="hero-sticker s-left-bottom animate-float-delayed">🍲</div>
              <h1 className="lp-hero-title animate-up delay-100">
                The Future of <br />
                <span className="lp-gradient-text">Sustainable Resources</span>
              </h1>
              <div className="hero-sticker s-right-top animate-float-delayed">🛢️</div>
              <div className="hero-sticker s-right-bottom animate-float">♻️</div>
            </div>
            <p className="lp-hero-subtitle animate-up delay-200">
              FoodBridge is the world’s first AI-driven resource management platform. We connect hotels, industries, and NGOs to eliminate waste through intelligent logistics.
            </p>
            <div className="lp-hero-actions animate-up delay-300">
              <button className="lp-btn-primary" onClick={() => navigate('/auth?mode=register&type=food')}>Start Your Impact</button>
              <button className="lp-btn-secondary" onClick={() => navigate('/auth?mode=login')}>View Platform Demo</button>
            </div>
          </div>
        </section>

        <section id="platform" className="lp-features" style={{ paddingBottom: '0' }}>
          <div style={{ textAlign: 'center', marginBottom: '48px' }}>
            <div className="lp-hero-badge">Core Solutions</div>
            <h2 style={{ fontSize: '2.5rem', fontWeight: 800 }}>Two Bridges, One Mission</h2>
          </div>
          <div className="lp-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))' }}>
            {modules.map((module, idx) => (
              <div 
                key={idx} 
                className="lp-card clickable-card" 
                style={{ borderLeft: `4px solid ${module.color}`, cursor: 'pointer' }}
                onClick={() => navigate(module.path)}
              >
                <div className="lp-card-icon" style={{ background: `${module.color}15`, color: module.color, border: `1px solid ${module.color}30` }}>{module.icon}</div>
                <h3>{module.title}</h3>
                <p>{module.description}</p>
                <button 
                  className="lp-btn-primary" 
                  style={{ marginTop: '24px', width: '100%', background: module.color, boxShadow: `0 0 20px ${module.color}30` }}
                >
                  Explore {module.title} →
                </button>
              </div>
            ))}
          </div>
        </section>

        <section id="solutions" className="lp-features">
          <div style={{ textAlign: 'center', marginBottom: '64px' }}>
            <h2 style={{ fontSize: '3rem', fontWeight: 800, marginBottom: '16px' }} className="lp-gradient-text">Intelligent Ecosystem</h2>
            <p style={{ color: '#94a3b8', fontSize: '1.1rem' }}>Sophisticated tools for a circular economy</p>
          </div>
          
          <div className="lp-grid">
            {features.map((feature, idx) => (
              <div 
                key={idx} 
                className={`lp-card ${expandedFeature === idx ? 'expanded' : ''}`} 
                style={{ transitionDelay: `${idx * 0.1}s`, cursor: 'pointer' }}
                onClick={() => toggleFeature(idx)}
              >
                <div className="lp-card-icon">{feature.icon}</div>
                <h3>{feature.title}</h3>
                <div className={`feature-description ${expandedFeature === idx ? 'visible' : ''}`} style={{ 
                  maxHeight: expandedFeature === idx ? '500px' : '0', 
                  opacity: expandedFeature === idx ? 1 : 0,
                  overflow: 'hidden',
                  transition: 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)'
                }}>
                  <p>{feature.description}</p>
                </div>
                {!expandedFeature === idx && <p style={{ opacity: 0.6, fontSize: '0.9rem' }}>Click to reveal details</p>}
                <div style={{ 
                  marginTop: '24px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  color: 'var(--electric-blue)', 
                  fontWeight: 600, 
                  fontSize: '0.9rem' 
                }}>
                  {expandedFeature === idx ? 'Show Less' : 'Learn More'} 
                  <span style={{ 
                    marginLeft: '8px', 
                    transform: expandedFeature === idx ? 'rotate(-90deg)' : 'rotate(0deg)',
                    transition: 'transform 0.3s ease'
                  }}>→</span>
                </div>
              </div>
            ))}
          </div>
        </section>


        <section className="lp-hero" style={{ padding: '100px 20px', background: 'rgba(255,255,255,0.02)', borderRadius: '40px', border: '1px solid var(--glass-border)', margin: '0 auto 100px' }}>
          <h2 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '24px' }}>Ready to bridge the gap?</h2>
          <p style={{ color: '#94a3b8', marginBottom: '32px' }}>Join 500+ enterprises optimizing their surplus logistics with FoodBridge AI.</p>
          <button className="lp-btn-primary" onClick={() => navigate('/auth?mode=register&type=food')}>Join the Network</button>
        </section>
      </main>

      <footer style={{ borderTop: '1px solid var(--glass-border)', padding: '64px 20px 40px' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '40px' }}>
          <div style={{ flex: 1, minWidth: '200px' }}>
            <div className="lp-logo" style={{ marginBottom: '24px' }}>
              <img src={logo} alt="FoodBridge Logo" style={{ height: '44px', objectFit: 'contain' }} />
            </div>
            <p style={{ color: '#94a3b8', lineHeight: 1.6 }}>Accelerating the transition to a sustainable, zero-waste future through intelligent connectivity.</p>
          </div>

          <div style={{ display: 'flex', gap: '80px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <span style={{ fontWeight: 700 }}>Product</span>
              <a href="#!" className="lp-nav-link">Features</a>
              <a href="#!" className="lp-nav-link">API</a>
              <a href="#!" className="lp-nav-link">Security</a>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <span style={{ fontWeight: 700 }}>Company</span>
              <a href="#!" className="lp-nav-link">About</a>
              <a href="#!" className="lp-nav-link">Impact</a>
              <a href="#!" className="lp-nav-link">Press</a>
            </div>
          </div>
        </div>
        <div style={{ maxWidth: '1200px', margin: '48px auto 0', paddingTop: '32px', borderTop: '1px solid rgba(255,255,255,0.05)', textAlign: 'center', color: '#64748b', fontSize: '0.85rem' }}>
          © 2026 FoodBridge AI. All rights reserved. Built with precision for the future of logistics.
        </div>
      </footer>
    </div>
  );
};

export default Landing;
