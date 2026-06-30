// App.js
// KEY FIX: userId is now decoded directly from the JWT token payload,
// not read from localStorage. This means it works for ALL logged-in users
// regardless of when they logged in — no re-login required.
//
// JWT payload from auth.js: { userId: "...", email: "..." }
// We base64-decode the middle segment to extract userId client-side.
// This is safe — JWT payloads are not encrypted, only signed.

import React, { useState, useEffect, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Register from './pages/Register';
import DashboardLayout from './components/DashboardLayout';
import Dashboard from './pages/Dashboard';
import NetworkPage from './pages/NetworkPage';
import MyProjectsPage from './pages/MyProjectsPage';
import CompliancePage from './pages/CompliancePage';
import ManualPage from './pages/ManualPage';
import NetworkBuilderPage from './pages/NetworkBuilder';
import './App.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// ─── Auth helpers ─────────────────────────────────────────────────────────────
const getCurrentToken = () => localStorage.getItem('token') || '';

// Decode userId straight from the JWT payload — works for every user
// regardless of when they logged in or which browser they're using.
const getUserIdFromToken = () => {
  try {
    const token = getCurrentToken();
    if (!token) return '';
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.userId || payload.id || payload._id || '';
  } catch {
    return '';
  }
};

const clearAuth = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  localStorage.removeItem('netsecure_current_email');
  localStorage.removeItem('netsecure_user_id');
};

// ─── Session boot guard ──────────────────────────────────────────────────────
// Only clear auth when the user explicitly closes the tab (not on F5 refresh).
// We detect a genuine new session by checking both the session flag AND whether
// the navigation type is a reload (type 1). On reload we keep the token alive.
// On a genuinely new tab/window with no flag, we clear auth to force login.
(function() {
  const hasFlag    = !!sessionStorage.getItem('netsecure_session_active');
  const isReload   = performance?.navigation?.type === 1
                  || performance?.getEntriesByType?.('navigation')[0]?.type === 'reload';
  if (!hasFlag && !isReload) {
    clearAuth();
  }
  // On reload, re-stamp the flag so it survives further refreshes
  if (isReload && localStorage.getItem('token')) {
    sessionStorage.setItem('netsecure_session_active', '1');
  }
})();

// ─── Route guard ─────────────────────────────────────────────────────────────
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  return token ? children : <Navigate to="/" replace />;
};

// ─── API layer ────────────────────────────────────────────────────────────────
const api = {
  _handle401() {
    clearAuth();
    window.location.replace('/');
  },

  async getProjects() {
    const token = getCurrentToken();
    if (!token) throw new Error('Not authenticated');

    const response = await fetch(`${API_URL}/projects`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type':  'application/json',
      },
    });

    if (response.status === 401) { this._handle401(); return []; }
    if (!response.ok) throw new Error(`Failed to fetch projects (${response.status})`);

    const data = await response.json();
    return Array.isArray(data) ? data : (data.projects || []);
  },

  async saveProject(project) {
    const token  = getCurrentToken();
    const userId = getUserIdFromToken(); // ← always works, decoded from JWT

    if (!token)  throw new Error('Not authenticated');
    if (!userId) throw new Error('Could not resolve user ID from token');

    const payload = {
      name:           project.name,
      devices:        project.devices        || [],
      lines:          project.lines          || [],
      score:          project.score          ?? 0,
      securityResult: project.securityResult ?? null,
      deviceCount:    project.deviceCount    ?? 0,
      lineCount:      project.lineCount      ?? 0,
      savedAt:        Date.now(),
      userId,                          // always a real ObjectId string from JWT
      ...(project._id ? { _id: project._id } : {}),
    };

    const response = await fetch(`${API_URL}/projects`, {
      method: 'POST',
      headers: {
        'Content-Type':  'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    if (response.status === 401) { this._handle401(); return null; }
    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));
      throw new Error(errBody.error || `Save failed (${response.status})`);
    }

    const data = await response.json();
    return data.project || data;
  },

  async deleteProject(projectId) {
    const token = getCurrentToken();
    if (!token) throw new Error('Not authenticated');

    const response = await fetch(`${API_URL}/projects/${projectId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type':  'application/json',
      },
    });

    if (response.status === 401) { this._handle401(); return null; }
    if (!response.ok) throw new Error(`Failed to delete project (${response.status})`);
    return response.json();
  },
};

// ─── User resolver ────────────────────────────────────────────────────────────
const loadUserFromStorage = () => {
  try {
    const raw = localStorage.getItem('user');
    if (!raw) return { fullName: '', email: '' };
    const parsed   = JSON.parse(raw);
    const fullName = parsed.fullName || parsed.full_name || parsed.name || parsed.username || '';
    return { ...parsed, fullName, email: parsed.email || '' };
  } catch {
    return { fullName: '', email: '' };
  }
};

// ─── App ──────────────────────────────────────────────────────────────────────
function App() {
  const [projects,        setProjects]        = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [networkKey,      setNetworkKey]      = useState(0);
  // Restore the last active view from sessionStorage so F5 keeps the user on
  // the same page. sessionStorage survives page refresh but clears on tab close.
  const [activeView, setActiveView] = useState(() => {
    try { return sessionStorage.getItem('ns_active_view') || 'home'; } catch { return 'home'; }
  });
  const [devices, setDevices] = useState(() => {
    try {
      const saved = sessionStorage.getItem('ns_canvas_devices');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  const [lines, setLines] = useState(() => {
    try {
      const saved = sessionStorage.getItem('ns_canvas_lines');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  const [isLoading, setIsLoading] = useState(true);

  const user = loadUserFromStorage();

  // ── Navigation ─────────────────────────────────────────────────────────────
  // Strategy:
  //   • navigateToPage() pushes a history entry so the back arrow works.
  //   • On mount we push a 'home' sentinel so the very first back-press from
  //     the dashboard lands on that sentinel, not on the login page.
  //   • popstate reads event.state.page to go to the correct previous page.
  //   • If no token exists during a popstate, we redirect to login immediately.
  //   • logout() calls history.replaceState to overwrite the current entry and
  //     then pushes the login page — so forward/back can never return to the
  //     dashboard without a valid token.

  const navigateToPage = useCallback((page) => {
    setActiveView(page);
    try { sessionStorage.setItem('ns_active_view', page); } catch {}
    window.history.pushState({ page }, '', `/dashboard#${page}`);
  }, []);

  // On first mount, seed the history stack with the current view so popstate
  // always has a valid state to read. We use replaceState (not push) so this
  // doesn't add an extra entry.
  useEffect(() => {
    // Seed with the restored view so back/forward works from the right page
    const view = (() => { try { return sessionStorage.getItem('ns_active_view') || 'home'; } catch { return 'home'; } })();
    window.history.replaceState({ page: view }, '', `/dashboard#${view}`);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const handlePopState = (event) => {
      // If the user navigated back to the login page (no token) — enforce login
      if (!localStorage.getItem('token')) {
        window.location.replace('/');
        return;
      }
      // Read the page stored in the history state entry we pushed
      const page = event.state?.page;
      if (page) {
        setActiveView(page);
      } else {
        // No state (e.g. browser opened a bookmark) — default to home
        setActiveView('home');
        window.history.replaceState({ page: 'home' }, '', '/dashboard#home');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // ── Load projects ─────────────────────────────────────────────────────────
  const loadProjects = useCallback(async () => {
    const token = getCurrentToken();
    if (!token) { setIsLoading(false); return; }

    setLoadingProjects(true);
    try {
      const projectsData = await api.getProjects();
      setProjects(projectsData);

      // Restore last-opened project to canvas
      const lastId = localStorage.getItem('last_active_project');
      if (lastId && projectsData.length > 0) {
        const last = projectsData.find(p => p._id === lastId || p.id === lastId);
        if (last && devices.length === 0) {
          setDevices(last.devices || []);
          setLines(last.lines || []);
        }
      }
    } catch (err) {
      console.error('Error loading projects:', err);
    } finally {
      setLoadingProjects(false);
      setIsLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { loadProjects(); }, [loadProjects]);

  // ── Persist canvas to sessionStorage (immediate) ──────────────────────────
  // sessionStorage survives F5 refresh so the canvas state is restored.
  // It clears on tab close, so there is no stale cross-session bleed.
  useEffect(() => {
    if (isLoading) return;
    try {
      sessionStorage.setItem('ns_canvas_devices', JSON.stringify(devices));
      sessionStorage.setItem('ns_canvas_lines',   JSON.stringify(lines));
    } catch {}
    // Also keep localStorage fallback for report generation etc.
    try {
      localStorage.setItem('temp_canvas_state', JSON.stringify({
        devices, lines, activeView, timestamp: Date.now(),
      }));
    } catch {}
  }, [devices, lines, activeView, isLoading]);

  // ── Save project ──────────────────────────────────────────────────────────
  const handleSaveProject = async (project) => {
    if (!getCurrentToken()) { alert('Please login to save projects'); return; }

    try {
      const saved = await api.saveProject({
        ...project,
        devices,
        lines,
        deviceCount: devices.length,
        lineCount:   lines.length,
        _id:         project._id || undefined,
        savedAt:     Date.now(),
      });

      // After a successful save, reload the full list so My Projects is accurate
      await loadProjects();

      alert('✅ Project saved!');
      return saved; // NetworkPage can use this to store the server _id
    } catch (err) {
      console.error('Save error:', err);
      alert(`❌ Failed to save: ${err.message}`);
    }
  };

  // ── Load project ──────────────────────────────────────────────────────────
  const handleLoadProject = (project) => {
    setDevices((project.devices || []).map(d => ({
      ...d,
      ipConflict: d.ipConflict || false,
      openPorts:  d.openPorts  || [],
    })));
    setLines(project.lines || []);
    setNetworkKey(k => k + 1);
    navigateToPage('network');
    localStorage.setItem('last_active_project', project._id || project.id || '');
  };

  // ── Delete project ────────────────────────────────────────────────────────
  const handleDeleteProject = async (projectId) => {
    if (!window.confirm('Delete this project?')) return;
    try {
      await api.deleteProject(projectId);
      await loadProjects();
    } catch (err) {
      console.error('Delete error:', err);
      alert('Failed to delete project.');
    }
  };

  // ── Load template ─────────────────────────────────────────────────────────
  const handleLoadTemplate = (templateDevices, templateLines) => {
    setDevices(templateDevices);
    setLines(templateLines);
    navigateToPage('network');
  };

  // ── Logout ────────────────────────────────────────────────────────────────
  // We use location.replace('/') so the dashboard is removed from the browser
  // history stack — pressing back after logout goes further back in history
  // (e.g. to whatever site the user came from) and never returns to the
  // dashboard. Combined with Register.js no longer auto-redirecting, the back
  // button after logout always lands on the login page, not the dashboard.
  const handleLogout = () => {
    clearAuth();
    // Clear the session flag so the next page load treats it as a fresh session
    // and forces login again — even if the user navigates back via browser history.
    sessionStorage.removeItem('netsecure_session_active');
    localStorage.removeItem('last_active_project');
    localStorage.removeItem('temp_canvas_state');
    setProjects([]); setDevices([]); setLines([]);
    setActiveView('home');
    // replace() rewrites the current history entry to '/' so there is no
    // dashboard entry left in the stack to navigate back to.
    window.location.replace('/');
  };

  // ── Loading screen ────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div style={{
        display:'flex', justifyContent:'center', alignItems:'center',
        height:'100vh', background:'#0a0f1f', color:'#fff',
        flexDirection:'column', gap:12,
      }}>
        <div style={{ fontSize:32 }}>🛡️</div>
        <div style={{ fontSize:14, color:'#7aaac8' }}>Loading…</div>
      </div>
    );
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Register />} />
        <Route path="/dashboard/*" element={
          <ProtectedRoute>
            <DashboardLayout
              user={user} devices={devices} lines={lines}
              activeView={activeView} setActiveView={navigateToPage}
              projects={projects} onLogout={handleLogout}
            >
              {activeView === 'home' &&
                <Dashboard user={user} devices={devices} lines={lines}
                  onGoToTopology={() => navigateToPage('network')} />
              }
              {activeView === 'network' &&
                <NetworkPage key={networkKey} user={user}
                  devices={devices} setDevices={setDevices}
                  lines={lines} setLines={setLines}
                  onSaveProject={handleSaveProject}
                  onUpdateDevices={setDevices} onUpdateLines={setLines}
                />
              }
              {activeView === 'myprojects' &&
                <MyProjectsPage projects={projects}
                  loadingProjects={loadingProjects}
                  onLoadProject={handleLoadProject}
                  onDeleteProject={handleDeleteProject}
                  onRefresh={loadProjects}
                />
              }
              {activeView === 'compliance'      && <CompliancePage />}
              {activeView === 'manual'          && <ManualPage />}
              {activeView === 'NetworkBuilder'  &&
                <NetworkBuilderPage user={user}
                  setDevices={setDevices} setLines={setLines}
                  onSaveProject={handleSaveProject}
                  onLoadTemplate={handleLoadTemplate}
                />
              }
            </DashboardLayout>
          </ProtectedRoute>
        }/>
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}

export default App;