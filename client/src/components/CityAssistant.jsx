import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Mic, MicOff, Send, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { api } from '../api.js';
import { useI18n } from '../i18n.jsx';

const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

const QUICK_PROMPTS = [
  'How does CityOne work?',
  'How do I file a complaint?',
  'Track my ticket ID',
  'Wards & SLA timings',
];

function CityBotAvatar({ look = { x: 0, y: 0 }, speaking = false, listening = false, size = 'md' }) {
  const dims = size === 'sm' ? 'h-10 w-10' : 'h-14 w-14 sm:h-16 sm:w-16';
  const headRotateY = look.x * 22;
  const headRotateX = -look.y * 18;
  const eyeX = look.x * 7.5;
  const eyeY = look.y * 5.5;
  const visorX = look.x * 2.8;
  const visorY = look.y * 2.2;
  const earX = -look.x * 2.5;

  return (
    <div
      style={{ perspective: '420px' }}
      className={`relative flex shrink-0 items-center justify-center select-none ${dims}`}
      aria-hidden="true"
    >
      <span
        className={`pointer-events-none absolute inset-0 rounded-full transition-all duration-300 ${
          listening
            ? 'scale-110 bg-rose-400/40 blur-md animate-pulse'
            : speaking
              ? 'scale-110 bg-sky-300/70 blur-md animate-pulse'
              : 'bg-sky-300/45 blur-md group-hover:scale-110 group-hover:bg-sky-300/65'
        }`}
      />

      <div
        style={{
          transform: `rotateX(${headRotateX.toFixed(2)}deg) rotateY(${headRotateY.toFixed(2)}deg)`,
          transformStyle: 'preserve-3d',
        }}
        className="relative h-full w-full transition-transform duration-100 ease-out"
      >
        <svg viewBox="0 0 120 124" className="h-full w-full overflow-visible drop-shadow-[0_8px_14px_rgba(14,116,184,0.32)]">
          <defs>
            <linearGradient id="botShellGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="55%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#0369A1" />
            </linearGradient>
            <linearGradient id="botVisorGrad" x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor="#BAE6FD" />
              <stop offset="50%" stopColor="#7DD3FC" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
            <linearGradient id="botBodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0EA5E9" />
              <stop offset="100%" stopColor="#0369A1" />
            </linearGradient>
            <filter id="eyeGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="2.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <pattern id="visorGrid" width="11" height="11" patternUnits="userSpaceOnUse">
              <path d="M 11 0 L 0 0 0 11" fill="none" stroke="#0284C7" strokeWidth="0.6" opacity="0.22" />
            </pattern>
          </defs>

          <g transform={`translate(${(visorX * 0.45).toFixed(2)}, ${(visorY * 0.35).toFixed(2)})`}>
            <rect x="33" y="85" width="9" height="17" rx="4.5" fill="#0284C7" />
            <rect x="78" y="85" width="9" height="17" rx="4.5" fill="#0369A1" />
            <path
              d="M41,80 H79 V107 C79,112 73,115 68,113 L60,109 L52,113 C47,115 41,112 41,107 Z"
              fill="url(#botBodyGrad)"
            />
          </g>

          <g transform={`translate(${earX.toFixed(2)}, 0)`}>
            <rect x="13" y="38" width="9" height="18" rx="3.5" fill="#0369A1" />
            <rect x="14.5" y="39.5" width="5.5" height="15" rx="2.5" fill="#38BDF8" />
          </g>

          <rect x="19" y="12" width="82" height="72" rx="22" fill="url(#botShellGrad)" />
          <rect x="22" y="14" width="76" height="66" rx="20" fill="none" stroke="#BAE6FD" strokeWidth="1.2" opacity="0.55" />

          <g transform={`translate(${visorX.toFixed(2)}, ${visorY.toFixed(2)})`}>
            <rect x="28" y="19" width="66" height="58" rx="16" fill="url(#botVisorGrad)" stroke="#0284C7" strokeWidth="1.2" />
            <rect x="28" y="19" width="66" height="58" rx="16" fill="url(#visorGrid)" />

            <g transform={`translate(${eyeX.toFixed(2)}, ${eyeY.toFixed(2)})`} filter="url(#eyeGlow)">
              <rect
                x="44"
                y="42"
                width="11"
                height="13"
                rx="3"
                fill="#F0F9FF"
                className={speaking || listening ? 'bot-eye-speak' : 'bot-eye-blink'}
              />
              <rect
                x="65"
                y="42"
                width="11"
                height="13"
                rx="3"
                fill="#F0F9FF"
                className={speaking || listening ? 'bot-eye-speak' : 'bot-eye-blink'}
              />
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
}

function pickNaturalVoice(voices, lang) {
  if (!voices || !voices.length) return null;

  const preferredLangs =
    lang === 'hi'
      ? ['hi-IN', 'hi']
      : lang === 'kn'
        ? ['kn-IN', 'kn', 'en-IN']
        : ['en-IN', 'en-GB', 'en-US', 'en'];

  const highQualityHints = [
    'natural',
    'neural',
    'online',
    'aria',
    'jenny',
    'google uk english female',
    'google us english',
    'google हिन्दी',
    'raveena',
    'veena',
    'samantha',
    'zira',
  ];

  for (const code of preferredLangs) {
    const matching = voices.filter((v) => v.lang.toLowerCase().startsWith(code.toLowerCase()));
    if (matching.length) {
      const natural = matching.find((v) =>
        highQualityHints.some((hint) => v.name.toLowerCase().includes(hint))
      );
      return natural || matching[0];
    }
  }
  return voices[0];
}

function detectAction(rawText) {
  const q = rawText.toLowerCase();
  const ticketMatch = rawText.toUpperCase().match(/BGM-\d{4}-\d{3,4}/);
  if (ticketMatch) return { label: `Track ${ticketMatch[0]}`, ticketCode: ticketMatch[0] };
  if (/(file|report|submit|register|pothole|road|garbage|trash|water|leak|streetlight|light|drain|sewage)/i.test(q)) {
    return { label: 'File a Complaint', tab: 'file' };
  }
  if (/(track|status|ticket|progress)/i.test(q)) {
    return { label: 'Go to Track Status', tab: 'track' };
  }
  if (/(map|ward|area|upvot|me too)/i.test(q)) {
    return { label: 'Explore Public Map', tab: 'map' };
  }
  if (/(my complaint|my ticket|delete|remove)/i.test(q)) {
    return { label: 'Open My Complaints', tab: 'mine' };
  }
  return null;
}

function buildLocalReply(rawText, lang) {
  const q = rawText.toLowerCase().trim();

  if (/(hi|hello|hey|namaskara|namaste)/i.test(q) && q.split(/\s+/).length <= 3) {
    return {
      text: 'Hello! Welcome to CityOne, Belagavi’s civic portal. How can I help you today? You can ask me how to file a complaint, check ticket status, or explore ward services.',
    };
  }

  if (/(how.*work|about|what is|portal|website|guide|help)/i.test(q)) {
    return {
      text: 'CityOne connects Belagavi citizens directly with city departments in four steps. First, verify your mobile number with OTP. Second, describe your issue and pin the location on the map. Third, our AI routes it to the right department with an SLA deadline. Finally, you can track live progress until officers upload a resolved proof photo.',
      action: { label: 'File a Complaint', tab: 'file' },
    };
  }

  if (/(file|report|submit|register|complaint|new)/i.test(q) && !/track|status|check/.test(q)) {
    return {
      text: 'To file a complaint, sign in with your ten-digit mobile number, click File a Complaint on the home page, select your Belagavi ward, drop a pin on the map, and describe the problem or speak using the microphone.',
      action: { label: 'Open Complaint Form', tab: 'file' },
    };
  }

  if (/(track|status|ticket|bgm-|progress|check)/i.test(q)) {
    const match = rawText.toUpperCase().match(/BGM-\d{4}-\d{3,4}/);
    return {
      text: match
        ? `Opening live status for ${match[0]} so you can view its current stage, SLA countdown, and officer notes.`
        : 'Enter your BGM-2026 ticket ID in Track Status or on the Home search bar to view live progress and proof photos.',
      action: match
        ? { label: `Track ${match[0]}`, ticketCode: match[0] }
        : { label: 'Go to Track Status', tab: 'track' },
    };
  }

  if (/(pothole|road|crater|footpath|pwd)/i.test(q)) {
    return {
      text: 'Potholes and damaged roads are handled by the Engineering and PWD Cell with a seventy-two hour resolution target.',
      action: { label: 'Report a Road Issue', tab: 'file' },
    };
  }

  if (/(garbage|trash|waste|dustbin|litter|smell|clean)/i.test(q)) {
    return {
      text: 'Uncollected garbage and overflowing bins go to Solid Waste Management with a twenty-four hour resolution target.',
      action: { label: 'Report Garbage Issue', tab: 'file' },
    };
  }

  if (/(water|leak|pipe|pipeline|kuwsdb|supply|tap)/i.test(q)) {
    return {
      text: 'Water pipeline leaks are routed to KUWSDB Water Supply with a forty-eight hour SLA target.',
      action: { label: 'Report Water Leak', tab: 'file' },
    };
  }

  if (/(light|streetlight|lamp|bulb|dark|hescom|pole)/i.test(q)) {
    return {
      text: 'Broken streetlights are assigned to the Electrical Wing with a thirty-six hour resolution target.',
      action: { label: 'Report Streetlight', tab: 'file' },
    };
  }

  if (/(drain|sewage|sewer|gutter|manhole|overflow|ugd|flood)/i.test(q)) {
    return {
      text: 'Blocked drains and sewage overflows go to the Underground Drainage Cell with a forty-eight hour SLA target.',
      action: { label: 'Report Drainage Issue', tab: 'file' },
    };
  }

  if (/(ward|area|tilakwadi|shahapur|camp|sadashiv|vadgaon|angol|udyambag|channamma|belagavi|sla|department)/i.test(q)) {
    return {
      text: 'CityOne covers Belagavi wards including Tilakwadi, Shahapur, Camp, Sadashiv Nagar, Vadgaon, Angol, Rani Channamma Circle, and Udyambag across five departments: Garbage in twenty-four hours, Streetlights in thirty-six hours, Water Leak and Drainage in forty-eight hours, and Potholes in seventy-two hours.',
      action: { label: 'Explore Public Map', tab: 'map' },
    };
  }

  if (/(me too|support|upvote|map|delete|my complaints|my tickets)/i.test(q)) {
    return {
      text: 'You can tap Me Too on the Public Map to upvote existing issues near you, or open My Complaints to view or delete your own tickets.',
      action: { label: 'Open Public Map', tab: 'map' },
    };
  }

  return {
    text: lang === 'hi'
      ? 'मैं CityOne सहायक हूँ। आप मुझसे शिकायत दर्ज करने, टिकट ट्रैक करने, या सड़क, कचरा, पानी, स्ट्रीटलाइट और ड्रेनेज के बारे में पूछ सकते हैं।'
      : 'I am your CityOne Assistant! Ask me how this portal works, how to file or track a complaint, or about Belagavi wards and response timelines.',
  };
}

export default function CityAssistant({ onNavigate, onTrack }) {
  const { lang } = useI18n();
  const [open, setOpen] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [input, setInput] = useState('');
  const [look, setLook] = useState({ x: 0, y: 0 });
  const [voices, setVoices] = useState([]);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'bot',
      text: 'Namaskara! I am the CityOne Assistant. Tap the mic to talk with me or ask anything about how this portal works.',
    },
  ]);

  const botTriggerRef = useRef(null);
  const listRef = useRef(null);
  const recRef = useRef(null);
  const greetedRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined;
    const syncVoices = () => setVoices(window.speechSynthesis.getVoices());
    syncVoices();
    window.speechSynthesis.addEventListener('voiceschanged', syncVoices);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', syncVoices);
  }, []);

  useEffect(() => {
    let rafId = null;

    const updateLook = (clientX, clientY) => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        const el = botTriggerRef.current;
        if (el) {
          const rect = el.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const dx = clientX - cx;
          const dy = clientY - cy;
          const maxRadius = 380;
          setLook({
            x: Math.max(-1, Math.min(1, dx / maxRadius)),
            y: Math.max(-1, Math.min(1, dy / maxRadius)),
          });
        }
        rafId = null;
      });
    };

    const onMouseMove = (e) => updateLook(e.clientX, e.clientY);
    const onTouchMove = (e) => {
      if (e.touches?.[0]) updateLook(e.touches[0].clientX, e.touches[0].clientY);
    };
    const onMouseLeave = () => setLook({ x: 0, y: 0 });

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('mouseleave', onMouseLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const speak = useCallback(
    (text) => {
      if (!voiceOn || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        const chosen = pickNaturalVoice(voices, lang);
        if (chosen) {
          utter.voice = chosen;
          utter.lang = chosen.lang;
        } else {
          utter.lang = lang === 'hi' ? 'hi-IN' : lang === 'kn' ? 'kn-IN' : 'en-IN';
        }
        utter.rate = 0.98;
        utter.pitch = 1.03;
        utter.onstart = () => setSpeaking(true);
        utter.onend = () => setSpeaking(false);
        utter.onerror = () => setSpeaking(false);
        window.speechSynthesis.speak(utter);
      } catch {
        setSpeaking(false);
      }
    },
    [lang, voiceOn, voices]
  );

  const handleToggleOpen = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next && !greetedRef.current) {
        greetedRef.current = true;
        setTimeout(() => speak(messages[0].text), 120);
      }
      return next;
    });
  };

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open, thinking]);

  useEffect(() => () => {
    recRef.current?.stop();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const ask = async (raw) => {
    const clean = raw.trim();
    if (!clean || thinking) return;

    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text: clean }]);
    setInput('');
    setThinking(true);

    const ticketMatch = clean.toUpperCase().match(/BGM-\d{4}-\d{3,4}/);
    if (ticketMatch) {
      try {
        const tk = await api.get(ticketMatch[0]);
        const replyText = `${tk.ticket_code} for ${tk.title} in ${tk.ward} is currently ${tk.status}, assigned to ${tk.department} with ${tk.priority} priority.`;
        setThinking(false);
        setMessages((prev) => [
          ...prev,
          {
            id: `b-${Date.now()}`,
            role: 'bot',
            text: replyText,
            action: { label: `Open ${tk.ticket_code}`, ticketCode: tk.ticket_code },
          },
        ]);
        speak(replyText);
        return;
      } catch {
        // Fall through to conversational reply
      }
    }

    try {
      const res = await api.chat({ message: clean, lang });
      if (res?.reply) {
        const action = detectAction(clean);
        setThinking(false);
        setMessages((prev) => [
          ...prev,
          { id: `b-${Date.now()}`, role: 'bot', text: res.reply, action },
        ]);
        speak(res.reply);
        return;
      }
    } catch {
      // Fall back to local knowledge base
    }

    const reply = buildLocalReply(clean, lang);
    setThinking(false);
    setMessages((prev) => [
      ...prev,
      { id: `b-${Date.now()}`, role: 'bot', text: reply.text, action: reply.action },
    ]);
    speak(reply.text);
  };

  const toggleMic = () => {
    if (!SR) {
      const msg = 'Voice input is supported in Chrome and Edge browsers.';
      setMessages((prev) => [...prev, { id: `b-${Date.now()}`, role: 'bot', text: msg }]);
      speak(msg);
      return;
    }
    if (listening) {
      recRef.current?.stop();
      return;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
    }

    const rec = new SR();
    rec.lang = lang === 'hi' ? 'hi-IN' : lang === 'kn' ? 'kn-IN' : 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onresult = (e) => {
      const transcript = e.results?.[0]?.[0]?.transcript || '';
      if (transcript) ask(transcript);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);

    recRef.current = rec;
    rec.start();
    setListening(true);
  };

  const toggleVoiceOutput = () => {
    setVoiceOn((prev) => {
      const next = !prev;
      if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        setSpeaking(false);
      }
      return next;
    });
  };

  return (
    <div
      style={{ position: 'fixed', right: '20px', bottom: '88px', zIndex: 9999 }}
      className="md:!bottom-8 md:!right-8"
    >
      {open && (
        <div
          role="dialog"
          aria-label="CityOne Voice Assistant"
          className="mb-3.5 flex h-[29rem] max-h-[72vh] w-[calc(100vw-2.5rem)] max-w-sm flex-col overflow-hidden rounded-3xl border border-sky-200 bg-white/95 shadow-[0_20px_50px_-12px_rgba(14,165,233,0.32)] backdrop-blur-xl"
        >
          <div className="flex items-center justify-between border-b border-sky-100 bg-gradient-to-r from-sky-500 to-sky-600 px-3.5 py-2.5 text-white">
            <div className="flex items-center gap-2">
              <div className="rounded-xl bg-white/15 p-0.5 backdrop-blur-xs">
                <CityBotAvatar look={look} speaking={speaking} listening={listening} size="sm" />
              </div>
              <div className="leading-tight">
                <p className="text-sm font-extrabold">CityOne Assistant</p>
                <p className="flex items-center gap-1 text-[11px] text-sky-100">
                  <Sparkles size={10} /> {listening ? 'Listening to you...' : speaking ? 'Speaking...' : thinking ? 'Thinking...' : 'Voice & Civic Help'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={toggleVoiceOutput}
                title={voiceOn ? 'Mute voice replies' : 'Enable voice replies'}
                aria-label={voiceOn ? 'Mute voice replies' : 'Enable voice replies'}
                className="rounded-lg p-1.5 text-white/90 transition-colors hover:bg-white/15"
              >
                {voiceOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close assistant"
                className="rounded-lg p-1.5 text-white/90 transition-colors hover:bg-white/15"
              >
                <X size={17} />
              </button>
            </div>
          </div>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-gradient-to-b from-sky-50/40 to-white p-3.5 text-xs sm:text-sm">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                    m.role === 'user'
                      ? 'rounded-br-sm bg-sky-500 font-medium text-white shadow-2xs'
                      : 'rounded-bl-sm border border-sky-100 bg-white text-slate-700 shadow-2xs'
                  }`}
                >
                  <p>{m.text}</p>
                  {m.role === 'bot' && (
                    <button
                      type="button"
                      onClick={() => speak(m.text)}
                      title="Listen to this message"
                      className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-sky-600 hover:text-sky-700"
                    >
                      <Volume2 size={12} /> Listen
                    </button>
                  )}
                </div>
                {m.action && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      if (m.action.ticketCode) onTrack(m.action.ticketCode);
                      else if (m.action.tab) onNavigate(m.action.tab);
                    }}
                    className="mt-1.5 inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700 transition-colors hover:bg-sky-100"
                  >
                    {m.action.label} <ArrowRight size={13} />
                  </button>
                )}
              </div>
            ))}

            {thinking && (
              <div className="flex items-start">
                <div className="rounded-2xl rounded-bl-sm border border-sky-100 bg-white px-3.5 py-2 text-xs font-medium text-sky-600 shadow-2xs">
                  Thinking...
                </div>
              </div>
            )}
          </div>

          <div className="row-scroll flex gap-1.5 overflow-x-auto border-t border-slate-100 bg-slate-50/80 px-3 py-2">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => ask(q)}
                className="shrink-0 rounded-full border border-sky-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-sky-700 transition-colors hover:bg-sky-50"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
            className="flex items-center gap-1.5 border-t border-slate-200 bg-white p-2"
          >
            <button
              type="button"
              onClick={toggleMic}
              title={listening ? 'Stop listening' : 'Speak your question'}
              aria-label={listening ? 'Stop listening' : 'Speak your question'}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-all ${
                listening
                  ? 'animate-pulse bg-critical text-white'
                  : 'border border-sky-200 bg-sky-50 text-sky-600 hover:bg-sky-100'
              }`}
            >
              {listening ? <MicOff size={16} /> : <Mic size={16} />}
            </button>

            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={listening ? 'Listening...' : 'Speak or type your question...'}
              className="w-full min-w-0 bg-transparent px-2 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none sm:text-sm"
            />

            <button
              type="submit"
              disabled={!input.trim() || thinking}
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500 text-white transition-colors hover:bg-sky-600 disabled:opacity-40"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      )}

      <div className="flex justify-end">
        <button
          ref={botTriggerRef}
          type="button"
          onClick={handleToggleOpen}
          aria-expanded={open}
          aria-label="Open CityOne Voice Assistant"
          className="bot-idle-float group relative inline-flex items-center gap-2 rounded-full border border-sky-200/90 bg-white/95 py-1.5 pl-3.5 pr-1.5 shadow-[0_12px_32px_-6px_rgba(14,165,233,0.45)] backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300 active:scale-95"
        >
          <span className="text-left leading-tight">
            <span className="block text-xs font-extrabold text-slate-900 sm:text-sm">
              {open ? 'Close Help' : 'Ask CityOne'}
            </span>
            <span className="block text-[10px] font-semibold text-sky-600">
              {listening ? 'Listening...' : speaking ? 'Speaking...' : 'Voice & Chat'}
            </span>
          </span>
          <CityBotAvatar look={look} speaking={speaking} listening={listening} size="md" />
        </button>
      </div>
    </div>
  );
}