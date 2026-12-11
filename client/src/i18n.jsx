import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export const LANGS = [
  { id: 'en', label: 'English', speech: 'en-IN' },
  { id: 'kn', label: 'ಕನ್ನಡ', speech: 'kn-IN' },
  { id: 'hi', label: 'हिन्दी', speech: 'hi-IN' },
];

const en = {
  'nav.home': 'Home', 'nav.file': 'File Complaint', 'nav.mine': 'My Complaints', 'nav.track': 'Track Status', 'nav.map': 'Public Map', 'nav.admin': 'Admin Dashboard',
  'hero.title': 'Empowering Belagavi Citizens. Enabling Transparent Governance.',
  'hero.sub': 'Report potholes, garbage, water leaks, broken streetlights and drainage problems. Every complaint gets a public ticket ID, a responsible department and a deadline.',
  'hero.cta': 'File a Complaint', 'hero.trackPh': 'Track Ticket ID (BGM-2026-XXX)', 'hero.track': 'Track',
  'kpi.total': 'Total Filed', 'kpi.resolved': 'Resolved', 'kpi.progress': 'In Progress', 'kpi.pending': 'Pending Review',
  'how.title': 'How It Works',
  'how.1.t': 'File & Pin Issue', 'how.1.d': 'Describe the problem, choose your ward and drop a pin on the map.',
  'how.2.t': 'AI Auto-Classification', 'how.2.d': 'The issue is categorised, prioritised and sent to the right BCC department.',
  'how.3.t': 'Track via Unique ID', 'how.3.d': 'Use your BGM-2026 ticket ID to see progress. No login needed.',
  'how.4.t': 'Verified Resolution', 'how.4.d': 'Officers upload an after-work photo before a ticket can be closed.',
  'snap.title': 'Recent Belagavi Complaint Snapshots', 'snap.filed': 'Filed',
  'status.Classified': 'Pending review', 'status.In Progress': 'In Progress', 'status.Resolved': 'Resolved',
  'stage.0': 'Filed', 'stage.1': 'Classified & Assigned', 'stage.2': 'In Progress', 'stage.3': 'Resolved',
  'cat.Potholes': 'Potholes', 'cat.Garbage': 'Garbage', 'cat.Water Leak': 'Water Leak', 'cat.Streetlight': 'Streetlight', 'cat.Drainage': 'Drainage',
  'file.title': 'File a Complaint', 'file.sub': 'Tell us what is wrong and where. You get a ticket ID right away and an SMS on your registered mobile number.',
  'file.name': 'Citizen Full Name', 'file.mobile': 'Email address', 'file.mobileHint': 'Status updates are emailed here.',
  'file.ward': 'Belagavi Ward', 'file.selectWard': 'Select ward...', 'file.wardHint': 'Choosing a ward moves the map and drops a pin at its centre.',
  'file.landmark': 'Landmark / Street (optional)', 'file.issueTitle': 'Issue Title', 'file.desc': 'Description', 'file.photo': 'Before Photo (optional)',
  'file.submit': 'Submit Complaint', 'file.submitting': 'Filing complaint...', 'file.pin': 'Drop a pin on the issue', 'file.pinHint': 'Click anywhere on the map to move the pin to the exact spot.',
  'file.useLoc': 'Use my current location', 'file.locating': 'Finding your location...', 'file.voice': 'Speak', 'file.listening': 'Listening... tap to stop', 'file.speakIn': 'Speak in',
  'ai.preview': 'Live AI Preview', 'ai.hint': 'Start typing the title and description to see the category, department and priority.',
  'dup.title': 'A similar complaint is already open nearby', 'dup.note': 'If this is your problem, support it instead of filing a new complaint. It helps officers see how many people are affected.',
  'dup.support': 'Support this instead', 'dup.view': 'View', 'dup.away': 'm away',
  'track.title': 'Track Your Complaint', 'track.sub': 'Enter the ticket ID you received. No login needed.', 'track.btn': 'Track',
  'track.before': 'Before photo', 'track.after': 'After-resolution proof', 'track.details': 'Ticket details', 'track.sla': 'SLA countdown', 'track.sms': 'Notification log', 'track.remarks': 'Officer remarks', 'track.try': 'Try',
  'mine.title': 'My Complaints', 'mine.sub': 'Complaints you filed appear here automatically and update live.',
  'mine.empty': 'No complaints yet', 'mine.emptySub': 'File a complaint and it will show up here so you can follow it.',
  'mine.add': 'Add an existing ticket ID', 'mine.login': 'Log in to see all your complaints', 'mine.loginSub': 'Verify your email with a one-time code to see every complaint filed with it, on any device.',
  'mine.loggedIn': 'Logged in as', 'mine.remove': 'Remove', 'mine.details': 'View full details', 'mine.deviceOnly': 'Showing complaints saved on this device.',
  'map.title': 'Public Issue Map', 'map.sub': 'See what has already been reported across Belagavi. Support an issue that affects you too.',
  'map.showResolved': 'Show resolved', 'map.top': 'Most supported open issues', 'map.track': 'Track', 'map.shown': 'issues shown',
  'support.btn': 'Me too', 'support.done': 'You support this', 'support.yours': 'Your complaint', 'support.count': '{n} citizens affected',
  'fb.title': 'Your feedback', 'fb.rate': 'How well was this resolved?', 'fb.comment': 'Comment (required to reopen)', 'fb.send': 'Send rating', 'fb.reopen': 'Not fixed, reopen',
  'fb.thanks': 'Thank you! Your rating was recorded.', 'fb.login': 'Is this your complaint? Log in to rate it or reopen it.', 'fb.only': 'Only the citizen who filed this complaint can rate or reopen it.', 'fb.reopened': 'Reopened {n} time(s). Reason',
  'login.title': 'Log in with mobile OTP', 'login.sub': 'We send a 6-digit code to your email address.', 'login.mobile': 'Email address', 'login.send': 'Send code',
  'login.otp': 'Enter code', 'login.verify': 'Verify and log in', 'login.resend': 'Resend code', 'login.demo': 'Demo mode: no email service is connected, so your code is shown here', 'login.logout': 'Log out',
  'common.cancel': 'Cancel',
  'auth.citizen': 'Citizen', 'auth.admin': 'Admin', 'auth.captcha': 'Captcha', 'auth.refresh': 'Refresh', 'auth.guest': 'Continue without logging in', 'auth.loginBtn': 'Login', 'auth.change': 'Change',
  'nav.login': 'Login', 'login.pageTitle': 'Login', 'login.pageSub': 'Citizens log in with a mobile OTP. Officers and admins log in with the admin passcode.',
  'login.citizens': 'Citizens', 'login.citizensSub': 'See all your complaints on any device, support issues, rate and reopen.',
  'login.admins': 'Admin / Officers', 'login.adminsSub': 'Manage tickets, update status and upload proof photos.',
  'login.passcode': 'Admin passcode', 'login.adminBtn': 'Log in as admin', 'login.openDash': 'Open dashboard', 'login.openMine': 'Go to My Complaints', 'login.loggedAs': 'Logged in as',
};

const kn = {
  'nav.home': 'ಮುಖಪುಟ', 'nav.file': 'ದೂರು ಸಲ್ಲಿಸಿ', 'nav.mine': 'ನನ್ನ ದೂರುಗಳು', 'nav.track': 'ಸ್ಥಿತಿ ಪರಿಶೀಲಿಸಿ', 'nav.map': 'ಸಾರ್ವಜನಿಕ ನಕ್ಷೆ', 'nav.admin': 'ಆಡಳಿತ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
  'hero.title': 'ಬೆಳಗಾವಿ ನಾಗರಿಕರಿಗೆ ಸಬಲೀಕರಣ. ಪಾರದರ್ಶಕ ಆಡಳಿತಕ್ಕೆ ಚಾಲನೆ.',
  'hero.sub': 'ರಸ್ತೆ ಗುಂಡಿ, ಕಸ, ನೀರಿನ ಸೋರಿಕೆ, ಕೆಟ್ಟ ಬೀದಿ ದೀಪ ಮತ್ತು ಚರಂಡಿ ಸಮಸ್ಯೆಗಳನ್ನು ವರದಿ ಮಾಡಿ. ಪ್ರತಿ ದೂರಿಗೂ ಟಿಕೆಟ್ ಐಡಿ, ಜವಾಬ್ದಾರಿಯುತ ಇಲಾಖೆ ಮತ್ತು ಗಡುವು ಸಿಗುತ್ತದೆ.',
  'hero.cta': 'ದೂರು ಸಲ್ಲಿಸಿ', 'hero.trackPh': 'ಟಿಕೆಟ್ ಐಡಿ ಹುಡುಕಿ (BGM-2026-XXX)', 'hero.track': 'ಹುಡುಕಿ',
  'kpi.total': 'ಒಟ್ಟು ಸಲ್ಲಿಕೆ', 'kpi.resolved': 'ಪರಿಹಾರವಾದವು', 'kpi.progress': 'ಪ್ರಗತಿಯಲ್ಲಿವೆ', 'kpi.pending': 'ಪರಿಶೀಲನೆ ಬಾಕಿ',
  'how.title': 'ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ',
  'how.1.t': 'ದೂರು ಸಲ್ಲಿಸಿ, ಸ್ಥಳ ಗುರುತಿಸಿ', 'how.1.d': 'ಸಮಸ್ಯೆಯನ್ನು ವಿವರಿಸಿ, ನಿಮ್ಮ ವಾರ್ಡ್ ಆಯ್ಕೆಮಾಡಿ ಮತ್ತು ನಕ್ಷೆಯಲ್ಲಿ ಪಿನ್ ಇಡಿ.',
  'how.2.t': 'AI ಸ್ವಯಂ ವರ್ಗೀಕರಣ', 'how.2.d': 'ಸಮಸ್ಯೆಯನ್ನು ವರ್ಗೀಕರಿಸಿ, ಆದ್ಯತೆ ನಿಗದಿಪಡಿಸಿ ಸರಿಯಾದ ಬಿಸಿಸಿ ಇಲಾಖೆಗೆ ಕಳುಹಿಸಲಾಗುತ್ತದೆ.',
  'how.3.t': 'ಅನನ್ಯ ಐಡಿ ಮೂಲಕ ಟ್ರ್ಯಾಕ್ ಮಾಡಿ', 'how.3.d': 'ನಿಮ್ಮ BGM-2026 ಟಿಕೆಟ್ ಐಡಿ ಬಳಸಿ ಪ್ರಗತಿ ನೋಡಿ. ಲಾಗಿನ್ ಬೇಕಿಲ್ಲ.',
  'how.4.t': 'ದೃಢೀಕೃತ ಪರಿಹಾರ', 'how.4.d': 'ಕೆಲಸ ಮುಗಿದ ನಂತರದ ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಆದ ಮೇಲೆಯೇ ಟಿಕೆಟ್ ಮುಚ್ಚಲಾಗುತ್ತದೆ.',
  'snap.title': 'ಬೆಳಗಾವಿಯ ಇತ್ತೀಚಿನ ದೂರುಗಳು', 'snap.filed': 'ಸಲ್ಲಿಸಿದ್ದು',
  'status.Classified': 'ಪರಿಶೀಲನೆ ಬಾಕಿ', 'status.In Progress': 'ಪ್ರಗತಿಯಲ್ಲಿದೆ', 'status.Resolved': 'ಪರಿಹಾರವಾಗಿದೆ',
  'stage.0': 'ಸಲ್ಲಿಕೆ', 'stage.1': 'ವರ್ಗೀಕರಣ ಮತ್ತು ನಿಯೋಜನೆ', 'stage.2': 'ಪ್ರಗತಿಯಲ್ಲಿ', 'stage.3': 'ಪರಿಹಾರ',
  'cat.Potholes': 'ರಸ್ತೆ ಗುಂಡಿ', 'cat.Garbage': 'ಕಸ', 'cat.Water Leak': 'ನೀರಿನ ಸೋರಿಕೆ', 'cat.Streetlight': 'ಬೀದಿ ದೀಪ', 'cat.Drainage': 'ಚರಂಡಿ',
  'file.title': 'ದೂರು ಸಲ್ಲಿಸಿ', 'file.sub': 'ಏನು ತೊಂದರೆ ಮತ್ತು ಎಲ್ಲಿ ಎಂದು ತಿಳಿಸಿ. ತಕ್ಷಣ ಟಿಕೆಟ್ ಐಡಿ ಮತ್ತು ನಿಮ್ಮ ಮೊಬೈಲ್‌ಗೆ SMS ಸಿಗುತ್ತದೆ.',
  'file.name': 'ನಾಗರಿಕರ ಪೂರ್ಣ ಹೆಸರು', 'file.mobile': 'ಇಮೇಲ್ ವಿಳಾಸ', 'file.mobileHint': 'ಸ್ಥಿತಿ ಅಪ್‌ಡೇಟ್‌ಗಳು ಈ ಇಮೇಲ್‌ಗೆ ಬರುತ್ತವೆ.',
  'file.ward': 'ಬೆಳಗಾವಿ ವಾರ್ಡ್', 'file.selectWard': 'ವಾರ್ಡ್ ಆಯ್ಕೆಮಾಡಿ...', 'file.wardHint': 'ವಾರ್ಡ್ ಆಯ್ಕೆ ಮಾಡಿದರೆ ನಕ್ಷೆ ಅಲ್ಲಿಗೆ ಹೋಗಿ ಪಿನ್ ಬೀಳುತ್ತದೆ.',
  'file.landmark': 'ಗುರುತು / ರಸ್ತೆ (ಐಚ್ಛಿಕ)', 'file.issueTitle': 'ಸಮಸ್ಯೆಯ ಶೀರ್ಷಿಕೆ', 'file.desc': 'ವಿವರಣೆ', 'file.photo': 'ಮೊದಲಿನ ಫೋಟೋ (ಐಚ್ಛಿಕ)',
  'file.submit': 'ದೂರು ಸಲ್ಲಿಸಿ', 'file.submitting': 'ದೂರು ಸಲ್ಲಿಸಲಾಗುತ್ತಿದೆ...', 'file.pin': 'ಸಮಸ್ಯೆಯ ಸ್ಥಳದಲ್ಲಿ ಪಿನ್ ಇಡಿ', 'file.pinHint': 'ನಿಖರ ಸ್ಥಳಕ್ಕೆ ಪಿನ್ ಸರಿಸಲು ನಕ್ಷೆಯ ಮೇಲೆ ಒತ್ತಿ.',
  'file.useLoc': 'ನನ್ನ ಈಗಿನ ಸ್ಥಳ ಬಳಸಿ', 'file.locating': 'ನಿಮ್ಮ ಸ್ಥಳ ಹುಡುಕಲಾಗುತ್ತಿದೆ...', 'file.voice': 'ಮಾತನಾಡಿ', 'file.listening': 'ಕೇಳುತ್ತಿದೆ... ನಿಲ್ಲಿಸಲು ಒತ್ತಿ', 'file.speakIn': 'ಮಾತನಾಡುವ ಭಾಷೆ',
  'ai.preview': 'ಲೈವ್ AI ಮುನ್ನೋಟ', 'ai.hint': 'ವರ್ಗ, ಇಲಾಖೆ ಮತ್ತು ಆದ್ಯತೆ ನೋಡಲು ಶೀರ್ಷಿಕೆ ಮತ್ತು ವಿವರಣೆ ಬರೆಯಿರಿ.',
  'dup.title': 'ಹತ್ತಿರದಲ್ಲಿ ಇದೇ ರೀತಿಯ ದೂರು ಈಗಾಗಲೇ ಇದೆ', 'dup.note': 'ಇದು ನಿಮ್ಮ ಸಮಸ್ಯೆಯೇ ಆಗಿದ್ದರೆ ಹೊಸ ದೂರು ಸಲ್ಲಿಸುವ ಬದಲು ಅದನ್ನು ಬೆಂಬಲಿಸಿ. ಎಷ್ಟು ಜನ ಬಾಧಿತರು ಎಂದು ಅಧಿಕಾರಿಗಳಿಗೆ ತಿಳಿಯುತ್ತದೆ.',
  'dup.support': 'ಇದನ್ನೇ ಬೆಂಬಲಿಸಿ', 'dup.view': 'ವೀಕ್ಷಿಸಿ', 'dup.away': 'ಮೀ ದೂರ',
  'track.title': 'ನಿಮ್ಮ ದೂರನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ', 'track.sub': 'ನಿಮಗೆ ಸಿಕ್ಕ ಟಿಕೆಟ್ ಐಡಿ ನಮೂದಿಸಿ. ಲಾಗಿನ್ ಬೇಕಿಲ್ಲ.', 'track.btn': 'ಹುಡುಕಿ',
  'track.before': 'ಮೊದಲಿನ ಫೋಟೋ', 'track.after': 'ಪರಿಹಾರದ ನಂತರದ ಸಾಕ್ಷ್ಯ', 'track.details': 'ಟಿಕೆಟ್ ವಿವರಗಳು', 'track.sla': 'ಗಡುವಿನ ಕೌಂಟ್‌ಡೌನ್', 'track.sms': 'ಸೂಚನೆಗಳ ಲಾಗ್', 'track.remarks': 'ಅಧಿಕಾರಿಯ ಟಿಪ್ಪಣಿ', 'track.try': 'ಪ್ರಯತ್ನಿಸಿ',
  'mine.title': 'ನನ್ನ ದೂರುಗಳು', 'mine.sub': 'ನೀವು ಸಲ್ಲಿಸಿದ ದೂರುಗಳು ಇಲ್ಲಿ ತಾನಾಗಿ ಕಾಣಿಸುತ್ತವೆ ಮತ್ತು ಲೈವ್ ಆಗಿ ಅಪ್‌ಡೇಟ್ ಆಗುತ್ತವೆ.',
  'mine.empty': 'ಇನ್ನೂ ದೂರುಗಳಿಲ್ಲ', 'mine.emptySub': 'ದೂರು ಸಲ್ಲಿಸಿದರೆ ಅದು ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ.',
  'mine.add': 'ಈಗಿರುವ ಟಿಕೆಟ್ ಐಡಿ ಸೇರಿಸಿ', 'mine.login': 'ನಿಮ್ಮ ಎಲ್ಲಾ ದೂರುಗಳನ್ನು ನೋಡಲು ಲಾಗಿನ್ ಮಾಡಿ', 'mine.loginSub': 'ಒಮ್ಮೆ ಬಳಸುವ ಕೋಡ್ ಮೂಲಕ ಇಮೇಲ್ ಪರಿಶೀಲಿಸಿದರೆ, ಯಾವುದೇ ಸಾಧನದಲ್ಲಿ ಆ ಇಮೇಲ್‌ನ ಎಲ್ಲಾ ದೂರುಗಳು ಕಾಣುತ್ತವೆ.',
  'mine.loggedIn': 'ಲಾಗಿನ್ ಆಗಿರುವುದು', 'mine.remove': 'ತೆಗೆದುಹಾಕಿ', 'mine.details': 'ಪೂರ್ಣ ವಿವರ ನೋಡಿ', 'mine.deviceOnly': 'ಈ ಸಾಧನದಲ್ಲಿ ಉಳಿಸಿದ ದೂರುಗಳನ್ನು ತೋರಿಸಲಾಗುತ್ತಿದೆ.',
  'map.title': 'ಸಾರ್ವಜನಿಕ ಸಮಸ್ಯೆ ನಕ್ಷೆ', 'map.sub': 'ಬೆಳಗಾವಿಯಲ್ಲಿ ಈಗಾಗಲೇ ವರದಿಯಾದ ಸಮಸ್ಯೆಗಳನ್ನು ನೋಡಿ. ನಿಮಗೂ ಬಾಧಿಸುವ ಸಮಸ್ಯೆಯನ್ನು ಬೆಂಬಲಿಸಿ.',
  'map.showResolved': 'ಪರಿಹಾರವಾದವುಗಳನ್ನೂ ತೋರಿಸಿ', 'map.top': 'ಅತಿ ಹೆಚ್ಚು ಬೆಂಬಲ ಪಡೆದ ಬಾಕಿ ಸಮಸ್ಯೆಗಳು', 'map.track': 'ಟ್ರ್ಯಾಕ್', 'map.shown': 'ಸಮಸ್ಯೆಗಳು',
  'support.btn': 'ನನಗೂ ಇದೇ ಸಮಸ್ಯೆ', 'support.done': 'ನೀವು ಬೆಂಬಲಿಸಿದ್ದೀರಿ', 'support.yours': 'ನಿಮ್ಮ ದೂರು', 'support.count': '{n} ನಾಗರಿಕರು ಬಾಧಿತರು',
  'fb.title': 'ನಿಮ್ಮ ಅಭಿಪ್ರಾಯ', 'fb.rate': 'ಈ ಪರಿಹಾರ ಎಷ್ಟು ಚೆನ್ನಾಗಿತ್ತು?', 'fb.comment': 'ಟಿಪ್ಪಣಿ (ಮರುತೆರೆಯಲು ಕಡ್ಡಾಯ)', 'fb.send': 'ರೇಟಿಂಗ್ ಕಳುಹಿಸಿ', 'fb.reopen': 'ಸರಿಯಾಗಿಲ್ಲ, ಮರುತೆರೆಯಿರಿ',
  'fb.thanks': 'ಧನ್ಯವಾದಗಳು! ನಿಮ್ಮ ರೇಟಿಂಗ್ ದಾಖಲಾಗಿದೆ.', 'fb.login': 'ಇದು ನಿಮ್ಮ ದೂರೇ? ರೇಟ್ ಮಾಡಲು ಅಥವಾ ಮರುತೆರೆಯಲು ಲಾಗಿನ್ ಮಾಡಿ.', 'fb.only': 'ದೂರು ಸಲ್ಲಿಸಿದ ನಾಗರಿಕರು ಮಾತ್ರ ರೇಟ್ ಮಾಡಬಹುದು ಅಥವಾ ಮರುತೆರೆಯಬಹುದು.', 'fb.reopened': '{n} ಬಾರಿ ಮರುತೆರೆಯಲಾಗಿದೆ. ಕಾರಣ',
  'login.title': 'ಮೊಬೈಲ್ OTP ಮೂಲಕ ಲಾಗಿನ್', 'login.sub': 'ನಿಮ್ಮ ಇಮೇಲ್‌ಗೆ 6 ಅಂಕಿಯ ಕೋಡ್ ಕಳುಹಿಸುತ್ತೇವೆ.', 'login.mobile': 'ಇಮೇಲ್ ವಿಳಾಸ', 'login.send': 'ಕೋಡ್ ಕಳುಹಿಸಿ',
  'login.otp': 'ಕೋಡ್ ನಮೂದಿಸಿ', 'login.verify': 'ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಲಾಗಿನ್ ಮಾಡಿ', 'login.resend': 'ಕೋಡ್ ಮತ್ತೆ ಕಳುಹಿಸಿ', 'login.demo': 'ಡೆಮೊ ಮೋಡ್: ಇಮೇಲ್ ಸೇವೆ ಸಂಪರ್ಕಿಸಿಲ್ಲ, ಆದ್ದರಿಂದ ನಿಮ್ಮ ಕೋಡ್ ಇಲ್ಲಿ ತೋರಿಸಲಾಗಿದೆ', 'login.logout': 'ಲಾಗೌಟ್',
  'common.cancel': 'ರದ್ದುಮಾಡಿ',
  'auth.citizen': 'ನಾಗರಿಕ', 'auth.admin': 'ಆಡಳಿತ', 'auth.captcha': 'ಕ್ಯಾಪ್ಚಾ', 'auth.refresh': 'ರಿಫ್ರೆಶ್', 'auth.guest': 'ಲಾಗಿನ್ ಇಲ್ಲದೆ ಮುಂದುವರಿಯಿರಿ', 'auth.loginBtn': 'ಲಾಗಿನ್', 'auth.change': 'ಬದಲಿಸಿ',
  'nav.login': 'ಲಾಗಿನ್', 'login.pageTitle': 'ಲಾಗಿನ್', 'login.pageSub': 'ನಾಗರಿಕರು ಮೊಬೈಲ್ OTP ಮೂಲಕ ಲಾಗಿನ್ ಮಾಡಿ. ಅಧಿಕಾರಿಗಳು ಮತ್ತು ಆಡಳಿತಗಾರರು ಪಾಸ್‌ಕೋಡ್ ಮೂಲಕ ಲಾಗಿನ್ ಮಾಡಿ.',
  'login.citizens': 'ನಾಗರಿಕರು', 'login.citizensSub': 'ಯಾವುದೇ ಸಾಧನದಲ್ಲಿ ನಿಮ್ಮ ಎಲ್ಲಾ ದೂರುಗಳನ್ನು ನೋಡಿ, ಸಮಸ್ಯೆಗಳನ್ನು ಬೆಂಬಲಿಸಿ, ರೇಟ್ ಮಾಡಿ ಅಥವಾ ಮರುತೆರೆಯಿರಿ.',
  'login.admins': 'ಆಡಳಿತ / ಅಧಿಕಾರಿಗಳು', 'login.adminsSub': 'ಟಿಕೆಟ್‌ಗಳನ್ನು ನಿರ್ವಹಿಸಿ, ಸ್ಥಿತಿ ಬದಲಿಸಿ ಮತ್ತು ಸಾಕ್ಷ್ಯ ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.',
  'login.passcode': 'ಆಡಳಿತ ಪಾಸ್‌ಕೋಡ್', 'login.adminBtn': 'ಆಡಳಿತಗಾರರಾಗಿ ಲಾಗಿನ್', 'login.openDash': 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯಿರಿ', 'login.openMine': 'ನನ್ನ ದೂರುಗಳಿಗೆ ಹೋಗಿ', 'login.loggedAs': 'ಲಾಗಿನ್ ಆಗಿರುವುದು',
};

const hi = {
  'nav.home': 'होम', 'nav.file': 'शिकायत दर्ज करें', 'nav.mine': 'मेरी शिकायतें', 'nav.track': 'स्थिति देखें', 'nav.map': 'सार्वजनिक नक्शा', 'nav.admin': 'एडमिन डैशबोर्ड',
  'hero.title': 'बेलगावी के नागरिकों को सशक्त बनाना। पारदर्शी शासन को संभव बनाना।',
  'hero.sub': 'गड्ढे, कचरा, पानी का रिसाव, खराब स्ट्रीटलाइट और ड्रेनेज की समस्याएँ दर्ज करें। हर शिकायत को टिकट आईडी, ज़िम्मेदार विभाग और समय-सीमा मिलती है।',
  'hero.cta': 'शिकायत दर्ज करें', 'hero.trackPh': 'टिकट आईडी खोजें (BGM-2026-XXX)', 'hero.track': 'खोजें',
  'kpi.total': 'कुल दर्ज', 'kpi.resolved': 'हल हुईं', 'kpi.progress': 'प्रगति में', 'kpi.pending': 'समीक्षा लंबित',
  'how.title': 'यह कैसे काम करता है',
  'how.1.t': 'शिकायत दर्ज करें, जगह चुनें', 'how.1.d': 'समस्या बताएँ, अपना वार्ड चुनें और नक्शे पर पिन लगाएँ।',
  'how.2.t': 'AI स्वतः वर्गीकरण', 'how.2.d': 'समस्या का वर्ग और प्राथमिकता तय होकर सही बीसीसी विभाग को भेजी जाती है।',
  'how.3.t': 'यूनिक आईडी से ट्रैक करें', 'how.3.d': 'अपनी BGM-2026 टिकट आईडी से प्रगति देखें। लॉगिन की ज़रूरत नहीं।',
  'how.4.t': 'सत्यापित समाधान', 'how.4.d': 'काम के बाद की फोटो अपलोड होने पर ही टिकट बंद होता है।',
  'snap.title': 'बेलगावी की हाल की शिकायतें', 'snap.filed': 'दर्ज',
  'status.Classified': 'समीक्षा लंबित', 'status.In Progress': 'प्रगति में', 'status.Resolved': 'हल हो गई',
  'stage.0': 'दर्ज', 'stage.1': 'वर्गीकृत व सौंपी गई', 'stage.2': 'प्रगति में', 'stage.3': 'हल',
  'cat.Potholes': 'गड्ढे', 'cat.Garbage': 'कचरा', 'cat.Water Leak': 'पानी का रिसाव', 'cat.Streetlight': 'स्ट्रीटलाइट', 'cat.Drainage': 'ड्रेनेज',
  'file.title': 'शिकायत दर्ज करें', 'file.sub': 'बताइए क्या समस्या है और कहाँ। आपको तुरंत टिकट आईडी और मोबाइल पर SMS मिलेगा।',
  'file.name': 'नागरिक का पूरा नाम', 'file.mobile': 'ईमेल पता', 'file.mobileHint': 'स्थिति की सूचनाएँ इसी ईमेल पर भेजी जाएँगी।',
  'file.ward': 'बेलगावी वार्ड', 'file.selectWard': 'वार्ड चुनें...', 'file.wardHint': 'वार्ड चुनने पर नक्शा वहाँ जाएगा और पिन लग जाएगा।',
  'file.landmark': 'लैंडमार्क / सड़क (वैकल्पिक)', 'file.issueTitle': 'समस्या का शीर्षक', 'file.desc': 'विवरण', 'file.photo': 'पहले की फोटो (वैकल्पिक)',
  'file.submit': 'शिकायत जमा करें', 'file.submitting': 'शिकायत दर्ज हो रही है...', 'file.pin': 'समस्या की जगह पर पिन लगाएँ', 'file.pinHint': 'सटीक जगह पर पिन ले जाने के लिए नक्शे पर टैप करें।',
  'file.useLoc': 'मेरी वर्तमान लोकेशन उपयोग करें', 'file.locating': 'आपकी लोकेशन खोजी जा रही है...', 'file.voice': 'बोलें', 'file.listening': 'सुन रहा है... रोकने के लिए दबाएँ', 'file.speakIn': 'बोलने की भाषा',
  'ai.preview': 'लाइव AI पूर्वावलोकन', 'ai.hint': 'श्रेणी, विभाग और प्राथमिकता देखने के लिए शीर्षक और विवरण लिखें।',
  'dup.title': 'पास में ऐसी ही शिकायत पहले से खुली है', 'dup.note': 'अगर यह वही समस्या है, तो नई शिकायत के बजाय उसका समर्थन करें। इससे अधिकारियों को पता चलता है कि कितने लोग प्रभावित हैं।',
  'dup.support': 'इसी का समर्थन करें', 'dup.view': 'देखें', 'dup.away': 'मी दूर',
  'track.title': 'अपनी शिकायत ट्रैक करें', 'track.sub': 'मिली हुई टिकट आईडी डालें। लॉगिन की ज़रूरत नहीं।', 'track.btn': 'खोजें',
  'track.before': 'पहले की फोटो', 'track.after': 'समाधान के बाद का प्रमाण', 'track.details': 'टिकट विवरण', 'track.sla': 'समय-सीमा काउंटडाउन', 'track.sms': 'सूचना लॉग', 'track.remarks': 'अधिकारी की टिप्पणी', 'track.try': 'आज़माएँ',
  'mine.title': 'मेरी शिकायतें', 'mine.sub': 'आपकी दर्ज की गई शिकायतें यहाँ अपने-आप दिखती हैं और लाइव अपडेट होती हैं।',
  'mine.empty': 'अभी कोई शिकायत नहीं', 'mine.emptySub': 'शिकायत दर्ज करें, वह यहाँ दिखाई देगी।',
  'mine.add': 'मौजूदा टिकट आईडी जोड़ें', 'mine.login': 'अपनी सभी शिकायतें देखने के लिए लॉगिन करें', 'mine.loginSub': 'एक बार के कोड से ईमेल सत्यापित करें और किसी भी डिवाइस पर उस ईमेल से दर्ज सभी शिकायतें देखें।',
  'mine.loggedIn': 'लॉगिन', 'mine.remove': 'हटाएँ', 'mine.details': 'पूरा विवरण देखें', 'mine.deviceOnly': 'इस डिवाइस पर सहेजी गई शिकायतें दिख रही हैं।',
  'map.title': 'सार्वजनिक समस्या नक्शा', 'map.sub': 'देखें कि बेलगावी में पहले से क्या दर्ज है। जो समस्या आपको भी प्रभावित करती है, उसका समर्थन करें।',
  'map.showResolved': 'हल हुई भी दिखाएँ', 'map.top': 'सबसे ज़्यादा समर्थन वाली खुली समस्याएँ', 'map.track': 'ट्रैक', 'map.shown': 'समस्याएँ',
  'support.btn': 'मुझे भी यही समस्या है', 'support.done': 'आपने समर्थन किया', 'support.yours': 'आपकी शिकायत', 'support.count': '{n} नागरिक प्रभावित',
  'fb.title': 'आपकी प्रतिक्रिया', 'fb.rate': 'यह समाधान कितना अच्छा रहा?', 'fb.comment': 'टिप्पणी (दोबारा खोलने के लिए ज़रूरी)', 'fb.send': 'रेटिंग भेजें', 'fb.reopen': 'ठीक नहीं हुआ, दोबारा खोलें',
  'fb.thanks': 'धन्यवाद! आपकी रेटिंग दर्ज हो गई।', 'fb.login': 'क्या यह आपकी शिकायत है? रेट करने या दोबारा खोलने के लिए लॉगिन करें।', 'fb.only': 'केवल शिकायत दर्ज करने वाला नागरिक ही रेट या दोबारा ओपन कर सकता है।', 'fb.reopened': '{n} बार दोबारा खोला गया। कारण',
  'login.title': 'मोबाइल OTP से लॉगिन', 'login.sub': 'हम आपके ईमेल पर 6 अंकों का कोड भेजेंगे।', 'login.mobile': 'ईमेल पता', 'login.send': 'कोड भेजें',
  'login.otp': 'कोड डालें', 'login.verify': 'सत्यापित करें और लॉगिन करें', 'login.resend': 'कोड दोबारा भेजें', 'login.demo': 'डेमो मोड: ईमेल सेवा जुड़ी नहीं है, इसलिए आपका कोड यहाँ दिखाया गया है', 'login.logout': 'लॉग आउट',
  'common.cancel': 'रद्द करें',
  'auth.citizen': 'नागरिक', 'auth.admin': 'एडमिन', 'auth.captcha': 'कैप्चा', 'auth.refresh': 'रीफ्रेश', 'auth.guest': 'बिना लॉगिन के जारी रखें', 'auth.loginBtn': 'लॉगिन', 'auth.change': 'बदलें',
  'nav.login': 'लॉगिन', 'login.pageTitle': 'लॉगिन', 'login.pageSub': 'नागरिक मोबाइल OTP से लॉगिन करें। अधिकारी और एडमिन पासकोड से लॉगिन करें।',
  'login.citizens': 'नागरिक', 'login.citizensSub': 'किसी भी डिवाइस पर अपनी सभी शिकायतें देखें, समस्याओं का समर्थन करें, रेटिंग दें या दोबारा खोलें।',
  'login.admins': 'एडमिन / अधिकारी', 'login.adminsSub': 'टिकट प्रबंधित करें, स्थिति बदलें और प्रमाण फोटो अपलोड करें।',
  'login.passcode': 'एडमिन पासकोड', 'login.adminBtn': 'एडमिन के रूप में लॉगिन', 'login.openDash': 'डैशबोर्ड खोलें', 'login.openMine': 'मेरी शिकायतों पर जाएँ', 'login.loggedAs': 'लॉगिन',
};

const DICT = { en, kn, hi };
const Ctx = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try { return localStorage.getItem('bsLang') || 'en'; } catch { return 'en'; }
  });
  const setLang = useCallback((l) => {
    setLangState(l);
    try { localStorage.setItem('bsLang', l); } catch { /* blocked */ }
  }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const t = useCallback((key, vars) => {
    let s = DICT[lang]?.[key] ?? en[key] ?? key;
    if (vars) Object.entries(vars).forEach(([k, v]) => { s = s.replace(`{${k}}`, v); });
    return s;
  }, [lang]);
  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useI18n = () => useContext(Ctx);
