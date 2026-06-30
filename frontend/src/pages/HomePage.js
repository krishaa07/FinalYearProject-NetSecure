// src/pages/HomePage.js
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { GRADE_DISPLAY } from '../utils/securityUtils';
import '../styles/Dashboard.css';

const HomePage = ({ user, devices, lines, securityResult, onGoToTopology }) => {
  const navigate = useNavigate();

  // ── Resolve first name from prop, fall back to localStorage ──────────────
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

  // ── Score & grade ─────────────────────────────────────────────────────────
  // I use the grade field from securityUtils so the colour always matches
  // the same logic used in NetworkPage (critical issues = red, even at 86).
  const score = securityResult?.score ?? null;
  const grade = securityResult?.grade ?? null;

  // Pick colour from GRADE_DISPLAY if we have a grade, otherwise grey
  const scoreColor = grade
    ? GRADE_DISPLAY[grade]?.color ?? '#64748b'
    : '#64748b';

  // Human-readable grade label for the score card sub-text
  const gradeLabel = grade
    ? GRADE_DISPLAY[grade]?.label ?? ''
    : 'not yet calculated';

  const handleGoToTopology = () => {
    if (onGoToTopology) onGoToTopology();
    else navigate('/dashboard/network');
  };

  return (
    <div className="home-view">

      {/* ── Hero ── */}
      <div className="home-hero">
        <div className="home-hero-left">
          <div className="home-hero-eyebrow">Network Security Designer</div>
          <h1 className="home-hero-title">
            Welcome back,<br />
            <span className="home-hero-accent">{getFirstName()}</span>
          </h1>
          <p className="home-hero-sub">
            Design, visualise, and evaluate your network topology security — all in one interactive workspace.
          </p>
          <button className="home-cta" onClick={handleGoToTopology}>
            Open Network Designer <span className="home-cta-arrow">→</span>
          </button>
        </div>
        <div className="home-hero-visual">
          <div className="hv-diagram">
            <div className="hvd-node hvd-internet">WAN</div>
            <div className="hvd-line" />
            <div className="hvd-node hvd-fw">FW</div>
            <div className="hvd-line" />
            <div className="hvd-node hvd-router">RTR</div>
            <div className="hvd-line" />
            <div className="hvd-node hvd-sw">SW</div>
          </div>
        </div>
      </div>

      {/* ── Stats row ── */}
      <div className="home-stats-row">
        {[
          {
            label: 'Devices on Canvas',
            value: devices?.length || 0,
            icon:  'DEV',
            color: '#3b82f6',
            sub:   'current session',
          },
          {
            label: 'Connections',
            value: lines?.length || 0,
            icon:  'LNK',
            color: '#8b5cf6',
            sub:   'active links',
          },
          {
            label: 'Security Score',
            // Show the numeric score if available, dash otherwise
            value: score !== null ? score : '—',
            icon:  'SCR',
            color: scoreColor,
            // Show grade label ("✅ Secure", "🔴 High Risk", etc.) as the sub-text
            sub:   score !== null ? gradeLabel : 'not yet calculated',
          },
        ].map((s, i) => (
          <div key={i} className="home-stat-card" style={{ '--sc': s.color }}>
            <div className="hsc-top">
              <span className="hsc-badge">{s.icon}</span>
              <span className="hsc-sub">{s.sub}</span>
            </div>
            <div className="hsc-value" style={{ color: s.color }}>{s.value}</div>
            <div className="hsc-label">{s.label}</div>
            <div className="hsc-bar">
              <div
                className="hsc-bar-fill"
                style={{
                  background: s.color,
                  width: s.label === 'Security Score' && score !== null
                    ? `${score}%`
                    : '100%',
                }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* ── Info cards ── */}
      <div className="home-cards-row">

        {/* Quick Start */}
        <div className="home-card home-card-wide">
          <div className="home-card-header">
            <span className="home-card-icon" style={{ background: '#dbeafe', color: '#1e40af' }}>01</span>
            <div>
              <h3>Quick Start Guide</h3>
              <p className="home-card-desc">Get your first topology running in minutes</p>
            </div>
          </div>
          <div className="home-steps-grid">
            {[
              { n: 1, title: 'Open Designer',  desc: 'Click the button above or "Network" in the sidebar.' },
              { n: 2, title: 'Add Devices',    desc: 'Drag devices from the Device Library onto the canvas.' },
              { n: 3, title: 'Connect Them',   desc: 'Use the Connect tool to draw links between devices.' },
              { n: 4, title: 'Score It',       desc: 'Click Calculate Security Score in the right panel.' },
              { n: 5, title: 'Fix Issues',     desc: 'Address flagged issues to raise your score.' },
              { n: 6, title: 'Save & Export',  desc: 'Save to My Projects or download a PDF report.' },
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

        {/* Score Guide — updated to match the new grade logic */}
        <div className="home-card">
          <div className="home-card-header">
            <span className="home-card-icon" style={{ background: '#fef3c7', color: '#92400e' }}>02</span>
            <div>
              <h3>Score Guide</h3>
              <p className="home-card-desc">Understanding your security rating</p>
            </div>
          </div>
          <div className="home-score-guide">
            {[
              {
                label: 'Secure',
                color: '#10b981',
                desc:  'Score ≥ 75 with no critical issues. Firewall is correctly placed and all devices are properly segmented.',
              },
              {
                label: 'Moderate Risk',
                color: '#f59e0b',
                desc:  'Score 60–74, or 3+ medium issues present. Review the Security Analysis panel for specific fixes.',
              },
              {
                label: 'High Risk',
                color: '#ef4444',
                desc:  'ANY critical issue detected — regardless of score. Critical issues mean the network is directly exploitable.',
              },
            ].map((g, i) => (
              <div key={i} className="hsi-item">
                <div className="hsi-header">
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
            <span className="home-card-icon" style={{ background: '#dcfce7', color: '#166534' }}>03</span>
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

export default HomePage;