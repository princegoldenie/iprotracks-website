"use client";

import Link from "next/link";

import { useEffect, useState } from "react";

type Preferences = { font: string; size: string; theme: string };
const defaults: Preferences = { font: "sans", size: "normal", theme: "light" };

export default function SettingsPanel({ name, email, role }: { name: string; email: string; role: string }) {
  const [prefs, setPrefs] = useState<Preferences>(defaults);
  const [ready, setReady] = useState(false);
  const [device, setDevice] = useState("This browser");
  /* eslint-disable react-hooks/set-state-in-effect -- Restore browser-only preferences and device info after server rendering. */
  useEffect(() => {
    try {
      const saved = localStorage.getItem("iprotracks-preferences");
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<Preferences>;
        setPrefs({
          font: ["sans", "serif", "system"].includes(parsed.font || "") ? parsed.font! : defaults.font,
          size: ["small", "normal", "large", "larger"].includes(parsed.size || "") ? parsed.size! : defaults.size,
          theme: ["light", "dark", "system"].includes(parsed.theme || "") ? parsed.theme! : defaults.theme,
        });
      }
    } catch { /* Use safe defaults when browser storage is unavailable. */ }
    const ua = navigator.userAgent;
    const platform = /iPhone|iPad|iPod/i.test(ua) ? "Apple mobile device" : /Android/i.test(ua) ? "Android device" : /Windows/i.test(ua) ? "Windows computer" : /Macintosh|Mac OS/i.test(ua) ? "Mac computer" : /Linux/i.test(ua) ? "Linux computer" : "This browser";
    const browser = /Edg\\//.test(ua) ? "Edge" : /Chrome\\//.test(ua) ? "Chrome" : /Firefox\\//.test(ua) ? "Firefox" : /Safari\\//.test(ua) ? "Safari" : "Web browser";
    setDevice(platform + " · " + browser);
    setReady(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!ready) return;
    document.documentElement.dataset.ipFont = prefs.font;
    document.documentElement.dataset.ipSize = prefs.size;
    const root = document.documentElement;
    const applyTheme = () => { root.dataset.ipTheme = prefs.theme === "system" ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : prefs.theme; };
    applyTheme();
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", applyTheme);
    try { localStorage.setItem("iprotracks-preferences", JSON.stringify(prefs)); } catch { /* Preferences remain active for this visit. */ }
    return () => media.removeEventListener("change", applyTheme);
  }, [prefs, ready]);
  const update = (key: keyof Preferences, value: string) => setPrefs(current => ({ ...current, [key]: value }));
  return <div className="settings-grid">
    <section className="authoring-panel"><div className="panel-eyebrow">DISPLAY & ACCESSIBILITY</div><h2>Appearance</h2><p className="panel-description">These preferences are saved in this browser and apply to your iProTracks experience on this device.</p>
      <div className="settings-control"><label htmlFor="ip-font">Font family</label><select id="ip-font" value={prefs.font} onChange={e=>update("font",e.target.value)}><option value="sans">Clean sans-serif</option><option value="serif">Classic serif</option><option value="system">System default</option></select></div>
      <div className="settings-control"><label htmlFor="ip-size">Text size</label><select id="ip-size" value={prefs.size} onChange={e=>update("size",e.target.value)}><option value="small">Small</option><option value="normal">Normal</option><option value="large">Large</option><option value="larger">Extra large</option></select></div>
      <div className="settings-control"><label htmlFor="ip-theme">Appearance mode</label><select id="ip-theme" value={prefs.theme} onChange={e=>update("theme",e.target.value)}><option value="light">Light</option><option value="dark">Dark</option><option value="system">Follow device setting</option></select></div>
      <div className="settings-preview"><strong>Preview</strong><p>Your learning experience should be comfortable, clear, and accessible.</p><span>{ready ? "Preferences saved on this device." : "Loading preferences…"}</span></div>
      <button className="button-quiet settings-reset" type="button" onClick={()=>setPrefs(defaults)}>Reset appearance preferences</button>
    </section>
    <section className="authoring-panel"><div className="panel-eyebrow">ACCOUNT & DEVICES</div><h2>Your account</h2><dl className="settings-account"><div><dt>Name</dt><dd>{name}</dd></div><div><dt>Email</dt><dd>{email}</dd></div><div><dt>Role</dt><dd>{role.replaceAll("_"," ")}</dd></div></dl><Link className="button-quiet" href="/profile">Edit profile details ↗</Link>
      <div className="settings-device"><div className="device-heading"><span>Current device</span><span className="device-current">THIS SESSION</span></div><strong>{device}</strong><p>We can identify the browser you are using now. A full signed-in device history and remote session revocation are not yet enabled, so this page does not claim to manage other devices.</p></div>
      <Link className="button-quiet" href="/forgot-password">Change or reset password ↗</Link>
    </section>
  </div>;
}
