export const BELAGAVI_CENTER = [15.8497, 74.4977];

export const WARDS = [
  { name: 'Ward 14 - Tilakwadi', lat: 15.8342, lng: 74.5048 },
  { name: 'Ward 22 - Shahapur', lat: 15.8445, lng: 74.5162 },
  { name: 'Ward 08 - Camp', lat: 15.8548, lng: 74.5015 },
  { name: 'Ward 31 - Sadashiv Nagar', lat: 15.8665, lng: 74.512 },
  { name: 'Ward 42 - Vadgaon', lat: 15.8295, lng: 74.521 },
  { name: 'Ward 19 - Angol', lat: 15.822, lng: 74.5025 },
  { name: 'Ward 05 - Rani Channamma Circle', lat: 15.8598, lng: 74.5138 },
  { name: 'Ward 48 - Udyambag', lat: 15.818, lng: 74.4925 },
];

export const CATEGORIES = {
  Potholes: { department: 'Engineering & PWD Cell', sla: 72, color: '#EA580C' },
  Garbage: { department: 'Solid Waste Management', sla: 24, color: '#65A30D' },
  'Water Leak': { department: 'KUWSDB Water Supply', sla: 48, color: '#0284C7' },
  Streetlight: { department: 'Electrical Wing (BCC/HESCOM)', sla: 36, color: '#CA8A04' },
  Drainage: { department: 'Underground Drainage (UGD) Cell', sla: 48, color: '#7C3AED' },
};

export const DEPARTMENTS = Object.values(CATEGORIES).map((c) => c.department);
export const STATUSES = ['Classified', 'In Progress', 'Resolved'];
export const STAGES = ['Filed', 'Classified & Assigned', 'In Progress', 'Resolved'];
export const stageIndex = (status) => (status === 'Resolved' ? 3 : status === 'In Progress' ? 2 : 1);
