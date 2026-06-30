// pages/MyProjectsPage.js
import React from 'react';
import '../styles/Dashboard.css';

const MyProjectsPage = ({ projects, loadingProjects, onLoadProject, onDeleteProject, onRefresh }) => {
  const getScoreColor = (s) => s >= 75 ? '#10b981' : s >= 50 ? '#f59e0b' : '#ef4444';
  const getScoreLabel = (s) => s >= 75 ? 'Secure'  : s >= 50 ? 'Moderate' : 'High Risk';
  const formatDate    = (ts) => new Date(ts).toLocaleString();

  const handleLoadProject = (project) => {
    onLoadProject(project);
  };

  const handleDeleteProject = (pid) => {
    onDeleteProject(pid);
  };

  return (
    <div className="projects-view">
      <div className="projects-header">
        <div>
          <h2 className="projects-title">My Projects</h2>
          <p className="projects-sub">All your saved network topology designs</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            onClick={onRefresh}
            disabled={loadingProjects}
            style={{
              background: 'transparent', border: '1px solid #1e3a5f',
              borderRadius: 8, color: '#7aaac8', padding: '6px 14px',
              fontSize: 12, cursor: loadingProjects ? 'not-allowed' : 'pointer', fontWeight: 600,
            }}
          >
            {loadingProjects ? 'Loading…' : 'Refresh'}
          </button>
          <div className="projects-count-pill">
            {projects.length} project{projects.length !== 1 ? 's' : ''}
          </div>
        </div>
      </div>

      {loadingProjects && projects.length === 0 ? (
        <div className="projects-empty">
          <div className="pe-icon pe-loading"></div>
          <h3>Loading your projects…</h3>
        </div>
      ) : projects.length === 0 ? (
        <div className="projects-empty">
          <div className="pe-icon pe-empty"></div>
          <h3>No saved projects yet</h3>
          <p>
            Build a topology in the Network Designer, then click{' '}
            <strong>Save Project</strong> at the bottom of the canvas.
          </p>
        </div>
      ) : (
        <div className="projects-grid">
          {projects.map(project => {
            const pid = project.id || project._id;
            return (
              <div key={pid} className="project-card">
                <div className="pc-score-badge" style={{
                  background: `${getScoreColor(project.score)}15`,
                  color: getScoreColor(project.score),
                  border: `1px solid ${getScoreColor(project.score)}30`,
                }}>
                  {project.score}/100
                </div>
                <div className="pc-top">
                  
                  <div>
                    <h3 className="pc-name">{project.name}</h3>
                    {projects.filter(p => (p.id || p._id) !== pid && p.name === project.name).length > 0 && (
                      <span className="pc-duplicate-tag">duplicate name</span>
                    )}
                    <span className="pc-date">{formatDate(project.savedAt)}</span>
                  </div>
                </div>
                <div className="pc-stats">
                  <div className="pc-stat"><span className="pc-stat-icon">D</span><strong>{project.deviceCount}</strong><span className="pc-stat-label">devices</span></div>
                  <div className="pc-stat"><span className="pc-stat-icon">C</span><strong>{project.lineCount}</strong><span className="pc-stat-label">connections</span></div>
                  <div className="pc-stat">
                    <span className="pc-stat-icon">S</span>
                    <strong style={{ color: getScoreColor(project.score) }}>{getScoreLabel(project.score)}</strong>
                  </div>
                </div>
                {project.securityResult?.summary && (
                  <div className="pc-issues">
                    {project.securityResult.summary.critical > 0 && <span className="pc-tag pc-crit">{project.securityResult.summary.critical} Critical</span>}
                    {project.securityResult.summary.medium   > 0 && <span className="pc-tag pc-med">{project.securityResult.summary.medium} Medium</span>}
                    {project.securityResult.summary.bonuses  > 0 && <span className="pc-tag pc-bon">+{project.securityResult.summary.bonuses} Bonus</span>}
                  </div>
                )}
                <div className="pc-actions">
                  <button className="pc-load"   onClick={() => onLoadProject(project)}>Load</button>
                  <button className="pc-delete" onClick={() => onDeleteProject(pid)} title="Delete">Delete</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyProjectsPage;