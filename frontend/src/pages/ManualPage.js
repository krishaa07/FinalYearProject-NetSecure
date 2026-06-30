// pages/ManualPage.js
import React, { useState } from 'react';
import '../styles/Dashboard.css';

const ManualPage = () => {
  const [openSection, setOpenSection] = useState(null);

  const sections = [
    // ─────────────────────────────────────────────────────────────────────
    {
      id: 'getting-started', icon: '01', title: 'Getting Started', color: '#3b82f6',
      content: [
        {
          heading: 'What is NetSecure?',
          text: 'NetSecure is a visual network topology design and security evaluation tool. Drag and drop network devices onto a canvas, connect them together, and instantly see how secure your design is with a score out of 100 and a detailed breakdown of every issue and strength.',
        },
        {
          heading: 'Two ways to build a topology',
          text: 'You can start from scratch using the Network page (drag devices, draw connections manually), or use the Network Builder page to pick from pre-built professional templates that are automatically loaded onto the canvas ready for you to customise.',
        },
        {
          heading: 'Your First Topology',
          text: 'Go to the Network page. Drag a device from the Device Library on the left onto the canvas. Add more devices, then switch to the Connect tool and click two devices to link them. When your design is ready, click "Calculate Security Score" in the right panel to see your results.',
        },
        {
          heading: 'Saving Projects',
          text: 'Click "Save Project" at the bottom of the canvas and give your topology a name. It will appear in My Projects where you can reload it at any time. Your projects are private to your account.',
        },
        {
          heading: 'Downloading a Report',
          text: 'Click "Download Report" in the bottom bar of the canvas. A fully formatted HTML report is saved directly to your downloads folder.',
        },
      ],
    },


    // ─────────────────────────────────────────────────────────────────────
    {
      id: 'tools', icon: '02', title: 'Canvas Tools', color: '#06b6d4',
      content: [
        {
          heading: '👆 Select (default)',
          text: 'Click and drag any device on the canvas to reposition it. This is the default tool when you load the canvas.',
        },
        {
          heading: '🔗 Connect',
          text: 'Click Connect, then click a source device, then click a target device. A line appears between them coloured green, yellow, or red depending on how secure that connection type is. You cannot create duplicate connections between the same two devices.',
        },
        {
          heading: '🗑️ Delete',
          text: 'Click Delete, then click any device on the canvas to remove it. All connections attached to that device are also removed automatically.',
        },
        {
          heading: '🧹 Clear',
          text: 'Removes all devices and connections from the canvas after a confirmation prompt. This cannot be undone — save your project first if you want to keep it.',
        },
        {
          heading: '💾 Save Project',
          text: 'Opens a dialog asking for a project name. Saves the current canvas state (devices, connections, and security score) to My Projects under your account. Only you can see your own projects.',
        },
        {
          heading: '📄 Download Report',
          text: 'Generates a complete HTML security report and downloads it directly to your device. No print popup. The report includes your name, score, topology diagram, device list, connection ratings, all security issues, and all strengths earned.',
        },
      ],
    }, 

    // ─────────────────────────────────────────────────────────────────────
    {
      id: 'scoring', icon: '03', title: 'Security Scoring System', color: '#f59e0b',
      content: [
        {
          heading: 'How scoring works',
          text: 'The score starts at 100. Each security rule that fires deducts points (Critical −7, Medium −5, Basic −3). Bonus rules that fire add points back. The final score is clamped between 0 and 100.',
        },
        {
          heading: 'IMPORTANT: Grade vs. Score',
          text: 'The colour label (Secure / Moderate / High Risk) is determined by both the score AND whether critical issues are present — not just the number. If ANY critical rule fires, your network is labelled 🔴 High Risk regardless of the numeric score. This means two critical issues (−14 points, score 86) correctly shows as High Risk even though 86 would normally be "Secure".',
        },
        {
          heading: '✅ Secure (green)',
          text: 'Score is 75 or above AND zero critical issues present. Best practices are followed. All devices are properly segmented and the firewall is correctly placed at the perimeter.',
        },
        {
          heading: '⚠️ Moderate Risk (yellow)',
          text: 'Score is between 60 and 74, OR 3 or more medium issues are present, and no critical issues. Some vulnerabilities exist. Review the issues list and address medium and basic violations.',
        },
        {
          heading: '🔴 High Risk (red)',
          text: 'ANY critical issue is present — regardless of numeric score. Critical issues include: no firewall, server/PC/switch directly on the internet, firewall not connected to internet, or server reachable from internet. These must be fixed immediately.',
        },
        
      ],
    },

    // ─────────────────────────────────────────────────────────────────────
    {
      id: 'rules-critical', icon: '04', title: 'Critical Security Rules (−7 each)', color: '#ef4444',
      content: [
        {
          heading: 'No Firewall deployed',
          text: 'A network with servers, PCs, or switches but no Firewall at all is completely unprotected from the internet. This is the most fundamental security gap possible. Fix: add a Firewall and connect it between the Internet node and your internal network.',
        },
        {
          heading: 'Internet → Router with no Firewall',
          text: 'A direct Internet-to-Router connection with no Firewall anywhere in the topology means all inbound traffic enters the network without any inspection or filtering. Fix: add a Firewall between Internet and Router.',
        },
        {
          heading: 'Server directly connected to Internet',
          text: 'A Server with a direct link to the Internet is fully exposed to every attacker on the web. Services, data, and credentials are immediately accessible. Fix: remove the direct connection and route all server traffic through a Firewall.',
        },
        {
          heading: 'PC directly connected to Internet',
          text: 'A workstation directly on the Internet can be used as a pivot point to attack internal resources and leaks user data and credentials. Fix: connect PCs through a Switch behind a Firewall.',
        },
        {
          heading: 'Internet → Switch directly',
          text: 'Connecting the Internet directly to a Switch exposes an entire broadcast domain — every device on that Switch — to external attackers simultaneously. Fix: place a Firewall and Router between Internet and the Switch.',
        },
        {
          heading: 'Firewall not connected to Internet',
          text: 'A Firewall that has no connection to the Internet node provides zero perimeter protection. It is acting as an internal device only. Fix: connect the Firewall directly to the Internet node on one side, and to your Router or Switch on the other.',
        },
        {
          heading: 'Server reachable from Internet (no Firewall in path)',
          text: 'Even if no direct Internet-to-Server link exists, if the graph of connections allows traffic to reach a Server from the Internet without passing through a Firewall, the server is effectively exposed. Fix: ensure a Firewall sits in the path between Internet and every Server.',
        },
      ],
    },

    // ─────────────────────────────────────────────────────────────────────
    {
      id: 'rules-medium', icon: '05', title: 'Medium Security Rules (−5 each)', color: '#f59e0b',
      content: [
        {
          heading: 'Server not behind Firewall',
          text: 'A Server exists but no Firewall has a direct connection to it (or to a Switch the Server is on). The server has no perimeter defence. Fix: connect a Firewall directly to the Server or to the Switch the Server sits behind.',
        },
        {
          heading: 'Router → Server direct connection',
          text: 'Connecting a Router directly to a Server skips the Switch layer, exposing the Server to routing-level traffic without any port-based access control. Fix: add a Switch between the Router and Server.',
        },
        {
          heading: 'Router → PC direct connection',
          text: 'A direct Router-to-PC connection skips Switch isolation, meaning a Router compromise can directly reach workstations with no intermediate control. Fix: connect PCs through a Switch.',
        },
        {
          heading: 'Multiple devices on Router without Switch',
          text: 'More than 2 end-devices hanging directly off a Router (without going through a Switch) means they share a flat routing domain with no segmentation. Fix: add a Switch and connect the end-devices to it instead.',
        },
        {
          heading: 'Servers and PCs on the same Switch',
          text: 'Sharing a Switch between Servers and PCs means a compromised PC can ARP-spoof, broadcast-flood, or pivot directly to servers on the same broadcast domain. Fix: use separate Switches for Servers and PCs.',
        },
        {
          heading: 'Single internet uplink, no redundancy',
          text: 'Only one Internet node and one Firewall means a single ISP or firewall failure takes the entire network offline. Fix: add a second Internet node and second Firewall for fault tolerance.',
        },
        {
          heading: 'Firewall only connects internal devices',
          text: 'If all Firewalls in the topology connect only to internal devices (never to the Internet node), the internet boundary is completely unfiltered. Fix: connect at least one Firewall directly to the Internet node.',
        },
      ],
    },

    // ─────────────────────────────────────────────────────────────────────
    {
      id: 'rules-basic', icon: '06', title: 'Basic Security Rules (−3 each)', color: '#3b82f6',
      content: [
        {
          heading: 'No Switch for segmentation',
          text: 'More than one PC or Server is present but no Switch is deployed. Without a Switch there is no way to enforce port-level isolation between hosts. Fix: add a Switch and connect end-devices to it.',
        },
        {
          heading: 'Flat network (no Router)',
          text: 'More than 3 end-devices (PCs, Servers, Switches) are present but no Router exists, meaning every host is on the same layer-3 segment with no logical network boundaries. Fix: add a Router to create separate network segments.',
        },
        {
          heading: 'More than 5 PCs on one Switch',
          text: 'A single Switch with more than 5 PCs forms an oversized broadcast domain. Best practice splits large user populations across multiple Switches. Fix: add a second Switch and distribute PCs between them.',
        },
        {
          heading: 'Router present but no Firewall',
          text: 'A Router routes traffic but performs no filtering. Having a Router with no Firewall anywhere provides routing but zero threat inspection. Fix: add a Firewall on the internet-facing side of the Router.',
        },
        {
          heading: 'All devices on one Switch',
          text: 'When 4 or more different device types (Internet, Router, Server, PC, etc.) are all connected to a single Switch, there is no network segmentation whatsoever. Fix: use multiple Switches and a Router to create separate segments.',
        },
        {
          heading: 'Server lacks a dedicated Switch',
          text: 'Multiple Switches exist in the topology but Servers still share a Switch with PCs. Fix: move Servers to their own dedicated Switch with no PCs attached.',
        },
        {
          heading: 'Isolated device (no connections)',
          text: 'One or more devices are on the canvas but not connected to anything. An unconnected device provides no security value and indicates an incomplete topology. Fix: either connect the device correctly or remove it.',
        },
        {
          heading: 'Switch reachable from Internet (no Firewall)',
          text: 'When no Firewall is present and a Switch can be reached from the Internet via the connection graph, the entire broadcast domain behind that Switch is exposed. Fix: add a Firewall between the Internet and the Switch.',
        },
      ],
    },


    // ─────────────────────────────────────────────────────────────────────
    {
      id: 'faq', icon: 'Q', title: 'FAQ', color: '#64748b',
      content: [
        {
          heading: 'My score is 86 but it shows as High Risk — is that correct?',
          text: 'Yes, this is intentional. The grade label is determined by whether critical issues are present, not just the number. Any critical rule (e.g. server exposed to internet, no firewall) immediately sets the grade to High Risk regardless of the numeric score. Fix all critical issues first, then the grade will update.',
        },
        {
          heading: 'I added a Firewall but still see "No firewall at perimeter" penalty',
          text: 'The Firewall must be connected to the Internet node on one side AND to an internal device on the other side to count as a perimeter firewall. A Firewall that is not connected to the Internet node is treated as an internal device only.',
        },
        {
          heading: 'Why is my score not updating after I make changes?',
          text: 'The score only recalculates when you click "Calculate Security Score" (or "Recalculate Score" if the panel is already open). It does not update automatically as you drag and connect devices.',
        },
     
      ],
    },
  ];

  return (
    <div className="manual-view">
      <div className="manual-hero">
        
        <h1 className="manual-hero-title">User Manual</h1>
        <p className="manual-hero-sub">
          Complete reference for NetSecure — covering all 50 security rules, scoring logic,
          templates, tools, and best practices
        </p>
        <div className="manual-hero-tags">
          {[
            'Getting Started',
            'Tools Guide',
            'Scoring System',
            'Critical Rules',
            'Bonus Rules',
            'Templates',
          ].map(t => <span key={t}>{t}</span>)}
        </div>
      </div>

      <div className="manual-grid">
        {sections.map(section => (
          <div
            key={section.id}
            className={`manual-section ${openSection === section.id ? 'open' : ''}`}
            style={{ '--section-color': section.color }}
          >
            <button
              className="manual-section-header"
              onClick={() => setOpenSection(openSection === section.id ? null : section.id)}
            >
              <div className="manual-section-left">
                <span
                  className="manual-section-icon"
                  style={{ background: `${section.color}18`, color: section.color }}
                >
                  {section.icon}
                </span>
                <span className="manual-section-title">{section.title}</span>
              </div>
              <span className="manual-section-chevron" style={{ color: section.color }}>
                {openSection === section.id ? '▲' : '▼'}
              </span>
            </button>

            {openSection === section.id && (
              <div className="manual-section-body">
                {section.content.map((item, i) => (
                  <div key={i} className="manual-entry">
                    <div className="manual-entry-heading" style={{ color: section.color }}>
                      {item.heading}
                    </div>
                    <div className="manual-entry-text">{item.text}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="manual-footer">
        <div className="manual-footer-inner">
          <span>NetSecure</span>
          <span>·</span>
          <span>User Manual v1.0</span>
          <span>·</span>
          <span>50 Security Rules</span>
        </div>
      </div>
    </div>
  );
};

export default ManualPage;