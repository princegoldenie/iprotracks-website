"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { prepareLessonNarration } from "@/app/actions/lesson-narration";

type Props = { courseId: string; lessonId: string; title: string; description?: string | null; content: string };
type VoiceOption = { name: string; lang: string; voice: SpeechSynthesisVoice };
const PREF_KEY = "iprotracks.lesson-audio-preferences";
const HELLO: Record<string, string> = {
  "en": "Hello! Welcome to this lesson.",
  "fr": "Bonjour ! Bienvenue dans cette leçon.",
  "es": "¡Hola! Bienvenido a esta lección.",
  "pt": "Olá! Bem-vindo a esta lição.",
  "de": "Hallo! Willkommen zu dieser Lektion.",
  "it": "Ciao! Benvenuto a questa lezione.",
  "ar": "مرحباً! أهلاً بك في هذا الدرس.",
  "hi": "नमस्ते! इस पाठ में आपका स्वागत है।",
  "yo": "Ẹ káàbọ̀ sí ẹ̀kọ́ yìí.",
  "ha": "Sannu! Barka da zuwa wannan darasi.",
  "ig": "Ndewo! Nnọọ na nkuzi a.",
};
function languageName(locale: string) {
  try { return new Intl.DisplayNames(["en"], { type: "language" }).of(locale.split("-")[0]) || locale; } catch { return locale; }
}
function flagFor(locale: string) {
  const region = locale.split("-")[1]?.toUpperCase();
  const country: Record<string, string> = { NG:"🇳🇬", GB:"🇬🇧", US:"🇺🇸", AU:"🇦🇺", CA:"🇨🇦", ZA:"🇿🇦", FR:"🇫🇷", ES:"🇪🇸", MX:"🇲🇽", PT:"🇵🇹", BR:"🇧🇷", DE:"🇩🇪", IT:"🇮🇹", IN:"🇮🇳", JP:"🇯🇵", CN:"🇨🇳", KR:"🇰🇷", SA:"🇸🇦", AE:"🇦🇪", GH:"🇬🇭", KE:"🇰🇪", TZ:"🇹🇿", RW:"🇷🇼", SN:"🇸🇳", NL:"🇳🇱", IE:"🇮🇪", NZ:"🇳🇿" };
  return country[region || ""] || "🌐";
}

export default function LessonAudioReader({ courseId, lessonId, title, description, content }: Props) {
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const [supported, setSupported] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [rate, setRate] = useState(1);
  const [voices, setVoices] = useState<VoiceOption[]>([]);
  const [locale, setLocale] = useState("en-US");
  const [voiceName, setVoiceName] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [audioError, setAudioError] = useState("");

  useEffect(() => {
    const ok = typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
    setSupported(ok);
    if (!ok) return;
    const loadVoices = () => setVoices(window.speechSynthesis.getVoices().map((voice) => ({ name: voice.name, lang: voice.lang, voice })));
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    try {
      const raw = window.localStorage.getItem(PREF_KEY);
      if (raw) {
        const prefs = JSON.parse(raw) as { locale?: string; voiceName?: string; rate?: number };
        if (prefs.locale) setLocale(prefs.locale);
        if (prefs.voiceName) setVoiceName(prefs.voiceName);
        if (prefs.rate && [0.75,1,1.25,1.5,1.75].includes(prefs.rate)) setRate(prefs.rate);
      }
    } catch { /* Preferences are optional; use device defaults. */ }
    return () => { window.speechSynthesis.cancel(); window.speechSynthesis.onvoiceschanged = null; };
  }, []);

  const languages = useMemo(() => {
    const map = new Map<string, string>();
    voices.forEach(({ lang }) => { if (lang) map.set(lang, lang); });
    if (!map.size) ["en-NG","en-GB","en-US","fr-FR","es-ES"].forEach((lang) => map.set(lang, lang));
    return [...map.keys()].sort((a,b) => languageName(a).localeCompare(languageName(b)) || a.localeCompare(b));
  }, [voices]);
  const matchingVoices = useMemo(() => voices.filter((item) => item.lang.toLowerCase() === locale.toLowerCase() || item.lang.toLowerCase().startsWith(locale.split("-")[0].toLowerCase()+"-")), [voices, locale]);
  const selectedVoice = matchingVoices.find((item) => item.name === voiceName)?.voice || matchingVoices[0]?.voice;
  const flag = flagFor(locale);
  const hello = HELLO[locale.split("-")[0]] || HELLO.en;

  function stop() { if (!supported) return; window.speechSynthesis.cancel(); utteranceRef.current = null; setPlaying(false); setPaused(false); }
  function speak(text: string, sample = false) {
    if (!supported) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = rate;
    utterance.lang = locale;
    if (selectedVoice) utterance.voice = selectedVoice;
    if (!sample) {
      utterance.onstart = () => { setPlaying(true); setPaused(false); };
      utterance.onend = () => { setPlaying(false); setPaused(false); utteranceRef.current = null; };
      utterance.onerror = () => { setPlaying(false); setPaused(false); utteranceRef.current = null; };
      utteranceRef.current = utterance;
    }
    window.speechSynthesis.speak(utterance);
  }
  async function play() {
    if (!supported || preparing) return;
    if (paused) { window.speechSynthesis.resume(); setPaused(false); setPlaying(true); return; }
    setAudioError("");
    setPreparing(true);
    try {
      const prepared = await prepareLessonNarration(courseId, lessonId, title, description || null, content, locale);
      if (!prepared.ok) { setAudioError(prepared.error); return; }
      speak(prepared.text);
    } catch {
      setAudioError("Could not prepare the teaching narration. Please try again.");
    } finally {
      setPreparing(false);
    }
  }
  function pause() { if (!supported || !playing) return; window.speechSynthesis.pause(); setPaused(true); setPlaying(false); }
  function saveSettings() {
    try { window.localStorage.setItem(PREF_KEY, JSON.stringify({ locale, voiceName: selectedVoice?.name || "", rate })); } catch { /* Audio remains usable if storage is unavailable. */ }
    setVoiceName(selectedVoice?.name || "");
    setSettingsOpen(false);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2400);
  }

  return <section className="lesson-audio-reader" aria-label="Listen to lesson">
    <div className="lesson-audio-reader-copy"><span className="lesson-audio-flag" aria-label={locale}>{flag}</span><div><strong>Listen to this lesson</strong><small>Audio reader · {languageName(locale)} · {selectedVoice?.name || "Device voice"}</small></div><button type="button" className="lesson-audio-edit" aria-label="Edit audio language and voice" onClick={() => setSettingsOpen((open) => !open)} title="Language and voice settings">✎</button></div>
    {!supported ? <p className="lesson-audio-unavailable">Audio reading is not supported by this browser.</p> : <div className="lesson-audio-controls">
      {!playing ? <button type="button" className="lesson-audio-button" onClick={play} disabled={preparing}>{preparing ? "Preparing tutor narration…" : paused ? "Resume audio" : "Play teaching audio"}</button> : <button type="button" className="lesson-audio-button" onClick={pause}>Pause</button>}
      <button type="button" className="lesson-audio-button lesson-audio-secondary" onClick={stop} disabled={!playing && !paused}>Stop</button>
      <label className="lesson-audio-speed">Speed<select value={rate} onChange={(e) => setRate(Number(e.target.value))}><option value={0.75}>0.75×</option><option value={1}>1×</option><option value={1.25}>1.25×</option><option value={1.5}>1.5×</option><option value={1.75}>1.75×</option></select></label>
    </div>}
    {settingsOpen && supported && <div className="lesson-audio-settings">
      <label>Language<select value={locale} onChange={(e) => { setLocale(e.target.value); setVoiceName(""); }}><option value="" disabled>Select language</option>{languages.map((lang) => <option value={lang} key={lang}>{flagFor(lang)} {languageName(lang)} ({lang})</option>)}</select></label>
      <label>Voice<select value={selectedVoice?.name || ""} onChange={(e) => setVoiceName(e.target.value)}>{matchingVoices.length ? matchingVoices.map((item) => <option key={item.name} value={item.name}>{item.name}{item.voice.default ? " · Default" : ""}</option>) : <option value="">No voice available for this language</option>}</select></label>
      <div className="lesson-audio-settings-actions"><button type="button" className="lesson-audio-button lesson-audio-secondary" onClick={() => speak(hello, true)} disabled={!selectedVoice}>▶ Preview “Hello”</button><button type="button" className="lesson-audio-button" onClick={saveSettings}>Save settings</button></div>
      {!matchingVoices.length && <small className="lesson-audio-hint">No installed device voice matches this language. Add voices in your device accessibility or speech settings.</small>}
    </div>}
    {preparing && <small className="lesson-audio-hint" role="status">Preparing a lesson-specific teaching script in {languageName(locale)} before playback. This can take a moment.</small>}
    {audioError && <small className="lesson-audio-hint lesson-audio-error" role="alert">{audioError}</small>}
    {saved && <small className="lesson-audio-saved" role="status">Audio language and voice saved on this device.</small>}
  </section>;
}
