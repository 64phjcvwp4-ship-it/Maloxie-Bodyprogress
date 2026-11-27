import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Orbit, RotateCcw, Send } from 'lucide-react';
import { ProgressPhotoSet, TrackerState } from '../types/tracker';
import {
  AssistantActionType,
  AssistantReply,
  buildWelcomeReply,
  generateMaloxieReply,
} from '../utils/maloxieAssistant';
import { formatMeasure, formatWeight, formatWeightDelta, generateId } from '../utils/units';
import { AnimatedContent } from './ui/animated-content';
import { AppButton } from './ui/app-button';
import Strands from './ui/strands';

interface MaloxieAiViewProps {
  state: TrackerState;
  photoSets: ProgressPhotoSet[];
  reducedEffects?: boolean;
  onNavigate: (tab: 'overview' | 'logs' | 'photos' | 'goals') => void;
  onOpenWeeklyCheckIn: () => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text?: string;
  reply?: AssistantReply;
  timestamp: string;
}

const STRANDS_PALETTE = [
  '#38bdf8',
  '#818cf8',
  '#a5b4fc',
  '#e0f2fe',
  '#7dd3fc',
  '#2563eb',
  '#1e1b4b',
];

const QUICK_PROMPTS = [
  'Give me a full progress summary',
  'What is my weight pace & goal ETA?',
  'How are my waist and measurements changing?',
  'Check my clothing sizes & fit',
  'Analyze my energy & wins',
  'What should I log next?',
];

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export const MaloxieAiView: React.FC<MaloxieAiViewProps> = ({
  state,
  photoSets,
  reducedEffects = false,
  onNavigate,
  onOpenWeeklyCheckIn,
}) => {
  const [input, setInput] = useState('');
  const [isResponding, setIsResponding] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      reply: buildWelcomeReply({ state, photoSets }),
      timestamp: nowTimeLabel(),
    },
  ]);

  const scrollEndRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);

  const snapshot = useMemo(() => {
    const weights = [...state.weightLogs].sort((a, b) => a.date.localeCompare(b.date));
    const measures = [...state.measurementLogs].sort((a, b) => a.date.localeCompare(b.date));
    const firstW = weights[0];
    const latestW = weights[weights.length - 1];
    const latestM = measures[measures.length - 1];

    const deltaKg = firstW && latestW && weights.length > 1 ? latestW.weightKg - firstW.weightKg : null;
    let goalPct: number | null = null;
    if (firstW && latestW && state.goals.targetWeightKg !== undefined) {
      const span = firstW.weightKg - state.goals.targetWeightKg;
      goalPct =
        Math.abs(span) < 0.05
          ? 100
          : Math.max(0, Math.min(100, Math.round(((firstW.weightKg - latestW.weightKg) / span) * 100)));
    }

    return {
      currentWeight: latestW ? formatWeight(latestW.weightKg, state.unitSystem) : '—',
      weightChange: deltaKg !== null ? formatWeightDelta(deltaKg, state.unitSystem) : '—',
      waist: latestM?.valuesCm.waist !== undefined ? formatMeasure(latestM.valuesCm.waist, state.unitSystem) : '—',
      goalPct: goalPct !== null ? `${goalPct}%` : '—',
      weightCount: weights.length,
      measureCount: measures.length,
      photoCount: photoSets.length,
    };
  }, [state, photoSets]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isResponding]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  // Keep the welcome card synced if user cleared/restored data before sending any message
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome') {
        return [
          {
            id: 'welcome',
            role: 'assistant',
            reply: buildWelcomeReply({ state, photoSets }),
            timestamp: prev[0].timestamp,
          },
        ];
      }
      return prev;
    });
  }, [state, photoSets]);

  const submitPrompt = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isResponding) return;

    const userMsg: ChatMessage = {
      id: generateId(),
      role: 'user',
      text: trimmed,
      timestamp: nowTimeLabel(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsResponding(true);

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }

    timerRef.current = window.setTimeout(() => {
      const reply = generateMaloxieReply(trimmed, { state, photoSets });
      const assistantMsg: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        reply,
        timestamp: nowTimeLabel(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
      setIsResponding(false);
      timerRef.current = null;
    }, 340);
  };

  const handleClearChat = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsResponding(false);
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        reply: buildWelcomeReply({ state, photoSets }),
        timestamp: nowTimeLabel(),
      },
    ]);
  };

  const handleAction = (action: AssistantActionType) => {
    if (action.type === 'open_checkin') {
      onOpenWeeklyCheckIn();
    } else {
      onNavigate(action.tab);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
      {/* Left Panel: Interactive Strands Orb + Live Data Snapshot + Quick Prompts */}
      <AnimatedContent
        distance={30}
        duration={0.6}
        delay={0.04}
        className="xl:col-span-4 flex"
      >
        <section className="glass-board-hero rounded-2xl p-6 flex flex-col justify-between gap-6 w-full">
          <div className="space-y-4">
            <div className="space-y-1">
              <h2 className="font-display font-bold text-2xl tracking-tight text-white">
                Maloxie AI
              </h2>
              <p className="text-xs sm:text-sm text-blue-200/75">
                Built-in progress assistant powered directly by your saved tracker data.
              </p>
            </div>

            {/* Interactive ReactBits Strands Glass Orb (or lightweight static emblem in reduced mode) */}
            {!reducedEffects ? (
              <div className="relative mx-auto w-56 h-56 sm:w-64 sm:h-64 flex items-center justify-center">
                <Strands
                  colors={STRANDS_PALETTE}
                  count={3}
                  speed={isResponding ? 1.45 : 0.9}
                  amplitude={1.08}
                  waviness={1.05}
                  thickness={1.05}
                  glow={isResponding ? 1.25 : 0.95}
                  spread={1.05}
                  intensity={isResponding ? 1.18 : 1.0}
                  saturation={1.05}
                  glass={true}
                  glassSize={1.0}
                  refraction={1.12}
                  dispersion={1.15}
                  rim={1.15}
                  energy={isResponding ? 0.96 : 0.62}
                  listening={isResponding}
                  interactive={true}
                  clickPulse={true}
                  intro={true}
                  className="w-full h-full cursor-pointer"
                />
              </div>
            ) : (
              <div className="relative mx-auto w-40 h-40 my-3 rounded-full border border-sky-300/30 bg-[radial-gradient(circle_at_35%_30%,rgba(125,211,252,0.38),rgba(56,189,248,0.14)_45%,rgba(30,27,75,0.65)_100%)] flex items-center justify-center shadow-[0_0_32px_rgba(56,189,248,0.18)]">
                <div className="w-24 h-24 rounded-full border border-indigo-300/25 flex items-center justify-center">
                  <Orbit className="w-9 h-9 text-sky-200" />
                </div>
              </div>
            )}

            <p className="text-center text-xs text-sky-200/65">
              {isResponding
                ? 'Analyzing your Maloxie logs...'
                : reducedEffects
                  ? 'Reduced effects mode active'
                  : 'Move pointer across or tap the orb'}
            </p>
          </div>

          {/* Live Built-In Data Readout */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 py-4 border-y border-white/12">
            <div>
              <span className="text-xs text-blue-200/65 block">Current Weight</span>
              <span className="font-mono-num text-base font-semibold text-white">
                {snapshot.currentWeight}
              </span>
            </div>
            <div>
              <span className="text-xs text-blue-200/65 block">Total Change</span>
              <span className="font-mono-num text-base font-semibold text-sky-300">
                {snapshot.weightChange}
              </span>
            </div>
            <div>
              <span className="text-xs text-blue-200/65 block">Latest Waist</span>
              <span className="font-mono-num text-base font-semibold text-white">
                {snapshot.waist}
              </span>
            </div>
            <div>
              <span className="text-xs text-blue-200/65 block">Goal Complete</span>
              <span className="font-mono-num text-base font-semibold text-indigo-300">
                {snapshot.goalPct}
              </span>
            </div>
          </div>

          {/* Suggested One-Tap Questions */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-blue-200/75 block">
              Quick insights
            </span>
            <div className="flex flex-col gap-1.5">
              {QUICK_PROMPTS.map((prompt) => (
                <AppButton
                  key={prompt}
                  variant="ghost"
                  size="xs"
                  alignStart
                  fullWidth
                  onClick={() => submitPrompt(prompt)}
                  disabled={isResponding}
                >
                  <span className="truncate">{prompt}</span>
                </AppButton>
              ))}
            </div>
          </div>
        </section>
      </AnimatedContent>

      {/* Right Panel: Conversational Assistant Feed & Composer */}
      <AnimatedContent
        distance={30}
        duration={0.6}
        delay={0.12}
        className="xl:col-span-8 flex"
      >
        <section className="glass-board rounded-2xl flex flex-col w-full min-h-[580px] xl:h-[calc(100vh-8.5rem)] max-h-[840px] overflow-hidden">
          {/* Assistant Header */}
          <div className="px-5 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <h3 className="font-display font-semibold text-lg text-white truncate">
                Personal Progress Assistant
              </h3>
              <div className="flex flex-wrap items-center gap-2 text-xs text-blue-200/70 tabular-nums">
                <span>{snapshot.weightCount} weight logs</span>
                <span aria-hidden="true">·</span>
                <span>{snapshot.measureCount} measurement sets</span>
                <span aria-hidden="true">·</span>
                <span>{snapshot.photoCount} photo sets</span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <AppButton
                variant="secondary"
                size="xs"
                onClick={handleClearChat}
                title="Reset conversation"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Chat
              </AppButton>
            </div>
          </div>

          {/* Scrollable Message History */}
          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
            {messages.map((msg) => {
              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className="flex flex-col items-end gap-1">
                    <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-tr-sm bg-sky-400/18 border border-sky-300/30 px-4 py-3 text-sm sm:text-[15px] text-white leading-relaxed">
                      {msg.text}
                    </div>
                    <span className="text-[11px] text-blue-200/50 tabular-nums px-1">
                      You · {msg.timestamp}
                    </span>
                  </div>
                );
              }

              const reply = msg.reply;
              if (!reply) return null;

              return (
                <div key={msg.id} className="flex flex-col items-start gap-2.5 max-w-[96%] sm:max-w-[90%]">
                  <div className="flex items-center gap-2 text-xs text-sky-300/85 font-medium">
                    <span>Maloxie AI</span>
                    <span aria-hidden="true" className="text-blue-200/40">
                      ·
                    </span>
                    <span className="text-blue-200/65 font-normal">{reply.summary}</span>
                    <span aria-hidden="true" className="text-blue-200/40">
                      ·
                    </span>
                    <span className="text-blue-200/50 font-normal tabular-nums">
                      {msg.timestamp}
                    </span>
                  </div>

                  <div className="w-full rounded-2xl rounded-tl-sm bg-white/[0.045] border border-white/10 p-4 sm:p-5 space-y-4">
                    <div className="space-y-2.5">
                      {reply.paragraphs.map((p, idx) => (
                        <p
                          key={idx}
                          className="text-sm sm:text-[15px] leading-relaxed text-blue-50/95"
                        >
                          {p}
                        </p>
                      ))}
                    </div>

                    {reply.metrics && reply.metrics.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 border-y border-white/10">
                        {reply.metrics.map((m, i) => (
                          <div key={i} className="min-w-0">
                            <span className="text-[11px] text-blue-200/65 block truncate">
                              {m.label}
                            </span>
                            <span
                              className={`font-mono-num text-sm sm:text-base font-semibold block truncate ${
                                m.tone === 'positive'
                                  ? 'text-emerald-300'
                                  : m.tone === 'accent'
                                    ? 'text-sky-300'
                                    : 'text-white'
                              }`}
                            >
                              {m.value}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {reply.highlights && reply.highlights.length > 0 && (
                      <ul className="space-y-1.5 text-sm text-blue-100/85">
                        {reply.highlights.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                            <span
                              aria-hidden="true"
                              className="text-sky-300 font-semibold select-none shrink-0"
                            >
                              –
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {(reply.actions?.length || reply.followUps.length > 0) && (
                      <div className="pt-1 flex flex-wrap items-center gap-2">
                        {reply.actions?.map((act, idx) => (
                          <AppButton
                            key={`act-${idx}`}
                            variant="primary"
                            size="xs"
                            onClick={() => handleAction(act)}
                          >
                            <span>{act.label}</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </AppButton>
                        ))}
                        {reply.followUps.map((fq, idx) => (
                          <AppButton
                            key={`fq-${idx}`}
                            variant="secondary"
                            size="xs"
                            onClick={() => submitPrompt(fq)}
                            disabled={isResponding}
                          >
                            {fq}
                          </AppButton>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isResponding && (
              <div className="flex flex-col items-start gap-1.5">
                <span className="text-xs text-sky-300/80">Maloxie AI · Computing response</span>
                <div className="rounded-2xl rounded-tl-sm bg-white/[0.04] border border-white/10 px-4 py-3 text-sm text-blue-200/75">
                  Reviewing your latest logs and measurements...
                </div>
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>

          {/* Prompt Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitPrompt(input);
            }}
            className="p-4 border-t border-white/10 bg-slate-950/25 shrink-0"
          >
            <div className="flex items-center gap-2.5">
              <label htmlFor="maloxie-ai-input" className="sr-only">
                Ask Maloxie AI a question about your progress
              </label>
              <input
                id="maloxie-ai-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about your weight pace, waist, BMI, clothing fit, photos, or next step..."
                className="flex-1 min-w-0 h-10 px-4 rounded-xl bg-white/[0.06] border border-white/14 text-sm text-white placeholder:text-blue-200/45 focus:outline-none focus:border-sky-300/60 focus:ring-2 focus:ring-sky-400/20 transition-colors"
              />
              <AppButton
                type="submit"
                variant="primary"
                size="md"
                disabled={!input.trim() || isResponding}
              >
                <Send className="w-4 h-4" />
                <span>Ask</span>
              </AppButton>
            </div>
          </form>
        </section>
      </AnimatedContent>
    </div>
  );
};
