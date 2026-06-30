// src/pages/CompliancePage.js
import React, { useState } from 'react';
import '../styles/Dashboard.css';

const CompliancePage = () => {
  const [openStd, setOpenStd] = useState(null);
  
  const standards = [
    {
      id: 'iso27001', 
      icon: 'ISO', 
      name: 'ISO/IEC 27001', 
      fullName: 'Information Security Management System', 
      color: '#3b82f6', 
      badge: 'International Standard',
      summary: 'ISO 27001 is the globally recognised standard for information security management. It defines requirements for establishing, implementing, maintaining, and continually improving an ISMS within an organisation.',
      keyPoints: [
        { label: 'Risk Assessment', desc: 'Identify and assess information security risks, then implement controls to treat those risks systematically.' },
        { label: 'Annex A Controls', desc: '93 controls across 4 domains — Organisational, People, Physical, and Technological — covering access control, cryptography, supplier relationships, and incident management.' },
        { label: 'Network Security', desc: 'Requires documented network segmentation, firewall policies, and controls over network services and external connections.' },
        { label: 'PDCA Cycle', desc: 'Uses a Plan-Do-Check-Act cycle to ensure continuous improvement of the ISMS over time.' },
        { label: 'Certification', desc: 'Organisations can be independently audited and certified by accredited bodies to demonstrate compliance to customers and partners.' },
      ],
      networkRelevance: 'In NetSecure terms, ISO 27001 compliance means ensuring your topology includes firewalls between network zones, access controls on all devices, documented connection policies, and no direct exposure of servers or workstations to the internet.',
    },
    {
      id: 'nist', 
      icon: 'NIST', 
      name: 'NIST CSF', 
      fullName: 'Cybersecurity Framework v2.0', 
      color: '#8b5cf6', 
      badge: 'US Federal Standard',
      summary: 'The NIST Cybersecurity Framework, developed by the US National Institute of Standards and Technology, provides a voluntary policy framework for cybersecurity risk management. Version 2.0 (2024) expanded applicability to all sectors and added a new Govern function.',
      keyPoints: [
        { label: 'Govern (GV)', desc: 'New in v2.0. Establishes cybersecurity risk management strategy, roles, and oversight at the organisational level.' },
        { label: 'Identify (ID)', desc: 'Understand assets, risks, and governance context — asset management, risk assessment, and supply chain risk.' },
        { label: 'Protect (PR)', desc: 'Implement safeguards: identity management, access control, data security, training, and platform security.' },
        { label: 'Detect (DE)', desc: 'Develop capabilities to identify cybersecurity incidents in a timely manner through continuous monitoring.' },
        { label: 'Respond (RS)', desc: 'Take action regarding a detected incident — containment, eradication, recovery, and communication.' },
        { label: 'Recover (RC)', desc: 'Restore capabilities after a cybersecurity incident and maintain resilience and lessons learned.' },
      ],
      networkRelevance: 'A NetSecure topology maps most directly to the Protect function — specifically PR.AA (access control), PR.PS (platform security), and PR.IR (technology infrastructure resilience). Proper device segmentation and firewall placement directly addresses these controls.',
    },
    {
      id: 'pcidss', 
      icon: 'PCI', 
      name: 'PCI DSS', 
      fullName: 'Payment Card Industry Data Security Standard', 
      color: '#f59e0b', 
      badge: 'Industry Mandate',
      summary: 'PCI DSS is a set of security standards ensuring that all companies that accept, process, store, or transmit credit card information maintain a secure environment. Compliance is mandated by card brands and enforced through acquiring banks.',
      keyPoints: [
        { label: 'Req 1 — Firewalls', desc: 'Install and maintain network security controls. Firewalls must be deployed between the internet and any system in the cardholder data environment (CDE).' },
        { label: 'Req 2 — Secure Configs', desc: 'Apply secure configurations to all system components. No default passwords or unnecessary services allowed.' },
        { label: 'Req 6 — System Security', desc: 'Protect all system components and software against known vulnerabilities with regular patching.' },
        { label: 'Req 7 — Access Control', desc: 'Restrict access to system components and cardholder data strictly by business need to know.' },
        { label: 'Req 10 — Logging', desc: 'Log and monitor all access to network resources and cardholder data for anomaly detection.' },
        { label: 'Network Segmentation', desc: 'While not required, segmenting the CDE from other networks significantly reduces compliance scope and audit burden.' },
      ],
      networkRelevance: 'PCI DSS Requirement 1 is the most topology-relevant: you must have a firewall between the internet and any system handling card data. NetSecure scores penalise exactly the configurations PCI DSS prohibits — direct internet-to-server or internet-to-PC connections.',
    },
    {
      id: 'hipaa', 
      icon: 'HIPAA', 
      name: 'HIPAA', 
      fullName: 'Health Insurance Portability and Accountability Act', 
      color: '#10b981', 
      badge: 'US Healthcare Law',
      summary: 'HIPAA establishes national standards for protecting sensitive patient health information (PHI). The Security Rule specifically governs electronic PHI (ePHI) and requires covered entities and business associates to implement appropriate safeguards.',
      keyPoints: [
        { label: 'Administrative Safeguards', desc: 'Risk analysis, workforce training, access management procedures, and incident response policies.' },
        { label: 'Physical Safeguards', desc: 'Facility access controls, workstation use policies, and device and media controls to prevent unauthorised access.' },
        { label: 'Technical Safeguards', desc: 'Access controls, audit controls, integrity controls, and transmission security including encryption in transit.' },
        { label: 'Transmission Security', desc: 'ePHI transmitted over open networks must be encrypted. Systems transmitting ePHI must be properly firewalled.' },
        { label: 'Minimum Necessary', desc: 'Access to ePHI should be limited to the minimum information necessary to perform a specific task.' },
        { label: 'Business Associates', desc: 'Any third party handling ePHI must sign a Business Associate Agreement (BAA) and comply with the same standards.' },
      ],
      networkRelevance: 'For HIPAA, any server storing ePHI must be properly isolated — never directly connected to the internet. Firewalls, network segmentation, and access controls are essential. NetSecure\'s scoring heavily penalises exposed servers for exactly this reason.',
    },
    {
      id: 'gdpr', 
      icon: 'GDPR', 
      name: 'GDPR', 
      fullName: 'General Data Protection Regulation', 
      color: '#0ea5e9', 
      badge: 'EU Regulation',
      summary: 'GDPR is the EU\'s comprehensive data protection law in force since May 2018. It applies to any organisation processing personal data of EU residents, regardless of where the organisation is based. Fines can reach €20 million or 4% of global turnover.',
      keyPoints: [
        { label: 'Data Minimisation', desc: 'Only collect and process personal data that is strictly necessary for the specified, explicit, and legitimate purpose.' },
        { label: 'Security of Processing (Art.32)', desc: 'Implement appropriate technical measures — pseudonymisation, encryption, resilience, and regular testing of security measures.' },
        { label: 'Breach Notification', desc: 'Data breaches must be reported to the supervisory authority within 72 hours of becoming aware of the breach.' },
        { label: 'Data Subject Rights', desc: 'Individuals have the right to access, rectify, erase, restrict, and port their personal data.' },
        { label: 'Privacy by Design', desc: 'Data protection must be built into systems and processes from the ground up, not retrofitted afterwards.' },
        { label: 'DPO Requirement', desc: 'Certain organisations must appoint a Data Protection Officer responsible for ongoing compliance oversight.' },
      ],
      networkRelevance: 'GDPR\'s Article 32 requires "appropriate technical measures" including encryption, integrity, confidentiality, and resilience. A NetSecure topology supporting GDPR compliance should always firewall any system holding personal data, use proper segmentation, and eliminate all red-rated connections.',
    },
    {
      id: 'soc2', 
      icon: 'SOC', 
      name: 'SOC 2', 
      fullName: 'Service Organization Control 2', 
      color: '#ef4444', 
      badge: 'Audit Framework',
      summary: 'SOC 2 is an auditing standard developed by the AICPA for service organisations. It evaluates controls relevant to the Trust Services Criteria — covering security, availability, processing integrity, confidentiality, and privacy.',
      keyPoints: [
        { label: 'Security (Common Criteria)', desc: 'The only mandatory criterion. Covers logical and physical access controls, system operations, change management, and risk mitigation.' },
        { label: 'Availability', desc: 'System is available for operation as agreed — includes monitoring, incident response, and disaster recovery capabilities.' },
        { label: 'Confidentiality', desc: 'Information designated as confidential is protected — encryption, access controls, and secure disposal.' },
        { label: 'Processing Integrity', desc: 'System processing is complete, valid, accurate, timely, and authorised.' },
        { label: 'Privacy', desc: 'Personal information is collected, used, retained, and disclosed in conformity with the entity\'s privacy notice and policy.' },
        { label: 'Type I vs Type II', desc: 'Type I reports on control design at a point in time. Type II reports on operating effectiveness over 6–12 months — far more meaningful to customers.' },
      ],
      networkRelevance: 'SOC 2 Security criteria require documented network security policies, logical access controls, monitoring, and vulnerability management. In a network topology context, firewalls between zones, no direct internet exposure, and proper segmentation are all expected controls.',
    },
  ];

  return (
    <div className="compliance-view">
      <div className="compliance-hero">
        <div className="ch-inner">
          <div className="ch-eyebrow">Compliance Centre</div>
          <h1 className="ch-title">Industry Security Standards</h1>
          <p className="ch-sub">
            Understand the major compliance frameworks and how your network topology design relates to each one. Click any standard to read a full breakdown.
          </p>
          <div className="ch-tags">
            {['ISO 27001', 'NIST CSF', 'PCI DSS', 'HIPAA', 'GDPR', 'SOC 2'].map(t => <span key={t}>{t}</span>)}
          </div>
        </div>
      </div>

      <div className="compliance-list">
        {standards.map(std => (
          <div key={std.id} className={`std-card ${openStd === std.id ? 'open' : ''}`} style={{ '--std-color': std.color }}>
            <button className="std-header" onClick={() => setOpenStd(openStd === std.id ? null : std.id)}>
              <div className="std-left">
                <div className="std-icon" style={{ background: `${std.color}18`, color: std.color }}>{std.icon}</div>
                <div>
                  <div className="std-name">{std.name}</div>
                  <div className="std-fullname">{std.fullName}</div>
                </div>
              </div>
              <div className="std-right">
                <span className="std-badge" style={{ background: `${std.color}15`, color: std.color, border: `1px solid ${std.color}30` }}>{std.badge}</span>
                <span className="std-chevron" style={{ color: std.color }}>{openStd === std.id ? '▲' : '▼'}</span>
              </div>
            </button>
            {openStd === std.id && (
              <div className="std-body">
                <p className="std-summary">{std.summary}</p>
                <h4 className="std-kp-title" style={{ color: std.color }}>Key Requirements</h4>
                <div className="std-points">
                  {std.keyPoints.map((kp, i) => (
                    <div key={i} className="std-point">
                      <div className="std-point-label" style={{ color: std.color }}>{kp.label}</div>
                      <div className="std-point-desc">{kp.desc}</div>
                    </div>
                  ))}
                </div>
                <div className="std-relevance" style={{ background: `${std.color}0d`, borderLeft: `4px solid ${std.color}` }}>
                  <div className="std-rel-title" style={{ color: std.color }}>NetSecure Relevance</div>
                  <p>{std.networkRelevance}</p>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="compliance-footer">
        <p>⚠️ NetSecure provides educational topology guidance only. Always consult a qualified security professional or compliance auditor for formal assessments.</p>
      </div>
    </div>
  );
};

export default CompliancePage;