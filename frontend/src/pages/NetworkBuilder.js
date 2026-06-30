// src/pages/NetworkBuilder.js
// UPDATED — Branch Office + HQ template layout redrawn to match screenshot:
//   Branch side: ISP top-left, FW below-left, Router mid, Switch below-router,
//                PC1 and PC2 hanging off the switch at bottom-left.
//   HQ side:     ISP top-right, FW below-ISP, Router mid-right,
//                Srv Switch + File/Auth Server upper-right,
//                DB Switch + Main/Backup DB lower-right.
//   VPN line:    Branch ISP → HQ ISP across the top (matches the yellow dashed line).

import React, { useState } from 'react';
import '../styles/NetworkBuilder.css';

// ─── Security colour helpers ──────────────────────────────────────────────────
const CONNECTION_SECURITY = {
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
const getSec   = (a, b) => CONNECTION_SECURITY[`${a}-${b}`] || 'warning';
const CONN_COL = { good:'#10b981', warning:'#f59e0b', danger:'#ef4444' };

// ─── 7 topology templates ─────────────────────────────────────────────────────
const TEMPLATES = [

  // ── 1. Basic Secure Office ────────────────────────────────────────────────
  {
    id: 'basic-office',
    name: 'Basic Secure Office',
    icon: '🏢',
    badge: 'Beginner',
    badgeColor: '#10b981',
    shortDesc: 'A clean, minimal layout for a small office. Single firewall, single router, one switch. The correct starting point for any secure network.',
    concepts: [
      { icon:'🛡️', title:'Perimeter Firewall',  color:'#ef4444', body:'The firewall sits directly between the Internet and your internal network. Every packet entering your LAN is inspected — no direct internet-to-router exposure.' },
      { icon:'🛰️', title:'Dedicated Router',    color:'#3b82f6', body:'The router handles internal routing behind the firewall. Isolating routing from the perimeter reduces the attack surface and keeps routing tables private.' },
      { icon:'🔀', title:'Switch Segmentation', color:'#f59e0b', body:'All PCs and the server connect through a switch, not directly to the router. This enables port-level access control and isolates broadcast domains.' },
      { icon:'🖥️', title:'Protected Server',    color:'#10b981', body:'The server sits behind the switch — unreachable directly from the internet. Firewall and router provide two layers of protection before any server traffic.' },
    ],
    devices: [
      { type:'internet', name:'Internet', icon:'🌐', color:'internet', x:40,  y:220 },
      { type:'firewall', name:'Firewall', icon:'🛡️', color:'firewall', x:190, y:220 },
      { type:'router',   name:'Router',   icon:'🛰️', color:'router',   x:340, y:220 },
      { type:'switch',   name:'Switch',   icon:'🔀', color:'switch',   x:490, y:220 },
      { type:'server',   name:'Server',   icon:'🖥️', color:'server',   x:640, y:110 },
      { type:'pc',       name:'PC',       icon:'💻', color:'pc',       x:640, y:230 },
      { type:'pc',       name:'PC 2',     icon:'💻', color:'pc',       x:640, y:350 },
    ],
    conns: [[0,1],[1,2],[2,3],[3,4],[3,5],[3,6]],
  },

  // ── 2. Dual Firewall + Dual Router HA ─────────────────────────────────────
  {
    id: 'dual-firewall-ha',
    name: 'Dual Firewall + Dual Router — High Availability',
    icon: '🛡️',
    badge: 'High Availability',
    badgeColor: '#3b82f6',
    shortDesc: 'Active-active dual firewalls AND dual routers eliminate every perimeter SPOF. Both firewalls cross-connect to both routers — any single device failure is transparent to users.',
    concepts: [
      { icon:'🔁', title:'Active-Active Redundancy',    color:'#3b82f6', body:'Both firewalls and both routers process traffic simultaneously. Any single device failure is absorbed — no session drops, no downtime at the perimeter or routing layer.' },
      { icon:'🛡️', title:'Cross-Connected Perimeter',  color:'#ef4444', body:'Each firewall connects to both routers (cross-connect). A router failure does not isolate any firewall; a firewall failure does not isolate any router. True HA mesh.' },
      { icon:'🔀', title:'Micro-Segmentation',          color:'#f59e0b', body:'Servers and PCs sit on separate dedicated switches. A compromised workstation cannot pivot to the server network — the switches enforce tier isolation.' },
      { icon:'📊', title:'Zero Single Points of Failure',color:'#10b981', body:'Internet → 2 Firewalls (cross) → 2 Routers (cross) → Server Switch + PC Switch. Every tier is redundant. This is an enterprise HA perimeter design.' },
    ],
    devices: [
      { type:'internet', name:'Internet',   icon:'🌐', color:'internet', x:30,  y:240 },
      { type:'firewall', name:'Firewall 1', icon:'🛡️', color:'firewall', x:170, y:130 },
      { type:'firewall', name:'Firewall 2', icon:'🛡️', color:'firewall', x:170, y:350 },
      { type:'router',   name:'Router 1',   icon:'🛰️', color:'router',   x:340, y:130 },
      { type:'router',   name:'Router 2',   icon:'🛰️', color:'router',   x:340, y:350 },
      { type:'switch',   name:'Srv Switch', icon:'🔀', color:'switch',   x:500, y:130 },
      { type:'switch',   name:'PC Switch',  icon:'🔀', color:'switch',   x:500, y:350 },
      { type:'server',   name:'Server 1',   icon:'🖥️', color:'server',   x:650, y:60  },
      { type:'server',   name:'Server 2',   icon:'🖥️', color:'server',   x:650, y:200 },
      { type:'pc',       name:'PC 1',       icon:'💻', color:'pc',       x:650, y:300 },
      { type:'pc',       name:'PC 2',       icon:'💻', color:'pc',       x:650, y:420 },
    ],
    conns: [[0,1],[0,2],[1,3],[1,4],[2,3],[2,4],[3,5],[4,5],[3,6],[4,6],[5,7],[5,8],[6,9],[6,10]],
  },

  // ── 3. Dual WAN Fault Tolerant ────────────────────────────────────────────
  {
    id: 'dual-wan',
    name: 'Dual WAN — Fault Tolerant with Redundant Routing',
    icon: '🌐',
    badge: 'Fault Tolerant',
    badgeColor: '#8b5cf6',
    shortDesc: 'Two ISPs → two dedicated firewalls → two cross-connected routers. No single WAN link, firewall, or router failure can disrupt the network.',
    concepts: [
      { icon:'🌐', title:'Dual ISP Uplinks',         color:'#8b5cf6', body:'Each ISP has its own dedicated firewall. ISP1 failure only loses FW1 path — FW2 carries full load immediately with no manual intervention.' },
      { icon:'🛡️', title:'Dedicated Per-ISP Firewall',color:'#ef4444', body:'A shared firewall across both ISPs would itself be a SPOF. One firewall per WAN link means no single firewall failure kills both paths.' },
      { icon:'🛰️', title:'Dual Router Cross-Connect', color:'#3b82f6', body:'Both firewalls connect to both routers. Router failure is absorbed — remaining router continues forwarding for all firewall paths.' },
      { icon:'🔀', title:'Segmented Internal Network', color:'#f59e0b', body:'Servers on dedicated switch, PCs on their own. Fault tolerance at perimeter; segmentation contains any internal breach.' },
    ],
    devices: [
      { type:'internet', name:'ISP 1 — Primary', icon:'🌐', color:'internet', x:20,  y:120 },
      { type:'internet', name:'ISP 2 — Backup',  icon:'🌐', color:'internet', x:20,  y:360 },
      { type:'firewall', name:'Firewall 1',       icon:'🛡️', color:'firewall', x:170, y:120 },
      { type:'firewall', name:'Firewall 2',       icon:'🛡️', color:'firewall', x:170, y:360 },
      { type:'router',   name:'Router 1',         icon:'🛰️', color:'router',   x:330, y:120 },
      { type:'router',   name:'Router 2',         icon:'🛰️', color:'router',   x:330, y:360 },
      { type:'switch',   name:'Srv Switch',       icon:'🔀', color:'switch',   x:490, y:120 },
      { type:'switch',   name:'PC Switch',        icon:'🔀', color:'switch',   x:490, y:360 },
      { type:'server',   name:'Server 1',         icon:'🖥️', color:'server',   x:640, y:60  },
      { type:'server',   name:'Server 2',         icon:'🖥️', color:'server',   x:640, y:200 },
      { type:'pc',       name:'PC 1',             icon:'💻', color:'pc',       x:640, y:290 },
      { type:'pc',       name:'PC 2',             icon:'💻', color:'pc',       x:640, y:420 },
    ],
    conns: [[0,2],[1,3],[2,4],[2,5],[3,4],[3,5],[4,6],[5,6],[4,7],[5,7],[6,8],[6,9],[7,10],[7,11]],
  },

  // ── 4. DMZ Architecture ───────────────────────────────────────────────────
  {
    id: 'dmz-architecture',
    name: 'DMZ Architecture',
    icon: '🏰',
    badge: 'Enterprise',
    badgeColor: '#f59e0b',
    shortDesc: 'A Demilitarised Zone places public-facing servers between two firewalls. Internal users are completely shielded even if a DMZ server is compromised.',
    concepts: [
      { icon:'🏰', title:'Demilitarised Zone (DMZ)',   color:'#f59e0b', body:'The DMZ is a network segment between two firewalls. Public-facing servers live here — reachable from the internet but completely isolated from the internal LAN.' },
      { icon:'🛡️', title:'Double Firewall Perimeter',  color:'#ef4444', body:'Outer firewall filters inbound traffic to the DMZ. Inner firewall separates the DMZ from the internal LAN — attackers who breach DMZ face a second firewall.' },
      { icon:'🔒', title:'Internal LAN Fully Shielded', color:'#10b981', body:'Even if a DMZ server is fully compromised, the inner firewall prevents lateral movement into the internal network. This is the gold standard for hosting.' },
      { icon:'🔀', title:'Segmented Internal Network',  color:'#3b82f6', body:'Behind the inner firewall a dedicated switch segments workstations from core infrastructure, further limiting any breach scope.' },
    ],
    devices: [
      { type:'internet', name:'Internet',       icon:'🌐', color:'internet', x:30,  y:240 },
      { type:'firewall', name:'Outer Firewall', icon:'🛡️', color:'firewall', x:160, y:240 },
      { type:'switch',   name:'DMZ Switch',     icon:'🔀', color:'switch',   x:300, y:240 },
      { type:'server',   name:'Web Server',     icon:'🖥️', color:'server',   x:430, y:130 },
      { type:'server',   name:'Mail Server',    icon:'🖥️', color:'server',   x:430, y:350 },
      { type:'firewall', name:'Inner Firewall', icon:'🛡️', color:'firewall', x:560, y:240 },
      { type:'router',   name:'Router',         icon:'🛰️', color:'router',   x:690, y:240 },
      { type:'switch',   name:'LAN Switch',     icon:'🔀', color:'switch',   x:810, y:150 },
      { type:'pc',       name:'PC',             icon:'💻', color:'pc',       x:810, y:300 },
      { type:'pc',       name:'PC 2',           icon:'💻', color:'pc',       x:810, y:420 },
    ],
    conns: [[0,1],[1,2],[2,3],[2,4],[2,5],[5,6],[6,7],[7,8],[7,9]],
  },

  // ── 5. Full Enterprise HA — Zero SPOF ─────────────────────────────────────
  {
    id: 'enterprise-full-ha',
    name: 'Full Enterprise HA — Zero SPOF',
    icon: '🏛️',
    badge: 'Advanced',
    badgeColor: '#ef4444',
    shortDesc: 'Dual WAN → Dual FW (cross) → Dual Router (cross) → each router connects directly to both Srv Switch and PC Switch. No core switch SPOF. True enterprise-grade topology.',
    concepts: [
      { icon:'∞',  title:'Every Layer Redundant',    color:'#ef4444', body:'Dual ISP → Dual FW → Dual Router → Srv Switch + PC Switch. The old "Core Switch" has been removed — it was a single point of failure between all routers and all access switches.' },
      { icon:'🌐', title:'Dual WAN, Dual Firewall',  color:'#8b5cf6', body:'Each ISP enters through its own dedicated firewall. Both firewalls cross-connect to both routers — four independent forward paths from any ISP to any router.' },
      { icon:'🛰️', title:'Cross-Connected Routers',  color:'#3b82f6', body:'Router 1 and Router 2 each connect to both Srv Switch and PC Switch. A router failure does not isolate any switch — the other router covers both access tiers.' },
      { icon:'🔀', title:'Full Micro-Segmentation',  color:'#f59e0b', body:'Servers and PCs on separate dedicated switches — no shared broadcast domain. A breach in the PC tier cannot directly reach server ports.' },
    ],
    devices: [
      { type:'internet', name:'ISP 1 — Primary', icon:'🌐', color:'internet', x:20,  y:110 },
      { type:'internet', name:'ISP 2 — Backup',  icon:'🌐', color:'internet', x:20,  y:380 },
      { type:'firewall', name:'Firewall 1',       icon:'🛡️', color:'firewall', x:160, y:110 },
      { type:'firewall', name:'Firewall 2',       icon:'🛡️', color:'firewall', x:160, y:380 },
      { type:'router',   name:'Router 1',         icon:'🛰️', color:'router',   x:310, y:110 },
      { type:'router',   name:'Router 2',         icon:'🛰️', color:'router',   x:310, y:380 },
      { type:'switch',   name:'Srv Switch',       icon:'🔀', color:'switch',   x:470, y:110 },
      { type:'switch',   name:'PC Switch',        icon:'🔀', color:'switch',   x:470, y:380 },
      { type:'server',   name:'Server 1',         icon:'🖥️', color:'server',   x:630, y:50  },
      { type:'server',   name:'Server 2',         icon:'🖥️', color:'server',   x:630, y:190 },
      { type:'pc',       name:'PC 1',             icon:'💻', color:'pc',       x:630, y:320 },
      { type:'pc',       name:'PC 2',             icon:'💻', color:'pc',       x:630, y:450 },
    ],
    conns: [
      [0,2],[1,3],
      [2,4],[2,5],[3,4],[3,5],
      [4,6],[5,6],[4,7],[5,7],
      [6,8],[6,9],
      [7,10],[7,11],
    ],
  },

  // ── 6. Secure Database Isolation ──────────────────────────────────────────
  {
    id: 'database-isolated',
    name: 'Secure Database Isolation',
    icon: '🗄️',
    badge: 'Security Best Practice',
    badgeColor: '#8b5cf6',
    shortDesc: 'Database servers isolated in a dedicated segment behind a firewall, completely separate from the web/application tier and user workstations.',
    concepts: [
      { icon:'🗄️', title:'Database Network Isolation',  color:'#8b5cf6', body:'Databases sit on their own dedicated switch — never shared with application servers or PCs. A compromised web server cannot directly reach database ports.' },
      { icon:'🛡️', title:'Tiered Firewall Architecture', color:'#ef4444', body:'Perimeter firewall filters internet traffic. A second internal firewall isolates the database tier from the application tier — two inspection points before any DB query.' },
      { icon:'🔀', title:'Three-Tier Segmentation',      color:'#3b82f6', body:'Web/App tier on one switch, DB tier on another, user PCs on a third. Each tier is a separate broadcast domain — lateral movement requires crossing switch boundaries.' },
      { icon:'🔒', title:'Zero Direct Internet Access',  color:'#10b981', body:'Database nodes have no path to the internet. The only route to the DB switch is through the application server and inner firewall — no public IP, no direct exposure.' },
    ],
    devices: [
      { type:'internet',  name:'Internet',      icon:'🌐', color:'internet',  x:30,  y:240 },
      { type:'firewall',  name:'Edge Firewall', icon:'🛡️', color:'firewall',  x:160, y:240 },
      { type:'router',    name:'Router',        icon:'🛰️', color:'router',    x:300, y:240 },
      { type:'switch',    name:'App Switch',    icon:'🔀', color:'switch',    x:440, y:130 },
      { type:'switch',    name:'PC Switch',     icon:'🔀', color:'switch',    x:440, y:350 },
      { type:'server',    name:'Web Server',    icon:'🖥️', color:'server',    x:580, y:80  },
      { type:'server',    name:'App Server',    icon:'🖥️', color:'server',    x:580, y:200 },
      { type:'firewall',  name:'DB Firewall',   icon:'🛡️', color:'firewall',  x:580, y:330 },
      { type:'switch',    name:'DB Switch',     icon:'🔀', color:'switch',    x:720, y:330 },
      { type:'database',  name:'Database',      icon:'🗄️', color:'database',  x:840, y:270 },
      { type:'database',  name:'DB Replica',    icon:'🗄️', color:'database',  x:840, y:390 },
      { type:'pc',        name:'PC',            icon:'💻', color:'pc',        x:580, y:420 },
    ],
    conns: [
      [0,1],[1,2],
      [2,3],[2,4],
      [3,5],[3,6],
      [4,7],[7,8],
      [8,9],[8,10],
      [4,11],
    ],
  },

  // ── 7. Zero Trust Micro-Perimeter ─────────────────────────────────────────
  {
    id: 'zero-trust-micro',
    name: 'Zero Trust Micro-Perimeter',
    icon: '🔐',
    badge: 'Zero Trust',
    badgeColor: '#0ea5e9',
    shortDesc: 'Every zone has its own firewall — users, servers, and databases are fully isolated. No implicit trust between any tier. Implements NIST SP 800-207 Zero Trust principles.',
    concepts: [
      { icon:'🔐', title:'Never Trust, Always Verify', color:'#0ea5e9', body:'Every zone is separated by its own firewall. A compromised PC cannot reach the server tier directly — it must pass through a firewall that enforces identity and access policy first.' },
      { icon:'🛡️', title:'Per-Zone Firewalls',         color:'#ef4444', body:'Three internal firewalls — one per zone — plus the perimeter firewall. Four total inspection points ensure no lateral movement happens without explicit rule permit.' },
      { icon:'🧱', title:'Micro-Segmentation',          color:'#8b5cf6', body:'User zone, server zone, and database zone each have a dedicated switch. Breach containment is per-switch — a compromised workstation is trapped in its own broadcast domain.' },
      { icon:'🗄️', title:'Database Zone Isolation',     color:'#10b981', body:'The database zone sits behind its own dedicated firewall, completely unreachable from the user zone even if the server zone is compromised. Defence-in-depth at every layer.' },
    ],
    devices: [
      { type:'internet', name:'Internet',      icon:'🌐', color:'internet', x:20,  y:240 },
      { type:'firewall', name:'Edge Firewall', icon:'🛡️', color:'firewall', x:150, y:240 },
      { type:'router',   name:'Core Router',   icon:'🛰️', color:'router',   x:290, y:240 },
      { type:'firewall', name:'User FW',       icon:'🛡️', color:'firewall', x:420, y:110 },
      { type:'switch',   name:'User Switch',   icon:'🔀', color:'switch',   x:560, y:110 },
      { type:'pc',       name:'PC 1',          icon:'💻', color:'pc',       x:690, y:50  },
      { type:'pc',       name:'PC 2',          icon:'💻', color:'pc',       x:690, y:170 },
      { type:'firewall', name:'Server FW',     icon:'🛡️', color:'firewall', x:420, y:290 },
      { type:'switch',   name:'Server Switch', icon:'🔀', color:'switch',   x:560, y:290 },
      { type:'server',   name:'Web Server',    icon:'🖥️', color:'server',   x:690, y:230 },
      { type:'server',   name:'App Server',    icon:'🖥️', color:'server',   x:690, y:350 },
      { type:'firewall', name:'DB FW',         icon:'🛡️', color:'firewall', x:420, y:450 },
      { type:'switch',   name:'DB Switch',     icon:'🔀', color:'switch',   x:560, y:450 },
      { type:'database', name:'Primary DB',    icon:'🗄️', color:'database', x:690, y:410 },
      { type:'database', name:'Replica DB',    icon:'🗄️', color:'database', x:690, y:510 },
    ],
    conns: [
      [0,1],[1,2],
      [2,3],[2,7],[2,11],
      [3,4],[4,5],[4,6],
      [7,8],[8,9],[8,10],
      [11,12],[12,13],[12,14],
    ],
  },

  // ── 8. Branch Office + HQ Site-to-Site VPN ────────────────────────────────
  // Layout matches screenshot exactly:
  //   Branch ISP  top-left  (x:60,  y:60)   → VPN line → HQ ISP top-right (x:820, y:60)
  //   Branch FW   mid-left  (x:60,  y:200)              HQ FW  mid-right   (x:820, y:200)
  //   Branch Rtr  centre-left(x:220, y:310)              HQ Rtr mid-right  (x:680, y:310)
  //   Branch Sw   centre     (x:220, y:450)              HQ Srv Sw          (x:560, y:160)
  //   Branch PC1             (x:80,  y:580)              File Server        (x:700, y:100)
  //   Branch PC2             (x:340, y:580)              Auth Server        (x:700, y:220)
  //                                                      HQ DB Sw           (x:820, y:450)
  //                                                      Main DB            (x:700, y:530)
  //                                                      Backup DB          (x:940, y:530)
  {
    id: 'branch-hq-vpn',
    name: 'Branch Office + HQ Site-to-Site VPN',
    icon: '🏗️',
    badge: 'Multi-Site',
    badgeColor: '#f97316',
    shortDesc: 'A branch office and HQ each have their own firewall. An encrypted VPN tunnel connects them via two separate internet uplinks. HQ hosts all servers and databases.',
    concepts: [
      { icon:'🔒', title:'Site-to-Site VPN Tunnel',    color:'#f97316', body:'Both firewalls terminate an encrypted IPsec VPN tunnel through the internet. Branch traffic to HQ resources is encrypted end-to-end — no plaintext data crosses the WAN.' },
      { icon:'🏢', title:'Independent Perimeters',     color:'#ef4444', body:"Each site has its own firewall. A branch office compromise does not bypass HQ's firewall — the VPN terminates on HQ's firewall which still enforces its own rule set." },
      { icon:'🖧', title:'Centralised Infrastructure', color:'#3b82f6', body:'All servers and databases live at HQ. Branch users reach them through the VPN. Centralising infrastructure makes patching, backup, and monitoring far easier to manage.' },
      { icon:'🌐', title:'Dual Independent Uplinks',   color:'#8b5cf6', body:'Branch and HQ each connect to their own ISP. ISP failure at one site does not affect the other — both endpoints need connectivity for the tunnel to function.' },
    ],
    devices: [
      // Index 0 — Branch ISP: top-left, VPN line goes from here to HQ ISP
      { type:'internet', name:'Branch ISP',    icon:'🌐', color:'internet', x:60,  y:60  },
      // Index 1 — Branch FW: directly below Branch ISP
      { type:'firewall', name:'Branch FW',     icon:'🛡️', color:'firewall', x:60,  y:210 },
      // Index 2 — Branch Router: connected to Branch FW, centre-left
      { type:'router',   name:'Branch Router', icon:'🛰️', color:'router',   x:220, y:330 },
      // Index 3 — Branch Switch: below Branch Router
      { type:'switch',   name:'Branch Switch', icon:'🔀', color:'switch',   x:220, y:470 },
      // Index 4 — Branch PC 1: bottom-left off switch
      { type:'pc',       name:'Branch PC 1',   icon:'💻', color:'pc',       x:60,  y:600 },
      // Index 5 — Branch PC 2: bottom-centre off switch
      { type:'pc',       name:'Branch PC 2',   icon:'💻', color:'pc',       x:340, y:600 },
      // Index 6 — HQ ISP: top-right, VPN partner of Branch ISP
      { type:'internet', name:'HQ ISP',        icon:'🌐', color:'internet', x:820, y:60  },
      // Index 7 — HQ Firewall: below HQ ISP
      { type:'firewall', name:'HQ Firewall',   icon:'🛡️', color:'firewall', x:820, y:210 },
      // Index 8 — HQ Router: centre-right, connected to HQ FW
      { type:'router',   name:'HQ Router',     icon:'🛰️', color:'router',   x:680, y:330 },
      // Index 9 — HQ Srv Switch: upper-right, servers fan out from here
      { type:'switch',   name:'HQ Srv Sw...',  icon:'🔀', color:'switch',   x:560, y:180 },
      // Index 10 — File Server
      { type:'server',   name:'File Server',   icon:'🖥️', color:'server',   x:700, y:110 },
      // Index 11 — Auth Server
      { type:'server',   name:'Auth Server',   icon:'🖥️', color:'server',   x:700, y:240 },
      // Index 12 — HQ DB Switch: lower-right, databases fan out from here
      { type:'switch',   name:'HQ DB Swi...',  icon:'🔀', color:'switch',   x:820, y:470 },
      // Index 13 — Main DB
      { type:'database', name:'Main DB',       icon:'🗄️', color:'database', x:680, y:570 },
      // Index 14 — Backup DB
      { type:'database', name:'Backup DB',     icon:'🗄️', color:'database', x:950, y:570 },
    ],
    conns: [
      // Branch chain: ISP→FW→Router→Switch→PC1, Switch→PC2
      [0,1],[1,2],[2,3],[3,4],[3,5],
      // VPN tunnel across the top: Branch ISP ↔ HQ ISP
      [0,6],
      // HQ chain: ISP→FW→Router
      [6,7],[7,8],
      // HQ Router fans to Srv Switch and DB Switch
      [8,9],[8,12],
      // Srv Switch → File Server, Auth Server
      [9,10],[9,11],
      // DB Switch → Main DB, Backup DB
      [12,13],[12,14],
    ],
  },
];

// ─── Convert template definition into live device + line arrays ───────────────
function stampTemplate(tpl) {
  const ts = Date.now();
  const IP_BASES = {
    firewall: '10.0.0.', router: '10.0.1.', switch: '10.0.2.',
    server: '172.16.1.', database: '172.16.2.', pc: '192.168.1.',
  };
  const IP_START = { firewall:1, router:1, switch:3, server:10, database:50, pc:100 };
  const typeCounts = {};

  const devices = tpl.devices.map((d, i) => {
    const eligible = ['firewall','router','switch','server','database','pc'];
    let ip = null;
    if (eligible.includes(d.type)) {
      typeCounts[d.type] = (typeCounts[d.type] || 0) + 1;
      const base  = IP_BASES[d.type] || '10.0.99.';
      const start = IP_START[d.type] || 10;
      ip = `${base}${start + typeCounts[d.type] - 1}`;
    }
    return { ...d, id: `${d.type}-tpl-${i}-${ts}`, ip, ipConflict: false, openPorts: [] };
  });

  const lines = tpl.conns.map(([fi, ti], i) => ({
    id:   `ln-tpl-${i}-${ts}`,
    from: devices[fi].id,
    to:   devices[ti].id,
  }));

  return { devices, lines };
}

// ─── Mini SVG preview ─────────────────────────────────────────────────────────
const MiniPreview = ({ tpl }) => {
  const { devices: devs, lines: lns } = stampTemplate(tpl);
  const xs = devs.map(d => d.x), ys = devs.map(d => d.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs) + 80;
  const minY = Math.min(...ys), maxY = Math.max(...ys) + 80;
  const W = 260, H = 148;
  const sx = x => ((x - minX) / (maxX - minX || 1)) * (W - 40) + 20;
  const sy = y => ((y - minY) / (maxY - minY || 1)) * (H - 28) + 14;

  return (
    <div className="nb-mini-preview">
      <svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`}>
        {lns.map(ln => {
          const f = devs.find(d => d.id === ln.from);
          const t = devs.find(d => d.id === ln.to);
          if (!f || !t) return null;
          return (
            <line key={ln.id}
              x1={sx(f.x + 40)} y1={sy(f.y + 40)}
              x2={sx(t.x + 40)} y2={sy(t.y + 40)}
              stroke={CONN_COL[getSec(f.type, t.type)]}
              strokeWidth="1.5" opacity="0.7"
            />
          );
        })}
        {devs.map(d => (
          <text key={d.id}
            x={sx(d.x + 40)} y={sy(d.y + 40)}
            textAnchor="middle" dominantBaseline="middle" fontSize="14"
          >
            {d.icon}
          </text>
        ))}
      </svg>
    </div>
  );
};

// ─── Main exported component ──────────────────────────────────────────────────
const NetworkBuilderPage = ({ onLoadTemplate }) => {
  const [hoveredTpl,     setHoveredTpl]     = useState(null);
  const [selectedConcept, setSelectedConcept] = useState({});

  const handleSelect = (tpl) => {
    const { devices, lines } = stampTemplate(tpl);
    onLoadTemplate(devices, lines);
  };

  return (
    <div className="nb-pick-page">
      <div className="nb-pick-header">
        <div className="nb-pick-header-text">
          <div className="nb-pick-eyebrow">📐 Network Builder</div>
          <h1 className="nb-pick-title">Choose a Topology Template</h1>
          <p className="nb-pick-sub">
            Each template is a proven, pre-wired network design. Click{' '}
            <strong>Open Template</strong> to load it onto the Network canvas —
            then drag, connect, delete and add devices freely before saving to My Projects.
          </p>
        </div>
      </div>

      <div className="nb-cards-grid">
        {TEMPLATES.map(tpl => {
          const activeIdx = selectedConcept[tpl.id] ?? 0;
          const isHovered = hoveredTpl === tpl.id;

          return (
            <div
              key={tpl.id}
              className={`nb-tpl-card ${isHovered ? 'nb-tpl-card-hovered' : ''}`}
              onMouseEnter={() => setHoveredTpl(tpl.id)}
              onMouseLeave={() => setHoveredTpl(null)}
            >
              <div className="nb-tpl-card-top">
                <span className="nb-tpl-icon">{tpl.icon}</span>
                <div className="nb-tpl-meta">
                  <div className="nb-tpl-name">{tpl.name}</div>
                  <span className="nb-tpl-badge" style={{
                    color: tpl.badgeColor,
                    background: `${tpl.badgeColor}1a`,
                    border: `1px solid ${tpl.badgeColor}40`,
                  }}>
                    {tpl.badge}
                  </span>
                </div>
              </div>

              <MiniPreview tpl={tpl} />

              <p className="nb-tpl-desc">{tpl.shortDesc}</p>

              <div className="nb-tpl-concepts">
                {tpl.concepts.map((c, i) => (
                  <span key={i}
                    className={`nb-concept-pill ${activeIdx === i && isHovered ? 'nb-concept-pill-active' : ''}`}
                    style={{
                      color: c.color,
                      background: activeIdx === i && isHovered ? `${c.color}25` : `${c.color}15`,
                      border: `1px solid ${c.color}30`,
                      cursor: 'pointer',
                    }}
                    onClick={() => setSelectedConcept(prev => ({ ...prev, [tpl.id]: i }))}
                  >
                    {c.icon} {c.title}
                  </span>
                ))}
              </div>

              {isHovered && (
                <div className="nb-concept-detail" style={{
                  borderLeftColor: tpl.concepts[activeIdx].color,
                  background: `${tpl.concepts[activeIdx].color}0d`,
                }}>
                  <span className="nb-concept-detail-icon" style={{ color: tpl.concepts[activeIdx].color }}>
                    {tpl.concepts[activeIdx].icon}
                  </span>
                  <div>
                    <div className="nb-concept-detail-title" style={{ color: tpl.concepts[activeIdx].color }}>
                      {tpl.concepts[activeIdx].title}
                    </div>
                    <p className="nb-concept-detail-body">
                      {tpl.concepts[activeIdx].body}
                    </p>
                  </div>
                </div>
              )}

              <button className="nb-tpl-select-btn" onClick={() => handleSelect(tpl)}>
                Open Template →
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default NetworkBuilderPage;