// src/components/DevicePopup.js
// FIX: removed unused `stopAll` variable (was causing eslint no-unused-vars warning).
// Only `stop` (which propagates stopPropagation only) is actually used in JSX.
// All other code is identical to the original.

import React, { useState, useEffect } from 'react';
import { COMMON_PORTS, PORT_TEMPLATES, validateIP } from '../utils/ipUtils';

const RISK_COLOR = { critical: '#ef4444', medium: '#f59e0b', low: '#10b981' };
const RISK_BG    = { critical: '#fee2e2', medium: '#fef3c7', low: '#d1fae5' };

// Stop mouse events from reaching the canvas beneath the popup.
// Without this, clicking any input triggers the canvas drag handler
// which immediately steals focus, making inputs un-typeable.
// NOTE: stopAll was removed — it was defined but never referenced in JSX.
const stop = (e) => e.stopPropagation();

const DevicePopup = ({ device, allDevices, onUpdateDevice, onClose, canvasRect }) => {
  const [ipValue,       setIpValue]       = useState(device?.ip   || '');
  const [nameValue,     setNameValue]     = useState(device?.name || '');
  const [ipError,       setIpError]       = useState('');
  const [ipConflict,    setIpConflict]    = useState(null);
  const [customPort,    setCustomPort]    = useState('');
  const [customService, setCustomService] = useState('');
  const [customErr,     setCustomErr]     = useState('');

  // Sync local state when popup switches to a different device
  useEffect(() => {
    setIpValue(device?.ip   || '');
    setNameValue(device?.name || '');
    setIpError('');
    setIpConflict(null);
  }, [device?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Live IP validation
  useEffect(() => {
    if (!device || !ipValue.trim()) { setIpError(''); setIpConflict(null); return; }
    const result = validateIP(ipValue, allDevices, device.id);
    if (!result.valid)        { setIpError(result.error); setIpConflict(null); }
    else if (result.conflict) { setIpError(''); setIpConflict(result.conflictDevice); }
    else                      { setIpError(''); setIpConflict(null); }
  }, [ipValue, allDevices, device?.id, device]);

  // ESC closes popup
  useEffect(() => {
    if (!device) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, device]);

  if (!device) return null;

  // ── Positioning ───────────────────────────────────────────────────────────
  const POPUP_W  = 300;
  const DEVICE_W = 80;
  const canvasW  = canvasRect?.width  || 900;
  const canvasH  = canvasRect?.height || 600;
  const spaceRight = canvasW - ((device.x || 0) + DEVICE_W);
  const popupLeft  = spaceRight >= POPUP_W + 16 ? DEVICE_W + 10 : -(POPUP_W + 10);
  const POPUP_H    = 500;
  const popupTop   = Math.max(-(device.y || 0), Math.min(0, canvasH - (device.y || 0) - POPUP_H));

  // ── Commit handlers ───────────────────────────────────────────────────────
  const commitName = () => {
    const t = nameValue.trim();
    if (t && t !== device.name) onUpdateDevice({ ...device, name: t });
  };

  const commitIP = () => {
    const t = ipValue.trim();
    if (t === (device.ip || '')) return;
    const result = validateIP(t, allDevices, device.id);
    if (!result.valid) return;
    onUpdateDevice({ ...device, ip: t || null });
  };

  const togglePort = (portDef) => {
    const op  = device.openPorts || [];
    const set = new Set(op.map(p => p.port));
    const updated = set.has(portDef.port)
      ? op.filter(p => p.port !== portDef.port)
      : [...op, { port: portDef.port, service: portDef.service, risk: portDef.risk }];
    onUpdateDevice({ ...device, openPorts: updated });
  };

  const addCustomPort = () => {
    const n = parseInt(customPort, 10);
    if (!n || n < 1 || n > 65535) { setCustomErr('Invalid port (1–65535)'); return; }
    const op  = device.openPorts || [];
    const set = new Set(op.map(p => p.port));
    if (set.has(n)) { setCustomErr('Already added'); return; }
    const known = COMMON_PORTS.find(p => p.port === n);
    onUpdateDevice({
      ...device,
      openPorts: [...op, {
        port: n,
        service: customService.trim() || known?.service || 'Custom',
        risk: known?.risk || 'medium',
      }],
    });
    setCustomPort(''); setCustomService(''); setCustomErr('');
  };

  const openPorts      = device.openPorts || [];
  const openPortNums   = new Set(openPorts.map(p => p.port));
  const templatePorts  = PORT_TEMPLATES[device.type] || [];
  const allPortsToShow = [
    ...templatePorts.map(p => COMMON_PORTS.find(c => c.port === p)).filter(Boolean),
    ...openPorts.filter(p => !templatePorts.includes(p.port)),
  ];

  // ── Internet node ─────────────────────────────────────────────────────────
  if (device.type === 'internet') {
    return (
      <div
        style={wrapStyle(popupLeft, popupTop, POPUP_W)}
        onMouseDown={stop}
        onMouseUp={stop}
        onClick={stop}
      >
        <PopupHeader device={device} onClose={onClose} />
        <div style={{ padding: '22px 16px', textAlign: 'center' }}>
          <div style={{ fontSize: 36, marginBottom: 10 }}>🌐</div>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#94a3b8', marginBottom: 6 }}>External Network</div>
          <div style={{ fontSize: 12, color: '#64748b', lineHeight: 1.7 }}>
            Represents the internet / WAN boundary.<br />No IP or port configuration needed.
          </div>
        </div>
        <PopupFooter onClose={onClose} />
      </div>
    );
  }

  // ── Full popup ────────────────────────────────────────────────────────────
  return (
    <div
      style={wrapStyle(popupLeft, popupTop, POPUP_W)}
      onMouseDown={stop}
      onMouseUp={stop}
      onMouseMove={stop}
      onClick={stop}
      onPointerDown={stop}
    >
      <PopupHeader device={device} onClose={onClose} />

      {/* ── Device Name ── */}
      <div style={sec}>
        <div style={lbl}>✏️ Device Name</div>
        <input
          style={field()}
          value={nameValue}
          onChange={e => setNameValue(e.target.value)}
          onBlur={commitName}
          onKeyDown={e => e.key === 'Enter' && (commitName(), e.target.blur())}
          placeholder="Device name"
          onMouseDown={e => e.stopPropagation()}
          onPointerDown={e => e.stopPropagation()}
        />
      </div>

      <Hr />

      {/* ── IP Address ── */}
      <div style={sec}>
        <div style={lbl}>📍 IP Address</div>
        <input
          style={field(!!ipError || !!ipConflict)}
          value={ipValue}
          onChange={e => setIpValue(e.target.value)}
          onBlur={commitIP}
          onKeyDown={e => e.key === 'Enter' && (commitIP(), e.target.blur())}
          placeholder="e.g. 192.168.1.10"
          spellCheck={false}
          onMouseDown={e => e.stopPropagation()}
          onPointerDown={e => e.stopPropagation()}
        />
        {ipError    && <Msg c="#ef4444">{ipError}</Msg>}
        {ipConflict && <Msg c="#f59e0b">⚠️ Conflict with {ipConflict.icon} {ipConflict.name}</Msg>}
        {!ipError && !ipConflict && device.ip && <Msg c="#10b981">✅ No conflicts detected</Msg>}
        {device.ipConflict && !ipError && !ipConflict && (
          <Msg c="#ef4444">⚠️ IP conflict — update the address above</Msg>
        )}
      </div>

      <Hr />

      {/* ── Open Ports ── */}
      <div style={{ ...sec, maxHeight: 230, overflowY: 'auto' }}>
        <div style={lbl}>🔌 Open Ports</div>
        {device.type === 'pc' && (
          <div style={{ fontSize: 10, color: '#64748b', fontStyle: 'italic', marginBottom: 8 }}>
            PCs should have minimal open ports
          </div>
        )}
        {allPortsToShow.length === 0 ? (
          <div style={{ fontSize: 11, color: '#4a5568', fontStyle: 'italic' }}>
            No ports configured for this device type
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {allPortsToShow.map(p => {
              const isOpen = openPortNums.has(p.port);
              return (
                <label
                  key={p.port}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer',
                    padding: '5px 8px', borderRadius: 6, userSelect: 'none',
                    background: isOpen ? (RISK_BG[p.risk] || '#f1f5f9') : '#0d1f35',
                    border: `1px solid ${isOpen ? RISK_COLOR[p.risk] + '55' : '#2a4a6b'}`,
                  }}
                  onMouseDown={e => e.stopPropagation()}
                >
                  <input
                    type="checkbox" checked={isOpen} onChange={() => togglePort(p)}
                    style={{ accentColor: RISK_COLOR[p.risk], width: 13, height: 13, cursor: 'pointer' }}
                  />
                  <span style={{ fontFamily: 'monospace', fontSize: 11, fontWeight: 700, color: RISK_COLOR[p.risk], minWidth: 38 }}>
                    {p.port}
                  </span>
                  <span style={{ flex: 1, fontSize: 11, color: isOpen ? '#1e293b' : '#94a3b8' }}>
                    {p.service}
                  </span>
                  <span style={{
                    fontSize: 9, fontWeight: 700, padding: '1px 6px', borderRadius: 20,
                    background: RISK_COLOR[p.risk] + '22', color: RISK_COLOR[p.risk],
                    border: `1px solid ${RISK_COLOR[p.risk]}44`,
                  }}>
                    {p.risk}
                  </span>
                </label>
              );
            })}
          </div>
        )}

        {/* Custom port */}
        <div style={{ marginTop: 10 }}>
          <div style={{ ...lbl, marginBottom: 6 }}>+ Add Custom Port</div>
          <div style={{ display: 'flex', gap: 5, marginBottom: 4 }}>
            <input
              type="number" placeholder="Port" value={customPort}
              onChange={e => { setCustomPort(e.target.value); setCustomErr(''); }}
              onKeyDown={e => e.key === 'Enter' && addCustomPort()}
              onMouseDown={e => e.stopPropagation()}
              onPointerDown={e => e.stopPropagation()}
              style={{ width: 70, ...mini }}
            />
            <input
              type="text" placeholder="Service (optional)" value={customService}
              onChange={e => setCustomService(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addCustomPort()}
              onMouseDown={e => e.stopPropagation()}
              onPointerDown={e => e.stopPropagation()}
              style={{ flex: 1, ...mini }}
            />
            <button
              onClick={addCustomPort}
              onMouseDown={e => e.stopPropagation()}
              style={addBtn}
            >+</button>
          </div>
          {customErr && <Msg c="#ef4444">{customErr}</Msg>}
        </div>
      </div>

      <PopupFooter onClose={onClose} />
    </div>
  );
};

// ── Sub-components ────────────────────────────────────────────────────────────
const PopupHeader = ({ device, onClose }) => (
  <div style={{
    padding: '13px 14px 11px', borderBottom: '1px solid #1e3a5f',
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
  }}>
    <div>
      <div style={{ fontSize: 15, fontWeight: 700, color: '#e6f0ff' }}>{device.icon} {device.name}</div>
      <div style={{ fontSize: 10, color: '#64748b', textTransform: 'capitalize', marginTop: 2 }}>{device.type}</div>
    </div>
    <button
      onClick={onClose} onMouseDown={e => e.stopPropagation()}
      style={{ background: 'none', border: 'none', color: '#64748b', fontSize: 18, cursor: 'pointer', padding: 4, lineHeight: 1 }}
    >✕</button>
  </div>
);

const PopupFooter = ({ onClose }) => (
  <div style={{ padding: '10px 14px', borderTop: '1px solid #1e3a5f' }}>
    <button
      onClick={onClose} onMouseDown={e => e.stopPropagation()}
      style={{
        width: '100%', padding: '8px', borderRadius: 7,
        border: '1px solid #2a4a6b', background: '#0d1f35',
        color: '#7aaac8', fontSize: 12, fontWeight: 600, cursor: 'pointer',
      }}
    >Close</button>
  </div>
);

const Hr  = () => <div style={{ height: 1, background: '#1e3a5f' }} />;
const Msg = ({ c, children }) => <div style={{ fontSize: 10, color: c, marginTop: 5 }}>{children}</div>;

// ── Styles ────────────────────────────────────────────────────────────────────
const wrapStyle = (left, top, width) => ({
  position: 'absolute', left: `${left}px`, top: `${top}px`, width: `${width}px`,
  background: '#061020',
  border: '1px solid #2a4a6b',
  borderRadius: 12,
  boxShadow: '0 16px 48px rgba(0,0,0,0.85)',
  zIndex: 500,
  overflow: 'hidden',
  pointerEvents: 'all',
});

const sec = { padding: '10px 14px' };

const lbl = {
  fontSize: 10, fontWeight: 700, color: '#64748b',
  letterSpacing: '.8px', textTransform: 'uppercase', marginBottom: 8,
};

const field = (err = false) => ({
  width: '100%', boxSizing: 'border-box',
  background: '#0d1f35',
  border: `1px solid ${err ? '#ef4444' : '#2a4a6b'}`,
  borderRadius: 7, padding: '8px 11px',
  color: '#e6f0ff', fontSize: 13,
  outline: 'none', fontFamily: 'inherit',
  pointerEvents: 'auto',
  cursor: 'text',
});

const mini = {
  background: '#0d1f35', border: '1px solid #2a4a6b', borderRadius: 6,
  padding: '6px 8px', color: '#e6f0ff', fontSize: 11, outline: 'none',
  boxSizing: 'border-box', pointerEvents: 'auto', cursor: 'text',
};

const addBtn = {
  background: '#1e3a5f', border: '1px solid #2a4a6b', borderRadius: 6,
  padding: '6px 12px', color: '#e6f0ff', fontSize: 14,
  cursor: 'pointer', flexShrink: 0,
};

export default DevicePopup;