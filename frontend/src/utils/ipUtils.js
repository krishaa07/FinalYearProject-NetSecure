// src/utils/ipUtils.js - With PORT RULES & VALIDATIONS

export const COMMON_PORTS = [
  { port: 22,    service: 'SSH',        risk: 'medium',    category: 'remote-access',    recommended: ['server', 'router', 'firewall', 'switch'], dangerous: ['pc'] },
  { port: 80,    service: 'HTTP',       risk: 'low',       category: 'web',             recommended: ['server'], dangerous: [] },
  { port: 443,   service: 'HTTPS',      risk: 'low',       category: 'web',             recommended: ['server'], dangerous: [] },
  { port: 21,    service: 'FTP',        risk: 'critical',  category: 'file-transfer',   recommended: [], dangerous: ['internet', 'firewall', 'router', 'switch', 'pc', 'server', 'database'] },
  { port: 23,    service: 'Telnet',     risk: 'critical',  category: 'remote-access',   recommended: [], dangerous: ['internet', 'firewall', 'router', 'switch', 'pc', 'server', 'database'] },
  { port: 25,    service: 'SMTP',       risk: 'medium',    category: 'email',           recommended: ['server'], dangerous: ['pc', 'database'] },
  { port: 1433,  service: 'MSSQL',      risk: 'critical',  category: 'database',        recommended: ['database'], dangerous: ['internet', 'firewall', 'router', 'switch', 'pc', 'server'] },
  { port: 3306,  service: 'MySQL',      risk: 'critical',  category: 'database',        recommended: ['database'], dangerous: ['internet', 'firewall', 'router', 'switch', 'pc', 'server'] },
  { port: 5432,  service: 'PostgreSQL', risk: 'critical',  category: 'database',        recommended: ['database'], dangerous: ['internet', 'firewall', 'router', 'switch', 'pc', 'server'] },
  { port: 27017, service: 'MongoDB',    risk: 'critical',  category: 'database',        recommended: ['database'], dangerous: ['internet', 'firewall', 'router', 'switch', 'pc', 'server'] },
  { port: 3389,  service: 'RDP',        risk: 'critical',  category: 'remote-access',   recommended: ['server'], dangerous: ['internet', 'firewall', 'router', 'switch', 'pc', 'database'] },
  { port: 5900,  service: 'VNC',        risk: 'medium',    category: 'remote-access',   recommended: ['pc', 'server'], dangerous: ['internet', 'firewall', 'router', 'switch', 'database'] },
  { port: 8080,  service: 'HTTP-Alt',   risk: 'low',       category: 'web',             recommended: ['server'], dangerous: [] },
  { port: 53,    service: 'DNS',        risk: 'low',       category: 'dns',             recommended: ['server', 'router'], dangerous: ['pc', 'database'] },
  { port: 123,   service: 'NTP',        risk: 'low',       category: 'ntp',             recommended: ['server', 'router'], dangerous: [] },
  { port: 161,   service: 'SNMP',       risk: 'medium',    category: 'management',      recommended: ['switch', 'router', 'server'], dangerous: ['internet', 'pc', 'database'] },
  { port: 389,   service: 'LDAP',       risk: 'medium',    category: 'directory',       recommended: ['server'], dangerous: ['internet', 'firewall', 'router', 'pc'] },
  { port: 3268,  service: 'Global Catalog', risk: 'medium', category: 'directory',      recommended: ['server'], dangerous: ['internet', 'firewall', 'router', 'pc'] },
];

export const PORT_TEMPLATES = {
  server:   [22, 80, 443, 3306, 5432],
  database: [3306, 5432, 1433, 27017],
  pc:       [22, 80, 443],
  router:   [22, 80, 443, 53],
  firewall: [22, 80, 443],
  switch:   [22, 161],
  internet: [],
};

// Get port by port number
export const getPortInfo = (portNum) => {
  return COMMON_PORTS.find(p => p.port === portNum);
};

// Check if a port is recommended for a device type
export const isPortRecommended = (portNum, deviceType) => {
  const portInfo = getPortInfo(portNum);
  if (!portInfo) return null;
  
  return portInfo.recommended?.includes(deviceType) ? 'recommended' : 
         portInfo.dangerous?.includes(deviceType) ? 'dangerous' : 'neutral';
};

// Get validation rules for port selection
export const validatePortForDevice = (portNum, deviceType) => {
  const portInfo = getPortInfo(portNum);
  
  if (!portInfo) {
    return { valid: true, warning: null, reason: 'Unknown port' };
  }

  // Internet nodes should not have any ports
  if (deviceType === 'internet') {
    return { 
      valid: false, 
      warning: null, 
      reason: 'Internet nodes should not have open ports' 
    };
  }

  // Check if port is dangerous for this device type
  if (portInfo.dangerous?.includes(deviceType)) {
    return {
      valid: false,
      warning: 'danger',
      reason: `⚠️ ${portInfo.service} (${portNum}) should NOT be open on ${deviceType}. This is a critical security risk.`
    };
  }

  // Check if port is recommended for this device type
  if (portInfo.recommended?.includes(deviceType)) {
    return {
      valid: true,
      warning: null,
      reason: `✓ ${portInfo.service} (${portNum}) is appropriate for ${deviceType}`
    };
  }

  // Not explicitly dangerous, but not recommended
  return {
    valid: true,
    warning: 'caution',
    reason: `⚠️ ${portInfo.service} (${portNum}) is unusual on ${deviceType}. Make sure this is intentional.`
  };
};

// Get all ports that should NOT be opened on a device type
export const getForbiddenPorts = (deviceType) => {
  return COMMON_PORTS
    .filter(p => p.dangerous?.includes(deviceType))
    .map(p => ({ port: p.port, service: p.service }));
};

// Get recommended ports for a device type
export const getRecommendedPorts = (deviceType) => {
  return COMMON_PORTS
    .filter(p => p.recommended?.includes(deviceType))
    .map(p => ({ port: p.port, service: p.service, risk: p.risk }));
};

// ── IP base addresses — each type gets its own subnet ──
const BASE_IP = {
  firewall: '10.0.1.1',
  router:   '10.0.2.1',
  switch:   '10.0.3.1',
  server:   '10.0.4.1',
  database: '10.0.5.1',
  pc:       '10.0.6.1',
};

/**
 * Generate a unique IP for a new device.
 * Each device type has its own /24 subnet.
 */
export const generateIP = (deviceType, devices) => {
  const base = BASE_IP[deviceType];
  if (!base) return null;

  const parts  = base.split('.');
  const prefix = parts.slice(0, 3).join('.');
  let   last   = parseInt(parts[3], 10);

  const usedIPs = new Set(devices.map(d => d.ip).filter(Boolean));

  while (usedIPs.has(`${prefix}.${last}`)) {
    last += 1;
    if (last > 254) last = 1;
  }

  return `${prefix}.${last}`;
};

/**
 * Mark devices whose IP address is shared by another device.
 */
export const annotateConflicts = (devices) => {
  const ipMap = new Map();

  devices.forEach(device => {
    if (device.ip) {
      if (!ipMap.has(device.ip)) ipMap.set(device.ip, []);
      ipMap.get(device.ip).push(device.id);
    }
  });

  return devices.map(device => ({
    ...device,
    ipConflict: !!(device.ip && ipMap.get(device.ip).length > 1),
  }));
};

/**
 * Validate a manually typed IP.
 */
export const validateIP = (ip, allDevices, currentDeviceId) => {
  const trimmed = ip.trim();

  if (!trimmed) return { valid: true };

  const ipRegex = /^(25[0-5]|2[0-4]\d|[01]?\d\d?)\.((25[0-5]|2[0-4]\d|[01]?\d\d?)\.){2}(25[0-5]|2[0-4]\d|[01]?\d\d?)$/;
  if (!ipRegex.test(trimmed)) {
    return { valid: false, error: 'Invalid IP format (e.g. 10.0.1.5)' };
  }

  const conflictingDevice = allDevices.find(
    d => d.id !== currentDeviceId && d.ip === trimmed
  );
  
  if (conflictingDevice) {
    return { 
      valid: true, 
      conflict: true, 
      conflictDevice: conflictingDevice 
    };
  }

  return { valid: true, conflict: false };
};