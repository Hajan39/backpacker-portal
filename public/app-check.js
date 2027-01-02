// The check against robots for the apps, see src/app/captcha.ts. It works only
// inside them: the header in vercel.json lets nobody else show this page, and
// the answer goes to the page around it only if that is one of the apps.
const APPS = ["https://localhost", "capacitor://localhost"];
const KEY = /^[\w.-]{1,100}$/;
const FLEXIBLE_MIN_WIDTH = 300;

const [app] = location.ancestorOrigins ?? [];
const wanted = new URLSearchParams(location.search);
const sitekey = wanted.get("key") ?? "";

if (APPS.includes(app) && KEY.test(sitekey)) {
  const tell = (check, token) => parent.postMessage({ check, token }, app);
  const failed = () => {
    tell("failed");
    return true;
  };
  const script = document.createElement("script");
  script.src =
    "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  script.onerror = failed;
  script.onload = () =>
    window.turnstile.render("#check", {
      sitekey,
      appearance: "interaction-only",
      size: innerWidth < FLEXIBLE_MIN_WIDTH ? "compact" : "flexible",
      language: wanted.get("language") || "auto",
      theme: wanted.get("theme") === "dark" ? "dark" : "light",
      "response-field": false,
      callback: (token) => tell("token", token),
      "before-interactive-callback": () => tell("interactive"),
      "unsupported-callback": failed,
      "error-callback": failed,
    });
  document.head.append(script);
}
