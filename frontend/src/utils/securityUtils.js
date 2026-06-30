// src/utils/securityUtils.js
// UPDATED — added 10 new port-focused security rules (P01–P10)
// Total rules: 35 original + 10 new = 45 rules
// New rules cover: FTP, VNC, SNMP, dev ports, unencrypted management,
// database ports on wrong device types, overly permissive port stacks
// Categories: CRITICAL(10) · HIGH(8) · MEDIUM(8) · LOW(5) · BONUS(4) · PORT(10-new)

export const CONNECTION_SECURITY = {
  'internet-firewall':'good',   'firewall-internet':'good',
  'firewall-router':  'good',   'router-firewall':  'good',
  'firewall-switch':  'good',   'switch-firewall':  'good',
  'firewall-server':  'good',   'server-firewall':  'good',
  'firewall-pc':      'good',   'pc-firewall':      'good',
  'firewall-database':'good',   'database-firewall':'good',
  'router-switch':    'good',   'switch-router':    'good',
  'switch-pc':        'good',   'pc-switch':        'good',
  'switch-server':    'good',   'server-switch':    'good',
  'switch-database':  'good',   'database-switch':  'good',
  'server-pc':        'warning','pc-server':        'warning',
  'server-database':  'warning','database-server':  'warning',
  'router-server':    'warning','server-router':    'warning',
  'router-database':  'warning','database-router':  'warning',
  'router-pc':        'warning','pc-router':        'warning',
  'internet-router':  'warning','router-internet':  'warning',
  'internet-switch':  'danger', 'switch-internet':  'danger',
  'internet-server':  'danger', 'server-internet':  'danger',
  'internet-database':'danger', 'database-internet':'danger',
  'internet-pc':      'danger', 'pc-internet':      'danger',
};

export const getConnectionSecurity = (a, b) =>
  CONNECTION_SECURITY[`${a}-${b}`] || 'warning';

export const CONN_COLOR = { good:'#10b981', warning:'#f59e0b', danger:'#ef4444' };
export const CONN_LABEL = { good:'Secure',  warning:'Moderate', danger:'Unsafe'  };

// ── Graph helpers ─────────────────────────────────────────────────────────────
const hasRealNetwork = (d) => d.filter(x => x.type !== 'internet').length >= 2;

const neighbours = (id, devices, lines) => {
  const ids = new Set();
  lines.forEach(l => {
    if (l.from === id) ids.add(l.to);
    if (l.to   === id) ids.add(l.from);
  });
  return [...ids].map(i => devices.find(d => d.id === i)).filter(Boolean);
};

// BFS from internet nodes — tracks whether a firewall was crossed
const buildReachabilityMap = (devices, lines) => {
  const internetNodes = devices.filter(d => d.type === 'internet').map(d => d.id);
  const map = {};
  const queue = internetNodes.map(id => ({ id, fwCrossed: false }));
  while (queue.length) {
    const { id, fwCrossed } = queue.shift();
    if (map[id] !== undefined) continue;
    const dev = devices.find(d => d.id === id);
    const crossed = fwCrossed || dev?.type === 'firewall';
    map[id] = { fwCrossed: crossed };
    lines.forEach(l => {
      const next = l.from === id ? l.to : l.to === id ? l.from : null;
      if (next && map[next] === undefined) queue.push({ id: next, fwCrossed: crossed });
    });
  }
  return map;
};

// True if device is reachable from internet WITHOUT crossing any firewall
const isExposed = (deviceId, devices, lines) => {
  const map = buildReachabilityMap(devices, lines);
  return map[deviceId] !== undefined && !map[deviceId].fwCrossed;
};

// True if device has a direct internet connection
const directlyOnInternet = (deviceId, devices, lines) =>
  lines.some(l => {
    const f = devices.find(d => d.id === l.from);
    const t = devices.find(d => d.id === l.to);
    return (f?.type === 'internet' && t?.id === deviceId)
        || (t?.type === 'internet' && f?.id === deviceId);
  });

const hasPort  = (dev, port) => (dev.openPorts || []).some(p => p.port === port);
const hasPorts = (dev, ports) => ports.some(p => hasPort(dev, p));

// Count how many open ports a device has
const portCount = (dev) => (dev.openPorts || []).length;

// ─────────────────────────────────────────────────────────────────────────────
// SECURITY_RULES — 35 original + 10 new port rules (P01–P10)
// Each: id, description, category, impact (pts), condition(devices,lines)
// ─────────────────────────────────────────────────────────────────────────────
export const SECURITY_RULES = [

  // ══════════════════════════════════════════════════════════════════════════
  // CRITICAL — impact: -7   (any critical violation caps score at 59)
  // ══════════════════════════════════════════════════════════════════════════

  {
    id:'C01', category:'critical', impact:-7,
    description:'No Firewall deployed — network completely unprotected',
    checkLogic:'Count firewall-type devices. If none exist and network has 2+ non-internet devices, rule fires.',
    recommendation:'Add a Firewall device and connect it between the Internet node and your internal network.',
    condition: (d) => {
      // Fires when there's at least 1 non-internet device AND no firewall present.
      // Does not require 2 non-internet devices — even a single exposed device matters.
      const hasAnyDevice = d.filter(x => x.type !== 'internet').length >= 1;
      const hasInternet  = d.some(x => x.type === 'internet');
      return hasAnyDevice && hasInternet && !d.some(x => x.type === 'firewall');
    },
  },
  {
    id:'C02', category:'critical', impact:-7,
    description:'Server directly exposed to Internet',
    checkLogic:"Finds any line where one end is 'internet' and the other is 'server'.",
    recommendation:'Move the Server behind a Firewall. Connect: Internet → Firewall → (Router) → Server.',
    condition: (d, l) => d.filter(x => x.type === 'server')
      .some(s => directlyOnInternet(s.id, d, l)),
  },
  {
    id:'C03', category:'critical', impact:-7,
    description:'Database directly exposed to Internet',
    checkLogic:"Finds any line where one end is 'internet' and the other is 'database'.",
    recommendation:'Move the Database behind a Firewall. Databases must never be directly internet-facing.',
    condition: (d, l) => d.filter(x => x.type === 'database')
      .some(db => directlyOnInternet(db.id, d, l)),
  },
  {
    id:'C04', category:'critical', impact:-7,
    description:'PC directly exposed to Internet',
    checkLogic:"Finds any line where one end is 'internet' and the other is 'pc'.",
    recommendation:'Move the PC behind a Firewall. Connect: Internet → Firewall → Switch → PC.',
    condition: (d, l) => d.filter(x => x.type === 'pc')
      .some(pc => directlyOnInternet(pc.id, d, l)),
  },
  {
    id:'C05', category:'critical', impact:-7,
    description:'Switch directly exposed to Internet — entire LAN segment exposed',
    checkLogic:"Finds any line where one end is 'internet' and the other is 'switch'.",
    recommendation:'Move the Switch behind a Firewall. A switch directly on the Internet exposes your entire LAN.',
    condition: (d, l) => d.filter(x => x.type === 'switch')
      .some(sw => directlyOnInternet(sw.id, d, l)),
  },
  {
    id:'C06', category:'critical', impact:-7,
    description:'Firewall exists but has no Internet connection — provides no perimeter protection',
    checkLogic:'Checks every firewall device. If none have a direct line to an internet node, rule fires.',
    recommendation:'Connect the Firewall directly to the Internet node. It must sit at the network perimeter to be effective.',
    condition: (d, l) => {
      const fws = d.filter(x => x.type === 'firewall');
      if (!fws.length || !d.some(x => x.type === 'internet')) return false;
      return hasRealNetwork(d) && !fws.some(fw => directlyOnInternet(fw.id, d, l));
    },
  },
  {
    id:'C07', category:'critical', impact:-7,
    description:'RDP (port 3389) open on internet-facing device — remote takeover risk',
    checkLogic:'Finds any device with port 3389 open that also has a direct connection to an internet node.',
    recommendation:'Close port 3389 (RDP) on internet-facing devices, or move the device behind a Firewall. Use a VPN for remote access instead.',
    condition: (d, l) => d.some(x => hasPort(x, 3389) && directlyOnInternet(x.id, d, l)),
  },
  {
    id:'C08', category:'critical', impact:-7,
    description:'Telnet (port 23) open — transmits credentials in cleartext',
    checkLogic:'Finds any device anywhere in the topology that has port 23 (Telnet) open.',
    recommendation:'Disable Telnet (port 23) on all devices. Use SSH (port 22) instead — it encrypts credentials in transit.',
    condition: (d) => d.some(x => hasPort(x, 23)),
  },
  {
    id:'C09', category:'critical', impact:-7,
    description:'SMB (port 445) open on internet-facing device — ransomware vector',
    checkLogic:'Finds any device with port 445 open that also has a direct connection to an internet node.',
    recommendation:'Close port 445 (SMB) on internet-facing devices immediately. SMB should only be used inside internal networks.',
    condition: (d, l) => d.some(x => hasPort(x, 445) && directlyOnInternet(x.id, d, l)),
  },
  {
    id:'C10', category:'critical', impact:-7,
    description:'Database port (MySQL/MSSQL/PostgreSQL/MongoDB) internet-facing',
    checkLogic:'Finds any device with a DB port (1433/3306/5432/27017) open that has a direct internet connection.',
    recommendation:'Close database ports (1433/3306/5432/27017) on all internet-facing devices. Databases must sit behind a Firewall.',
    condition: (d, l) => {
      const dbPorts = [1433, 3306, 5432, 27017];
      return d.some(x => hasPorts(x, dbPorts) && directlyOnInternet(x.id, d, l));
    },
  },

  // ══════════════════════════════════════════════════════════════════════════
  // HIGH — impact: -5   (high violations cap score at 79)
  // ══════════════════════════════════════════════════════════════════════════

  {
    id:'H01', category:'high', impact:-5,
    description:'Server reachable from Internet with no Firewall in path',
    checkLogic:'BFS from internet nodes. If any server is reachable without crossing a firewall, rule fires.',
    recommendation:'Place a Firewall in the path between the Internet and the Server. Connect: Internet → Firewall → Router/Switch → Server.',
    condition: (d, l) => {
      if (!d.some(x => x.type === 'firewall')) return false;
      return d.filter(x => x.type === 'server').some(s => isExposed(s.id, d, l));
    },
  },
  {
    id:'H02', category:'high', impact:-5,
    description:'Database reachable from Internet with no Firewall in path',
    checkLogic:'BFS from internet nodes. If any database is reachable without crossing a firewall, rule fires.',
    recommendation:'Place a Firewall in the path between the Internet and the Database. Databases require firewall protection.',
    condition: (d, l) => {
      if (!d.some(x => x.type === 'firewall')) return false;
      return d.filter(x => x.type === 'database').some(db => isExposed(db.id, d, l));
    },
  },
  {
    id:'H03', category:'high', impact:-5,
    description:'Database on same network segment as PCs — workstation subnet isolation violated',
    checkLogic:'For each switch, if it has both a database and a pc as neighbours, rule fires.',
    recommendation:'Separate the Database onto its own dedicated Switch segment, away from PC workstations.',
    condition: (d, l) => d.filter(x => x.type === 'switch').some(sw => {
      const peers = neighbours(sw.id, d, l);
      return peers.some(x => x.type === 'database') && peers.some(x => x.type === 'pc');
    }),
  },
  {
    id:'H04', category:'high', impact:-5,
    description:'No switch segmentation — multiple devices connected directly to Router',
    checkLogic:'Collect all non-switch/non-firewall devices directly connected to a router. If count > 2, rule fires.',
    recommendation:'Add a Switch between the Router and your end devices. Each device group should connect via a Switch, not directly to a Router.',
    condition: (d, l) => {
      const direct = l.reduce((acc, ln) => {
        const f = d.find(x => x.id === ln.from), t = d.find(x => x.id === ln.to);
        if (f?.type === 'router' && !['switch','firewall'].includes(t?.type)) acc.add(t?.id);
        if (t?.type === 'router' && !['switch','firewall'].includes(f?.type)) acc.add(f?.id);
        return acc;
      }, new Set());
      return direct.size > 2;
    },
  },
  {
    id:'H05', category:'high', impact:-5,
    description:'SSH (port 22) open on internet-facing non-firewall device — brute-force exposure',
    checkLogic:'Finds any NON-FIREWALL device with port 22 open that has a direct internet connection. Firewalls are excluded: SSH is the standard, required protocol for remote administration of perimeter security devices (CIS Control 4.1). Penalising it on a firewall would be incorrect — it is servers, PCs, routers, switches, and databases that must never be directly SSH-reachable from the internet.',
    recommendation:'Close port 22 (SSH) on internet-facing non-firewall devices. Use a jump server or VPN for remote management.',
    condition: (d, l) => d.some(x =>
      x.type !== 'firewall' &&
      hasPort(x, 22) &&
      directlyOnInternet(x.id, d, l)
    ),
  },
  {
    id:'H06', category:'high', impact:-5,
    description:'Servers and PCs on same Switch — no micro-segmentation',
    checkLogic:'For each switch, if it has both a server and a pc as neighbours, rule fires.',
    recommendation:'Place Servers and PCs on separate Switch segments. Use VLANs or a dedicated switch per device group.',
    condition: (d, l) => d.filter(x => x.type === 'switch').some(sw => {
      const peers = neighbours(sw.id, d, l);
      return peers.some(x => x.type === 'server') && peers.some(x => x.type === 'pc');
    }),
  },
  {
    id:'H07', category:'high', impact:-5,
    description:'Firewall placed AFTER Router — firewall should be the first device after Internet',
    checkLogic:'Checks if internet connects directly to a router AND no firewall has an internet connection.',
    recommendation:'Reconnect so the Firewall is the first device after the Internet node: Internet → Firewall → Router → internal network.',
    condition: (d, l) => {
      const hasFirewall = d.some(x => x.type === 'firewall');
      if (!hasFirewall) return false;
      const internetToRouter = l.some(ln => {
        const f = d.find(x => x.id === ln.from), t = d.find(x => x.id === ln.to);
        return (f?.type === 'internet' && t?.type === 'router')
            || (f?.type === 'router'   && t?.type === 'internet');
      });
      const firewallOnInternet = d.filter(x => x.type === 'firewall')
        .some(fw => directlyOnInternet(fw.id, d, l));
      return internetToRouter && !firewallOnInternet;
    },
  },
  {
    id:'H08', category:'high', impact:-5,
    description:'Single internet uplink — no WAN redundancy',
    checkLogic:'Counts internet nodes. If exactly 1 internet node and fewer than 2 firewalls exist, rule fires.',
    recommendation:'Add a second Internet node and Firewall for WAN redundancy. This is optional for small networks but recommended for production.',
    condition: (d) =>
      hasRealNetwork(d) &&
      d.filter(x => x.type === 'internet').length === 1 &&
      d.filter(x => x.type === 'firewall').length < 2,
  },

  // ══════════════════════════════════════════════════════════════════════════
  // MEDIUM — impact: -3
  // ══════════════════════════════════════════════════════════════════════════

  {
    id:'M01', category:'medium', impact:-3,
    description:'No Switch deployed — multiple end-devices without port-level isolation',
    checkLogic:'Counts pc + server + database devices. If more than 1 and no switch exists, rule fires.',
    recommendation:'Add a Switch and connect your end-devices through it. This provides port-level isolation and better traffic management.',
    condition: (d) =>
      d.filter(x => ['pc','server','database'].includes(x.type)).length > 1 &&
      !d.some(x => x.type === 'switch'),
  },
  {
    id:'M02', category:'medium', impact:-3,
    description:'Flat network — no Router for layer-3 segmentation',
    checkLogic:'Counts switch + pc + server + database devices. If more than 3 and no router exists, rule fires.',
    recommendation:'Add a Router to segment your network at Layer 3. This enables subnet separation between device groups.',
    condition: (d) =>
      d.filter(x => ['switch','pc','server','database'].includes(x.type)).length > 3 &&
      !d.some(x => x.type === 'router'),
  },
  {
    id:'M03', category:'medium', impact:-3,
    description:'HTTP (port 80) open on Server — unencrypted; should use HTTPS',
    checkLogic:'Finds any server-type device with port 80 open.',
    recommendation:'Disable port 80 (HTTP) on the Server and use port 443 (HTTPS) instead. HTTP transmits data without encryption.',
    condition: (d) => d.filter(x => x.type === 'server').some(s => hasPort(s, 80)),
  },
  {
    id:'M04', category:'medium', impact:-3,
    description:'Database port open on non-database device — unnecessary exposure',
    checkLogic:'Finds any non-server non-database device that has a database port open.',
    recommendation:'Close database ports (1433/3306/5432/27017) on non-database devices. These ports should only be open on dedicated database servers.',
    condition: (d) => {
      const dbPorts = [1433, 3306, 5432, 27017];
      return d.filter(x => !['server','database'].includes(x.type))
        .some(x => hasPorts(x, dbPorts));
    },
  },
  {
    id:'M05', category:'medium', impact:-3,
    description:'Single Firewall — no redundancy at the perimeter',
    checkLogic:'Counts firewalls. If exactly 1 firewall exists in a real network, rule fires.',
    recommendation:'Add a second Firewall for perimeter redundancy. A single firewall is a single point of failure.',
    condition: (d) =>
      hasRealNetwork(d) &&
      d.some(x => x.type === 'firewall') &&
      d.filter(x => x.type === 'firewall').length === 1,
  },
  {
    id:'M06', category:'medium', impact:-3,
    description:'PC directly connected to Server — no access control layer',
    checkLogic:'Finds any line connecting a pc directly to a server.',
    recommendation:'Remove the direct PC-to-Server connection. Route traffic through a Switch to enforce proper access control.',
    condition: (d, l) => l.some(ln => {
      const f = d.find(x => x.id === ln.from), t = d.find(x => x.id === ln.to);
      return (f?.type === 'pc' && t?.type === 'server')
          || (f?.type === 'server' && t?.type === 'pc');
    }),
  },
  {
    id:'M07', category:'medium', impact:-3,
    description:'Oversized broadcast domain — more than 5 PCs on a single Switch',
    checkLogic:'For each switch, count connected pc devices. If any switch has more than 5, rule fires.',
    recommendation:'Remove the direct PC-to-Database connection. Databases should only be accessible via an application server.',
    condition: (d, l) =>
      d.filter(x => x.type === 'switch').some(sw =>
        neighbours(sw.id, d, l).filter(x => x.type === 'pc').length > 5
      ),
  },
  {
    id:'M08', category:'medium', impact:-3,
    description:'Isolated device on canvas — not connected to anything',
    checkLogic:'Builds set of all device IDs that appear in at least one line. Any device not in that set triggers rule.',
    recommendation:'Assign an IP address to every device on the canvas using the device configuration popup.',
    condition: (d, l) => {
      if (!hasRealNetwork(d)) return false;
      const connected = new Set(l.flatMap(ln => [ln.from, ln.to]));
      return d.some(x => !connected.has(x.id));
    },
  },

  // ══════════════════════════════════════════════════════════════════════════
  // LOW — impact: -2
  // ══════════════════════════════════════════════════════════════════════════

  {
    id:'L01', category:'low', impact:-2,
    description:'IP address conflict detected — two devices share the same IP',
    checkLogic:'Builds a map of IP → [device ids]. Any IP that appears more than once triggers rule.',
    recommendation:'Check for duplicate IP addresses and assign unique IPs to each device.',
    condition: (d) => {
      const seen = {}, dupes = new Set();
      d.forEach(x => { if(x.ip){ if(seen[x.ip]) dupes.add(x.ip); else seen[x.ip]=true; }});
      return dupes.size > 0;
    },
  },
  {
    id:'L02', category:'low', impact:-2,
    description:'Device missing IP address assignment',
    checkLogic:'Checks all firewall/router/switch/server/database/pc devices. Any missing an IP triggers rule.',
    recommendation:'Close unnecessary ports on the Firewall device to reduce its attack surface.',
    condition: (d) => {
      const eligible = ['firewall','router','switch','server','database','pc'];
      return d.filter(x => eligible.includes(x.type)).some(x => !x.ip);
    },
  },
  {
    id:'L03', category:'low', impact:-2,
    description:'HTTP-Alt (port 8080) open — non-standard port may bypass perimeter filters',
    checkLogic:'Finds any device with port 8080 open.',
    recommendation:'Close port 21 (FTP) and use SFTP (port 22) or FTPS instead. FTP transmits credentials in plaintext.',
    condition: (d) => d.some(x => hasPort(x, 8080)),
  },
  {
    id:'L04', category:'low', impact:-2,
    description:'Internet connected directly to Router — Firewall should be between them',
    checkLogic:'Checks if any line connects internet to router directly, when a firewall does exist.',
    recommendation:'Add a Server to your topology. Most real networks require at least one server for services.',
    condition: (d, l) => {
      if (!d.some(x => x.type === 'firewall')) return false;
      return l.some(ln => {
        const f = d.find(x => x.id === ln.from), t = d.find(x => x.id === ln.to);
        return (f?.type === 'internet' && t?.type === 'router')
            || (f?.type === 'router'   && t?.type === 'internet');
      });
    },
  },
  {
    id:'L05', category:'low', impact:-2,
    description:'No Router deployed — no layer-3 ACLs or traffic management possible',
    checkLogic:'If no router exists but switches are present in a real network, rule fires.',
    recommendation:'Close port 8080/8443 on internet-facing devices. Development ports should not be exposed to the internet.',
    condition: (d) =>
      hasRealNetwork(d) &&
      !d.some(x => x.type === 'router') &&
      d.some(x => x.type === 'switch'),
  },

  // ══════════════════════════════════════════════════════════════════════════
  // BONUS — impact: +3 to +6
  // ══════════════════════════════════════════════════════════════════════════

  {
    id:'B01', category:'bonus', impact:5,
    description:'Firewall correctly placed at perimeter (Internet ↔ Internal network)',
    checkLogic:'Blocks if any pc/server/database/switch is directly on internet. Checks firewall has internet + non-internet neighbours.',
    recommendation:'Firewall is correctly placed — no action needed.',
    condition: (d, l) => {
      const anyExposed = l.some(ln => {
        const f = d.find(x => x.id === ln.from), t = d.find(x => x.id === ln.to);
        return (f?.type === 'internet' && ['pc','server','database','switch'].includes(t?.type))
            || (t?.type === 'internet' && ['pc','server','database','switch'].includes(f?.type));
      });
      if (anyExposed) return false;
      const fw = d.find(x => x.type === 'firewall');
      if (!fw) return false;
      const peers = neighbours(fw.id, d, l);
      return peers.some(x => x.type === 'internet') && peers.some(x => x.type !== 'internet');
    },
  },
  {
    id:'B02', category:'bonus', impact:5,
    description:'Redundant Firewalls — eliminates single point of failure at perimeter',
    checkLogic:'Requires 2+ firewalls. Blocks if any pc/server/database/switch is directly on internet.',
    recommendation:'Defence-in-depth layers confirmed — no action needed.',
    condition: (d, l) => {
      if (d.filter(x => x.type === 'firewall').length < 2) return false;
      const anyExposed = l.some(ln => {
        const f = d.find(x => x.id === ln.from), t = d.find(x => x.id === ln.to);
        return (f?.type === 'internet' && ['pc','server','database','switch'].includes(t?.type))
            || (t?.type === 'internet' && ['pc','server','database','switch'].includes(f?.type));
      });
      return !anyExposed;
    },
  },
  {
    id:'B03', category:'bonus', impact:6,
    description:'Full defence-in-depth: Internet → Firewall → Router → Switch → Devices',
    checkLogic:'Requires all four types. Checks internet↔firewall, firewall↔router, and router↔switch links all exist.',
    recommendation:'Full layered architecture confirmed — no action needed.',
    condition: (d, l) => {
      if (!['internet','firewall','router','switch'].every(t => d.some(x => x.type === t))) return false;
      const has = (a, b) => l.some(ln => {
        const f = d.find(x => x.id === ln.from), t = d.find(x => x.id === ln.to);
        return (f?.type === a && t?.type === b) || (f?.type === b && t?.type === a);
      });
      return has('internet','firewall') && has('firewall','router') && has('router','switch');
    },
  },
  {
    id:'B04', category:'bonus', impact:4,
    description:'Database isolated in dedicated segment — separate from servers and PCs',
    checkLogic:'For each database, finds its connected switch. If that switch has no pc or server neighbours, isolation is correct.',
    recommendation:'Redundant firewalls confirmed — no action needed.',
    condition: (d, l) => {
      const dbs = d.filter(x => x.type === 'database');
      if (!dbs.length) return false;
      return dbs.every(db => {
        const peers = neighbours(db.id, d, l);
        const sw = peers.find(x => x.type === 'switch');
        if (!sw) return false;
        const swPeers = neighbours(sw.id, d, l);
        return !swPeers.some(x => x.type === 'pc') && !swPeers.some(x => x.type === 'server');
      });
    },
  },

  // ══════════════════════════════════════════════════════════════════════════
  // PORT SECURITY RULES (NEW) — P01–P10
  // Focused on insecure port configurations across device types.
  // Severity reflects the real-world exploitability of each configuration.
  // ══════════════════════════════════════════════════════════════════════════

  {
    // CRITICAL: FTP sends credentials in plaintext. On any internet-facing device
    // it exposes login details to passive sniffing. Use SFTP (port 22) instead.
    id:'P01', category:'critical', impact:-7,
    description:'FTP (port 21) open on internet-facing device — credentials transmitted in cleartext',
    checkLogic:'Finds any device with port 21 open that also has a direct internet connection.',
    recommendation:'Close port 5900 (VNC) on internet-facing devices. Use a VPN or SSH tunnel for remote desktop access instead.',
    condition: (d, l) => d.some(x => hasPort(x, 21) && directlyOnInternet(x.id, d, l)),
  },
  {
    // CRITICAL: VNC sends screen data and often credentials in cleartext.
    // Exposed to the internet it is trivially exploited.
    id:'P02', category:'critical', impact:-7,
    description:'VNC (port 5900) open on internet-facing device — unencrypted remote desktop exposure',
    checkLogic:'Finds any device with port 5900 open that has a direct internet connection.',
    recommendation:'Close port 161 (SNMP) on internet-facing devices. SNMP exposes device configuration and should be internal-only.',
    condition: (d, l) => d.some(x => hasPort(x, 5900) && directlyOnInternet(x.id, d, l)),
  },
  {
    // HIGH: SNMP v1/v2c uses community strings (effectively cleartext passwords).
    // Exposing SNMP to the internet leaks network topology and allows device takeover.
    id:'P03', category:'high', impact:-5,
    description:'SNMP (port 161) open on internet-facing device — network topology and config leaked',
    checkLogic:'Finds any device with port 161 open that has a direct internet connection.',
    recommendation:'Close port 8080 or 8443 on internet-facing devices. Development/staging ports must not be publicly accessible.',
    condition: (d, l) => d.some(x => hasPort(x, 161) && directlyOnInternet(x.id, d, l)),
  },
  {
    // HIGH: Development ports (8080, 8443, 3000, 4000, 5000) on internet-facing
    // devices indicate non-production services exposed publicly — common in
    // accidental deployments. 8080 already has L03 at low severity; this escalates
    // to HIGH specifically when the device is internet-facing.
    id:'P04', category:'high', impact:-5,
    description:'Development/staging port (3000, 4000, 5000, 8443) exposed to Internet — unvetted service publicly reachable',
    checkLogic:'Finds any device with a common dev port open that has a direct internet connection.',
    recommendation:'Close port 3306 (MySQL) on internet-facing devices. Database ports must never be publicly reachable.',
    condition: (d, l) => {
      const devPorts = [3000, 4000, 5000, 8443];
      return d.some(x => hasPorts(x, devPorts) && directlyOnInternet(x.id, d, l));
    },
  },
  {
    // HIGH: LDAP (389) is unencrypted directory protocol. Opening it on a PC
    // makes no operational sense and represents misconfiguration or malware.
    id:'P05', category:'high', impact:-5,
    description:'LDAP (port 389) open on PC — directory services should never run on workstations',
    checkLogic:'Finds any pc-type device with port 389 open.',
    recommendation:'Close port 27017 (MongoDB) on internet-facing devices. Database ports must never be publicly reachable.',
    condition: (d) => d.filter(x => x.type === 'pc').some(x => hasPort(x, 389)),
  },
  {
    // MEDIUM: FTP on any device (not just internet-facing) is insecure because
    // it sends credentials in cleartext across the local network too. Use SFTP.
    id:'P06', category:'medium', impact:-3,
    description:'FTP (port 21) open — cleartext file transfer in use anywhere on network',
    checkLogic:'Finds any device with port 21 open, regardless of internet exposure.',
    recommendation:'Close port 5432 (PostgreSQL) on internet-facing devices. Database ports must never be publicly reachable.',
    condition: (d) => d.some(x => hasPort(x, 21)),
  },
  {
    // MEDIUM: VNC (5900) on any non-internet-facing device is still a risk —
    // if a workstation is compromised, VNC enables easy lateral movement.
    id:'P07', category:'medium', impact:-3,
    description:'VNC (port 5900) open on internal device — lateral movement vector if workstation is compromised',
    checkLogic:'Finds any device with port 5900 open that is NOT directly on internet (internet-facing case is P02/critical).',
    recommendation:'Close port 1433 (MSSQL) on internet-facing devices. Database ports must never be publicly reachable.',
    condition: (d, l) =>
      d.some(x => hasPort(x, 5900) && !directlyOnInternet(x.id, d, l)),
  },
  {
    // MEDIUM: SMTP on PCs is a clear indicator of misconfiguration or a spam
    // relay. Mail submission should only run on dedicated mail servers.
    id:'P08', category:'medium', impact:-3,
    description:'SMTP (port 25) open on PC — workstations should not run mail services',
    checkLogic:'Finds any pc-type device with port 25 open.',
    recommendation:'Close port 179 (BGP) unless this device is a dedicated border router. BGP misconfiguration can redirect internet traffic.',
    condition: (d) => d.filter(x => x.type === 'pc').some(x => hasPort(x, 25)),
  },
  {
    // LOW: A device with 6 or more open ports presents a very large attack
    // surface — principle of least privilege requires minimising open services.
    id:'P09', category:'low', impact:-2,
    description:'Device running 6+ open ports — attack surface violates least-privilege principle',
    checkLogic:'Finds any non-internet device that has 6 or more open ports configured.',
    recommendation:'Reduce open ports on this device. Devices with 5 or more open ports have an unnecessarily large attack surface.',
    condition: (d) =>
      d.filter(x => x.type !== 'internet').some(x => portCount(x) >= 6),
  },
  {
    // LOW: SNMP on any device without being explicitly a switch/router/server
    // (legitimate management targets) indicates unnecessary protocol exposure.
    id:'P10', category:'low', impact:-2,
    description:'SNMP (port 161) open on PC or Database — management protocol on wrong device type',
    checkLogic:'Finds any pc or database device with port 161 open.',
    recommendation:'Close unencrypted management ports (Telnet/HTTP) and replace with encrypted alternatives (SSH/HTTPS).',
    condition: (d) =>
      d.filter(x => ['pc','database'].includes(x.type)).some(x => hasPort(x, 161)),
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// SCORING ENGINE
// ─────────────────────────────────────────────────────────────────────────────
export const computeScore = (devices, lines) => {
  // Require at least 1 internet node and 1 other device to score.
  // Previously required 2 non-internet devices, which meant Internet+PC
  // wouldn't trigger any rules. Now single-device networks score correctly.
  const hasInternet = devices.some(x => x.type === 'internet');
  if (!devices.length || (!hasInternet && !hasRealNetwork(devices))) {
    return {
      score:0, grade:'none',
      failedRules:[], passedRules:[],
      summary:{ critical:0, high:0, medium:0, low:0, bonuses:0 },
    };
  }

  const failedRules = [], passedRules = [];
  SECURITY_RULES.forEach(r => {
    if (r.condition(devices, lines))
      (r.impact < 0 ? failedRules : passedRules).push(r);
  });

  const critCount = failedRules.filter(r => r.category === 'critical').length;
  const highCount = failedRules.filter(r => r.category === 'high').length;
  const penaltyTotal = failedRules.reduce((s, r) => s + r.impact, 0);
  const bonusTotal   = passedRules.reduce((s, r) => s + r.impact, 0);
  const base = Math.max(0, 100 + penaltyTotal);

  let score;
  if (critCount > 0)      score = Math.min(base + bonusTotal, 59);
  else if (highCount > 0) score = Math.min(base + bonusTotal, 79);
  else                    score = base + bonusTotal;
  score = Math.max(0, Math.min(100, Math.round(score)));

  const grade = critCount > 0             ? 'high-risk'
              : score < 60 || highCount >= 3 ? 'moderate'
              : score >= 75                  ? 'secure'
              : 'moderate';

  return {
    score, grade, failedRules, passedRules,
    summary:{
      critical: critCount, high: highCount,
      medium:   failedRules.filter(r => r.category === 'medium').length,
      low:      failedRules.filter(r => r.category === 'low').length,
      bonuses:  passedRules.length,
    },
  };
};

export const GRADE_DISPLAY = {
  'secure':    { color:'#10b981', label:'✅ Secure',        desc:'Strong security practices followed.' },
  'moderate':  { color:'#f59e0b', label:'⚠️ Moderate Risk', desc:'Some vulnerabilities detected.'      },
  'high-risk': { color:'#ef4444', label:'🔴 High Risk',     desc:'Critical gaps — redesign needed.'    },
  'none':      { color:'#64748b', label:'— Not scored',     desc:'Add devices to calculate a score.'   },
};

// ─── Report generator ─────────────────────────────────────────────────────────
const resolveUserName = (user) => {
  const p = user?.fullName || user?.name || '';
  if (p.trim()) return p.trim();
  try { const s = JSON.parse(localStorage.getItem('user')||'{}'); return s.fullName||s.name||'Unknown'; }
  catch { return 'Unknown'; }
};

const DEVICE_BG = {
  internet:'#1e3a5f', firewall:'#3b1a5f', router:'#1a3a5f',
  switch:'#1a4a5f',   server:'#1a3a4f',   database:'#3b1560', pc:'#2a2a5f',
};

const buildDiagramSVG = (devices, lines) => {
  if (!devices.length) return '<text x="200" y="80" fill="#64748b" text-anchor="middle">No devices</text>';
  const PAD=60, R=34, F=12;
  const xs=devices.map(d=>d.x+40), ys=devices.map(d=>d.y+40);
  const minX=Math.min(...xs)-PAD, maxX=Math.max(...xs)+PAD;
  const minY=Math.min(...ys)-PAD, maxY=Math.max(...ys)+PAD;
  const W=Math.max(maxX-minX,400), H=Math.max(maxY-minY,180);
  const tx=x=>x-minX, ty=y=>y-minY;

  const linesSVG = lines.map(ln => {
    const f=devices.find(d=>d.id===ln.from), t=devices.find(d=>d.id===ln.to);
    if(!f||!t) return '';
    const col = CONN_COLOR[getConnectionSecurity(f.type,t.type)];
    return `<line x1="${tx(f.x+40)}" y1="${ty(f.y+40)}" x2="${tx(t.x+40)}" y2="${ty(t.y+40)}"
      stroke="${col}" stroke-width="2.5" stroke-dasharray="7 4" opacity="0.85"/>`;
  }).join('');

  const nodesSVG = devices.map(d => {
    const cx=tx(d.x+40), cy=ty(d.y+40);
    const lbl = d.name.length>10 ? d.name.slice(0,9)+'…' : d.name;
    const pc  = (d.openPorts||[]).length;
    return `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${DEVICE_BG[d.type]||'#1e3a5f'}"
      stroke="${d.ipConflict?'#ef4444':'#4d8cff'}" stroke-width="${d.ipConflict?2.5:1.5}"/>
    <text x="${cx}" y="${cy+1}" text-anchor="middle" dominant-baseline="middle" font-size="20">${d.icon}</text>
    <text x="${cx}" y="${cy+R+F+2}" text-anchor="middle" font-size="${F}" font-family="sans-serif" fill="#e6f0ff" font-weight="600">${lbl}</text>
    ${d.ip?`<text x="${cx}" y="${cy+R+F+14}" text-anchor="middle" font-size="10" font-family="monospace" fill="${d.ipConflict?'#ef4444':'#64748b'}">${d.ip}</text>`:''}
    ${pc>0?`<circle cx="${cx+R-2}" cy="${cy-R+2}" r="8" fill="#f59e0b"/><text x="${cx+R-2}" y="${cy-R+6}" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">${pc}</text>`:''}`;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H+32}" viewBox="0 0 ${W} ${H+32}"
    style="background:#051220;border-radius:12px;display:block;max-width:100%">${linesSVG}${nodesSVG}</svg>`;
};

export const generatePDFReport = (user, devices, lines, securityResult, segments=[]) => {
  if (!devices.length) { alert('Add at least one device first.'); return; }
  const name      = resolveUserName(user);
  const result    = securityResult || computeScore(devices, lines);
  const gradeInfo = GRADE_DISPLAY[result.grade] || GRADE_DISPLAY['none'];
  const now       = new Date().toLocaleString();

  const catColor = { critical:'#b91c1c',high:'#9a3412',medium:'#854d0e',low:'#475569',bonus:'#065f46' };
  const catBg    = { critical:'#fee2e2',high:'#ffedd5',medium:'#fef9c3',low:'#f1f5f9', bonus:'#d1fae5' };

  const devRows = devices.map((d,i)=>`<tr>
    <td>${i+1}</td><td>${d.icon} <strong>${d.name}</strong></td>
    <td style="text-transform:capitalize">${d.type}</td>
    <td style="font-family:monospace;color:${d.ipConflict?'#ef4444':'#64748b'}">${d.ip||'—'}${d.ipConflict?' ⚠️':''}</td>
    <td style="font-size:11px;color:#64748b">${(d.openPorts||[]).map(p=>`${p.port}/${p.service}`).join(', ')||'—'}</td>
  </tr>`).join('');

  const connRows = lines.map((l,i)=>{
    const f=devices.find(d=>d.id===l.from), t=devices.find(d=>d.id===l.to);
    if(!f||!t) return '';
    const r=getConnectionSecurity(f.type,t.type), col=CONN_COLOR[r];
    return `<tr><td>${i+1}</td><td>${f.icon} ${f.name}</td></td><td>${t.icon} ${t.name}</td></td>
      <td><span style="color:${col};font-weight:700">${CONN_LABEL[r]}</span></td></tr>`;
  }).join('');

  const issueRows = (result.failedRules||[]).map(r=>`<tr>
    <td><span style="background:${catBg[r.category]};color:${catColor[r.category]};padding:2px 9px;border-radius:20px;font-size:11px;font-weight:700">${r.category}</span></td>
    <td>${r.description}</td><tr><td style="color:#ef4444;font-weight:700">${r.impact}</td>
    <td style="font-size:10px;color:#94a3b8;font-family:monospace">${r.id}</td>
  </tr>`).join('');

  const bonusRows = (result.passedRules||[]).map(r=>`<tr>
    <td style="color:#059669">✓ ${r.description}</td>
    <td style="color:#059669;font-weight:700">+${r.impact}</td>
  </tr>`).join('');

  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
  <title>NetSecure Report — ${name}</title>
  <style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:'Segoe UI',sans-serif;background:#f8fafc;color:#1e293b}
  .banner{background:linear-gradient(135deg,#0b1120,#1e3a5f);padding:40px 52px;color:#fff;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:20px}
  .banner h1{font-size:24px;font-weight:700;margin-bottom:4px}.banner p{font-size:13px;color:#94a3b8}
  .body{padding:28px 52px 48px;max-width:980px;margin:0 auto}
  .stats{display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin-bottom:20px}
  .stat{border-radius:10px;padding:12px;text-align:center}.stat .v{font-size:22px;font-weight:800}.stat .l{font-size:10px;opacity:.75;margin-top:2px}
  .s-c{background:#fee2e2;color:#b91c1c}.s-h{background:#ffedd5;color:#9a3412}.s-m{background:#fef9c3;color:#854d0e}.s-l{background:#f1f5f9;color:#475569}.s-x{background:#d1fae5;color:#065f46}
  .card{background:#fff;border-radius:12px;padding:20px 26px;border:1px solid #e2e8f0;box-shadow:0 2px 8px rgba(0,0,0,.04);margin-bottom:16px}
  .ct{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#475569;margin-bottom:10px}
  table{width:100%;border-collapse:collapse;font-size:13px}
  th{background:#f1f5f9;padding:9px 12px;text-align:left;font-size:11px;text-transform:uppercase;color:#475569;font-weight:700}
  td{padding:9px 12px;border-bottom:1px solid #f1f5f9}tr:last-child td{border-bottom:none}
  footer{text-align:center;padding:18px;font-size:11px;color:#94a3b8;border-top:1px solid #e2e8f0;line-height:1.8}</style>
  </head><body>
  <div class="banner">
    <div><h1>🛡️ NetSecure Security Report</h1><p>For: <strong style="color:#b8d4ff">${name}</strong> &nbsp;·&nbsp; ${now}</p></div>
    <div style="text-align:center">
      <div style="font-size:38px;font-weight:800;color:${gradeInfo.color}">${result.score}<span style="font-size:14px;color:#94a3b8">/100</span></div>
      <div style="font-size:13px;font-weight:700;color:${gradeInfo.color}">${gradeInfo.label}</div>
    </div>
  </div>
  <div class="body">
    <div class="stats">
      <div class="stat s-c"><div class="v">${result.summary.critical}</div><div class="l">Critical</div></div>
      <div class="stat s-h"><div class="v">${result.summary.high||0}</div><div class="l">High</div></div>
      <div class="stat s-m"><div class="v">${result.summary.medium||0}</div><div class="l">Medium</div></div>
      <div class="stat s-l"><div class="v">${result.summary.low||0}</div><div class="l">Low</div></div>
      <div class="stat s-x"><div class="v">${result.summary.bonuses}</div><div class="l">Bonuses</div></div>
    </div>
    <div class="card"><div class="ct">🗺️ Topology Diagram</div>${buildDiagramSVG(devices,lines)}
      <p style="margin-top:10px;font-size:12px;color:#94a3b8">${devices.length} devices · ${lines.length} connections · ${segments.length} segments</p></div>
    <div class="card"><div class="ct">🖥️ Device Inventory</div>
      <table><thead><tr><th>#</th><th>Device</th><th>Type</th><th>IP</th><th>Open Ports</th></tr></thead>
      <tbody>${devRows}</tbody></table></div>
    <div class="card"><div class="ct">🔗 Connections</div>
      <table><thead><tr><th>#</th><th>From</th><th>To</th><th>Security</th></tr></thead>
      <tbody>${connRows||'<tr><td colspan="4" style="color:#94a3b8;font-style:italic">No connections</td></tr>'}</tbody></table></div>
    ${result.failedRules?.length?`<div class="card"><div class="ct">⚠️ Issues (${result.failedRules.length})</div>
      <table><thead><tr><th>Severity</th><th>Description</th><th>Impact</th><th>Rule</th></tr></thead>
      <tbody>${issueRows}</tbody></table></div>`:''}
    ${result.passedRules?.length?`<div class="card"><div class="ct">✅ Strengths (${result.passedRules.length})</div>
      <table><thead><tr><th>Description</th><th>Bonus</th></tr></thead>
      <tbody>${bonusRows}</tbody></table></div>`:''}
    ${segments.length?`<div class="card"><div class="ct">📦 Segments</div>
      <table><thead><tr><th>#</th><th>Name</th><th>Description</th></tr></thead><tbody>
      ${segments.map((s,i)=>`<tr><td>${i+1}</td><td><span style="color:${s.color||'#4d8cff'};font-weight:700">■</span> ${s.title}</td><td style="color:#64748b">${s.description||'—'}</td></tr>`).join('')}
      </tbody></table></div>`:''}
  </div>
  <footer>⚠️ NetSecure provides educational guidance only.<br>Consult a qualified security professional for formal assessments.<br>Generated by NetSecure · ${now}</footer>
  </body></html>`;

  const blob = new Blob([html], { type:'text/html;charset=utf-8' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href=url; a.download=`NetSecure_Report_${name.replace(/\s+/g,'_')}_${Date.now()}.html`;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(()=>URL.revokeObjectURL(url), 5000);
};