// src/pages/NetworkPage.js
// Navy blue dark theme — matches app global styles

import React, { useState, useRef, useEffect, useCallback } from 'react';
import DevicePopup from '../components/DevicePopup';
import { annotateConflicts } from '../utils/ipUtils';
import { computeScore, getConnectionSecurity, CONN_COLOR, CONN_LABEL, generatePDFReport } from '../utils/securityUtils';
import '../styles/Dashboard.css';

// ─── Device library ───────────────────────────────────────────────────────────
const DEVICE_TYPES = [
  { id: 'internet',  name: 'Internet',     icon: '🌐', color: 'internet',  description: 'WAN / External connection' },
  { id: 'firewall',  name: 'Firewall',     icon: '🛡️', color: 'firewall',  description: 'Perimeter security protection' },
  { id: 'router',    name: 'Router',       icon: '🛰️', color: 'router',    description: 'Routes traffic between networks' },
  { id: 'switch',    name: 'Switch',       icon: '🔀', color: 'switch',    description: 'Connects devices locally' },
  { id: 'server',    name: 'Server',       icon: '🖥️', color: 'server',    description: 'Hosts services and data' },
  { id: 'database',  name: 'Database',     icon: '🗄️', color: 'database',  description: 'Stores sensitive data — isolate!' },
  { id: 'pc',        name: 'PC',  icon: '💻', color: 'pc',        description: 'End-user workstation' },
];

// ─── Inline styles ────────────────────────────────────────────────────────────
const S = {
  // Layout
  content: {
    display: 'grid',
    gridTemplateColumns: '260px 1fr 300px',
    height: '100%',
    minHeight: 0,
    background: 'transparent',
    gap: 0,
  },

  // ── Left panel ──
  leftPanel: {
    background: 'rgba(8, 22, 40, 0.85)',
    backdropFilter: 'blur(8px)',
    borderRight: '1px solid #1e3a5f',
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    minHeight: 0,
    overflow: 'hidden',
  },
  leftHeader: {
    padding: '20px 20px 16px',
    borderBottom: '1px solid #1e3a5f',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexShrink: 0,
  },
  panelTitle: {
    fontSize: '13px',
    fontWeight: '600',
    color: '#90b8d8',
    letterSpacing: '0.3px',
    margin: 0,
  },
  tipsToggle: {
    background: 'transparent',
    border: '1px solid #1e3a5f',
    borderRadius: '20px',
    padding: '4px 12px',
    fontSize: '11px',
    fontWeight: '600',
    color: '#6a9abf',
    cursor: 'pointer',
  },
  deviceList: {
    flex: 1,
    overflowY: 'auto',
    minHeight: 0,
    padding: '8px 0',
  },
  deviceItem: {
    padding: '8px 12px',
    margin: '5px 10px',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    cursor: 'grab',
    borderRadius: '20px',
    border: '1px solid #1e3a5f',
    position: 'relative',
    transition: 'background 0.15s, border-color 0.15s',
  },
  deviceName: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#e6f0ff',
    marginBottom: '2px',
  },
  deviceDesc: {
    fontSize: '11px',
    color: '#6a9abf',
    fontWeight: '400',
  },
  legendSection: {
    borderTop: '1px solid #1e3a5f',
    padding: '16px 20px',
    flexShrink: 0,
  },
  legendTitle: {
    fontSize: '11px',
    fontWeight: '700',
    color: '#6a9abf',
    letterSpacing: '0.8px',
    textTransform: 'uppercase',
    marginBottom: '10px',
  },
  legendRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '7px',
  },
  legendDot: (color) => ({
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    background: color,
    flexShrink: 0,
  }),
  legendLabel: {
    flex: 1,
    fontSize: '12px',
    color: '#99bcff',
    fontWeight: '500',
  },
  legendCount: {
    fontSize: '12px',
    fontWeight: '700',
    color: '#b8d4ff',
  },

  // ── Canvas area ──
  canvasArea: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    minHeight: 0,
    background: 'rgba(5, 14, 28, 0.9)',
    borderLeft: '1px solid #1e3a5f',
    borderRight: '1px solid #1e3a5f',
  },
  canvasHeader: {
    padding: '14px 24px',
    borderBottom: '1px solid #1e3a5f',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexShrink: 0,
    background: 'rgba(8, 20, 38, 0.95)',
  },
  canvasTitleBlock: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  canvasTitle: {
    fontSize: '14px',
    fontWeight: '700',
    color: '#b8d4ff',
    margin: 0,
    letterSpacing: '0.2px',
  },
  canvasStatus: {
    fontSize: '11px',
    color: '#4d6f8f',
    fontWeight: '500',
  },
  toolsRow: {
    display: 'flex',
    gap: '6px',
    alignItems: 'center',
  },
  toolBtn: (active) => ({
    background: active ? 'linear-gradient(135deg, #1e3a5f, #2b4b77)' : '#0a1f38',
    border: active ? '1px solid #3d5f8f' : '1px solid #1e3a5f',
    borderRadius: '20px',
    padding: '6px 16px',
    fontSize: '12px',
    fontWeight: '600',
    color: active ? '#ffffff' : '#7aaac8',
    cursor: 'pointer',
    transition: 'all 0.15s',
    whiteSpace: 'nowrap',
  }),
  clearBtn: {
    background: 'rgba(220,38,38,0.08)',
    border: '1px solid rgba(220,38,38,0.25)',
    borderRadius: '20px',
    padding: '6px 16px',
    fontSize: '12px',
    fontWeight: '600',
    color: '#f87171',
    cursor: 'pointer',
    transition: 'all 0.15s',
  },
  canvas: {
    flex: 1,
    position: 'relative',
    overflow: 'auto',
    minHeight: 0,
    background: '#051220',
    backgroundImage: `
      linear-gradient(rgba(30,58,95,0.25) 1px, transparent 1px),
      linear-gradient(90deg, rgba(30,58,95,0.25) 1px, transparent 1px)
    `,
    backgroundSize: '24px 24px',
  },
  emptyState: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    textAlign: 'center',
    pointerEvents: 'none',
  },
  emptyIcon: {
    fontSize: '40px',
    opacity: 0.25,
    marginBottom: '14px',
    display: 'block',
  },
  emptyText: {
    fontSize: '14px',
    color: '#4d6f8f',
    fontWeight: '600',
    marginBottom: '6px',
  },
  emptySubtext: {
    fontSize: '12px',
    color: '#2a4a6a',
    fontWeight: '500',
  },
  network: {
    position: 'relative',
    minWidth: '100%',
    minHeight: '100%',
  },

  // ── Action bar ──
  actionBar: {
    padding: '10px 24px',
    borderTop: '1px solid #1e3a5f',
    background: 'rgba(5, 12, 24, 0.95)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexShrink: 0,
  },
  actionBarInfo: {
    fontSize: '12px',
    color: '#3a6a8a',
    fontFamily: 'monospace',
    fontWeight: '500',
  },
  actionBarRight: {
    display: 'flex',
    gap: '10px',
    alignItems: 'center',
  },
  savedMsg: {
    fontSize: '12px',
    color: '#10b981',
    fontWeight: '600',
  },
  actionBtn: {
    background: '#0d1f38',
    border: '1px solid #1e3a5f',
    borderRadius: '20px',
    padding: '7px 18px',
    fontSize: '12px',
    fontWeight: '600',
    color: '#7aaac8',
    cursor: 'pointer',
    transition: 'all 0.15s',
  },

  // ── Right panel ──
  rightPanel: {
    background: 'rgba(8, 20, 38, 0.85)',
    backdropFilter: 'blur(8px)',
    borderLeft: '1px solid #1e3a5f',
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    minHeight: 0,
    overflowY: 'auto',
  },
  rightInner: {
    padding: '20px',
  },
  scoreBtn: (disabled) => ({
    width: '100%',
    background: disabled ? '#0a1a2e' : '#1a3050',
    border: '1px solid #3a5a7a',
    borderRadius: '20px',
    padding: '12px 20px',
    fontSize: '13px',
    fontWeight: '700',
    color: disabled ? '#2a4a6a' : '#b8d4ff',
    cursor: disabled ? 'not-allowed' : 'pointer',
    transition: 'all 0.2s',
    marginBottom: '20px',
    letterSpacing: '0.2px',
  }),
  statsGrid: {
    display: 'flex',
    flexDirection: 'column',
  },
  statRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '9px 0',
    borderBottom: '1px solid rgba(30,58,95,0.4)',
  },
  statLabel: {
    fontSize: '12px',
    color: '#6a9abf',
    fontWeight: '500',
  },
  statValue: (color) => ({
    fontSize: '13px',
    fontWeight: '700',
    color: color || '#e6f0ff',
  }),

  // Score results
  scoreHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '20px 20px 0',
    marginBottom: '16px',
  },
  scoreTitle: {
    fontSize: '14px',
    fontWeight: '700',
    color: '#b8d4ff',
    margin: 0,
  },
  closeBtn: {
    background: '#1e3a5f',
    border: 'none',
    width: '28px',
    height: '28px',
    borderRadius: '50%',
    fontSize: '16px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#7aaac8',
  },

  // ── Modal ──
  overlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(5,10,20,0.75)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    backdropFilter: 'blur(4px)',
  },
  modalBox: {
    background: '#0d1f38',
    border: '1px solid #1e3a5f',
    borderRadius: '20px',
    padding: '28px 32px',
    width: '400px',
    maxWidth: '94vw',
    boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
  },
  modalTitle: {
    fontSize: '18px',
    fontWeight: '700',
    color: '#f1f5f9',
    marginBottom: '6px',
  },
  modalSub: {
    fontSize: '13px',
    color: '#64748b',
    marginBottom: '16px',
  },
  modalInput: {
    width: '100%',
    background: '#091624',
    border: '1px solid #1e3a5f',
    borderRadius: '12px',
    padding: '10px 14px',
    fontSize: '14px',
    color: '#f1f5f9',
    outline: 'none',
    marginBottom: '8px',
    fontFamily: 'inherit',
  },
  modalMeta: {
    fontSize: '12px',
    color: '#4a7a9b',
    marginBottom: '20px',
  },
  modalActions: {
    display: 'flex',
    gap: '10px',
    justifyContent: 'flex-end',
  },
  modalCancel: {
    background: '#1e3a5f',
    border: '1px solid #1e3a5f',
    color: '#7aaac8',
    padding: '9px 20px',
    borderRadius: '20px',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  modalSave: (disabled) => ({
    background: disabled ? '#132c4a' : '#3b82f6',
    border: 'none',
    color: disabled ? '#3a5a7a' : '#fff',
    padding: '9px 20px',
    borderRadius: '20px',
    fontSize: '13px',
    fontWeight: '600',
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.5 : 1,
  }),
};

// ─── Main component ───────────────────────────────────────────────────────────
const NetworkPage = ({
  devices, setDevices, lines, setLines,
  user, onSaveProject,
}) => {
  const [tool,        setTool]        = useState('select');
  const [dragItem,    setDragItem]    = useState(null);
  const [fromDevice,  setFromDevice]  = useState(null);
  const [draggingId,  setDraggingId]  = useState(null);
  const [dragOffset,  setDragOffset]  = useState({ x: 0, y: 0 });
  const [hoveredLine, setHoveredLine] = useState(null);
  const [hoveredLib,  setHoveredLib]  = useState(null);
  const [showTips,    setShowTips]    = useState(true);
  const [showScore,   setShowScore]   = useState(false);
  const [scoreResult, setScoreResult] = useState(null);
  const [saveModal,   setSaveModal]   = useState(false);
  const [projName,    setProjName]    = useState('');
  const [savedMsg,    setSavedMsg]    = useState(false);
  const [popupDevice, setPopupDevice] = useState(null);

  const canvasRef = useRef(null);

  // ── Library drag-drop ────────────────────────────────────────────────────
  const startLibDrag   = (e, dt) => setDragItem(dt);
  const dragOverCanvas = (e)     => e.preventDefault();

  const dropOnCanvas = (e) => {
    if (!dragItem) return;
    e.preventDefault();
    const rect  = canvasRef.current.getBoundingClientRect();
    const count = devices.filter(d => d.type === dragItem.id).length;
    const x = Math.max(0, Math.min(e.clientX - rect.left - 40, rect.width  - 80));
    const y = Math.max(0, Math.min(e.clientY - rect.top  - 40, rect.height - 80));
    const newDev = {
      id:         `${dragItem.id}-${Date.now()}`,
      type:       dragItem.id,
      name:       count > 0 ? `${dragItem.name} ${count + 1}` : dragItem.name,
      icon:       dragItem.icon,
      color:      dragItem.color,
      x, y,
      ip:         null,
      ipConflict: false,
      openPorts:  [],
    };
    setDevices(annotateConflicts([...devices, newDev]));
    setDragItem(null);
  };

  // ── Reposition devices ───────────────────────────────────────────────────
  const startDeviceDrag = (e, id) => {
    if (tool !== 'select') return;
    e.preventDefault(); e.stopPropagation();
    const r = e.currentTarget.getBoundingClientRect();
    setDraggingId(id);
    setDragOffset({ x: e.clientX - r.left, y: e.clientY - r.top });
  };
  const onDeviceDrag = useCallback((e) => {
    if (!draggingId) return;
    const r = canvasRef.current.getBoundingClientRect();
    setDevices(prev => prev.map(d => d.id !== draggingId ? d : {
      ...d,
      x: Math.max(0, Math.min(e.clientX - r.left - dragOffset.x, r.width  - 80)),
      y: Math.max(0, Math.min(e.clientY - r.top  - dragOffset.y, r.height - 80)),
    }));
  }, [draggingId, dragOffset, setDevices]);
  const stopDeviceDrag = useCallback(() => setDraggingId(null), []);
  useEffect(() => {
    if (!draggingId) return;
    window.addEventListener('mousemove', onDeviceDrag);
    window.addEventListener('mouseup',   stopDeviceDrag);
    return () => {
      window.removeEventListener('mousemove', onDeviceDrag);
      window.removeEventListener('mouseup',   stopDeviceDrag);
    };
  }, [draggingId, onDeviceDrag, stopDeviceDrag]);

  // ── Click device ─────────────────────────────────────────────────────────
  const clickDevice = (id) => {
    if (tool === 'select') {
      const dev = devices.find(d => d.id === id);
      setPopupDevice(popupDevice?.id === id ? null : dev);
      return;
    }
    if (tool === 'connect') {
      setPopupDevice(null);
      if (!fromDevice) { setFromDevice(id); return; }
      if (fromDevice === id) { setFromDevice(null); return; }
      const dup = lines.some(l =>
        (l.from === fromDevice && l.to === id) || (l.from === id && l.to === fromDevice)
      );
      if (!dup) setLines([...lines, { id: `ln-${Date.now()}`, from: fromDevice, to: id }]);
      setFromDevice(null);
    } else if (tool === 'delete') {
      setPopupDevice(null);
      setDevices(annotateConflicts(devices.filter(d => d.id !== id)));
      setLines(lines.filter(l => l.from !== id && l.to !== id));
      if (fromDevice === id) setFromDevice(null);
    }
  };

  const handleUpdateDevice = (updatedDevice) => {
    const updated = annotateConflicts(
      devices.map(d => d.id === updatedDevice.id ? updatedDevice : d)
    );
    setDevices(updated);
    setPopupDevice(updatedDevice);
  };

  const handleCanvasClick = (e) => {
    if (e.target === canvasRef.current || e.target.classList.contains('network')) {
      setPopupDevice(null);
    }
  };

  const clearAll = () => {
    if (!window.confirm('Clear all devices, connections, and segments?')) return;
    setDevices([]); setLines([]);
    setFromDevice(null); setShowScore(false); setScoreResult(null);
    setPopupDevice(null);
  };

  const calculateScore = () => {
    setScoreResult(computeScore(devices, lines));
    setShowScore(true);
  };

  const handleSave = () => {
    if (!projName.trim()) return;
    const result = scoreResult || computeScore(devices, lines);
    onSaveProject({
      id: `proj-${Date.now()}`, name: projName.trim(), savedAt: Date.now(),
      devices: JSON.parse(JSON.stringify(devices)),
      lines:   JSON.parse(JSON.stringify(lines)),
      score: result.score, securityResult: result,
      deviceCount: devices.length, lineCount: lines.length,
    });
    setProjName(''); setSaveModal(false);
    setSavedMsg(true); setTimeout(() => setSavedMsg(false), 3000);
  };

  // ── Derived stats ─────────────────────────────────────────────────────────
  const connCounts = lines.reduce((acc, l) => {
    const f = devices.find(d => d.id === l.from), t = devices.find(d => d.id === l.to);
    if (f && t) { const r = getConnectionSecurity(f.type, t.type); acc[r] = (acc[r] || 0) + 1; }
    return acc;
  }, {});

  const scoreColor  = scoreResult?.score >= 75 ? '#10b981' : scoreResult?.score >= 50 ? '#f59e0b' : '#ef4444';
  const gradeLabel  = scoreResult?.grade === 'secure' ? 'Secure' : scoreResult?.grade === 'moderate' ? 'Moderate Risk' : 'High Risk';
  const canvasRect  = canvasRef.current
    ? { width: canvasRef.current.clientWidth, height: canvasRef.current.clientHeight }
    : { width: 900, height: 600 };

  const TOOLS = [
    { id: 'select',  label: 'Select'  },
    { id: 'connect', label: 'Connect' },
    { id: 'delete',  label: 'Delete'  },
  ];

  const statusText = {
    select:  'Select mode — click a device to configure',
    connect: fromDevice ? 'Connect mode — select target device' : 'Connect mode — select first device',
    delete:  'Delete mode — click a device to remove',
  };

  return (
    <div style={S.content}>

      {/* ─── LEFT: Device library ─────────────────────────────────────── */}
      <div style={S.leftPanel}>
        <div style={S.leftHeader}>
          <h3 style={S.panelTitle}>Device Library</h3>
          <button style={S.tipsToggle} onClick={() => setShowTips(!showTips)}>
            {showTips ? 'Hide details' : 'Show details'}
          </button>
        </div>

        <div style={S.deviceList}>
          {DEVICE_TYPES.map(dt => (
            <div
              key={dt.id}
              draggable
              onDragStart={e => startLibDrag(e, dt)}
              onMouseEnter={() => setHoveredLib(dt.id)}
              onMouseLeave={() => setHoveredLib(null)}
              style={{
                ...S.deviceItem,
                background: hoveredLib === dt.id ? '#0d2a4a' : 'rgba(10,25,45,0.5)',
                borderColor: hoveredLib === dt.id ? '#2b5a8f' : '#1e3a5f',
              }}
            >
              <div className={`device-icon ${dt.color}`}>{dt.icon}</div>
              <div>
                <div style={S.deviceName}>{dt.name}</div>
                {showTips && <div style={S.deviceDesc}>{dt.description}</div>}
              </div>
              {hoveredLib === dt.id && (
                <div style={{
                  position: 'absolute', right: '14px',
                  background: '#1e3a5f', color: '#b8d4ff',
                  fontSize: '10px', fontWeight: '600',
                  padding: '3px 10px', borderRadius: '20px',
                  border: '1px solid #2b4b77',
                }}>
                  Drag to canvas
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Connection legend */}
        <div style={S.legendSection}>
          <div style={S.legendTitle}>Connection Security</div>
          {[
            { r: 'good',    label: 'Secure',   color: '#10b981' },
            { r: 'warning', label: 'Moderate', color: '#f59e0b' },
            { r: 'danger',  label: 'Unsafe',   color: '#ef4444' },
          ].map(({ r, label, color }) => (
            <div key={r} style={S.legendRow}>
              <span style={S.legendDot(color)} />
              <span style={S.legendLabel}>{label}</span>
              {(connCounts[r] || 0) > 0 && (
                <span style={S.legendCount}>{connCounts[r]}</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ─── CENTRE: Canvas ───────────────────────────────────────────── */}
      <div style={S.canvasArea}>

        {/* Toolbar */}
        <div style={S.canvasHeader}>
          <div style={S.canvasTitleBlock}>
            <h3 style={S.canvasTitle}>Network Topology</h3>
            <span style={S.canvasStatus}>{statusText[tool]}</span>
          </div>
          <div style={S.toolsRow}>
            {TOOLS.map(t => (
              <button
                key={t.id}
                style={S.toolBtn(tool === t.id)}
                onClick={() => { setTool(t.id); setFromDevice(null); setPopupDevice(null); }}
              >
                {t.label}
              </button>
            ))}
            <button style={S.clearBtn} onClick={clearAll}>Clear</button>
          </div>
        </div>

        {/* Drawing canvas */}
        <div
          style={S.canvas}
          ref={canvasRef}
          onDrop={dropOnCanvas}
          onDragOver={dragOverCanvas}
          onClick={handleCanvasClick}
        >
          {devices.length === 0 && (
            <div style={S.emptyState}>
              <span style={S.emptyIcon}>◎</span>
              <p style={S.emptyText}>Drag devices from the library to begin</p>
              <span style={S.emptySubtext}>Click any placed device to configure its IP and ports</span>
            </div>
          )}

          <div className="network" style={S.network}>
            {/* SVG lines */}
            <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 1 }}>
              <defs>
                {['good', 'warning', 'danger'].map(r => (
                  <React.Fragment key={r}>
                    <marker id={`arrow-${r}`} markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
                      <polygon points="0 0,8 3,0 6" fill={CONN_COLOR[r]} opacity="0.9" />
                    </marker>
                  </React.Fragment>
                ))}
              </defs>

              {lines.map(line => {
                const f = devices.find(d => d.id === line.from);
                const t = devices.find(d => d.id === line.to);
                if (!f || !t) return null;
                const x1 = f.x + 40, y1 = f.y + 40;
                const x2 = t.x + 40, y2 = t.y + 40;
                const r   = getConnectionSecurity(f.type, t.type);
                const col = CONN_COLOR[r];
                const mx  = (x1 + x2) / 2;
                const my  = (y1 + y2) / 2;
                const isHov = hoveredLine === line.id;

                return (
                  <g key={line.id}>
                    {/* Glow halo */}
                    <line x1={x1} y1={y1} x2={x2} y2={y2}
                      stroke={col} strokeWidth="10" opacity="0.06" />
                    {/* Main line */}
                    <line x1={x1} y1={y1} x2={x2} y2={y2}
                      stroke={col}
                      strokeWidth={isHov ? 2.5 : 1.5}
                      opacity={isHov ? 1 : 0.75}
                      strokeDasharray="8 5"
                      markerEnd={`url(#arrow-${r})`}
                    >
                      <animate attributeName="stroke-dashoffset" from="0" to="-26" dur="1.2s" repeatCount="indefinite" />
                    </line>
                    {/* Hit area */}
                    <line x1={x1} y1={y1} x2={x2} y2={y2}
                      stroke="transparent" strokeWidth="20"
                      style={{ cursor: 'default', pointerEvents: 'stroke' }}
                      onMouseEnter={() => setHoveredLine(line.id)}
                      onMouseLeave={() => setHoveredLine(null)}
                    />
                    {isHov && (
                      <g style={{ pointerEvents: 'none' }}>
                        <rect x={mx - 30} y={my - 12} width="60" height="18" rx="9"
                          fill="#0b1a2e" stroke={col} strokeWidth="1" opacity="0.97" />
                        <text x={mx} y={my + 1} textAnchor="middle" fill={col}
                          fontSize="9" fontWeight="700" fontFamily="monospace">
                          {CONN_LABEL[r].toUpperCase()}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Device nodes */}
            {devices.map(device => {
              const isPopupOpen = popupDevice?.id === device.id;
              const portCount   = (device.openPorts || []).length;
              const hasCritPort = (device.openPorts || []).some(p => p.risk === 'critical');

              return (
                <div
                  key={device.id}
                  className={[
                    'device-on-canvas', device.color,
                    fromDevice === device.id ? 'selected' : '',
                    draggingId  === device.id ? 'dragging' : '',
                    tool === 'delete' ? 'delete-mode' : '',
                  ].join(' ')}
                  style={{
                    position: 'absolute',
                    left: `${device.x}px`,
                    top:  `${device.y}px`,
                    width:  '80px',
                    height: '80px',
                    borderRadius: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    zIndex: isPopupOpen ? 10 : 2,
                    border: device.ipConflict ? '2px solid #ef4444' : '2px solid #1e3a5f',
                    boxShadow: device.ipConflict
                      ? '0 0 0 3px rgba(239,68,68,0.15)'
                      : isPopupOpen
                        ? '0 0 0 3px rgba(77,140,255,0.2)'
                        : '0 4px 12px rgba(0,0,0,0.4)',
                    overflow: 'visible',
                    transition: 'box-shadow 0.15s, border-color 0.15s',
                  }}
                  onClick={e => { e.stopPropagation(); clickDevice(device.id); }}
                  onMouseDown={e => startDeviceDrag(e, device.id)}
                >
                  <div style={{ fontSize: '26px', marginBottom: '3px', lineHeight: 1 }}>{device.icon}</div>
                  <div style={{
                    color: '#e6f0ff',
                    fontSize: '12px',
                    fontWeight: '600',
                    textAlign: 'center',
                    wordBreak: 'break-word',
                    lineHeight: 1.2,
                    padding: '0 4px',
                  }}>
                    {device.name}
                  </div>

                  {/* "Connecting from" ring */}
                  {fromDevice === device.id && tool === 'connect' && (
                    <div style={{
                      position: 'absolute',
                      inset: '-5px',
                      borderRadius: '25px',
                      border: '2px solid #4d8cff',
                      pointerEvents: 'none',
                    }} />
                  )}

                  {/* IP tag */}
                  {device.ip && (
                    <div style={{
                      position: 'absolute',
                      top: 'calc(100% + 6px)',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      fontSize: '9px',
                      fontFamily: 'monospace',
                      color: device.ipConflict ? '#ef4444' : '#4d8cff',
                      whiteSpace: 'nowrap',
                      pointerEvents: 'none',
                      background: '#0b1a2e',
                      padding: '2px 8px',
                      borderRadius: '20px',
                      border: '1px solid #1e3a5f',
                      fontWeight: '500',
                    }}>
                      {device.ipConflict && '! '}{device.ip}
                    </div>
                  )}

                  {/* Port count badge */}
                  {portCount > 0 && (
                    <div style={{
                      position: 'absolute',
                      top: '-7px',
                      right: '-7px',
                      minWidth: '18px',
                      height: '18px',
                      borderRadius: '10px',
                      background: hasCritPort ? '#dc2626' : '#f59e0b',
                      color: '#fff',
                      fontSize: '9px',
                      fontWeight: '700',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '0 4px',
                      border: '2px solid #051220',
                      zIndex: 5,
                    }}>
                      {portCount}
                    </div>
                  )}

                  {/* Popup */}
                  {isPopupOpen && canvasRect && (
                    <DevicePopup
                      device={device}
                      allDevices={devices}
                      onUpdateDevice={handleUpdateDevice}
                      onClose={() => setPopupDevice(null)}
                      canvasRect={canvasRect}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Action bar */}
        <div style={S.actionBar}>
          <span style={S.actionBarInfo}>
            {devices.length} device{devices.length !== 1 ? 's' : ''}  ·  {lines.length} connection{lines.length !== 1 ? 's' : ''}
          </span>
          <div style={S.actionBarRight}>
            {savedMsg && <span style={S.savedMsg}>Project saved</span>}
            <button
              style={S.actionBtn}
              disabled={!devices.length}
              onClick={() => { if (!devices.length) { alert('Add at least one device first.'); return; } setSaveModal(true); }}
            >
              Save Project
            </button>
            <button
              style={{ ...S.actionBtn, color: '#5a9abf' }}
              disabled={!devices.length}
              onClick={() => generatePDFReport(user, devices, lines, scoreResult, [])}
            >
              Download Report
            </button>
          </div>
        </div>
      </div>

      {/* ─── RIGHT: Security panel ────────────────────────────────────── */}
      <div style={S.rightPanel}>
        {!showScore ? (
          <div style={S.rightInner}>
            <button
              style={S.scoreBtn(!devices.length)}
              disabled={!devices.length}
              onClick={calculateScore}
            >
              Calculate Security Score
            </button>

            {devices.length === 0 ? (
              <p style={{ color: '#2a4a6a', textAlign: 'center', fontSize: '12px', fontWeight: '500' }}>
                Add devices to the canvas first
              </p>
            ) : (
              <div style={S.statsGrid}>
                {[
                  { label: 'Total Devices',        value: devices.length,                                                                   color: null },
                  { label: 'Connections',           value: lines.length,                                                                     color: null },
                  { label: 'Secure Links',          value: connCounts.good    || 0,                                                          color: '#10b981' },
                  { label: 'Moderate Risk Links',   value: connCounts.warning || 0,                                                          color: '#f59e0b' },
                  { label: 'Unsafe Links',          value: connCounts.danger  || 0,                                                          color: '#ef4444' },
                  { label: 'IP Conflicts',          value: devices.filter(d => d.ipConflict).length,                                         color: '#ef4444' },
                  { label: 'Open Ports',            value: devices.reduce((s, d) => s + (d.openPorts || []).length, 0),                      color: '#f59e0b' },
                  { label: 'Critical Ports',        value: devices.reduce((s, d) => s + (d.openPorts || []).filter(p => p.risk === 'critical').length, 0), color: '#ef4444' },
                ].map((s, i) => (
                  <div key={i} style={S.statRow}>
                    <span style={S.statLabel}>{s.label}</span>
                    <span style={S.statValue(s.color)}>{s.value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <>
            <div style={S.scoreHeader}>
              <h3 style={S.scoreTitle}>Security Analysis</h3>
              <button style={S.closeBtn} onClick={() => setShowScore(false)}>×</button>
            </div>

            <div style={{ padding: '0 20px 20px', overflowY: 'auto' }}>
              {/* Score ring */}
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}>
                <div style={{
                  width: '130px', height: '130px', borderRadius: '50%',
                  background: `conic-gradient(${scoreColor} ${(scoreResult?.score || 0) * 3.6}deg, #1e3a5f ${(scoreResult?.score || 0) * 3.6}deg)`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <div style={{
                    width: '102px', height: '102px', borderRadius: '50%',
                    background: '#0b1a2e', display: 'flex', flexDirection: 'column',
                    alignItems: 'center', justifyContent: 'center',
                    border: '1px solid #1e3a5f',
                  }}>
                    <span style={{ color: scoreColor, fontSize: '34px', fontWeight: '800', lineHeight: 1 }}>
                      {scoreResult?.score || 0}
                    </span>
                    <span style={{ color: '#4d8cff', fontSize: '11px', fontWeight: '600' }}>/100</span>
                  </div>
                </div>
              </div>

              <div style={{ textAlign: 'center', color: scoreColor, fontSize: '14px', fontWeight: '700', marginBottom: '20px', paddingBottom: '16px', borderBottom: '1px solid #1e3a5f' }}>
                {gradeLabel}
              </div>

              {/* Summary grid */}
              {scoreResult?.summary && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '20px' }}>
                  {[
                    { label: 'Critical',    val: scoreResult.summary.critical,       color: '#ef4444', bg: 'rgba(239,68,68,0.08)' },
                    { label: 'High Risk',   val: scoreResult.summary.high    || 0,   color: '#f59e0b', bg: 'rgba(245,158,11,0.08)' },
                    { label: 'Medium Risk', val: scoreResult.summary.medium  || 0,   color: '#3b82f6', bg: 'rgba(59,130,246,0.08)' },
                    { label: 'Bonuses',     val: scoreResult.summary.bonuses,        color: '#10b981', bg: 'rgba(16,185,129,0.08)' },
                  ].map((s, i) => (
                    <div key={i} style={{
                      padding: '10px 12px', borderRadius: '12px',
                      background: s.bg, border: `1px solid ${s.color}22`,
                      textAlign: 'center',
                    }}>
                      <div style={{ color: '#6a9abf', fontSize: '10px', fontWeight: '600', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        {s.label}
                      </div>
                      <div style={{ color: s.color, fontSize: '20px', fontWeight: '800' }}>{s.val}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Issues */}
              {scoreResult?.failedRules?.length > 0 && (
                <div style={{ marginBottom: '16px' }}>
                  <div style={{ fontSize: '11px', fontWeight: '700', color: '#6a9abf', letterSpacing: '0.8px', textTransform: 'uppercase', marginBottom: '10px' }}>
                    Issues ({scoreResult.failedRules.length})
                  </div>
                  {scoreResult.failedRules.map((rule,i)=>(
                   <div key={i} className="issue-item" style={{ flexDirection:'column', alignItems:'flex-start', gap:'6px', padding:'10px 0' }}>
                    <div style={{ display:'flex', alignItems:'center', gap:'8px', width:'100%' }}>
                   <span className={`issue-severity ${rule.category==='critical'?'critical':rule.category==='high'?'medium':'basic'}`}>
                  {rule.category}
                    </span>
                   <span className="issue-description" style={{ flex:1 }}>{rule.description}</span>
                   <span className="issue-impact">{rule.impact}</span>
                   </div>
                   {rule.recommendation && (
                   <div style={{
                   fontSize:'11px',
                   color:'#a0c4ff',
                   background:'rgba(77,140,255,0.08)',
                   border:'1px solid rgba(77,140,255,0.18)',
                   borderRadius:'6px',
                   padding:'6px 10px',
                   lineHeight:'1.5',
                   width:'100%',
               }}>
                   <span style={{ fontWeight:'700', color:'#4d8cff', marginRight:'4px' }}>Fix:</span>
                   {rule.recommendation}
                    </div>
                  )}
                  </div>
                ))}
                </div>
              )}

              {/* Strengths */}
              {scoreResult?.passedRules?.length > 0 && (
                <div style={{ marginBottom: '16px' }}>
                  <div style={{ fontSize: '11px', fontWeight: '700', color: '#6a9abf', letterSpacing: '0.8px', textTransform: 'uppercase', marginBottom: '10px' }}>
                    Strengths ({scoreResult.passedRules.length})
                  </div>
                  {scoreResult.passedRules.map((rule, i) => (
                    <div key={i} style={{
                      padding: '10px 12px',
                      background: 'rgba(16,185,129,0.05)',
                      borderLeft: '3px solid #10b981',
                      borderRadius: '0 8px 8px 0',
                      marginBottom: '6px',
                    }}>
                      <div style={{ color: '#c6dcff', fontSize: '11px', marginBottom: '3px', fontWeight: '500' }}>
                        {rule.description}
                      </div>
                      <div style={{ color: '#10b981', fontSize: '10px', fontWeight: '700' }}>
                        +{rule.impact}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!scoreResult?.failedRules?.length && !scoreResult?.passedRules?.length && (
                <div style={{ textAlign: 'center', padding: '20px', color: '#2a4a6a', fontSize: '12px' }}>
                  No security rules triggered
                </div>
              )}

              <button
                style={{ ...S.scoreBtn(false), marginBottom: 0, fontSize: '12px', padding: '10px 16px' }}
                onClick={calculateScore}
              >
                Recalculate Score
              </button>
            </div>
          </>
        )}
      </div>

      {/* ─── Save modal ───────────────────────────────────────────────── */}
      {saveModal && (
        <div style={S.overlay} onClick={() => setSaveModal(false)}>
          <div style={S.modalBox} onClick={e => e.stopPropagation()}>
            <h3 style={S.modalTitle}>Save Project</h3>
            <p style={S.modalSub}>Give your topology a name to save it to My Projects.</p>
            <input
              style={S.modalInput}
              placeholder="e.g. Office Network v1"
              value={projName}
              onChange={e => setProjName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSave()}
              autoFocus
            />
            {projName.trim() && typeof window !== 'undefined' && (() => {
              try {
                const existing = JSON.parse(localStorage.getItem('netsecure_projects') || '[]');
                const dup = existing.some(p => p.name?.trim().toLowerCase() === projName.trim().toLowerCase());
                return dup ? (
                  <div style={{ color: '#f59e0b', fontSize: '11px', marginBottom: '10px', fontWeight: '500' }}>
                    A project with this name already exists — saving will create a duplicate.
                  </div>
                ) : null;
              } catch { return null; }
            })()}
            <div style={S.modalMeta}>{devices.length} devices  ·  {lines.length} connections</div>
            <div style={S.modalActions}>
              <button style={S.modalCancel} onClick={() => setSaveModal(false)}>Cancel</button>
              <button style={S.modalSave(!projName.trim())} onClick={handleSave} disabled={!projName.trim()}>
                Save Project
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .device-on-canvas:hover {
          border-color: #2b5a8f !important;
          box-shadow: 0 8px 20px rgba(0,0,0,0.5) !important;
        }
        .device-on-canvas.delete-mode:hover {
          border-color: #ef4444 !important;
          box-shadow: 0 0 0 3px rgba(239,68,68,0.2) !important;
        }
        .device-on-canvas.database {
          background: linear-gradient(135deg, #1a0a38, #2d1a5a) !important;
          border-color: #5a3d8f !important;
        }
        .device-on-canvas.firewall {
          background: linear-gradient(135deg, #2a1a2e, #3d1a3a) !important;
          border-color: #7a3a6a !important;
        }
      `}</style>
    </div>
  );
};

export default NetworkPage;