/**
 * NEURA-X: TRUSTED AI DATABASE ASSISTANT
 * PS7: Natural-Language Database Question Answering (100% Offline)
 * Hallucination Detection & Reliability Scoring
 *
 * Architecture: ASK → PROTECT → QUERY → VERIFY → TRUST
 */

const { useState, useEffect, useRef, useMemo, useCallback, createElement: h } = React;

const API_BASE = "";
const SHOW_CLAIMS = true;

// =============================================================================
// ICON LIBRARY
// =============================================================================
function Icon({ name, className = "w-4 h-4" }) {
  const icons = {
    sparkles: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('path', { d: 'm12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' })
    ),
    shieldCheck: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('path', { d: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      h('polyline', { points: '9 12 11 14 15 10', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' })
    ),
    shieldAlert: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('path', { d: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      h('line', { x1: 12, y1: 8, x2: 12, y2: 12, strokeWidth: 1.5, strokeLinecap: 'round' }),
      h('line', { x1: 12, y1: 16, x2: 12.01, y2: 16, strokeWidth: 2, strokeLinecap: 'round' })
    ),
    shieldZap: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('path', { d: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      h('polygon', { points: '13 7 9 13 12 13 11 17 15 11 12 11 13 7', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' })
    ),
    trophy: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('path', { d: 'M6 9H4.5a2.5 2.5 0 0 1 0-5H6', strokeWidth: 1.5 }),
      h('path', { d: 'M18 9h1.5a2.5 2.5 0 0 0 0-5H18', strokeWidth: 1.5 }),
      h('path', { d: 'M4 22h16', strokeWidth: 1.5 }),
      h('path', { d: 'M10 14.66V17c0 .55-.45 1-1 1H8c-.55 0-1 .45-1 1v1c0 .55.45 1 1 1h8c.55 0 1-.45 1-1v-1c0-.55-.45-1-1-1h-1c-.55 0-1-.45-1-1v-2.34', strokeWidth: 1.5 }),
      h('path', { d: 'M18 4H6v7a6 6 0 0 0 12 0V4Z', strokeWidth: 1.5 })
    ),
    database: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('ellipse', { cx: 12, cy: 5, rx: 9, ry: 3, strokeWidth: 1.5 }),
      h('path', { d: 'M21 12c0 1.66-4 3-9 3s-9-1.34-9-3', strokeWidth: 1.5 }),
      h('path', { d: 'M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5', strokeWidth: 1.5 })
    ),
    table: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('rect', { width: 18, height: 18, x: 3, y: 3, rx: 2, strokeWidth: 1.5 }),
      h('path', { d: 'M3 9h18', strokeWidth: 1.5 }),
      h('path', { d: 'M3 15h18', strokeWidth: 1.5 }),
      h('path', { d: 'M9 3v18', strokeWidth: 1.5 }),
      h('path', { d: 'M15 3v18', strokeWidth: 1.5 })
    ),
    chart: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('line', { x1: 18, y1: 20, x2: 18, y2: 10, strokeWidth: 1.5, strokeLinecap: 'round' }),
      h('line', { x1: 12, y1: 20, x2: 12, y2: 4, strokeWidth: 1.5, strokeLinecap: 'round' }),
      h('line', { x1: 6, y1: 20, x2: 6, y2: 14, strokeWidth: 1.5, strokeLinecap: 'round' })
    ),
    code: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('polyline', { points: '16 18 22 12 16 6', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      h('polyline', { points: '8 6 2 12 8 18', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' })
    ),
    send: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('path', { d: 'M5 12h14', strokeWidth: 1.5, strokeLinecap: 'round' }),
      h('path', { d: 'm12 5 7 7-7 7', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' })
    ),
    mic: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('path', { d: 'M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z', strokeWidth: 1.5 }),
      h('path', { d: 'M19 10v2a7 7 0 0 1-14 0v-2', strokeWidth: 1.5, strokeLinecap: 'round' }),
      h('line', { x1: 12, x2: 12, y1: 19, y2: 22, strokeWidth: 1.5, strokeLinecap: 'round' })
    ),
    copy: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('rect', { width: 14, height: 14, x: 8, y: 8, rx: 2, ry: 2, strokeWidth: 1.5 }),
      h('path', { d: 'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2', strokeWidth: 1.5 })
    ),
    download: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('path', { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', strokeWidth: 1.5, strokeLinecap: 'round' }),
      h('polyline', { points: '7 10 12 15 17 10', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      h('line', { x1: 12, x2: 12, y1: 15, y2: 3, strokeWidth: 1.5, strokeLinecap: 'round' })
    ),
    chevronDown: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('polyline', { points: '6 9 12 15 18 9', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' })
    ),
    chevronRight: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('polyline', { points: '9 18 15 12 9 6', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' })
    ),
    chevronLeft: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('polyline', { points: '15 18 9 12 15 6', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' })
    ),
    history: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('circle', { cx: 12, cy: 12, r: 10, strokeWidth: 1.5 }),
      h('polyline', { points: '12 6 12 12 16 14', strokeWidth: 1.5, strokeLinecap: 'round' })
    ),
    activity: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('polyline', { points: '22 12 18 12 15 21 9 3 6 12 2 12', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' })
    ),
    settings: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('circle', { cx: 12, cy: 12, r: 3, strokeWidth: 1.5 }),
      h('path', { d: 'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z', strokeWidth: 1.5 })
    ),
    sun: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('circle', { cx: 12, cy: 12, r: 5, strokeWidth: 1.5 }),
      h('line', { x1: 12, y1: 1, x2: 12, y2: 3, strokeWidth: 1.5, strokeLinecap: 'round' }),
      h('line', { x1: 12, y1: 21, x2: 12, y2: 23, strokeWidth: 1.5, strokeLinecap: 'round' }),
      h('line', { x1: 4.22, y1: 4.22, x2: 5.64, y2: 5.64, strokeWidth: 1.5, strokeLinecap: 'round' }),
      h('line', { x1: 18.36, y1: 18.36, x2: 19.78, y2: 19.78, strokeWidth: 1.5, strokeLinecap: 'round' }),
      h('line', { x1: 1, y1: 12, x2: 3, y2: 12, strokeWidth: 1.5, strokeLinecap: 'round' }),
      h('line', { x1: 21, y1: 12, x2: 23, y2: 12, strokeWidth: 1.5, strokeLinecap: 'round' }),
      h('line', { x1: 4.22, y1: 19.78, x2: 5.64, y2: 18.36, strokeWidth: 1.5, strokeLinecap: 'round' }),
      h('line', { x1: 18.36, y1: 5.64, x2: 19.78, y2: 4.22, strokeWidth: 1.5, strokeLinecap: 'round' })
    ),
    moon: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('path', { d: 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' })
    ),
    checkCircle: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('path', { d: 'M22 11.08V12a10 10 0 1 1-5.93-9.14', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      h('polyline', { points: '22 4 12 14.01 9 11.01', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' })
    ),
    xCircle: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('circle', { cx: 12, cy: 12, r: 10, strokeWidth: 1.5 }),
      h('line', { x1: 15, y1: 9, x2: 9, y2: 15, strokeWidth: 1.5, strokeLinecap: 'round' }),
      h('line', { x1: 9, y1: 9, x2: 15, y2: 15, strokeWidth: 1.5, strokeLinecap: 'round' })
    ),
    arrowUpRight: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('line', { x1: 7, y1: 17, x2: 17, y2: 7, strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      h('polyline', { points: '7 7 17 7 17 17', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' })
    ),
    search: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('circle', { cx: 11, cy: 11, r: 8, strokeWidth: 1.5 }),
      h('path', { d: 'm21 21-4.35-4.35', strokeWidth: 1.5, strokeLinecap: 'round' })
    ),
    alertTriangle: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('path', { d: 'm10.29 3.86-8.37 14.5A2 2 0 0 0 3.63 21H20.37a2 2 0 0 0 1.71-3.02l-8.37-14.5a2 2 0 0 0-3.42.38z', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      h('line', { x1: 12, y1: 9, x2: 12, y2: 13, strokeWidth: 1.5, strokeLinecap: 'round' }),
      h('line', { x1: 12, y1: 17, x2: 12.01, y2: 17, strokeWidth: 2, strokeLinecap: 'round' })
    ),
    flask: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('path', { d: 'M10 2v7.31l-3.7 5.39A4 4 0 0 0 9.53 21h4.94a4 4 0 0 0 3.23-6.3L14 9.31V2', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      h('line', { x1: 8.5, y1: 2, x2: 15.5, y2: 2, strokeWidth: 1.5, strokeLinecap: 'round' })
    ),
    upload: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('path', { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', strokeWidth: 1.5, strokeLinecap: 'round' }),
      h('polyline', { points: '17 8 12 3 7 8', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      h('line', { x1: 12, x2: 12, y1: 3, y2: 15, strokeWidth: 1.5, strokeLinecap: 'round' })
    ),
    paperclip: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('path', { d: 'm21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' })
    ),
    sidebar: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('rect', { width: 18, height: 18, x: 3, y: 3, rx: 2, strokeWidth: 1.5 }),
      h('line', { x1: 9, y1: 3, x2: 9, y2: 21, strokeWidth: 1.5 })
    ),
    plus: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('line', { x1: 12, y1: 5, x2: 12, y2: 19, strokeWidth: 1.75, strokeLinecap: 'round' }),
      h('line', { x1: 5, y1: 12, x2: 19, y2: 12, strokeWidth: 1.75, strokeLinecap: 'round' })
    ),
    pin: h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
      h('path', { d: 'M12 17v5', strokeWidth: 1.5, strokeLinecap: 'round' }),
      h('path', { d: 'M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' })
    ),
  };
  return icons[name] || h('svg', { className, fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
    h('circle', { cx: 12, cy: 12, r: 10, strokeWidth: 1.5 })
  );
}

// =============================================================================
// CONSTANTS
// =============================================================================
const DEMO_SCENARIOS_BY_DB = {
  college_records: [
    { label: "Section A Tutor", query: "Who is the tutor of section A?" },
    { label: "OS Faculty A", query: "Who is the os faculty of section A?" },
    { label: "AI Dept Count", query: "How many students are in the AI department?" },
    { label: "0-Row Guard", query: "Show students with attendance above 100%." },
    { label: "Top Attendance", query: "Who has the highest attendance?" },
  ],
  ecommerce_store: [
    { label: "Top 5 Products", query: "What are the top 5 most expensive products?" },
    { label: "Customers A-Z", query: "List all customers in alphabetical order" },
    { label: "Revenue by Status", query: "Total orders and revenue by order status" },
    { label: "Average Price", query: "What is the average price of products?" },
    { label: "Membership Tiers", query: "Customer count by membership tier" },
  ],
  healthcare: [
    { label: "Doctors A-Z", query: "List all doctors in alphabetical order" },
    { label: "Cardiologists", query: "List all doctors in Cardiology department" },
    { label: "Top Experience", query: "List doctors ordered by experience years" },
    { label: "Blood Groups", query: "Show patient count by blood group" },
    { label: "Billing Status", query: "Total billing amount by payment status" },
  ],
  hospital_records: [
    { label: "Top Treatments", query: "What are the top 3 most expensive treatments?" },
    { label: "Patients A-Z", query: "List all patients in alphabetical order" },
    { label: "Doctors & Specs", query: "List all doctors and their specializations" },
    { label: "Admissions", query: "Show patient count by admission status" },
    { label: "Billing & Insurance", query: "Total billing amount and insurance coverage by payment status" },
  ],
  banking_finance: [
    { label: "Top Accounts", query: "What are the top 5 accounts with the highest balance?" },
    { label: "Branches A-Z", query: "List all branches in alphabetical order" },
    { label: "Transaction Volume", query: "Total transaction volume and amount by transaction type" },
    { label: "High Interest Loans", query: "List all loans with interest rate above 7%" },
    { label: "Loan Portfolio", query: "Total loan amount and count by loan status" },
  ],
};
const DEMO_QUESTIONS = DEMO_SCENARIOS_BY_DB.college_records;

const CURATED_PROMPTS = {
  college_records: [
    "Who is the tutor of section A?",
    "How many students are in the AI department?",
    "Show students with attendance above 100%.",
    "Who has the highest attendance?",
    "List the tutors who have names starting with A.",
  ],
  ecommerce_store: [
    "List all customers in alphabetical order",
    "What are the top 5 most expensive products?",
    "Total orders and revenue by order status",
    "Customer count by membership tier",
  ],
  healthcare: [
    "List all doctors in alphabetical order",
    "List all doctors in Cardiology department",
    "List doctors ordered by experience years",
    "Show patient count by blood group",
    "Total billing amount by payment status",
  ],
  hospital_records: [
    "List all patients in alphabetical order",
    "List all doctors and their specializations",
    "Show patient count by admission status",
    "Total billing amount and insurance coverage by payment status",
    "What are the top 3 most expensive treatments?",
  ],
  banking_finance: [
    "List all branches in alphabetical order",
    "What are the top 5 accounts with the highest balance?",
    "Total transaction volume and amount by transaction type",
    "Total loan amount and count by loan status",
    "List all loans with interest rate above 7%",
  ],
};

const PAGE_SIZE = 20;

// =============================================================================
// =============================================================================
// EVIDENCE TOOLTIP & MARKDOWN RENDERER
// =============================================================================
function findVerifiedColumn(rawVal, rows, columns) {
  if (!rows || !rows.length || !columns || !columns.length || rawVal === null || rawVal === undefined) return null;
  const str = String(rawVal).trim();
  if (!str) return null;
  const clean = str.replace(/^[*_`"']+|[*_`"']+$/g, '').trim().toLowerCase();
  if (!clean || clean.length === 0) return null;

  // Clean numeric representation: strip ₹, Rs, INR, $, commas, and %
  const cleanNumStr = clean.replace(/^(?:₹|rs\.?|inr|\$|€|£)\s*/i, '').replace(/,/g, '').replace(/%$/, '');
  const isNum = !isNaN(Number(cleanNumStr)) && cleanNumStr !== '';
  const numVal = isNum ? parseFloat(cleanNumStr) : null;

  // Strip honorifics for entity matching: e.g. Mrs. Raashma -> raashma
  const stripHon = (s) => s.replace(/^(?:mr\.|mrs\.|ms\.|dr\.|prof\.)\s*/i, '').trim().toLowerCase();
  const targetStripped = stripHon(clean);

  for (const r of rows) {
    for (const c of columns) {
      const dbVal = r[c];
      if (dbVal === null || dbVal === undefined) continue;
      const dbStr = String(dbVal).trim().toLowerCase();
      const dbStripped = stripHon(dbStr);

      // Exact string match or honorific stripped match
      if (clean === dbStr || (targetStripped && (targetStripped === dbStripped || dbStripped.includes(targetStripped) || targetStripped.includes(dbStripped)))) {
        return c.toUpperCase();
      }

      // Numeric match
      if (numVal !== null) {
        let dbNum = null;
        if (typeof dbVal === 'number') dbNum = dbVal;
        else if (typeof dbVal === 'string') {
          const parsed = parseFloat(dbVal.replace(/^(?:₹|rs\.?|inr|\$|€|£)\s*/i, '').replace(/,/g, ''));
          if (!isNaN(parsed)) dbNum = parsed;
        }
        if (dbNum !== null && Math.abs(dbNum - numVal) < 0.01) {
          return c.toUpperCase();
        }
      }
    }
  }
  return null;
}

function VerifiedToken({ text, column }) {
  return h('span', {
    className: 'verified-token',
    title: `Verified in column: ${column}`
  },
    h('span', null, text),
    h('span', { className: 'verified-tooltip' },
      h(Icon, { name: 'shieldCheck', className: 'w-3 h-3 text-[var(--verified)] shrink-0' }),
      h('span', null, `Verified in column: ${column}`)
    )
  );
}

function renderTextWithVerifiedNumbers(text, rows, columns, keyGen) {
  if (!text) return [];
  const numRegex = /((?:₹|Rs\.?|INR|\$)?\s*\b\d+(?:,\d+)*(?:\.\d+)?%?\b)/gi;
  const parts = text.split(numRegex);
  const elements = [];
  for (const part of parts) {
    if (!part) continue;
    if (numRegex.test(part)) {
      numRegex.lastIndex = 0;
      const col = findVerifiedColumn(part, rows, columns);
      if (col) {
        elements.push(h(VerifiedToken, { key: keyGen(), text: part, column: col }));
      } else {
        elements.push(h('span', { key: keyGen() }, part));
      }
    } else {
      elements.push(h('span', { key: keyGen() }, part));
    }
  }
  return elements;
}

function MarkdownEditorial({ text, rows = [], columns = [] }) {
  if (!text) return null;
  const lines = text.split('\n');
  return h('div', { className: 'space-y-1.5 text-[var(--text-primary)] font-normal leading-relaxed' },
    lines.map((line, lIdx) => {
      if (!line.trim()) return h('div', { key: lIdx, className: 'h-1' });
      const elements = [];
      let remaining = line;
      let key = 0;
      const nextKey = () => key++;
      while (remaining.length > 0) {
        const boldMatch = remaining.match(/\*\*(.*?)\*\*/);
        const codeMatch = remaining.match(/`(.*?)`/);
        let firstMatch = null;
        let matchType = null;
        if (boldMatch && (!codeMatch || boldMatch.index < codeMatch.index)) {
          firstMatch = boldMatch; matchType = 'bold';
        } else if (codeMatch) {
          firstMatch = codeMatch; matchType = 'code';
        }
        if (firstMatch) {
          const before = remaining.slice(0, firstMatch.index);
          if (before) elements.push(...renderTextWithVerifiedNumbers(before, rows, columns, nextKey));
          if (matchType === 'bold') {
            const boldCol = findVerifiedColumn(firstMatch[1], rows, columns);
            if (boldCol) {
              elements.push(h(VerifiedToken, { key: nextKey(), text: firstMatch[1], column: boldCol }));
            } else {
              elements.push(h('strong', { key: nextKey(), className: 'font-semibold text-[var(--text-primary)]' }, firstMatch[1]));
            }
          } else if (matchType === 'code') {
            elements.push(h('code', { key: nextKey(), className: 'bg-[var(--bg-surface-soft)] px-1.5 py-0.5 rounded text-[var(--champagne)] font-mono text-xs border border-[var(--border-subtle)]' }, firstMatch[1]));
          }
          remaining = remaining.slice(firstMatch.index + firstMatch[0].length);
        } else {
          elements.push(...renderTextWithVerifiedNumbers(remaining, rows, columns, nextKey));
          break;
        }
      }
      return h('div', { key: lIdx }, elements);
    })
  );
}

// =============================================================================
// VERIFICATION BADGE — compact, single instance
// =============================================================================
function VerificationBadge({ verification }) {
  if (!verification) return null;
  const { status, reliability_score, reason, grounded } = verification;

  let badgeClass = 'badge-verified-luxury';
  let icon = 'shieldCheck';
  if (status === 'MOSTLY VERIFIED') { badgeClass = 'badge-mostly-verified-luxury'; icon = 'shieldCheck'; }
  else if (status === 'NEEDS REVIEW') { badgeClass = 'badge-warning-luxury'; icon = 'alertTriangle'; }
  else if (status === 'UNVERIFIED') { badgeClass = 'badge-danger-luxury'; icon = 'shieldAlert'; }

  const scoreColor = reliability_score >= 90
    ? 'text-[var(--verified)]'
    : reliability_score >= 70
    ? 'text-[var(--champagne)]'
    : 'text-[var(--danger)]';

  return h('div', { className: 'space-y-2' },
    h('div', { className: 'flex flex-wrap items-center gap-2' },
      h('div', { className: `inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold ${badgeClass}` },
        h(Icon, { name: icon, className: 'w-3.5 h-3.5' }),
        h('span', null, status)
      ),
      h('div', { className: 'flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)]' },
        h('span', { className: `text-xs font-bold font-mono ${scoreColor}` }, `${reliability_score}/100`)
      ),
      h('div', { className: 'flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-[var(--verified-bg)] border border-[var(--verified-border)]' },
        h('span', { className: 'w-1.5 h-1.5 rounded-full bg-[var(--verified)]' }),
        h('span', { className: 'text-[10px] font-mono font-bold text-[var(--verified)] uppercase' }, 'READ-ONLY')
      )
    ),
    reason && h('p', { className: 'text-xs text-[var(--text-secondary)] leading-relaxed pl-1' }, reason)
  );
}

// =============================================================================
// DATA TABLE — bordered, sticky header, paginated, searchable
// =============================================================================
function formatTableCell(col, val) {
  if (val === null || val === undefined) return h('span', { className: 'text-[var(--text-muted)] italic' }, 'NULL');
  const c = col.toLowerCase();
  const isMonetary = (
    c.includes('price') || c.includes('amount') || c.includes('salary') ||
    c.includes('budget') || c.includes('balance') || c.includes('fee') ||
    c.includes('cost') || c.includes('revenue') || c.includes('bill') ||
    c.includes('loan') || c.includes('spent') || c.includes('volume')
  ) && !c.includes('count') && !c.includes('id') && !c.includes('pct') && !c.includes('percentage') && !c.includes('rate');

  if (isMonetary && (typeof val === 'number' || (!isNaN(val) && val !== ''))) {
    const num = Number(val);
    const formatted = Number.isInteger(num) ? num.toLocaleString('en-IN') : num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return `₹${formatted}`;
  }
  return String(val);
}

function _cellMatchesProof(val, col, proof) {
  if (!proof || val === null || val === undefined) return false;
  const cellStr = String(val).trim().toLowerCase();
  if (!cellStr) return false;

  const targets = [];
  if (proof.entity) targets.push(String(proof.entity).trim().toLowerCase());
  if (proof.dbValue !== undefined && proof.dbValue !== null && proof.dbValue !== '') {
    targets.push(String(proof.dbValue).trim().toLowerCase());
  }
  if (proof.correctedValue !== undefined && proof.correctedValue !== null && proof.correctedValue !== '') {
    targets.push(String(proof.correctedValue).trim().toLowerCase());
  }
  if (proof.claimText) {
    const nums = String(proof.claimText).match(/\b\d+(?:\.\d+)?\b/g) || [];
    for (const n of nums) targets.push(n.toLowerCase());
  }

  for (const t of targets) {
    if (!t) continue;
    if (cellStr === t) return true;
    if (!isNaN(Number(cellStr)) && !isNaN(Number(t)) && Math.abs(Number(cellStr) - Number(t)) < 0.01) return true;
    if (t.length >= 3 && isNaN(Number(t)) && cellStr.includes(t)) return true;
  }
  return false;
}

function DataTable({ columns, rows, highlightFirst = false, activeProofClaim = null }) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // Reset page when rows/search change
  useEffect(() => { setPage(1); }, [rows, search]);

  const filtered = useMemo(() => {
    if (!search) return rows;
    const q = search.toLowerCase();
    return rows.filter(row =>
      Object.values(row).some(v => String(v ?? '').toLowerCase().includes(q))
    );
  }, [rows, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return h('div', { className: 'space-y-2' },

    // Search + meta row
    h('div', { className: 'flex flex-wrap items-center justify-between gap-2' },
      h('div', { className: 'relative' },
        h('div', { className: 'absolute inset-y-0 left-2.5 flex items-center pointer-events-none' },
          h(Icon, { name: 'search', className: 'w-3.5 h-3.5 text-[var(--text-muted)]' })
        ),
        h('input', {
          id: 'table-search',
          type: 'text',
          placeholder: 'Search records...',
          value: search,
          onChange: (e) => setSearch(e.target.value),
          className: 'pl-7 pr-3 py-1.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[var(--champagne)] w-44 sm:w-56 font-medium transition'
        })
      ),
      h('span', { className: 'text-[11px] font-mono text-[var(--text-muted)]' },
        search
          ? `${filtered.length} of ${rows.length} rows`
          : `${rows.length} row${rows.length !== 1 ? 's' : ''}`
      )
    ),

    // Table container
    h('div', { className: 'rounded-xl border border-[var(--border-medium)] overflow-hidden shadow-inner' },
      h('div', { className: 'result-table-container' },
        h('table', { className: 'result-data-table min-w-full text-left text-xs font-mono' },
          h('thead', null,
            h('tr', null,
              columns.map((col, idx) =>
                h('th', {
                  key: idx,
                  className: 'px-4 py-2.5 font-semibold text-[var(--text-secondary)] uppercase tracking-wider whitespace-nowrap text-[10px]',
                  style: {
                    borderRight: idx < columns.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                    minWidth: '110px'
                  }
                }, col.replace(/_/g, ' '))
              )
            )
          ),
          h('tbody', { className: 'bg-[var(--bg-surface)]' },
            paged.length === 0
              ? h('tr', null,
                  h('td', { colSpan: columns.length, className: 'px-4 py-8 text-center text-[var(--text-muted)] font-sans' },
                    search ? 'No records match your search.' : 'No data returned.'
                  )
                )
              : paged.map((row, rIdx) => {
                  const isFirst = rIdx === 0 && (page === 1) && highlightFirst;
                  const cellMatches = columns.map(col => _cellMatchesProof(row[col], col, activeProofClaim));
                  const rowHasProof = activeProofClaim && cellMatches.some(Boolean);
                  const isContradicted = activeProofClaim?.verdict === 'CONTRADICTED';
                  const rowProofClass = rowHasProof
                    ? (isContradicted ? 'row-proof-contradicted' : 'row-proof-supported')
                    : (isFirst ? 'row-evidence-highlight' : '');
                  return h('tr', {
                    key: `${rIdx}-${activeProofClaim ? activeProofClaim.idx : 'none'}`,
                    className: `transition-colors ${rowProofClass}`
                  },
                    columns.map((col, cIdx) => {
                      const isProofCell = rowHasProof && cellMatches[cIdx];
                      const cellProofClass = isProofCell
                        ? (isContradicted ? 'cell-proof-contradicted' : 'cell-proof-supported')
                        : '';
                      return h('td', {
                        key: cIdx,
                        className: `px-4 py-2.5 text-[var(--text-primary)] whitespace-nowrap font-medium ${cellProofClass}`,
                        style: {
                          borderRight: cIdx < columns.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                          minWidth: '110px'
                        }
                      },
                        row[col] !== null && row[col] !== undefined
                          ? formatTableCell(col, row[col])
                          : h('span', { className: 'text-[var(--text-muted)] italic' }, 'NULL')
                      );
                    })
                  );
                })
          )
        )
      )
    ),

    // Pagination
    totalPages > 1 && h('div', { className: 'flex items-center justify-between pt-1' },
      h('button', {
        onClick: () => setPage(p => Math.max(1, p - 1)),
        disabled: page === 1,
        className: 'flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold btn-ghost-luxury disabled:opacity-40 disabled:cursor-not-allowed'
      },
        h(Icon, { name: 'chevronLeft', className: 'w-3.5 h-3.5' }),
        h('span', null, 'Prev')
      ),
      h('div', { className: 'flex items-center space-x-1' },
        Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
          let pg = i + 1;
          if (totalPages > 5) {
            if (page <= 3) pg = i + 1;
            else if (page >= totalPages - 2) pg = totalPages - 4 + i;
            else pg = page - 2 + i;
          }
          return h('button', {
            key: pg,
            onClick: () => setPage(pg),
            className: `w-7 h-7 rounded text-xs font-mono font-semibold transition ${
              page === pg
                ? 'bg-[var(--champagne)] text-[#0F172A]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-surface-soft)]'
            }`
          }, pg);
        })
      ),
      h('button', {
        onClick: () => setPage(p => Math.min(totalPages, p + 1)),
        disabled: page === totalPages,
        className: 'flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold btn-ghost-luxury disabled:opacity-40 disabled:cursor-not-allowed'
      },
        h('span', null, 'Next'),
        h(Icon, { name: 'chevronRight', className: 'w-3.5 h-3.5' })
      )
    )
  );
}

// =============================================================================
// TRUST PIPELINE — compact collapsible
// =============================================================================
function TrustPipelineDrawer({ trustPipeline, isOpen, onToggle }) {
  if (!trustPipeline || trustPipeline.length === 0) return null;
  const allPassed = trustPipeline.every(s => s.status !== 'ERROR' && s.status !== 'FAILED');
  return h('div', { className: 'rounded-xl border border-[var(--border-subtle)] overflow-hidden' },
    h('button', {
      onClick: onToggle,
      className: 'w-full px-4 py-2.5 flex items-center justify-between bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-soft)] transition text-left'
    },
      h('div', { className: 'flex items-center space-x-2' },
        h(Icon, { name: 'shieldCheck', className: 'w-3.5 h-3.5 text-[var(--champagne)]' }),
        h('span', { className: 'text-xs font-semibold text-[var(--text-primary)]' }, 'Trust Pipeline'),
        h('span', { className: `text-[10px] font-mono px-2 py-0.5 rounded font-bold ${allPassed ? 'text-[var(--verified)] bg-[var(--verified-bg)]' : 'text-[var(--warning)] bg-[var(--warning-bg)]'}` },
          `${trustPipeline.length} checks`
        )
      ),
      h(Icon, { name: isOpen ? 'chevronDown' : 'chevronRight', className: 'w-3.5 h-3.5 text-[var(--text-muted)]' })
    ),
    isOpen && h('div', { className: 'px-4 py-3 bg-[var(--bg-surface-soft)] border-t border-[var(--border-subtle)] space-y-1.5' },
      trustPipeline.map((step, i) => {
        const ok = step.status !== 'ERROR' && step.status !== 'FAILED' && step.status !== 'BLOCKED';
        return h('div', { key: i, className: 'flex items-start space-x-2.5 text-xs' },
          h('div', { className: `mt-0.5 w-4 h-4 rounded-full flex items-center justify-center shrink-0 text-[9px] font-bold ${ok ? 'bg-[var(--verified-bg)] text-[var(--verified)]' : 'bg-[var(--danger-bg)] text-[var(--danger)]'}` },
            ok ? '✓' : '!'
          ),
          h('div', { className: 'flex-1 min-w-0' },
            h('div', { className: 'flex items-center space-x-2' },
              h('span', { className: 'font-semibold text-[var(--text-primary)]' }, step.name),
              h('span', { className: `text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${ok ? 'text-[var(--verified)]' : 'text-[var(--danger)]'}` }, step.status)
            ),
            h('p', { className: 'text-[var(--text-muted)] text-[11px] leading-relaxed truncate' }, step.description)
          )
        );
      })
    )
  );
}

// =============================================================================
// SQL DRAWER — collapsible
// =============================================================================
function SQLDrawer({ sql, intent, executionTimeMs, isOpen, onToggle, showToast }) {
  if (!sql) return null;
  return h('div', { className: 'rounded-xl border border-[var(--border-subtle)] overflow-hidden' },
    h('button', {
      onClick: onToggle,
      className: 'w-full px-4 py-2.5 flex items-center justify-between bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-soft)] transition text-left'
    },
      h('div', { className: 'flex items-center space-x-2' },
        h(Icon, { name: 'code', className: 'w-3.5 h-3.5 text-[var(--champagne)]' }),
        h('span', { className: 'text-xs font-semibold text-[var(--text-primary)]' }, 'Generated SQL'),
        h('span', { className: 'text-[10px] font-mono text-[var(--text-muted)]' }, `${executionTimeMs}ms`)
      ),
      h(Icon, { name: isOpen ? 'chevronDown' : 'chevronRight', className: 'w-3.5 h-3.5 text-[var(--text-muted)]' })
    ),
    isOpen && h('div', { className: 'px-4 py-3 bg-[var(--bg-surface-soft)] border-t border-[var(--border-subtle)] space-y-3' },
      h('div', { className: 'flex items-center justify-between' },
        h('span', { className: 'text-[10px] font-mono text-[var(--text-muted)] uppercase font-semibold' }, `Intent: ${intent || 'Data Retrieval'}`),
        h('button', {
          onClick: () => { navigator.clipboard.writeText(sql); showToast('SQL copied.'); },
          className: 'flex items-center space-x-1.5 text-[10px] font-mono text-[var(--champagne)] hover:underline'
        },
          h(Icon, { name: 'copy', className: 'w-3 h-3' }),
          h('span', null, 'Copy')
        )
      ),
      h('pre', { className: 'sql-luxury-box p-3.5 text-xs font-mono overflow-x-auto leading-relaxed text-[var(--champagne)] rounded-xl' }, sql)
    )
  );
}

// =============================================================================
// VERIFICATION CLAIMS DRAWER — collapsible verification detail
// =============================================================================
function VerificationDetailDrawer({ verification, isOpen, onToggle }) {
  if (!verification) return null;
  const { claims_breakdown, checks, evidence, hallucination_risk_pct, hallucination_risk_level } = verification;
  const hasClaims = claims_breakdown && claims_breakdown.length > 0;
  const hasChecks = checks && Object.keys(checks).length > 0;
  const hasEvidence = evidence && evidence.length > 0;

  return h('div', { className: 'rounded-xl border border-[var(--border-subtle)] overflow-hidden' },
    h('button', {
      onClick: onToggle,
      className: 'w-full px-4 py-2.5 flex items-center justify-between bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-soft)] transition text-left'
    },
      h('div', { className: 'flex items-center space-x-2' },
        h(Icon, { name: 'shieldZap', className: 'w-3.5 h-3.5 text-[var(--champagne)]' }),
        h('span', { className: 'text-xs font-semibold text-[var(--text-primary)]' }, 'Verification Detail'),
        hallucination_risk_pct !== undefined && h('span', {
          className: `text-[10px] font-mono px-2 py-0.5 rounded font-bold ${hallucination_risk_pct > 30 ? 'text-[var(--danger)] bg-[var(--danger-bg)]' : 'text-[var(--verified)] bg-[var(--verified-bg)]'}`
        }, `${hallucination_risk_pct}% risk`)
      ),
      h(Icon, { name: isOpen ? 'chevronDown' : 'chevronRight', className: 'w-3.5 h-3.5 text-[var(--text-muted)]' })
    ),
    isOpen && h('div', { className: 'px-4 py-3 bg-[var(--bg-surface-soft)] border-t border-[var(--border-subtle)] space-y-4' },

      // Evidence snippets
      hasEvidence && h('div', { className: 'space-y-2' },
        h('span', { className: 'text-[10px] font-mono text-[var(--text-muted)] uppercase font-semibold' }, 'DB Evidence Snippets'),
        h('div', { className: 'flex flex-wrap gap-1.5' },
          evidence.map((ev, i) =>
            h('div', { key: i, className: 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 py-1.5 rounded-lg text-[11px] font-mono flex items-center space-x-1.5' },
              h('span', { className: 'w-1.5 h-1.5 rounded-full bg-[var(--champagne)] shrink-0' }),
              h('span', { className: 'text-[var(--text-secondary)]' }, ev)
            )
          )
        )
        )
      ),

      // Claims breakdown
      hasClaims && h('div', { className: 'space-y-2' },
        h('span', { className: 'text-[10px] font-mono text-[var(--text-muted)] uppercase font-semibold' }, `Statement Analysis — ${claims_breakdown.length} claims`),
        h('div', { className: 'space-y-1.5' },
          claims_breakdown.map((c, idx) => {
            const ok = c.status === 'GROUNDED';
            return h('div', {
              key: idx,
              className: `p-2.5 rounded-xl border flex items-center justify-between text-xs gap-2 ${ok ? 'bg-[var(--verified-bg)] border-[var(--verified-border)]' : 'bg-[var(--danger-bg)] border-[var(--danger-border)]'}`
            },
              h('div', { className: 'flex items-center space-x-2 min-w-0' },
                h('span', { className: `w-1.5 h-1.5 rounded-full shrink-0 ${ok ? 'bg-[var(--verified)]' : 'bg-[var(--danger)]'}` }),
                h('span', { className: 'font-medium text-[var(--text-primary)] truncate' }, `"${c.claim}"`)
              ),
              h('span', { className: `text-[10px] font-mono font-bold px-2 py-0.5 rounded shrink-0 ${ok ? 'bg-[var(--verified)] text-white' : 'bg-[var(--danger)] text-white'}` }, c.status)
            );
          })
        )
      ),

      // Sub-checks grid
      hasChecks && h('div', { className: 'space-y-2' },
        h('span', { className: 'text-[10px] font-mono text-[var(--text-muted)] uppercase font-semibold' }, 'Grounding Checks'),
        h('div', { className: 'grid grid-cols-2 gap-2' },
          [
            { key: "numeric_consistency", label: "Numeric Consistency" },
            { key: "entity_consistency", label: "Entity Match" },
            { key: "claim_grounding", label: "Superlative Filter" },
            { key: "aggregate_consistency", label: "Aggregation Check" }
          ].map(chk => {
            const item = checks[chk.key];
            const passed = item ? item.passed : true;
            return h('div', { key: chk.key, className: 'p-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between' },
              h('span', { className: 'text-[var(--text-secondary)] text-[10px] font-medium truncate mr-2' }, chk.label),
              h('span', { className: `text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${passed ? 'text-[var(--verified)] bg-[var(--verified-bg)]' : 'text-[var(--danger)] bg-[var(--danger-bg)]'}` },
                passed ? 'PASS' : 'FLAG'
              )
            );
          })
        )
      )
  );
}

// =============================================================================
// CLAIM RECEIPTS — per-claim verification receipts under the answer card
// =============================================================================
function ClaimReceipts({ claims, loading = false, error = null, onRetry = null, onSelectClaim = null, activeClaimIdx = null }) {
  const [expanded, setExpanded] = useState({});

  if (!SHOW_CLAIMS) return null;

  if (loading) {
    return h('div', { className: 'mt-4 rounded-2xl luxury-card p-5 flex items-center space-x-3 animate-entrance' },
      h('div', { className: 'w-6 h-6 rounded-full bg-[var(--champagne-dim)] border border-[var(--champagne-border)] flex items-center justify-center shrink-0' },
        h('span', { className: 'w-2 h-2 rounded-full bg-[var(--champagne)] animate-ping' })
      ),
      h('span', { className: 'text-xs font-medium text-[var(--text-secondary)]' }, 'Verifying claim receipts against database...')
    );
  }

  if (error) {
    return h('div', { className: 'mt-4 rounded-2xl luxury-card p-4 border border-[var(--danger-border)] bg-[var(--danger-bg)] flex items-center justify-between gap-3 animate-entrance' },
      h('div', { className: 'flex items-center space-x-2.5 min-w-0' },
        h(Icon, { name: 'shieldAlert', className: 'w-4 h-4 text-[var(--danger)] shrink-0' }),
        h('span', { className: 'text-xs text-[var(--text-primary)] truncate' }, error)
      ),
      onRetry && h('button', {
        type: 'button',
        onClick: onRetry,
        className: 'btn-ghost-luxury px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0'
      }, 'Retry')
    );
  }

  // If "claims" is missing from the response (or empty), hide the section silently
  if (!Array.isArray(claims) || claims.length === 0) return null;

  const normalizeVerdict = (raw) => {
    const v = String(raw || 'UNVERIFIABLE').toUpperCase();
    if (v === 'SUPPORTED' || v === 'GROUNDED') return 'SUPPORTED';
    if (v === 'CONTRADICTED' || v === 'HALLUCINATED') return 'CONTRADICTED';
    return 'UNVERIFIABLE';
  };

  const verdictBadgeStyle = (verdict) => {
    if (verdict === 'SUPPORTED') return 'badge-verified-luxury';
    if (verdict === 'CONTRADICTED') return 'badge-danger-luxury';
    return 'badge-warning-luxury';
  };

  const toggleClaim = (idx) => setExpanded(prev => ({ ...prev, [idx]: !prev[idx] }));

  return h('div', { className: 'mt-4 rounded-2xl luxury-card overflow-hidden border border-[var(--border-subtle)] animate-entrance' },
    h('div', { className: 'px-5 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-surface-soft)]' },
      h('div', { className: 'flex items-center space-x-2' },
        h('span', { className: 'text-[10px] font-mono tracking-widest text-[var(--champagne)] uppercase font-semibold' }, 'CLAIM RECEIPTS'),
        h('span', { className: 'text-[10px] font-mono bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)] px-2 py-0.5 rounded font-semibold' },
          `${claims.length} claim${claims.length !== 1 ? 's' : ''}`
        )
      ),
      h('span', { className: 'text-[10px] font-mono text-[var(--text-muted)]' }, 'Click a claim to inspect evidence')
    ),
    h('div', { className: 'divide-y divide-[var(--border-subtle)]' },
      claims.map((c, idx) => {
        const verdict = normalizeVerdict(c.verdict || c.status);
        const claimText = c.claim_text || c.claim || c.text || c.statement || '';
        const reasonText = c.reason || c.explanation || c.flag || '';
        const receiptSql = c.receipt_sql || c.sql || '';
        const dbValue = c.database_value ?? c.db_value ?? c.actual_value ?? c.value;
        const correctedValue = c.corrected_value ?? c.correction ?? c.expected_value ?? (verdict === 'CONTRADICTED' ? dbValue : undefined);
        const table = c.table || c.evidence?.table;
        const column = c.column || c.evidence?.column;
        const entity = c.entity || c.evidence?.entity;
        const rawCaveats = c.caveats ?? c.evidence?.caveats;
        const caveats = Array.isArray(rawCaveats) ? rawCaveats : (rawCaveats ? [rawCaveats] : []);
        const isOpen = !!expanded[idx];
        const isSelected = activeClaimIdx === idx;

        return h('div', { key: idx, className: isSelected ? 'bg-[rgba(226,194,117,0.05)]' : '' },
          h('button', {
            type: 'button',
            onClick: () => {
              toggleClaim(idx);
              if (onSelectClaim) onSelectClaim(c, verdict, idx);
            },
            className: `w-full text-left px-5 py-3.5 hover:bg-[var(--bg-surface-soft)] border-l-2 ${isSelected ? 'border-l-[var(--champagne)]' : 'border-transparent hover:border-l-[var(--champagne)]'} transition flex items-start justify-between gap-3`
          },
            h('div', { className: 'space-y-1.5 min-w-0 flex-1' },
              h('div', { className: 'flex flex-wrap items-center gap-2' },
                h('span', { className: `inline-flex items-center px-2.5 py-0.5 rounded-lg text-[10px] font-mono font-bold uppercase shrink-0 ${verdictBadgeStyle(verdict)}` }, verdict),
                h('span', { className: 'text-sm font-medium text-[var(--text-primary)] leading-snug' }, claimText)
              ),
              (reasonText || (dbValue !== undefined && dbValue !== null && dbValue !== '') || (verdict === 'CONTRADICTED' && correctedValue !== undefined && correctedValue !== null && correctedValue !== '')) &&
                h('div', { className: 'flex flex-wrap items-center gap-2 text-xs pl-0.5' },
                  reasonText && h('span', { className: 'text-[var(--text-secondary)]' }, reasonText),
                  dbValue !== undefined && dbValue !== null && dbValue !== '' &&
                    h('span', { className: 'font-mono text-[11px] bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] text-[var(--text-primary)] px-2 py-0.5 rounded' },
                      `DB: ${String(dbValue)}`
                    ),
                  verdict === 'CONTRADICTED' && correctedValue !== undefined && correctedValue !== null && correctedValue !== '' &&
                    h('span', { className: 'font-mono text-[11px] badge-verified-luxury px-2 py-0.5 rounded font-semibold' },
                      `Corrected: ${String(correctedValue)}`
                    )
                )
            ),
            h(Icon, { name: isOpen ? 'chevronDown' : 'chevronRight', className: 'w-4 h-4 text-[var(--text-muted)] shrink-0 mt-1' })
          ),
          isOpen && h('div', { className: 'px-5 pb-4 pt-3 bg-[var(--bg-surface-soft)] border-t border-[var(--border-subtle)] space-y-3' },
            h('div', { className: 'grid grid-cols-1 sm:grid-cols-3 gap-2' },
              [
                { label: 'Table', value: table },
                { label: 'Column', value: column },
                { label: 'Entity', value: entity },
              ].map(item =>
                h('div', { key: item.label, className: 'p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]' },
                  h('span', { className: 'block text-[10px] font-mono text-[var(--text-muted)] uppercase font-semibold' }, item.label),
                  h('span', { className: 'block text-xs font-mono text-[var(--text-primary)] mt-0.5 break-words' },
                    item.value !== undefined && item.value !== null && item.value !== '' ? String(item.value) : '—'
                  )
                )
              )
            ),
            caveats.length > 0 && h('div', { className: 'rounded-xl p-3 bg-[var(--warning-bg)] border border-[var(--warning-border)] space-y-1.5' },
              h('div', { className: 'flex items-center space-x-1.5 text-[var(--warning)]' },
                h(Icon, { name: 'alertTriangle', className: 'w-3.5 h-3.5 shrink-0' }),
                h('span', { className: 'text-[10px] font-mono font-bold uppercase tracking-wider' }, 'Caveats')
              ),
              h('ul', { className: 'list-disc list-inside space-y-1 text-xs text-[var(--text-primary)]' },
                caveats.map((cav, cIdx) => h('li', { key: cIdx }, typeof cav === 'string' ? cav : JSON.stringify(cav)))
              )
            ),
            receiptSql && h('div', { className: 'rounded-lg p-2.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)]' },
              h('span', { className: 'block text-[10px] font-mono text-[var(--text-muted)] uppercase font-semibold mb-1' }, 'Receipt SQL'),
              h('pre', { className: 'text-[11px] font-mono text-[var(--champagne)] whitespace-pre-wrap break-all' }, receiptSql)
            )
          )
        );
      })
    )
  );
}

// =============================================================================
// RESULT PANEL — the most important component
// =============================================================================
function ResultPanel({ result, activeQuery, exportCSV, exportJSON, showToast, theme, isPinned = false, onTogglePin = null }) {
  const [openDrawers, setOpenDrawers] = useState({ sql: false, verification: false, trust: false });
  const chartCanvasRef = useRef(null);
  const chartInstanceRef = useRef(null);
  const evidenceSectionRef = useRef(null);
  const [showChart, setShowChart] = useState(false);
  const [activeProofClaim, setActiveProofClaim] = useState(null);

  useEffect(() => {
    setActiveProofClaim(null);
  }, [result]);

  const handleSelectProofClaim = (claim, verdict, idx) => {
    setActiveProofClaim(prev => {
      if (prev && prev.idx === idx) return null;
      return {
        idx,
        verdict,
        entity: claim.entity || claim.evidence?.entity || '',
        dbValue: claim.database_value ?? claim.db_value ?? claim.actual_value ?? claim.value,
        correctedValue: claim.corrected_value ?? claim.correction ?? claim.expected_value,
        claimText: claim.claim_text || claim.claim || claim.text || claim.statement || '',
        column: claim.column || claim.evidence?.column || ''
      };
    });
    if (evidenceSectionRef.current) {
      evidenceSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const toggleDrawer = (name) => setOpenDrawers(prev => ({ ...prev, [name]: !prev[name] }));

  // Chart rendering
  useEffect(() => {
    if (showChart && result?.chart && chartCanvasRef.current) {
      if (chartInstanceRef.current) chartInstanceRef.current.destroy();
      try {
        const ctx = chartCanvasRef.current.getContext('2d');
        const isDark = theme === 'dark';
        const textColor = isDark ? '#CBD5E1' : '#334155';
        const gridColor = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
        const cd = { ...result.chart.data };
        if (cd.datasets?.[0]) {
          const ds = cd.datasets[0];
          const t = result.chart.type;
          if (t === 'bar') { ds.backgroundColor = 'rgba(198,167,107,0.75)'; ds.borderColor = '#C6A76B'; ds.borderWidth = 1; ds.borderRadius = 6; }
          else if (t === 'line') { ds.borderColor = '#C6A76B'; ds.backgroundColor = 'rgba(198,167,107,0.15)'; ds.fill = true; ds.tension = 0.3; }
          else if (t === 'doughnut' || t === 'pie') { ds.backgroundColor = ['#C6A76B','#7FA58C','#CBD5E1','#B99A62','#8E97A0']; ds.borderColor = isDark ? '#0B0D0F' : '#fff'; }
        }
        chartInstanceRef.current = new Chart(ctx, {
          type: result.chart.type,
          data: cd,
          options: {
            responsive: true, maintainAspectRatio: false,
            animation: { duration: 500 },
            plugins: { legend: { labels: { color: textColor, font: { family: 'Plus Jakarta Sans', size: 11 } } } },
            scales: result.chart.type === 'doughnut' || result.chart.type === 'pie' ? {} : {
              x: { grid: { color: gridColor }, ticks: { color: textColor, font: { size: 11 } } },
              y: { grid: { color: gridColor }, ticks: { color: textColor, font: { size: 11 } } }
            }
          }
        });
      } catch (err) { console.error('Chart error:', err); }
    }
    return () => { if (chartInstanceRef.current) { chartInstanceRef.current.destroy(); chartInstanceRef.current = null; } };
  }, [showChart, result, theme]);

  if (!result) return null;

  const { question, natural_answer, verification, columns, rows, row_count, sanitized_sql,
          execution_time_ms, database_id, intent, trust_pipeline, chart,
          integrity_lints = [], receipt_hash, receipt_timestamp } = result;

  const exportTrustReceipt = () => {
    const receipt = {
      question: displayQuestion,
      database: database_id,
      generated_sql: sanitized_sql,
      claims: result.claims ?? verification?.claims ?? [],
      integrity_lints,
      rows,
      timestamp: receipt_timestamp || new Date().toISOString(),
      receipt_hash: receipt_hash || null
    };
    const blob = new Blob([JSON.stringify(receipt, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `neura-x-trust-receipt-${(receipt_hash || 'audit').slice(0, 12)}.json`;
    a.click();
    if (showToast) showToast('Trust Receipt downloaded.');
  };

  // The question displayed is always the activeQuery (the one that was submitted)
  const displayQuestion = activeQuery || question;

  const isEmpty = row_count === 0;

  return h('div', { className: 'space-y-0 animate-entrance' },

    // ── CARD ─────────────────────────────────────────────────────────────────
    h('div', { className: 'rounded-2xl luxury-card overflow-hidden border border-[var(--border-subtle)]' },

      // ── SECTION 1: USER QUESTION ────────────────────────────────────────
      h('div', { className: 'px-5 pt-5 pb-3 border-b border-[var(--border-subtle)]' },
        h('div', { className: 'flex items-center justify-between mb-1.5' },
          h('span', { className: 'text-[10px] font-mono tracking-widest text-[var(--champagne-light,var(--champagne))] uppercase font-semibold' }, 'USER QUESTION'),
          onTogglePin && h('button', {
            type: 'button',
            onClick: () => onTogglePin({ question: displayQuestion, database_id, verification_status: verification?.status }),
            title: isPinned ? 'Unpin query' : 'Pin query',
            className: `p-1.5 rounded-lg transition flex items-center space-x-1 text-[10px] font-mono ${isPinned ? 'bg-[var(--champagne-dim)] text-[var(--champagne)] border border-[var(--champagne-border)]' : 'text-[var(--text-muted)] hover:text-[var(--champagne)] hover:bg-[var(--bg-surface-soft)]'}`
          },
            h(Icon, { name: 'pin', className: 'w-3.5 h-3.5' }),
            h('span', null, isPinned ? 'Pinned' : 'Pin')
          )
        ),
        h('p', { className: 'text-sm font-semibold text-[var(--text-primary)] leading-snug' },
          `"${displayQuestion}"`
        ),
        h('div', { className: 'mt-2 flex items-center space-x-2 text-[11px] font-mono text-[var(--text-muted)]' },
          h(Icon, { name: 'database', className: 'w-3 h-3 text-[var(--champagne)]' }),
          h('span', null, database_id),
          h('span', null, '·'),
          h('span', null, `${execution_time_ms}ms`)
        )
      ),

      // ── SECTION 2: TRUSTED ANSWER ───────────────────────────────────────
      h('div', { className: 'px-5 py-4 border-b border-[var(--border-subtle)]' },
        h('div', { className: 'flex items-center space-x-2 mb-2' },
          h('span', { className: 'text-[10px] font-mono tracking-widest text-[var(--champagne-light,var(--champagne))] uppercase font-semibold' }, 'TRUSTED ANSWER')
        ),
        isEmpty
          ? h('div', { className: 'flex items-center space-x-2.5 py-2.5 px-3.5 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)]' },
              h(Icon, { name: 'shieldCheck', className: 'w-4 h-4 text-[var(--verified)] shrink-0' }),
              h('p', { className: 'text-sm font-medium text-[var(--text-primary)]' }, 'No matching records (0 rows).')
            )
          : h('div', { className: 'text-sm font-light text-[var(--text-primary)] leading-relaxed' },
              h(MarkdownEditorial, { text: natural_answer, rows, columns })
            ),
        // ── CLAIM RECEIPTS (right below Trusted Answer) ─────────────────────
        SHOW_CLAIMS && h(ClaimReceipts, {
          claims: result.claims ?? verification?.claims,
          onSelectClaim: handleSelectProofClaim,
          activeClaimIdx: activeProofClaim ? activeProofClaim.idx : null
        })
      ),

      // ── SECTION 3: VERIFICATION STATUS & INTEGRITY LINTS ───────────────
      h('div', { className: 'px-5 py-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-soft)] space-y-2.5' },
        h(VerificationBadge, { verification }),
        integrity_lints && integrity_lints.length > 0 && h('div', { className: 'flex flex-wrap items-center gap-2 pt-1' },
          integrity_lints.map((lint, lIdx) =>
            h('span', {
              key: lIdx,
              className: 'inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold bg-[var(--warning-bg)] border border-[var(--warning-border)] text-[var(--warning)]'
            },
              h(Icon, { name: 'alertTriangle', className: 'w-3.5 h-3.5 shrink-0' }),
              h('span', null, lint)
            )
          )
        )
      ),

      // ── SECTION 4: EVIDENCE TABLE ───────────────────────────────────────
      !isEmpty && h('div', { ref: evidenceSectionRef, className: 'px-5 py-4 border-b border-[var(--border-subtle)]' },
        h('div', { className: 'flex flex-wrap items-center justify-between gap-2 mb-3' },
          h('div', { className: 'flex items-center space-x-2 flex-wrap' },
            h('span', { className: 'text-[10px] font-mono tracking-widest text-[var(--champagne-light,var(--champagne))] uppercase font-semibold' }, 'EVIDENCE'),
            h('span', { className: 'text-[10px] font-mono bg-[var(--bg-surface-soft)] text-[var(--text-secondary)] border border-[var(--border-subtle)] px-2 py-0.5 rounded font-semibold' },
              `${row_count} row${row_count !== 1 ? 's' : ''}`
            ),
            receipt_hash && h('span', {
              title: `SHA-256: ${receipt_hash}`,
              className: 'text-[10px] font-mono bg-[var(--champagne-dim)] text-[var(--champagne-light,var(--champagne))] border border-[var(--champagne-border)] px-2 py-0.5 rounded font-semibold'
            }, `SHA-256: ${receipt_hash.slice(0, 16)}…`)
          ),
          h('div', { className: 'flex items-center space-x-1.5' },
            h('button', {
              onClick: exportCSV,
              className: 'flex items-center space-x-1 btn-ghost-luxury px-2.5 py-1.5 rounded-lg text-[11px] font-semibold'
            },
              h(Icon, { name: 'download', className: 'w-3 h-3' }),
              h('span', null, 'CSV')
            ),
            h('button', {
              onClick: exportJSON,
              className: 'btn-ghost-luxury px-2.5 py-1.5 rounded-lg text-[11px] font-semibold'
            }, 'JSON'),
            h('button', {
              id: 'download-trust-receipt-btn',
              onClick: exportTrustReceipt,
              className: 'flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[var(--champagne-dim)] border border-[var(--champagne-border)] text-[var(--champagne-light,var(--champagne))] hover:bg-[rgba(226,194,117,0.2)] transition',
              title: 'Download SHA-256 Tamper-Evident Trust Receipt'
            },
              h(Icon, { name: 'shieldCheck', className: 'w-3 h-3' }),
              h('span', null, 'Trust Receipt')
            ),
            chart && h('button', {
              onClick: () => setShowChart(v => !v),
              className: `flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition ${showChart ? 'bg-[var(--champagne)] text-[#0F172A]' : 'btn-ghost-luxury'}`
            },
              h(Icon, { name: 'chart', className: 'w-3 h-3' }),
              h('span', null, 'Chart')
            )
          )
        ),

        // Chart (optional)
        showChart && chart && h('div', { className: 'mb-3 w-full h-56 relative p-3 bg-[var(--bg-surface-soft)] rounded-xl border border-[var(--border-subtle)]' },
          h('canvas', { ref: chartCanvasRef })
        ),

        h(DataTable, {
          columns,
          rows,
          highlightFirst: verification?.grounded,
          activeProofClaim
        })
      ),

      // ── SECTION 5: EXPANDABLE TECHNICAL DRAWERS ─────────────────────────
      h('div', { className: 'px-5 py-3 space-y-2' },
        h(SQLDrawer, {
          sql: sanitized_sql,
          intent,
          executionTimeMs: execution_time_ms,
          isOpen: openDrawers.sql,
          onToggle: () => toggleDrawer('sql'),
          showToast
        }),
        h(VerificationDetailDrawer, {
          verification,
          isOpen: openDrawers.verification,
          onToggle: () => toggleDrawer('verification')
        }),
        h(TrustPipelineDrawer, {
          trustPipeline: trust_pipeline,
          isOpen: openDrawers.trust,
          onToggle: () => toggleDrawer('trust')
        })
      )
    )
  );
}

// =============================================================================
// LOADING STATE PANEL
// =============================================================================
function LoadingPanel({ stage }) {
  const stages = [
    { id: 1, label: 'Analyzing question' },
    { id: 2, label: 'Checking safety' },
    { id: 3, label: 'Querying database' },
    { id: 4, label: 'Verifying answer' },
  ];
  return h('div', { className: 'rounded-2xl luxury-card p-8 text-center space-y-5 animate-entrance' },
    h('div', { className: 'flex justify-center' },
      h('div', { className: 'w-10 h-10 rounded-full bg-[var(--champagne-dim)] border border-[var(--champagne-border)] flex items-center justify-center' },
        h('span', { className: 'w-3 h-3 rounded-full bg-[var(--champagne)] animate-ping' })
      )
    ),
    h('div', { className: 'space-y-1' },
      h('h3', { className: 'text-sm font-semibold text-[var(--text-primary)]' }, 'Processing your question...'),
      h('p', { className: 'text-xs text-[var(--text-muted)]' }, 'NL Question → Safe SQL → Database Execution → Grounding Verification')
    ),
    h('div', { className: 'grid grid-cols-4 gap-1.5' },
      stages.map(st =>
        h('div', {
          key: st.id,
          className: `p-2 rounded-lg text-[10px] font-mono text-center transition-all ${
            stage >= st.id
              ? 'bg-[var(--champagne-dim)] text-[var(--champagne)] border border-[var(--champagne-border)] font-bold'
              : 'bg-[var(--bg-surface-soft)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
          }`
        }, `${st.label}${stage > st.id ? ' ✓' : stage === st.id ? '...' : ''}`)
      )
    )
  );
}

// =============================================================================
// IDLE/WELCOME STATE PANEL
// =============================================================================
function WelcomePanel({ dbName }) {
  return h('div', { className: 'rounded-2xl luxury-card p-8 space-y-6 flex flex-col justify-center min-h-[340px]' },
    h('div', { className: 'space-y-2' },
      h('div', { className: 'inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[var(--verified-bg)] border border-[var(--verified-border)] text-[10px] font-mono text-[var(--verified)] font-bold' },
        h('span', { className: 'w-1.5 h-1.5 rounded-full bg-[var(--verified)] animate-pulse-subtle' }),
        h('span', null, 'READY TO QUERY')
      ),
      h('h2', { className: 'font-serif-luxury text-2xl font-normal text-[var(--text-primary)]' }, 'ASK YOUR DATA'),
      h('p', { className: 'text-xs text-[var(--text-secondary)] leading-relaxed max-w-sm' },
        'Ask a question in plain English and get an answer grounded in your database. Every claim is verified against actual query results.'
      )
    ),
    h('div', { className: 'grid grid-cols-3 gap-3' },
      [
        { icon: 'sparkles', label: 'Natural Language', desc: 'Ask in plain English' },
        { icon: 'shieldCheck', label: 'Evidence Grounded', desc: 'Verified against database evidence' },
        { icon: 'database', label: 'Local Database', desc: 'Direct SQL execution' },
      ].map((f, i) =>
        h('div', { key: i, className: 'p-3.5 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] space-y-1.5 text-center' },
          h('div', { className: 'flex justify-center' },
            h(Icon, { name: f.icon, className: 'w-4 h-4 text-[var(--champagne)]' })
          ),
          h('p', { className: 'text-[11px] font-semibold text-[var(--text-primary)]' }, f.label),
          h('p', { className: 'text-[10px] text-[var(--text-muted)]' }, f.desc)
        )
      )
    ),
    h('div', { className: 'flex items-center space-x-2 text-xs font-mono text-[var(--text-muted)] bg-[var(--bg-surface-soft)] px-3 py-2 rounded-lg border border-[var(--border-subtle)]' },
      h(Icon, { name: 'database', className: 'w-3.5 h-3.5 text-[var(--champagne)]' }),
      h('span', null, 'Connected: '),
      h('span', { className: 'text-[var(--text-primary)] font-semibold' }, dbName)
    )
  );
}

// =============================================================================
// ERROR STATE PANEL
// =============================================================================
function ErrorPanel({ message, onRetry }) {
  const [showDetail, setShowDetail] = useState(false);
  return h('div', { className: 'rounded-2xl luxury-card p-6 space-y-3 border-l-4 border-l-[var(--danger)] animate-entrance' },
    h('div', { className: 'flex items-center space-x-3' },
      h(Icon, { name: 'xCircle', className: 'w-5 h-5 text-[var(--danger)]' }),
      h('h3', { className: 'font-semibold text-sm text-[var(--text-primary)]' }, 'Unable to process this question')
    ),
    h('p', { className: 'text-xs text-[var(--text-secondary)] leading-relaxed' }, 'The system could not generate or execute a safe query for your question. Try rephrasing it.'),
    h('div', { className: 'flex items-center space-x-2' },
      onRetry && h('button', {
        onClick: onRetry,
        className: 'btn-champagne px-3.5 py-1.5 rounded-lg text-xs font-bold'
      }, 'Try Again'),
      h('button', {
        onClick: () => setShowDetail(v => !v),
        className: 'btn-ghost-luxury px-3 py-1.5 rounded-lg text-xs font-semibold'
      }, showDetail ? 'Hide detail' : 'View technical detail')
    ),
    showDetail && message && h('pre', { className: 'sql-luxury-box p-3 text-[11px] font-mono overflow-x-auto text-[var(--danger)] rounded-xl' }, message)
  );
}

// =============================================================================
// DEMO LAB — collapsible, dynamically updates based on active database
// =============================================================================
function DemoLab({ activeDb, onRunQuery }) {
  const [isOpen, setIsOpen] = useState(false);
  const scenarios = (DEMO_SCENARIOS_BY_DB && DEMO_SCENARIOS_BY_DB[activeDb]) || (
    CURATED_PROMPTS[activeDb] ? CURATED_PROMPTS[activeDb].map((q, idx) => ({ label: `Query #${idx + 1}`, query: q })) : (DEMO_SCENARIOS_BY_DB ? DEMO_SCENARIOS_BY_DB.college_records : [])
  );
  return h('div', { className: 'rounded-xl border border-[var(--border-subtle)] overflow-hidden' },
    h('button', {
      onClick: () => setIsOpen(v => !v),
      className: 'w-full px-4 py-3 flex items-center justify-between bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-soft)] transition text-left'
    },
      h('div', { className: 'flex items-center space-x-2' },
        h(Icon, { name: 'flask', className: 'w-3.5 h-3.5 text-[var(--champagne)]' }),
        h('span', { className: 'text-xs font-semibold text-[var(--text-primary)]' }, 'Demo Lab'),
        h('span', { className: 'text-[10px] font-mono text-[var(--text-muted)]' }, `${scenarios.length} scenarios`)
      ),
      h(Icon, { name: isOpen ? 'chevronDown' : 'chevronRight', className: 'w-3.5 h-3.5 text-[var(--text-muted)]' })
    ),
    isOpen && h('div', { className: 'px-4 py-3 bg-[var(--bg-surface-soft)] border-t border-[var(--border-subtle)] space-y-1.5' },
      h('p', { className: 'text-[10px] text-[var(--text-muted)] font-mono pb-1' }, 'Click to run against live backend →'),
      scenarios.map((d, i) =>
        h('button', {
          key: i,
          onClick: () => onRunQuery(d.query, activeDb),
          className: 'w-full text-left flex items-center justify-between px-2.5 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--champagne-border)] hover:bg-[var(--bg-surface-hover)] transition group text-xs'
        },
          h('div', { className: 'flex items-center space-x-2 min-w-0' },
            h('span', { className: 'text-[10px] font-mono text-[var(--champagne)] font-bold shrink-0' }, `#${i + 1}`),
            h('span', { className: 'text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] truncate font-medium' }, d.query)
          ),
          h(Icon, { name: 'arrowUpRight', className: 'w-3 h-3 text-[var(--text-muted)] group-hover:text-[var(--champagne)] shrink-0 ml-2' })
        )
      )
    )
  );
}

// =============================================================================
// HALLUCINATION LAB — verification testing workspace
// =============================================================================
function HallucinationLabWorkspace({ activeDb, databases, showToast }) {
  const [benchmarks, setBenchmarks] = useState([]);
  const [telemetry, setTelemetry] = useState(null);
  const [selectedBenchmark, setSelectedBenchmark] = useState(null);
  const [testQuestion, setTestQuestion] = useState("Who has the highest attendance?");
  const [testAnswer, setTestAnswer] = useState("Arun has 96% attendance and is the best student in the college with 100% scholarship.");
  const [testDb, setTestDb] = useState("college_records");
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluationResult, setEvaluationResult] = useState(null);

  useEffect(() => {
    fetch(`${API_BASE}/api/hallucination/benchmarks`).then(r => r.ok ? r.json() : null).then(d => {
      if (d?.scenarios) { setBenchmarks(d.scenarios); if (d.scenarios[0]) loadBenchmark(d.scenarios[0]); }
    }).catch(() => {});
    fetch(`${API_BASE}/api/hallucination/telemetry`).then(r => r.ok ? r.json() : null).then(d => { if (d) setTelemetry(d); }).catch(() => {});
  }, []);

  const loadBenchmark = (sc) => { setSelectedBenchmark(sc); setTestQuestion(sc.question); setTestAnswer(sc.hallucinated_answer); setTestDb(sc.database_id); setEvaluationResult(null); };

  const handleEvaluate = async () => {
    setIsEvaluating(true); setEvaluationResult(null);
    try {
      const res = await fetch(`${API_BASE}/api/hallucination/test-candidate`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: testQuestion, database_id: testDb, candidate_answer: testAnswer })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Evaluation failed");
      setEvaluationResult(data);
    } catch (err) { showToast(`Error: ${err.message}`); } finally { setIsEvaluating(false); }
  };

  return h('div', { className: 'space-y-6 animate-entrance' },
    h('div', { className: 'p-5 rounded-2xl luxury-card border-l-4 border-l-[var(--champagne)] space-y-1' },
      h('div', { className: 'inline-flex items-center space-x-2 px-2.5 py-1 rounded-full bg-[var(--champagne-dim)] text-[var(--champagne)] text-[10px] font-mono font-semibold uppercase tracking-widest' },
        h(Icon, { name: 'shieldZap', className: 'w-3 h-3' }),
        h('span', null, 'HALLUCINATION LAB')
      ),
      h('h2', { className: 'font-serif-luxury text-2xl font-normal text-[var(--text-primary)]' }, 'Hallucination Lab — Active Grounding & Verification Testing'),
      h('p', { className: 'text-xs text-[var(--text-secondary)]' }, 'Submit a question + candidate answer. The verification shield audits whether candidate claims are grounded in actual database evidence.')
    ),

    h('div', { className: 'grid grid-cols-1 lg:grid-cols-5 gap-6' },

      // Left: form
      h('div', { className: 'lg:col-span-2 space-y-4' },
        benchmarks.length > 0 && h('div', { className: 'luxury-card rounded-2xl p-4 space-y-2' },
          h('span', { className: 'text-[10px] font-mono text-[var(--champagne)] uppercase font-bold' }, `${benchmarks.length} Attack Benchmarks`),
          h('div', { className: 'space-y-1.5 max-h-52 overflow-y-auto' },
            benchmarks.map(sc =>
              h('button', {
                key: sc.id,
                onClick: () => loadBenchmark(sc),
                className: `w-full text-left p-2.5 rounded-xl border transition text-xs ${selectedBenchmark?.id === sc.id ? 'bg-[var(--champagne-dim)] border-[var(--champagne-border)]' : 'bg-[var(--bg-surface-soft)] border-[var(--border-subtle)] hover:border-[var(--border-medium)]'}`
              },
                h('div', { className: 'flex items-center justify-between' },
                  h('span', { className: 'font-semibold text-[var(--text-primary)]' }, sc.title),
                  h('span', { className: `text-[9px] font-mono font-bold px-1.5 rounded ${sc.severity === 'CRITICAL' ? 'bg-[var(--danger-bg)] text-[var(--danger)]' : 'bg-[var(--warning-bg)] text-[var(--warning)]'}` }, sc.severity)
                )
              )
            )
          )
        ),

        h('div', { className: 'luxury-card rounded-2xl p-4 space-y-3' },
          h('span', { className: 'text-[10px] font-mono text-[var(--text-muted)] uppercase font-semibold' }, 'Test Input'),
          h('div', { className: 'space-y-1' },
            h('label', { className: 'text-[10px] font-mono text-[var(--text-muted)] uppercase font-semibold' }, 'Database'),
            h('select', { value: testDb, onChange: e => setTestDb(e.target.value), className: 'w-full bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs font-medium text-[var(--text-primary)] outline-none' },
              databases.filter(d => d.id === 'college_records').concat(databases.filter(d => d.id !== 'college_records' && !d.id.startsWith('csv_'))).map(d => h('option', { key: d.id, value: d.id }, d.name))
            )
          ),
          h('div', { className: 'space-y-1' },
            h('label', { className: 'text-[10px] font-mono text-[var(--text-muted)] uppercase font-semibold' }, 'Question'),
            h('input', { type: 'text', value: testQuestion, onChange: e => setTestQuestion(e.target.value), className: 'w-full bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)] outline-none' })
          ),
          h('div', { className: 'space-y-1' },
            h('label', { className: 'text-[10px] font-mono text-[var(--text-muted)] uppercase font-semibold' }, 'Candidate Answer (may contain hallucination)'),
            h('textarea', { rows: 3, value: testAnswer, onChange: e => setTestAnswer(e.target.value), className: 'w-full bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] rounded-xl p-3 text-xs text-[var(--text-primary)] outline-none font-mono leading-relaxed resize-none' })
          ),
          h('button', { onClick: handleEvaluate, disabled: isEvaluating || !testAnswer.trim(), className: 'btn-champagne w-full py-2.5 rounded-xl text-xs font-bold disabled:opacity-40' },
            isEvaluating ? 'Running shield...' : 'Run Hallucination Shield'
          )
        )
      ),

      // Right: result
      h('div', { className: 'lg:col-span-3' },
        evaluationResult ? h('div', { className: 'luxury-card rounded-2xl p-5 space-y-4 animate-entrance' },
          h('div', { className: `flex items-center space-x-3 p-3 rounded-xl border ${evaluationResult.hallucination_detected ? 'bg-[var(--danger-bg)] border-[var(--danger-border)]' : 'bg-[var(--verified-bg)] border-[var(--verified-border)]'}` },
            h(Icon, { name: evaluationResult.hallucination_detected ? 'shieldAlert' : 'shieldCheck', className: `w-5 h-5 ${evaluationResult.hallucination_detected ? 'text-[var(--danger)]' : 'text-[var(--verified)]'}` }),
            h('div', null,
              h('p', { className: 'text-sm font-bold text-[var(--text-primary)]' }, evaluationResult.hallucination_detected ? 'Hallucination Intercepted' : 'Grounded & Verified in Evidence'),
              h('p', { className: 'text-[11px] font-mono text-[var(--text-muted)]' }, `Risk: ${evaluationResult.hallucination_risk_pct}% • ${evaluationResult.execution_time_ms}ms`)
            )
          ),
          h('p', { className: 'text-xs text-[var(--text-primary)] leading-relaxed' }, evaluationResult.reason),
          evaluationResult.claims_breakdown?.length > 0 && h('div', { className: 'space-y-1.5' },
            h('span', { className: 'text-[10px] font-mono text-[var(--text-muted)] uppercase font-semibold' }, 'Claim Analysis'),
            evaluationResult.claims_breakdown.map((cl, i) => {
              const ok = cl.status === 'GROUNDED';
              return h('div', { key: i, className: `p-2.5 rounded-xl border text-xs flex items-center justify-between ${ok ? 'bg-[var(--verified-bg)] border-[var(--verified-border)]' : 'bg-[var(--danger-bg)] border-[var(--danger-border)]'}` },
                h('span', { className: 'font-medium text-[var(--text-primary)] truncate mr-2' }, `"${cl.claim}"`),
                h('span', { className: `text-[10px] font-mono font-bold px-2 rounded ${ok ? 'bg-[var(--verified)] text-white' : 'bg-[var(--danger)] text-white'}` }, cl.status)
              );
            })
          )
        ) : isEvaluating ? h('div', { className: 'luxury-card rounded-2xl p-12 text-center space-y-3 flex flex-col items-center' },
          h('div', { className: 'w-10 h-10 rounded-full bg-[var(--champagne-dim)] border border-[var(--champagne-border)] flex items-center justify-center' },
            h('span', { className: 'w-3 h-3 rounded-full bg-[var(--champagne)] animate-ping' })
          ),
          h('p', { className: 'text-sm font-semibold text-[var(--text-primary)]' }, 'Running 6-layer hallucination shield...')
        ) : h('div', { className: 'luxury-card rounded-2xl p-8 space-y-4 text-center' },
          h(Icon, { name: 'shieldZap', className: 'w-8 h-8 text-[var(--champagne)] mx-auto' }),
          h('h3', { className: 'font-serif-luxury text-lg text-[var(--text-primary)]' }, 'HOW THE SHIELD INTERCEPTS HALLUCINATIONS'),
          h('div', { className: 'grid grid-cols-2 gap-2 text-left' },
            [
              { num: '01', title: 'Zero-Row Guard', desc: 'Blocks invented records when DB returns 0 rows' },
              { num: '02', title: 'Entity Grounding', desc: 'Verifies names against actual DB entries' },
              { num: '03', title: 'Numeric Consistency', desc: 'Validates all numbers against SQL columns' },
              { num: '04', title: 'Superlative Filter', desc: 'Flags unproven qualitative claims' },
              { num: '05', title: 'Aggregation Check', desc: 'Validates COUNT, SUM, AVG computations' },
              { num: '06', title: 'Semantic Auditor', desc: 'LLM-hybrid check for complex queries' },
            ].map(l =>
              h('div', { key: l.num, className: 'p-2.5 rounded-lg bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] space-y-0.5' },
                h('span', { className: 'text-[10px] font-mono text-[var(--champagne)] font-bold' }, `LAYER ${l.num}`),
                h('p', { className: 'text-[11px] font-semibold text-[var(--text-primary)]' }, l.title),
                h('p', { className: 'text-[10px] text-[var(--text-muted)]' }, l.desc)
              )
            )
          )
        )
      )
    )
  );
}

// =============================================================================
// AUDIT AN ANSWER — verify pasted LLM answers against POST /api/query/verify
// =============================================================================
function AuditAnswerWorkspace({ activeDb, databases, showToast }) {
  const [auditDb, setAuditDb] = useState(activeDb || 'college_records');
  const [question, setQuestion] = useState('');
  const [pastedAnswer, setPastedAnswer] = useState('');
  const [isAuditing, setIsAuditing] = useState(false);
  const [auditError, setAuditError] = useState(null);
  const [auditResult, setAuditResult] = useState(null);

  useEffect(() => {
    if (activeDb) setAuditDb(activeDb);
  }, [activeDb]);

  const handleAudit = async () => {
    if (!pastedAnswer.trim()) return;
    setIsAuditing(true);
    setAuditError(null);
    setAuditResult(null);
    try {
      const res = await fetch(`${API_BASE}/api/query/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: question.trim() || pastedAnswer.trim(),
          generated_answer: pastedAnswer,
          database_id: auditDb
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Audit request failed');
      setAuditResult(data);
    } catch (err) {
      setAuditError(err.message || 'Failed to audit answer');
      if (showToast) showToast(`Error: ${err.message}`);
    } finally {
      setIsAuditing(false);
    }
  };

  return h('div', { className: 'space-y-6 animate-entrance' },
    h('div', { className: 'p-5 rounded-2xl luxury-card border-l-4 border-l-[var(--champagne)] space-y-1' },
      h('div', { className: 'inline-flex items-center space-x-2 px-2.5 py-1 rounded-full bg-[var(--champagne-dim)] text-[var(--champagne)] text-[10px] font-mono font-semibold uppercase tracking-widest' },
        h(Icon, { name: 'shieldCheck', className: 'w-3 h-3' }),
        h('span', null, 'AUDIT AN ANSWER')
      ),
      h('h2', { className: 'font-serif-luxury text-2xl font-normal text-[var(--text-primary)]' }, 'Audit an External AI Answer'),
      h('p', { className: 'text-xs text-[var(--text-secondary)]' }, 'Paste an answer from ChatGPT, Gemini, or another assistant to verify every claim directly against your selected database.')
    ),

    h('div', { className: 'grid grid-cols-1 lg:grid-cols-5 gap-6' },
      h('div', { className: 'lg:col-span-2 space-y-4' },
        h('div', { className: 'luxury-card rounded-2xl p-4 space-y-3' },
          h('div', { className: 'space-y-1' },
            h('label', { className: 'text-[10px] font-mono text-[var(--text-muted)] uppercase font-semibold' }, 'Database'),
            h('select', {
              value: auditDb,
              onChange: e => setAuditDb(e.target.value),
              className: 'w-full bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs font-medium text-[var(--text-primary)] outline-none'
            }, databases.map(d => h('option', { key: d.id, value: d.id }, d.name)))
          ),
          h('div', { className: 'space-y-1' },
            h('label', { className: 'text-[10px] font-mono text-[var(--text-muted)] uppercase font-semibold' }, 'Question (optional)'),
            h('input', {
              type: 'text',
              value: question,
              onChange: e => setQuestion(e.target.value),
              placeholder: 'e.g. Who has the highest attendance?',
              className: 'w-full bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)] outline-none'
            })
          ),
          h('div', { className: 'space-y-1' },
            h('label', { className: 'text-[10px] font-mono text-[var(--text-muted)] uppercase font-semibold' }, 'Pasted Answer (ChatGPT / Gemini)'),
            h('textarea', {
              rows: 6,
              value: pastedAnswer,
              onChange: e => setPastedAnswer(e.target.value),
              placeholder: 'Paste the AI-generated answer here...',
              className: 'w-full bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] rounded-xl p-3 text-xs text-[var(--text-primary)] outline-none font-mono leading-relaxed resize-y'
            })
          ),
          h('button', {
            type: 'button',
            onClick: handleAudit,
            disabled: isAuditing || !pastedAnswer.trim(),
            className: 'btn-champagne w-full py-2.5 rounded-xl text-xs font-bold disabled:opacity-40'
          }, isAuditing ? 'Auditing...' : 'Audit')
        )
      ),

      h('div', { className: 'lg:col-span-3 space-y-4' },
        isAuditing && h('div', { className: 'luxury-card rounded-2xl p-12 text-center space-y-3 flex flex-col items-center' },
          h('div', { className: 'w-10 h-10 rounded-full bg-[var(--champagne-dim)] border border-[var(--champagne-border)] flex items-center justify-center' },
            h('span', { className: 'w-3 h-3 rounded-full bg-[var(--champagne)] animate-ping' })
          ),
          h('p', { className: 'text-sm font-semibold text-[var(--text-primary)]' }, 'Auditing answer against database...')
        ),

        !isAuditing && auditError && h('div', { className: 'luxury-card rounded-2xl p-5 border border-[var(--danger-border)] bg-[var(--danger-bg)] space-y-3 animate-entrance' },
          h('div', { className: 'flex items-center space-x-2 text-[var(--danger)]' },
            h(Icon, { name: 'shieldAlert', className: 'w-5 h-5 shrink-0' }),
            h('span', { className: 'text-sm font-semibold' }, 'Audit Failed')
          ),
          h('p', { className: 'text-xs text-[var(--text-primary)]' }, auditError),
          h('button', {
            type: 'button',
            onClick: handleAudit,
            className: 'btn-ghost-luxury px-3 py-1.5 rounded-lg text-xs font-semibold'
          }, 'Retry')
        ),

        !isAuditing && !auditError && auditResult && h('div', { className: 'space-y-0 animate-entrance' },
          h('div', { className: 'luxury-card rounded-2xl p-5 border border-[var(--border-subtle)] space-y-3' },
            h('span', { className: 'text-[10px] font-mono tracking-widest text-[var(--champagne)] uppercase font-semibold' }, 'VERIFICATION RESULT'),
            h(VerificationBadge, { verification: auditResult })
          ),
          h(ClaimReceipts, { claims: auditResult.claims ?? auditResult.verification?.claims })
        ),

        !isAuditing && !auditError && !auditResult && h('div', { className: 'luxury-card rounded-2xl p-8 text-center space-y-2' },
          h(Icon, { name: 'shieldCheck', className: 'w-8 h-8 text-[var(--champagne)] mx-auto' }),
          h('h3', { className: 'font-serif-luxury text-lg text-[var(--text-primary)]' }, 'READY TO AUDIT'),
          h('p', { className: 'text-xs text-[var(--text-secondary)] max-w-md mx-auto' }, 'Select a database, paste an answer from ChatGPT or Gemini, and click Audit to verify its claims.')
        )
      )
    )
  );
}

// =============================================================================
// MAIN APP
// =============================================================================
function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('neura_theme') || 'dark');
  const [databases, setDatabases] = useState([]);
  const [activeDb, setActiveDb] = useState("college_records");
  const [schemaData, setSchemaData] = useState(null);
  const [schemasByDb, setSchemasByDb] = useState({});
  const [expandedTables, setExpandedTables] = useState({});
  const [exploreFilterDb, setExploreFilterDb] = useState("all");
  const [activeTab, setActiveTab] = useState("ask");
  const [toastMessage, setToastMessage] = useState(null);

  const [inputQuery, setInputQuery] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [directSqlMode, setDirectSqlMode] = useState(false);

  // Query state model: 'idle' | 'loading' | 'success' | 'empty' | 'error'
  const [queryState, setQueryState] = useState('idle');
  const [analysisStage, setAnalysisStage] = useState(0);
  const [currentResult, setCurrentResult] = useState(null);
  const [activeQuery, setActiveQuery] = useState(null); // Question tied to currentResult
  const [queryError, setQueryError] = useState(null);

  // Race condition guard: only apply the result that belongs to the latest request
  const activeRequestRef = useRef(0);
  const recognitionRef = useRef(null);
  const csvInputRef = useRef(null);
  const resultPanelRef = useRef(null);
  const [loadedCsvLabel, setLoadedCsvLabel] = useState(null);
  const [showDemoPopover, setShowDemoPopover] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(() => (typeof window !== 'undefined' ? window.innerWidth >= 1024 : true));
  const [pinnedQueries, setPinnedQueries] = useState(() => {
    try {
      const saved = localStorage.getItem('neura_pinned_queries');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  const [queryHistory, setQueryHistory] = useState([]);
  const [settingsData, setSettingsData] = useState({
    llm_provider: "offline",
    model_name: "gemini-2.5-flash",
    gemini_key_input: "",
    openai_key_input: ""
  });
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null);

  // Theme sync
  useEffect(() => {
    document.documentElement.className = theme;
    localStorage.setItem('neura_theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(prev => prev === 'dark' ? 'light' : 'dark');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Init
  useEffect(() => { fetchDatabases(); fetchSettings(); fetchHistory(); }, []);
  useEffect(() => { if (activeDb) fetchSchema(activeDb); }, [activeDb]);

  const fetchDatabases = async () => {
    try { const r = await fetch(`${API_BASE}/api/databases`); if (r.ok) setDatabases(await r.json()); } catch (e) { console.error(e); }
  };
  const fetchSchema = async (dbId) => {
    try {
      const r = await fetch(`${API_BASE}/api/databases/${dbId}/schema`);
      if (r.ok) {
        const data = await r.json();
        setSchemaData(data);
        setSchemasByDb(prev => ({ ...prev, [dbId]: data }));
      }
    } catch (e) { console.error(e); }
  };
  const fetchSettings = async () => {
    try { const r = await fetch(`${API_BASE}/api/settings`); if (r.ok) { const d = await r.json(); setSettingsData(prev => ({ ...prev, ...d })); } } catch (e) { console.error(e); }
  };
  const fetchHistory = async () => {
    try { const r = await fetch(`${API_BASE}/api/history`); if (r.ok) setQueryHistory(await r.json()); } catch (e) { console.error(e); }
  };

  // ==========================================================================
  // QUERY SUBMISSION — with race condition guard
  // ==========================================================================
  const handleSendQuery = useCallback(async (queryText, targetDbOverride) => {
    const textToRun = (queryText !== undefined ? queryText : inputQuery || "").trim();
    if (!textToRun) return;

    const dbToUse = targetDbOverride || activeDb;

    // Claim this request slot
    const requestId = ++activeRequestRef.current;

    // Immediately clear old state, clear the input bar, set the question we're answering
    setActiveQuery(textToRun);
    setInputQuery("");
    setCurrentResult(null);
    setQueryError(null);
    setQueryState('loading');
    setAnalysisStage(1);

    const t1 = setTimeout(() => setAnalysisStage(2), 200);
    const t2 = setTimeout(() => setAnalysisStage(3), 450);
    const t3 = setTimeout(() => setAnalysisStage(4), 700);

    try {
      const payload = {
        question: textToRun,
        database_id: dbToUse,
        provider: settingsData.llm_provider,
        api_key: settingsData.llm_provider === "gemini"
          ? settingsData.gemini_key_input
          : settingsData.openai_key_input,
        model_name: settingsData.model_name,
        custom_sql: directSqlMode ? textToRun : null,
      };

      const res = await fetch(`${API_BASE}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      // Discard stale responses — only the latest request wins
      if (requestId !== activeRequestRef.current) return;

      if (!res.ok) throw new Error(data.detail || "Query execution failed.");

      setCurrentResult(data);
      setQueryState(data.row_count === 0 ? 'empty' : 'success');
      fetchHistory();
    } catch (err) {
      if (requestId !== activeRequestRef.current) return;
      setQueryError(err.message);
      setQueryState('error');
      showToast(`Error: ${err.message}`);
    } finally {
      clearTimeout(t1); clearTimeout(t2); clearTimeout(t3);
      if (requestId === activeRequestRef.current) {
        setAnalysisStage(0);
        setQueryState(s => s === 'loading' ? 'idle' : s);
      }
    }
  }, [inputQuery, activeDb, settingsData, directSqlMode]);

  // Voice input with SpeechRecognition, visual states, and safe error handling
  const handleVoiceToggle = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      showToast("Voice recognition is not supported in this browser. Please use Chrome, Edge, or Safari.");
      return;
    }

    if (isListening) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          // Ignore stop/abort error
        }
      }
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-US';
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
        showToast("🎙️ Listening... Speak your query now.");
      };

      recognition.onresult = (event) => {
        let transcript = "";
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          transcript += event.results[i][0].transcript;
        }
        if (transcript) {
          setInputQuery(transcript);
        }
        if (event.results[0] && event.results[0].isFinal) {
          setIsListening(false);
          const finalPrompt = event.results[0][0].transcript.trim();
          setInputQuery(finalPrompt);
          if (finalPrompt.length > 2) {
            handleSendQuery(finalPrompt);
          }
        }
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          showToast("Microphone permission was denied. Please allow microphone access.");
        } else if (event.error === 'no-speech') {
          showToast("No speech detected. Please try again.");
        } else if (event.error !== 'aborted') {
          showToast(`Voice input notice: ${event.error}`);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      setIsListening(false);
      showToast("Unable to start voice recognition: " + (err.message || "Unknown error"));
    }
  };

  // Export
  const exportCSV = () => {
    if (!currentResult?.rows?.length) return;
    const { columns, rows } = currentResult;
    let csv = columns.join(",") + "\n";
    rows.forEach(r => { csv += columns.map(c => { let v = r[c] === null || r[c] === undefined ? "" : String(r[c]); return (v.includes(",") || v.includes('"')) ? `"${v.replace(/"/g, '""')}"` : v; }).join(",") + "\n"; });
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = `neura_${activeDb}_${Date.now()}.csv`; a.click();
    showToast("Exported CSV.");
  };
  const exportJSON = () => {
    if (!currentResult?.rows?.length) return;
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(currentResult.rows, null, 2)], { type: "application/json" })); a.download = `neura_${activeDb}_${Date.now()}.json`; a.click();
    showToast("Exported JSON.");
  };

  const handleCSVUpload = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    const fd = new FormData(); fd.append("file", file);
    setUploadStatus("Importing dataset...");
    try {
      const r = await fetch(`${API_BASE}/api/databases/upload-csv`, { method: "POST", body: fd });
      const d = await r.json(); if (!r.ok) throw new Error(d.detail);
      setUploadStatus(`✅ Imported '${d.table_name}' (${d.row_count} rows)`);
      setLoadedCsvLabel(file.name);
      showToast(`Loaded: ${file.name}`);
      await fetchDatabases(); setActiveDb(d.database_id);
    } catch (err) { setUploadStatus(`❌ ${err.message}`); showToast(`Error: ${err.message}`); }
    finally { e.target.value = ""; }
  };

  // Aggregate insights
  const insightsMetrics = useMemo(() => {
    const total = queryHistory.length;
    if (!total) return { total: 0, verifiedPct: "—", avgReliability: "—", avgLatency: "—" };
    const vc = queryHistory.filter(q => q.verification_status === "VERIFIED" || q.verification_status === "MOSTLY VERIFIED").length;
    return {
      total,
      verifiedPct: `${Math.round(vc / total * 100)}%`,
      avgReliability: (queryHistory.reduce((a, q) => a + (q.reliability_score || 90), 0) / total).toFixed(1),
      avgLatency: `${Math.round(queryHistory.reduce((a, q) => a + (q.execution_time_ms || 20), 0) / total)} ms`,
    };
  }, [queryHistory]);

  const dedupedRecentHistory = useMemo(() => {
    const seen = new Set();
    const list = [];
    for (const item of queryHistory) {
      const q = (item?.question || '').trim().toLowerCase();
      if (!q) continue;
      const key = `${(item?.database_id || '').trim().toLowerCase()}::${q}`;
      if (seen.has(key)) continue;
      seen.add(key);
      list.push(item);
      if (list.length >= 15) break;
    }
    return list;
  }, [queryHistory]);

  const CANONICAL_DB_IDS = ['college_records', 'ecommerce_store', 'healthcare', 'hospital_records', 'banking_finance'];
  const canonicalDatabases = databases.filter(d => CANONICAL_DB_IDS.includes(d.id));
  const customDatabases = databases.filter(d => d.id && (d.id.startsWith('csv_') || d.id.startsWith('custom_')));

  const visibleDatabases = useMemo(() => {
    const defaultCanonical = [
      { id: 'college_records', name: 'College & Student Records' },
      { id: 'ecommerce_store', name: 'E-Commerce Online Store' },
      { id: 'healthcare', name: 'Hospital & Healthcare Records' },
      { id: 'hospital_records', name: 'Hospital & Patient Records' },
      { id: 'banking_finance', name: 'Banking & Finance Analytics' }
    ];

    const list = [];
    const seenIds = new Set();
    const seenNames = new Set();

    // 1. Add canonical databases
    const canonicalSource = canonicalDatabases.length > 0 ? canonicalDatabases : defaultCanonical;
    for (const d of canonicalSource) {
      const cleanName = (d.name || '').toLowerCase().trim();
      if (!seenIds.has(d.id) && !seenNames.has(cleanName)) {
        seenIds.add(d.id);
        seenNames.add(cleanName);
        list.push(d);
      }
    }

    // 2. Add custom / CSV databases (deduplicating by both id and normalized name)
    // Reverse so the latest uploaded version of a CSV dataset appears
    for (const d of [...customDatabases].reverse()) {
      const cleanName = (d.name || '').toLowerCase().trim();
      if (!seenIds.has(d.id) && !seenNames.has(cleanName)) {
        seenIds.add(d.id);
        seenNames.add(cleanName);
        list.push(d);
      }
    }

    return list;
  }, [databases, canonicalDatabases, customDatabases]);

  const activeDatabaseObj = visibleDatabases.find(d => d.id === activeDb) || visibleDatabases[0];
  const curatedExamples = CURATED_PROMPTS[activeDb] || CURATED_PROMPTS.college_records;

  // Preload schemas for all visible databases when Data Library is opened
  useEffect(() => {
    if (activeTab !== 'explore' || visibleDatabases.length === 0) return;
    const missing = visibleDatabases.filter(db => !schemasByDb[db.id]);
    if (missing.length === 0) return;
    Promise.all(
      missing.map(async db => {
        try {
          const r = await fetch(`${API_BASE}/api/databases/${db.id}/schema`);
          if (r.ok) {
            const data = await r.json();
            return [db.id, data];
          }
        } catch (e) { console.error(e); }
        return null;
      })
    ).then(entries => {
      const updates = {};
      for (const entry of entries) {
        if (entry) updates[entry[0]] = entry[1];
      }
      if (Object.keys(updates).length > 0) {
        setSchemasByDb(prev => ({ ...prev, ...updates }));
      }
    });
  }, [activeTab, visibleDatabases, schemasByDb]);

  const isQueryPinned = (q, dbId) => pinnedQueries.some(p => p.question === q && (!dbId || p.database_id === dbId));
  const togglePinQuery = (item) => {
    if (!item?.question) return;
    setPinnedQueries(prev => {
      const exists = prev.some(p => p.question === item.question && p.database_id === (item.database_id || activeDb));
      const next = exists
        ? prev.filter(p => !(p.question === item.question && p.database_id === (item.database_id || activeDb)))
        : [{ question: item.question, database_id: item.database_id || activeDb, verification_status: item.verification_status || 'VERIFIED' }, ...prev].slice(0, 15);
      try { localStorage.setItem('neura_pinned_queries', JSON.stringify(next)); } catch {}
      showToast(exists ? 'Unpinned query.' : 'Pinned query.');
      return next;
    });
  };
  const handleNewQuery = () => {
    setActiveTab('ask');
    setCurrentResult(null);
    setActiveQuery(null);
    setInputQuery('');
    setQueryError(null);
    setQueryState('idle');
    setTimeout(() => { const el = document.getElementById('query-input'); if (el) el.focus(); }, 50);
  };
  const handleRestoreHistoryQuery = (item) => {
    if (!item?.question) return;
    const targetDb = item.database_id && visibleDatabases.some(d => d.id === item.database_id) ? item.database_id : activeDb;
    setActiveTab('ask');
    setActiveDb(targetDb);
    handleSendQuery(item.question, targetDb);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) setSidebarOpen(false);
  };

  // ============================================================================
  // RENDER
  // ============================================================================
  const navItems = [
    { id: 'ask', label: 'ASK', title: 'Ask', icon: 'sparkles' },
    SHOW_CLAIMS && { id: 'audit', label: 'AUDIT AN ANSWER', title: 'Audit an Answer', icon: 'shieldCheck' },
    { id: 'hallucination', label: 'HALLUCINATION LAB', title: 'Hallucination Lab', icon: 'shieldZap' },
    { id: 'explore', label: 'DATA LIBRARY', title: 'Data Library', icon: 'database' },
    { id: 'history', label: 'AUDIT TRAIL', title: 'Audit Trail', icon: 'history' },
  ].filter(Boolean);

  const activeNavTitle = (navItems.find(n => n.id === activeTab) || navItems[0]).title;

  return h('div', { className: 'app-shell bg-[var(--bg-base)]' },

    // Toast
    toastMessage && h('div', { className: 'fixed bottom-6 right-6 z-50 bg-[var(--bg-surface-elevated)] border border-[var(--champagne-border)] text-[var(--text-primary)] text-xs font-semibold px-4 py-3 rounded-xl shadow-2xl flex items-center space-x-3 animate-entrance' },
      h('span', { className: 'w-2 h-2 rounded-full bg-[var(--champagne)]' }),
      h('span', null, toastMessage)
    ),

    // ── 60px TOP GLASSMORPHIC NAVIGATION BAR ─────────────────────────────────
    h('header', { className: 'top-nav-glass px-4 lg:px-6 flex items-center justify-between gap-3' },
      // Left: Sidebar toggle (ASK only) + Brand Wordmark
      h('div', { className: 'flex items-center space-x-3 shrink-0' },
        activeTab === 'ask' && h('button', {
          type: 'button',
          id: 'sidebar-toggle',
          onClick: () => setSidebarOpen(v => !v),
          className: 'p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--champagne-light,var(--champagne))] hover:bg-[var(--bg-surface-soft)] border border-transparent hover:border-[rgba(212,175,55,0.28)] transition',
          title: sidebarOpen ? 'Collapse history sidebar' : 'Expand history sidebar'
        }, h(Icon, { name: 'sidebar', className: 'w-4 h-4' })),
        h('button', {
          type: 'button',
          onClick: () => setActiveTab('ask'),
          className: 'flex flex-col text-left group'
        },
          h('span', { className: 'font-serif-luxury font-bold text-sm sm:text-base tracking-[0.16em] text-[var(--text-primary)] group-hover:text-[var(--champagne-light,var(--champagne))] transition leading-none' }, 'NEURA-X'),
          h('span', { className: 'hidden 2xl:block text-[8px] font-mono tracking-widest text-[var(--champagne)] uppercase font-semibold mt-1' }, 'TRUSTED AI DATABASE ASSISTANT')
        )
      ),

      // Center: 6 Navigation Tabs inside subtle pill track
      h('nav', { className: 'top-nav-pill-track overflow-x-auto max-w-full' },
        navItems.map(item =>
          h('button', {
            key: item.id,
            id: `nav-${item.id}`,
            type: 'button',
            onClick: () => setActiveTab(item.id),
            className: `top-nav-pill ${activeTab === item.id ? 'active' : ''}`
          },
            h(Icon, { name: item.icon, className: `w-3.5 h-3.5 shrink-0 ${activeTab === item.id ? 'text-[#D4AF37]' : ''}` }),
            h('span', null, item.label)
          )
        )
      ),

      // Right: Database selector, ACTIVE pill, Theme toggle, Settings
      h('div', { className: 'flex items-center space-x-2 shrink-0' },
        h('div', { className: 'flex items-center space-x-1.5 bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] hover:border-[var(--champagne-border)] transition rounded-lg px-2.5 py-1.5' },
          h(Icon, { name: 'database', className: 'w-3.5 h-3.5 text-[var(--champagne)] shrink-0' }),
          h('span', { className: 'hidden 2xl:inline text-[9px] font-mono font-bold text-[var(--champagne-light,var(--champagne))] uppercase mr-1' }, 'DATABASE'),
          h('select', {
            id: 'db-selector',
            value: activeDb,
            onChange: (e) => { setActiveDb(e.target.value); setCurrentResult(null); setQueryState('idle'); setActiveQuery(null); },
            className: 'bg-transparent text-xs font-semibold text-[var(--text-primary)] outline-none cursor-pointer max-w-[120px] sm:max-w-[145px] truncate'
          }, visibleDatabases.map(db => h('option', { key: db.id, value: db.id }, db.name)))
        ),
        h('div', { className: 'hidden md:flex items-center space-x-1.5 bg-[var(--verified-bg)] border border-[var(--verified-border)] px-2.5 py-1.5 rounded-lg' },
          h('span', { className: 'w-1.5 h-1.5 rounded-full bg-[var(--verified)] animate-pulse-subtle' }),
          h('span', { className: 'text-[9px] font-mono font-bold text-[var(--verified)] uppercase' }, 'ACTIVE')
        ),
        h('button', {
          id: 'theme-toggle',
          type: 'button',
          onClick: toggleTheme,
          className: 'p-2 rounded-lg bg-[var(--bg-surface-soft)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] hover:border-[rgba(212,175,55,0.32)] text-[var(--champagne)] transition',
          title: theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'
        }, h(Icon, { name: theme === 'dark' ? 'sun' : 'moon', className: 'w-4 h-4' })),
        h('button', {
          id: 'settings-btn',
          type: 'button',
          onClick: () => setIsSettingsOpen(!isSettingsOpen),
          className: 'p-2 rounded-lg bg-[var(--bg-surface-soft)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] hover:border-[rgba(212,175,55,0.32)] text-[var(--text-secondary)] hover:text-[var(--champagne-light,var(--champagne))] transition',
          title: 'Settings'
        }, h(Icon, { name: 'settings', className: 'w-4 h-4' }))
      )
    ),

    // ── BODY ROW (calc(100vh - 60px)) ────────────────────────────────────────
    h('div', { className: 'app-body-row' },

      // Mobile sidebar backdrop (ASK only)
      activeTab === 'ask' && sidebarOpen && h('div', {
        onClick: () => setSidebarOpen(false),
        className: 'fixed inset-0 top-[60px] bg-black/50 z-40 lg:hidden'
      }),

      // ── CONTEXTUAL LEFT SIDEBAR (264px, ONLY ON ASK TAB) ──────────────────
      activeTab === 'ask' && h('aside', {
        className: `luxury-sidebar fixed lg:static top-[60px] left-0 z-50 lg:z-30 shrink-0 flex flex-col ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0 collapsed'
        }`
      },
        // + New Query Header
        h('div', { className: 'px-3.5 pt-4 pb-3 border-b border-[var(--border-subtle)] flex items-center gap-2' },
          h('button', {
            type: 'button',
            id: 'new-query-btn',
            onClick: handleNewQuery,
            className: 'btn-new-query flex-1 px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center space-x-2'
          },
            h(Icon, { name: 'plus', className: 'w-3.5 h-3.5' }),
            h('span', null, 'New Query')
          ),
          h('button', {
            type: 'button',
            onClick: () => setSidebarOpen(false),
            className: 'lg:hidden p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]',
            title: 'Close sidebar'
          }, h(Icon, { name: 'chevronLeft', className: 'w-4 h-4' }))
        ),

        // Pinned & Recent (Scrollable Middle Section)
        h('div', { className: 'flex-1 overflow-y-auto sidebar-scroll p-2.5 space-y-4' },
          // Pinned Queries
          pinnedQueries.length > 0 && h('div', { className: 'space-y-1' },
            h('div', { className: 'px-2 py-1 text-[9px] font-mono tracking-widest text-[var(--champagne)] uppercase font-bold' }, 'PINNED'),
            pinnedQueries.map((item, idx) =>
              h('div', {
                key: `pin-${idx}`,
                className: 'sidebar-history-item group flex items-center justify-between rounded-lg px-2 py-1.5 cursor-pointer'
              },
                h('button', {
                  type: 'button',
                  onClick: () => handleRestoreHistoryQuery(item),
                  className: 'flex items-center space-x-2 min-w-0 flex-1 text-left'
                },
                  h('span', { className: 'w-1.5 h-1.5 rounded-full bg-[var(--champagne)] shrink-0' }),
                  h('span', { className: 'text-xs text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] truncate' }, item.question)
                ),
                h('button', {
                  type: 'button',
                  onClick: (e) => { e.stopPropagation(); togglePinQuery(item); },
                  title: 'Unpin',
                  className: 'pin-action pinned p-1 text-[var(--champagne)] hover:text-[var(--text-primary)] shrink-0'
                }, h(Icon, { name: 'pin', className: 'w-3 h-3' }))
              )
            )
          ),

          // Recent History (deduplicated, most recent occurrence at top)
          h('div', { className: 'space-y-1' },
            h('div', { className: 'px-2 py-1 text-[9px] font-mono tracking-widest text-[var(--champagne-light,var(--champagne))] uppercase font-bold' }, 'RECENT'),
            dedupedRecentHistory.length === 0
              ? h('p', { className: 'px-2 py-1 text-[11px] text-[var(--text-muted)]' }, 'No recent queries')
              : dedupedRecentHistory.map((item, idx) => {
                  const isVerified = item.verification_status === 'VERIFIED' || item.verification_status === 'MOSTLY VERIFIED';
                  const pinned = isQueryPinned(item.question, item.database_id);
                  return h('div', {
                    key: item.id || `hist-${idx}`,
                    className: 'sidebar-history-item group flex items-center justify-between rounded-lg px-2 py-1.5 cursor-pointer'
                  },
                    h('button', {
                      type: 'button',
                      onClick: () => handleRestoreHistoryQuery(item),
                      className: 'flex items-center space-x-2 min-w-0 flex-1 text-left'
                    },
                      h('span', { className: `w-1.5 h-1.5 rounded-full shrink-0 ${isVerified ? 'bg-[var(--verified)]' : 'bg-[var(--danger)]'}` }),
                      h('span', { className: 'text-xs text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] truncate' }, item.question)
                    ),
                    h('button', {
                      type: 'button',
                      onClick: (e) => { e.stopPropagation(); togglePinQuery(item); },
                      title: pinned ? 'Unpin' : 'Pin query',
                      className: `pin-action ${pinned ? 'pinned text-[var(--champagne)]' : 'text-[var(--text-muted)] hover:text-[var(--champagne)]'} p-1 shrink-0`
                    }, h(Icon, { name: 'pin', className: 'w-3 h-3' }))
                  );
                })
          )
        )
      ),

      // ── RIGHT MAIN WORKSPACE ──────────────────────────────────────────────
      h('div', { className: 'main-area' },

      // ── MAIN CONTENT ──────────────────────────────────────────────────────
      h('main', { className: `flex-1 min-h-0 flex flex-col w-full ${activeTab === 'ask' ? '' : 'dashboard-canvas-scroll sidebar-scroll'}` },
        h('div', { className: activeTab === 'ask' ? 'flex-1 flex flex-col min-h-0 w-full' : 'dashboard-canvas-inner w-full' },

      // =======================================================================
      // ASK WORKSPACE (Locked 100vh ChatGPT / Gemini 2-Column Layout)
      // =======================================================================
      activeTab === 'ask' && h('div', { className: 'animate-entrance flex-1 flex flex-col min-h-0' },

        // Hidden CSV file input for query bar upload
        h('input', {
          ref: csvInputRef,
          type: 'file',
          accept: '.csv',
          onChange: handleCSVUpload,
          className: 'hidden'
        }),

        // Scrollable Center Area (ONLY this middle container scrolls)
        h('div', { ref: resultPanelRef, className: 'workspace-scroll sidebar-scroll' },
          h('div', { className: 'center-answer-container space-y-6' },

            // Empty / Idle State
            queryState === 'idle' && h('div', { className: 'min-h-[55vh] flex flex-col items-center justify-center py-8 space-y-6' },
              h('div', { className: 'text-center space-y-2' },
                h('h1', { className: 'font-serif-luxury text-2xl sm:text-3xl font-normal tracking-[0.06em] text-[var(--text-primary)]' }, 'Ask your database'),
                h('div', { className: 'inline-flex items-center space-x-2 text-xs font-mono text-[var(--text-muted)]' },
                  h(Icon, { name: 'database', className: 'w-3.5 h-3.5 text-[var(--champagne)]' }),
                  h('span', { className: 'text-[var(--text-secondary)] font-medium' }, activeDatabaseObj.name),
                  h('span', null, '·'),
                  h('span', null, `${schemaData?.tables?.length || 0} tables`)
                )
              ),

              // 2-Column Grid of Clickable Suggested Query Chips
              h('div', { className: 'w-full max-w-[720px] grid grid-cols-1 sm:grid-cols-2 gap-2.5' },
                curatedExamples.slice(0, 4).map((ex, idx) =>
                  h('button', {
                    key: idx,
                    type: 'button',
                    onClick: () => handleSendQuery(ex),
                    className: 'luxury-card-interactive text-left px-4 py-3 rounded-xl text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-between group'
                  },
                    h('span', { className: 'line-clamp-2 font-medium mr-2' }, ex),
                    h(Icon, { name: 'arrowUpRight', className: 'w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--champagne)] shrink-0' })
                  )
                )
              ),

              // Compact Demo Lab Pill Button
              h('button', {
                type: 'button',
                onClick: () => setShowDemoPopover(v => !v),
                className: 'inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-[var(--bg-surface-soft)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] hover:border-[var(--champagne-border)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--champagne)] transition'
              },
                h(Icon, { name: 'flask', className: 'w-3.5 h-3.5 text-[var(--champagne)]' }),
                h('span', null, 'Demo Lab'),
                h('span', { className: 'text-[10px] font-mono text-[var(--text-muted)]' }, `${((DEMO_SCENARIOS_BY_DB && DEMO_SCENARIOS_BY_DB[activeDb]) || curatedExamples).length}`)
              )
            ),

            // Loading
            queryState === 'loading' && h(LoadingPanel, { stage: analysisStage }),

            // Success or empty
            (queryState === 'success' || queryState === 'empty') && currentResult &&
              h(ResultPanel, {
                result: currentResult,
                activeQuery,
                exportCSV,
                exportJSON,
                showToast,
                theme,
                isPinned: isQueryPinned(activeQuery || currentResult.question, currentResult.database_id),
                onTogglePin: togglePinQuery
              }),

            // Error
            queryState === 'error' &&
              h(ErrorPanel, { message: queryError, onRetry: () => handleSendQuery(activeQuery) })
          )
        ),

        // Bottom-Docked Floating Prompt Bar (permanently pinned at bottom)
        h('div', { className: 'prompt-dock' },
          h('div', { className: 'w-full max-w-[820px] mx-auto space-y-2 relative' },

          // Demo Lab Popover (when toggled)
          showDemoPopover && h('div', { className: 'luxury-card rounded-2xl p-3 space-y-1.5 border border-[var(--champagne-border)] animate-entrance' },
            h('div', { className: 'flex items-center justify-between px-1 pb-1 border-b border-[var(--border-subtle)]' },
              h('span', { className: 'text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--champagne)]' }, `Demo Lab · ${activeDatabaseObj.name}`),
              h('button', { type: 'button', onClick: () => setShowDemoPopover(false), className: 'text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] px-1' }, '✕')
            ),
            h('div', { className: 'grid grid-cols-1 sm:grid-cols-2 gap-1.5' },
              ((DEMO_SCENARIOS_BY_DB && DEMO_SCENARIOS_BY_DB[activeDb]) || curatedExamples.map((q, i) => ({ label: `Scenario #${i + 1}`, query: q }))).map((d, i) =>
                h('button', {
                  key: i,
                  type: 'button',
                  onClick: () => { setShowDemoPopover(false); handleSendQuery(d.query, activeDb); },
                  className: 'text-left px-3 py-2 rounded-xl bg-[var(--bg-surface-soft)] hover:bg-[var(--bg-surface-hover)] border border-transparent hover:border-[var(--champagne-border)] transition text-xs'
                },
                  h('span', { className: 'block font-semibold text-[var(--champagne)] text-[10px] font-mono uppercase' }, d.label),
                  h('span', { className: 'block text-[var(--text-secondary)] truncate' }, d.query)
                )
              )
            )
          ),

          // Unobtrusive status & Demo Lab trigger strip right above the prompt bar
          h('div', { className: 'flex items-center justify-between px-2' },
            h('div', { className: 'flex items-center space-x-2' },
              h('button', {
                type: 'button',
                onClick: () => setShowDemoPopover(v => !v),
                className: `inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition ${
                  showDemoPopover
                    ? 'bg-[var(--champagne-dim)] border-[var(--champagne-border)] text-[var(--champagne)]'
                    : 'bg-[var(--bg-surface-soft)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--champagne)] hover:border-[var(--champagne-border)]'
                }`
              },
                h(Icon, { name: 'flask', className: 'w-3 h-3 text-[var(--champagne)]' }),
                h('span', null, 'Demo Lab')
              ),
              loadedCsvLabel && h('div', { className: 'inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-[var(--verified-bg)] border border-[var(--verified-border)] text-[11px] font-mono text-[var(--verified)] font-semibold' },
                h('span', { className: 'w-1.5 h-1.5 rounded-full bg-[var(--verified)]' }),
                h('span', null, `Loaded: ${loadedCsvLabel}`)
              )
            ),
            h('button', {
              type: 'button',
              onClick: () => setDirectSqlMode(v => !v),
              title: directSqlMode ? 'Switch to natural language' : 'Switch to direct SQL mode',
              className: `px-2 py-0.5 rounded-md text-[10px] font-mono transition ${
                directSqlMode
                  ? 'bg-[var(--champagne)] text-[#0F172A] font-bold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`
            }, directSqlMode ? 'SQL MODE' : 'NL → SQL')
          ),

          // Sleek Pill-Shaped Input Bar
          h('div', { className: `floating-prompt-bar rounded-full px-3 py-2 flex items-center space-x-2 ${isListening ? 'ring-2 ring-[var(--champagne)] border-[var(--champagne)]' : ''}` },
            h('button', {
              type: 'button',
              id: 'csv-upload-bar-btn',
              onClick: () => csvInputRef.current && csvInputRef.current.click(),
              title: 'Upload CSV',
              disabled: queryState === 'loading',
              className: 'p-2 rounded-full transition shrink-0 text-[var(--text-secondary)] hover:text-[var(--champagne)] hover:bg-[var(--bg-surface-soft)] disabled:opacity-40'
            }, h(Icon, { name: 'paperclip', className: 'w-4 h-4' })),

            h('input', {
              id: 'query-input',
              type: 'text',
              value: inputQuery,
              onChange: (e) => setInputQuery(e.target.value),
              onKeyDown: (e) => { if (e.key === 'Enter' && inputQuery.trim() && queryState !== 'loading') handleSendQuery(); },
              placeholder: isListening ? 'Listening...' : (directSqlMode ? 'Enter SELECT query...' : 'Ask your database anything...'),
              disabled: queryState === 'loading',
              className: 'flex-1 min-w-0 bg-transparent text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none font-medium px-1'
            }),

            h('button', {
              type: 'button',
              id: 'voice-input-btn',
              onClick: handleVoiceToggle,
              title: isListening ? 'Listening (Click to stop)' : 'Voice input',
              className: `p-2 rounded-full transition shrink-0 ${isListening ? 'bg-[var(--champagne-dim)] text-[var(--champagne)] border border-[var(--champagne-border)] animate-pulse' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-soft)]'}`
            },
              isListening
                ? h('div', { className: 'flex items-center space-x-0.5 px-0.5' },
                    h('span', { className: 'w-1 h-3 bg-[var(--champagne)] voice-bar-1 rounded animate-pulse' }),
                    h('span', { className: 'w-1 h-4 bg-[var(--champagne)] voice-bar-2 rounded animate-pulse' }),
                    h('span', { className: 'w-1 h-3 bg-[var(--champagne)] voice-bar-3 rounded animate-pulse' })
                  )
                : h(Icon, { name: 'mic', className: 'w-4 h-4' })
            ),

            h('button', {
              type: 'button',
              id: 'submit-query',
              onClick: () => handleSendQuery(),
              disabled: queryState === 'loading' || !inputQuery.trim(),
              className: 'btn-champagne p-2.5 rounded-full flex items-center justify-center shrink-0 disabled:opacity-40 disabled:cursor-not-allowed'
            },
              queryState === 'loading'
                ? h('span', { className: 'w-4 h-4 border-2 border-[#0F172A]/30 border-t-[#0F172A] rounded-full animate-spin' })
                : h(Icon, { name: 'send', className: 'w-4 h-4 text-[#0F172A]' })
            )
          )
        )
        )
      ),

      // =======================================================================
      // DATA LIBRARY
      // =======================================================================
      activeTab === 'explore' && h('div', { className: 'space-y-6 animate-entrance pb-8' },
        h('div', { className: 'flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4' },
          h('div', { className: 'space-y-1' },
            h('div', { className: 'flex items-center space-x-2' },
              h(Icon, { name: 'database', className: 'w-5 h-5 text-[var(--champagne)]' }),
              h('h2', { className: 'font-serif-luxury text-2xl font-normal text-[var(--text-primary)]' }, 'DATA LIBRARY')
            ),
            h('p', { className: 'text-xs font-mono text-[var(--text-secondary)]' },
              `${visibleDatabases.length} databases · ${Object.values(schemasByDb).reduce((acc, s) => acc + (s?.tables?.length || 0), 0)} tables indexed`
            )
          ),
          h('div', { className: 'flex flex-wrap items-center gap-2' },
            h('button', {
              type: 'button',
              onClick: () => setExploreFilterDb('all'),
              className: `px-3 py-1.5 rounded-xl text-xs font-semibold transition border ${
                exploreFilterDb === 'all'
                  ? 'bg-[var(--champagne-dim)] text-[var(--champagne-light,var(--champagne))] border-[var(--champagne-border)]'
                  : 'bg-[var(--bg-surface-soft)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-[rgba(212,175,55,0.32)]'
              }`
            }, `All (${visibleDatabases.length})`),
            visibleDatabases.map(db =>
              h('button', {
                key: db.id,
                type: 'button',
                onClick: () => { setExploreFilterDb(db.id); setActiveDb(db.id); },
                className: `px-3 py-1.5 rounded-xl text-xs font-semibold transition border ${
                  exploreFilterDb === db.id
                    ? 'bg-[var(--champagne-dim)] text-[var(--champagne-light,var(--champagne))] border-[var(--champagne-border)]'
                    : 'bg-[var(--bg-surface-soft)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-[rgba(212,175,55,0.32)]'
                }`
              }, db.name)
            )
          )
        ),
        h('div', { className: 'grid grid-cols-1 lg:grid-cols-2 gap-5' },
          visibleDatabases
            .filter(db => exploreFilterDb === 'all' || db.id === exploreFilterDb)
            .map(db => {
              const dbSchema = schemasByDb[db.id] || (activeDb === db.id ? schemaData : null);
              const tables = dbSchema?.tables || [];
              const totalRows = tables.reduce((sum, t) => sum + (Number(t.row_count) || 0), 0);
              const isSelected = activeDb === db.id;

              return h('div', {
                key: db.id,
                className: `luxury-card rounded-2xl p-5 space-y-4 ${isSelected ? 'ring-1 ring-[rgba(212,175,55,0.3)]' : ''}`
              },
                // Database Header
                h('div', { className: 'flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3.5' },
                  h('div', { className: 'flex items-start space-x-3 min-w-0' },
                    h('div', { className: 'p-2.5 rounded-xl bg-[var(--champagne-dim)] border border-[var(--champagne-border)] shrink-0' },
                      h(Icon, { name: 'database', className: 'w-4 h-4 text-[var(--champagne)]' })
                    ),
                    h('div', { className: 'min-w-0 space-y-1' },
                      h('div', { className: 'flex items-center space-x-2 flex-wrap' },
                        h('h3', { className: 'font-semibold text-sm text-[var(--text-primary)] truncate' }, db.name),
                        isSelected && h('span', { className: 'text-[9px] font-mono uppercase px-2 py-0.5 rounded-full bg-[var(--champagne-dim)] text-[var(--champagne-light,var(--champagne))] border border-[var(--champagne-border)] font-bold' }, 'Active')
                      ),
                      h('div', { className: 'flex items-center space-x-2 text-[11px] font-mono text-[var(--text-muted)]' },
                        h('span', { className: 'text-[var(--champagne-light,var(--champagne))]' }, db.id),
                        h('span', null, '·'),
                        h('span', null, dbSchema ? `${tables.length} tables` : 'Loading...'),
                        dbSchema && h('span', null, '·'),
                        dbSchema && h('span', null, `${totalRows.toLocaleString()} rows`)
                      )
                    )
                  ),
                  h('button', {
                    type: 'button',
                    onClick: () => { setActiveDb(db.id); setActiveTab('ask'); setCurrentResult(null); setQueryState('idle'); setActiveQuery(null); },
                    className: 'btn-ghost-luxury px-3 py-1.5 rounded-lg text-[11px] font-semibold shrink-0 flex items-center space-x-1'
                  },
                    h('span', null, 'Query'),
                    h(Icon, { name: 'arrowUpRight', className: 'w-3 h-3 text-[var(--champagne)]' })
                  )
                ),

                // Expandable Table & Column Schemas
                !dbSchema
                  ? h('div', { className: 'py-6 text-center text-xs font-mono text-[var(--text-muted)]' }, 'Loading schema...')
                  : h('div', { className: 'space-y-2' },
                      tables.map(table => {
                        const tKey = `${db.id}:${table.name}`;
                        const isExpanded = !!expandedTables[tKey];
                        return h('div', {
                          key: table.name,
                          className: 'rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-soft)] overflow-hidden accordion-gold-hover'
                        },
                          h('button', {
                            type: 'button',
                            onClick: () => setExpandedTables(prev => ({ ...prev, [tKey]: !prev[tKey] })),
                            className: 'w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-[var(--bg-surface-hover)] transition'
                          },
                            h('div', { className: 'flex items-center space-x-2 min-w-0' },
                              h(Icon, { name: 'table', className: 'w-3.5 h-3.5 text-[var(--champagne)] shrink-0' }),
                              h('span', { className: 'font-mono text-xs font-semibold text-[var(--text-primary)] truncate' }, table.name),
                              h('span', { className: 'text-[10px] font-mono text-[var(--text-muted)]' }, `(${table.columns.length} cols)`)
                            ),
                            h('div', { className: 'flex items-center space-x-2 shrink-0' },
                              h('span', { className: 'text-[10px] font-mono bg-[var(--bg-surface)] text-[var(--champagne-light,var(--champagne))] px-2 py-0.5 rounded border border-[var(--border-subtle)]' }, `${Number(table.row_count || 0).toLocaleString()} rows`),
                              h(Icon, { name: isExpanded ? 'chevronDown' : 'chevronRight', className: 'w-3.5 h-3.5 text-[var(--text-muted)]' })
                            )
                          ),
                          isExpanded && h('div', { className: 'border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]' },
                            h('table', { className: 'w-full text-left text-[11px] font-mono' },
                              h('thead', { className: 'gold-table-head uppercase tracking-wider' },
                                h('tr', null,
                                  h('th', { className: 'px-3 py-1.5 font-semibold text-[9px]' }, 'Column'),
                                  h('th', { className: 'px-3 py-1.5 font-semibold text-[9px]' }, 'Type'),
                                  h('th', { className: 'px-3 py-1.5 font-semibold text-[9px] text-right' }, 'Key')
                                )
                              ),
                              h('tbody', { className: 'divide-y divide-[var(--border-subtle)]' },
                                table.columns.map(col =>
                                  h('tr', { key: col.name, className: 'hover:bg-[var(--bg-surface-soft)] transition' },
                                    h('td', { className: 'px-3 py-1.5 text-[var(--text-primary)]' }, col.name),
                                    h('td', { className: 'px-3 py-1.5 text-[var(--text-muted)] text-[10px]' }, col.type),
                                    h('td', { className: 'px-3 py-1.5 text-right space-x-1' },
                                      col.is_primary_key && h('span', { className: 'badge-ps7 text-[9px] px-1.5 py-0.5 rounded' }, 'PK'),
                                      col.foreign_key && h('span', { className: 'badge-ps2 text-[9px] px-1.5 py-0.5 rounded' }, 'FK')
                                    )
                                  )
                                )
                              )
                            ),
                            table.sample_rows?.length > 0 && h('div', { className: 'p-2.5 border-t border-[var(--border-subtle)]' },
                              h('span', { className: 'text-[9px] font-mono text-[var(--champagne-light,var(--champagne))] uppercase font-semibold tracking-wider' }, 'SAMPLE ROW'),
                              h('pre', { className: 'mt-1 text-[10px] bg-[var(--bg-surface-soft)] p-2 rounded-lg text-[var(--text-secondary)] overflow-x-auto border border-[var(--border-subtle)] font-mono' },
                                JSON.stringify(table.sample_rows[0], null, 2)
                              )
                            )
                          )
                        );
                      })
                    )
              );
            })
        )
      ),

      // =======================================================================
      // AUDIT TRAIL
      // =======================================================================
      activeTab === 'history' && h('div', { className: 'space-y-5 animate-entrance' },
        h('div', { className: 'flex flex-wrap items-center justify-between gap-4' },
          h('div', { className: 'space-y-0.5' },
            h('h2', { className: 'font-serif-luxury text-2xl font-normal text-[var(--text-primary)]' }, 'AUDIT TRAIL'),
            h('p', { className: 'text-xs text-[var(--text-secondary)]' }, `${queryHistory.length} query records`)
          ),
          h('button', {
            onClick: async () => { await fetch(`${API_BASE}/api/history`, { method: "DELETE" }); fetchHistory(); showToast("Audit history cleared."); },
            className: 'btn-ghost-luxury px-4 py-2 rounded-xl text-xs font-semibold'
          }, 'Clear History')
        ),
        h('div', { className: 'luxury-card rounded-2xl overflow-hidden' },
          h('div', { className: 'overflow-x-auto' },
            h('table', { className: 'w-full text-left text-xs font-mono' },
              h('thead', { className: 'gold-table-head uppercase tracking-wider' },
                h('tr', null,
                  h('th', { className: 'p-3.5 font-semibold text-[10px]' }, 'Time'),
                  h('th', { className: 'p-3.5 font-semibold text-[10px]' }, 'Question'),
                  h('th', { className: 'p-3.5 font-semibold text-[10px]' }, 'SQL'),
                  h('th', { className: 'p-3.5 font-semibold text-[10px]' }, 'Status'),
                  h('th', { className: 'p-3.5 font-semibold text-[10px]' }, 'Score'),
                  h('th', { className: 'p-3.5 font-semibold text-[10px]' }, 'ms'),
                  h('th', { className: 'p-3.5 font-semibold text-[10px]' }, 'Rows')
                )
              ),
              h('tbody', { className: 'divide-y divide-[var(--border-subtle)] bg-[var(--bg-surface)]' },
                queryHistory.length === 0
                  ? h('tr', null, h('td', { colSpan: 7, className: 'p-8 text-center text-[var(--text-muted)] font-sans' }, 'No audit records yet.'))
                  : queryHistory.map(item =>
                      h('tr', { key: item.id, className: 'hover:bg-[var(--bg-surface-soft)] transition' },
                        h('td', { className: 'p-3.5 text-[var(--text-muted)] whitespace-nowrap text-[11px]' }, item.timestamp),
                        h('td', { className: 'p-3.5 text-[var(--text-primary)] font-sans max-w-xs truncate font-semibold text-[11px]' }, item.question),
                        h('td', { className: 'p-3.5 text-[var(--champagne)] max-w-xs truncate text-[11px]' }, item.sql || '—'),
                        h('td', { className: 'p-3.5' },
                          h('span', { className: `px-2 py-0.5 rounded text-[9px] font-bold ${item.verification_status === 'VERIFIED' ? 'badge-verified-luxury' : item.verification_status === 'NEEDS REVIEW' ? 'badge-warning-luxury' : 'badge-danger-luxury'}` },
                            item.verification_status || item.status
                          )
                        ),
                        h('td', { className: 'p-3.5 font-bold text-[var(--text-primary)] text-[11px]' }, item.reliability_score ? `${item.reliability_score}/100` : '—'),
                        h('td', { className: 'p-3.5 text-[var(--text-secondary)] text-[11px]' }, item.execution_time_ms),
                        h('td', { className: 'p-3.5 text-[var(--text-primary)] text-[11px]' }, item.row_count)
                      )
                    )
              )
            )
          )
        )
      ),

      // =======================================================================
      // VERIFICATION LAB
      // =======================================================================
      activeTab === 'hallucination' && h(HallucinationLabWorkspace, {
        activeDb,
        databases,
        showToast,
      }),

      SHOW_CLAIMS && activeTab === 'audit' && h(AuditAnswerWorkspace, {
        activeDb,
        databases: visibleDatabases,
        showToast,
      })

        )
      )
      )
    ),

    // ── SETTINGS MODAL ───────────────────────────────────────────────────────
    isSettingsOpen && h('div', { className: 'fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-6 animate-entrance' },
      h('div', { className: 'luxury-card rounded-2xl max-w-md w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto border border-[var(--border-medium)] shadow-2xl' },
        h('div', { className: 'flex items-center justify-between border-b border-[var(--border-subtle)] pb-4' },
          h('div', null,
            h('h3', { className: 'font-serif-luxury text-lg text-[var(--text-primary)]' }, 'CONFIGURATION'),
            h('p', { className: 'text-xs text-[var(--text-secondary)] mt-0.5' }, 'Engine settings, theme, verification tools')
          ),
          h('button', { onClick: () => setIsSettingsOpen(false), className: 'text-[var(--text-muted)] hover:text-[var(--text-primary)] p-2 rounded-lg bg-[var(--bg-surface-soft)] text-lg leading-none' }, '✕')
        ),

        h('form', {
          onSubmit: async (e) => {
            e.preventDefault();
            try {
              const r = await fetch(`${API_BASE}/api/settings`, {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ llm_provider: settingsData.llm_provider, gemini_api_key: settingsData.gemini_key_input || undefined, openai_api_key: settingsData.openai_key_input || undefined, model_name: settingsData.model_name })
              });
              if (r.ok) { showToast("Configuration saved."); fetchSettings(); setIsSettingsOpen(false); }
            } catch (err) { showToast(`Error: ${err.message}`); }
          },
          className: 'space-y-4 text-xs'
        },

          h('div', null,
            h('label', { className: 'block text-[var(--text-muted)] font-mono uppercase tracking-wider mb-2 font-semibold text-[10px]' }, 'Theme'),
            h('div', { className: 'grid grid-cols-2 gap-2' },
              [{ v: 'dark', icon: 'moon', label: 'Dark' }, { v: 'light', icon: 'sun', label: 'Light' }].map(t =>
                h('button', { key: t.v, type: 'button', onClick: () => setTheme(t.v), className: `p-2.5 rounded-xl border flex items-center justify-center space-x-2 text-xs font-semibold ${theme === t.v ? 'bg-[var(--champagne-dim)] border-[var(--champagne-border)] text-[var(--champagne)]' : 'bg-[var(--bg-surface-soft)] border-[var(--border-subtle)] text-[var(--text-secondary)]'}` },
                  h(Icon, { name: t.icon, className: 'w-3.5 h-3.5' }),
                  h('span', null, t.label)
                )
              )
            )
          ),

          h('div', null,
            h('label', { className: 'block text-[var(--text-muted)] font-mono uppercase tracking-wider mb-2 font-semibold text-[10px]' }, 'AI Engine'),
            h('select', { value: settingsData.llm_provider, onChange: e => setSettingsData({ ...settingsData, llm_provider: e.target.value }), className: 'w-full bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-[var(--text-primary)] outline-none focus:border-[var(--champagne)] font-medium' },
              h('option', { value: 'offline' }, 'Smart Heuristic Engine (100% Offline Local)'),
              h('option', { value: 'gemini' }, 'Google Gemini API'),
              h('option', { value: 'openai' }, 'OpenAI API'),
              h('option', { value: 'ollama' }, 'Local Ollama')
            )
          ),

          settingsData.llm_provider === 'offline' && h('div', { className: 'p-3 rounded-xl bg-[var(--verified-bg)] border border-[var(--verified-border)] text-xs text-[var(--verified)] flex items-center space-x-2' },
            h(Icon, { name: 'shieldCheck', className: 'w-4 h-4 shrink-0' }),
            h('span', null, '100% Offline Engine Active — No API keys or cloud connection required.')
          ),

          settingsData.llm_provider === 'gemini' && h('div', null,
            h('label', { className: 'block text-[var(--text-muted)] font-mono uppercase tracking-wider mb-2 font-semibold text-[10px]' }, 'Gemini API Key'),
            h('input', { type: 'password', placeholder: 'AIzaSy...', value: settingsData.gemini_key_input, onChange: e => setSettingsData({ ...settingsData, gemini_key_input: e.target.value }), className: 'w-full bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-[var(--text-primary)] outline-none focus:border-[var(--champagne)] font-mono' })
          ),

          settingsData.llm_provider === 'openai' && h('div', null,
            h('label', { className: 'block text-[var(--text-muted)] font-mono uppercase tracking-wider mb-2 font-semibold text-[10px]' }, 'OpenAI API Key'),
            h('input', { type: 'password', placeholder: 'sk-...', value: settingsData.openai_key_input, onChange: e => setSettingsData({ ...settingsData, openai_key_input: e.target.value }), className: 'w-full bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-[var(--text-primary)] outline-none focus:border-[var(--champagne)] font-mono' })
          ),

          h('button', { type: 'submit', className: 'btn-champagne w-full py-2.5 rounded-xl font-bold' }, 'Save Configuration'),

          h('div', { className: 'pt-2' },
            h('button', {
              type: 'button',
              onClick: () => { setActiveTab('hallucination'); setIsSettingsOpen(false); },
              className: 'w-full py-2.5 px-3 rounded-xl border border-[var(--champagne-border)] bg-[var(--champagne-dim)] text-[var(--champagne)] font-semibold text-xs flex items-center justify-center space-x-2 hover:bg-[var(--champagne-border)] transition'
            },
              h(Icon, { name: 'shieldZap', className: 'w-3.5 h-3.5' }),
              h('span', null, 'Open Hallucination Lab')
            )
          )
        ),

        // CSV upload
        h('div', { className: 'pt-4 border-t border-[var(--border-subtle)] space-y-3' },
          h('span', { className: 'text-[10px] font-mono text-[var(--text-muted)] uppercase block font-semibold' }, 'IMPORT CSV DATASET'),
          h('div', { className: 'border border-dashed border-[var(--border-medium)] rounded-xl p-5 text-center space-y-2 bg-[var(--bg-surface-soft)]' },
            h(Icon, { name: 'upload', className: 'w-6 h-6 text-[var(--champagne)] mx-auto' }),
            h('p', { className: 'text-xs text-[var(--text-primary)] font-medium' }, 'Upload any CSV file as a queryable table'),
            h('input', { type: 'file', accept: '.csv', onChange: handleCSVUpload, className: 'text-xs text-[var(--text-muted)] file:mr-2 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:bg-[var(--bg-surface)] file:text-[var(--champagne)] cursor-pointer' })
          ),
          uploadStatus && h('p', { className: 'text-xs bg-[var(--bg-surface-soft)] p-3 rounded-xl text-[var(--champagne)] font-mono' }, uploadStatus)
        )
      )
    )
  );
}

// Bootstrap
const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(h(App));
