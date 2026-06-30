// pages/Dashboard.js
import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/Dashboard.css';

const Dashboard = ({ user, devices, lines, securityResult, onGoToTopology }) => {
  const navigate = useNavigate();
  const score = securityResult?.score ?? null;
  const scoreColor = score === null ? '#64748b' : score >= 75 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444';

  // I resolve the first name from the prop first, then fall back to localStorage
  // so the welcome message always shows the real name even on first render
  const getFirstName = () => {
    const fromProp = user?.fullName || user?.full_name || user?.name || '';
    if (fromProp.trim()) return fromProp.trim().split(' ')[0];
    try {
      const stored = JSON.parse(localStorage.getItem('user') || '{}');
      const full = stored.fullName || stored.full_name || stored.name || stored.username || 'User';
      return full.split(' ')[0];
    } catch {
      return 'User';
    }
  };

  const handleGoToTopology = () => {
    if (onGoToTopology) onGoToTopology();
    else navigate('/dashboard/network');
  };

  return (
    <div className="home-view">
      {/* Hero */}
      <div className="home-hero">
        <div className="home-hero-left">
          <div className="home-hero-eyebrow">🛡️ Network Security Designer</div>
          <h1 className="home-hero-title">
            Welcome, 
            <span className="home-hero-accent"> {getFirstName()}</span>
          </h1>
          <p className="home-hero-sub">
            Design, visualise, and evaluate your network topology security — all in one interactive workspace.
          </p>
          <button className="home-cta" onClick={handleGoToTopology}>
            Open Topology Designer <span className="home-cta-arrow">→</span>
          </button>
        </div>
        <div className="home-hero-visual">
          <div className="hv-ring hv-ring-3" />
          <div className="hv-ring hv-ring-2" />
          <div className="hv-ring hv-ring-1" />
          <div className="hv-core">🛡️</div>
        </div>
      </div>

      {/* Stats — 3 cards */}
      <div className="home-stats-row">
        {[
          { label: 'Devices on Canvas', value: devices?.length || 0, icon: '🖥️', color: '#3b82f6', sub: 'current session' },
          { label: 'Connections', value: lines?.length || 0, icon: '🔗', color: '#8b5cf6', sub: 'active links' },
          { label: 'Security Score', value: score !== null ? score : '—', icon: '📊', color: scoreColor, sub: score !== null ? 'out of 100' : 'not yet calculated' },
        ].map((s, i) => (
          <div key={i} className="home-stat-card" style={{ '--sc': s.color }}>
            <div className="hsc-top">
              <span className="hsc-icon">{s.icon}</span>
              <span className="hsc-sub">{s.sub}</span>
            </div>
            <div className="hsc-value" style={{ color: s.color }}>{s.value}</div>
            <div className="hsc-label">{s.label}</div>
            <div className="hsc-bar">
              <div className="hsc-bar-fill" style={{
                background: s.color,
                width: s.label === 'Security Score' && score !== null ? `${score}%` : '100%'
              }} />
            </div>
          </div>
        ))}
      </div>

      {/* Info cards */}
      <div className="home-cards-row">
        {/* Quick Start */}
        <div className="home-card home-card-wide">
          <div className="home-card-header">
            <span className="home-card-icon" style={{ background: '#dbeafe' }}>🚀</span>
            <div>
              <h3>Quick Start Guide</h3>
              <p className="home-card-desc">Get your first topology running in minutes</p>
            </div>
          </div>
          <div className="home-steps-grid">
            {[
              { n: 1, title: 'Open Designer', desc: 'Click the button above or "Network" in the sidebar.' },
              { n: 2, title: 'Add Devices', desc: 'Drag devices from the Device Library onto the canvas.' },
              { n: 3, title: 'Connect Them', desc: 'Use the Connect tool to draw links between devices.' },
              { n: 4, title: 'Score It', desc: 'Click Calculate Security Score in the right panel.' },
              { n: 5, title: 'Fix Issues', desc: 'Address flagged issues to raise your score.' },
              { n: 6, title: 'Save & Export', desc: 'Save to My Projects or download a PDF report.' },
            ].map(s => (
              <div key={s.n} className="home-step">
                <div className="home-step-n">{s.n}</div>
                <div>
                  <div className="home-step-title">{s.title}</div>
                  <div className="home-step-desc">{s.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Score Guide */}
        <div className="home-card">
          <div className="home-card-header">
            <span className="home-card-icon" style={{ background: '#fef3c7' }}>📊</span>
            <div>
              <h3>Score Guide</h3>
              <p className="home-card-desc">Understanding your security rating</p>
            </div>
          </div>
          <div className="home-score-guide">
            {[
              { range: '75–100', label: 'Secure', color: '#10b981', desc: 'Best practices followed. Firewall is properly placed and all end-devices are segmented behind switches.' },
              { range: '50–74', label: 'Moderate', color: '#f59e0b', desc: 'Some vulnerabilities exist. Review medium and basic issues in the Security Analysis panel.' },
              { range: '0–49', label: 'High Risk', color: '#ef4444', desc: 'Critical issues detected. Redesign: Internet → Firewall → Router → Switch → Devices.' },
            ].map((g, i) => (
              <div key={i} className="hsi-item">
                <div className="hsi-header">
                  <span className="hsi-badge" style={{ background: `${g.color}15`, color: g.color, border: `1px solid ${g.color}35` }}>{g.range}</span>
                  <strong style={{ color: g.color, fontSize: 13 }}>{g.label}</strong>
                </div>
                <p className="hsi-desc">{g.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Tips */}
        <div className="home-card">
          <div className="home-card-header">
            <span className="home-card-icon" style={{ background: '#dcfce7' }}>✅</span>
            <div>
              <h3>Security Tips</h3>
              <p className="home-card-desc">Avoid common design mistakes</p>
            </div>
          </div>
          <div className="home-tips">
            {[
              { color: '#ef4444', tip: 'Always place a Firewall between the Internet node and your internal network.' },
              { color: '#f59e0b', tip: 'Connect PCs and Servers to a Switch, not directly to a Router.' },
              { color: '#ef4444', tip: 'Never connect a Server or PC directly to the Internet node.' },
              { color: '#10b981', tip: 'Watch connection colours — red lines indicate unsafe paths.' },
              { color: '#3b82f6', tip: 'Use multiple Firewalls for redundancy to earn bonus score points.' },
              { color: '#8b5cf6', tip: 'Save your project regularly so you can reload it from My Projects.' },
            ].map((item, i) => (
              <div key={i} className="home-tip">
                <span className="home-tip-dot" style={{ background: item.color }} />
                <span className="home-tip-text">{item.tip}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;