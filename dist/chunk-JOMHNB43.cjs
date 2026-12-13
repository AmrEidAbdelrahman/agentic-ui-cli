"use strict";Object.defineProperty(exports, "__esModule", {value: true}); function _nullishCoalesce(lhs, rhsFn) { if (lhs != null) { return lhs; } else { return rhsFn(); } } function _optionalChain(ops) { let lastAccessLHS = undefined; let value = ops[0]; let i = 1; while (i < ops.length) { const op = ops[i]; const fn = ops[i + 1]; i += 2; if ((op === 'optionalAccess' || op === 'optionalCall') && value == null) { return undefined; } if (op === 'access' || op === 'optionalAccess') { lastAccessLHS = value; value = fn(value); } else if (op === 'call' || op === 'optionalCall') { value = fn((...args) => value.call(lastAccessLHS, ...args)); lastAccessLHS = undefined; } } return value; }// packages/build-plugin/src/config.ts
var _crypto = require('crypto');

// packages/core/src/report.ts
var DEFAULT_RULES = {
  severities: [
    { name: "Critical", definition: "Blocks a main task (sign-in, checkout, saving) or loses data, with no workaround.", trackers: { jira: "Highest", "azure-devops": "1 - Critical", linear: "1", github: "severity: critical", gitlab: "severity::critical" } },
    { name: "High", definition: "A feature is broken or wrong, but there is a workaround.", trackers: { jira: "High", "azure-devops": "2 - High", linear: "2", github: "severity: high", gitlab: "severity::high" } },
    { name: "Minor", definition: "Works, but looks or reads wrong: layout, spacing, wording.", trackers: { jira: "Medium", "azure-devops": "3 - Medium", linear: "3", github: "severity: minor", gitlab: "severity::minor" } },
    { name: "Trivial", definition: "Polish that few people would notice.", trackers: { jira: "Low", "azure-devops": "4 - Low", linear: "4", github: "severity: trivial", gitlab: "severity::trivial" } }
  ],
  types: ["Visual", "Functional", "Content", "Accessibility", "Performance"],
  titleFormat: "{summary}",
  required: [],
  language: "",
  improveEvery: false
};

// packages/toolbar/src/shortcut.ts
var MODIFIERS = ["Ctrl", "Alt", "Shift", "Meta"];
function parseShortcut(s) {
  const parts = s.split("+").filter(Boolean);
  const code = parts.pop();
  if (!code) return null;
  const mods = /* @__PURE__ */ new Set();
  for (const p of parts) {
    if (!MODIFIERS.includes(p)) return null;
    mods.add(p);
  }
  return { mods, code };
}

// packages/toolbar/src/config.ts
var FEATURES = ["textComments", "areaNotes", "screenshots", "replay", "flow", "console", "network", "sourceInfo", "deviceInfo", "export", "import", "improve", "agent"];
var EXPORT_FORMATS = ["copy", "pdf", "csv", "html", "md", "json"];
var UI_SETTINGS = ["theme", "position", "shortcut", "color"];
var ACCESS_MODES = ["open", "url-flag", "passcode"];
var THEMES = ["dark", "light", "system"];
var POSITIONS = ["bottom-right", "bottom-left", "top-right", "top-left"];
var SECTIONS = ["expected", "actual", "steps", "severity"];
var NOT_BUILT = ["replay", "improve"];
var KEYS = {
  "": ["environments", "access", "badge", "features", "fields", "privacy", "ui", "build"],
  access: ["mode", "param", "passcode"],
  features: FEATURES,
  fields: ["types", "severities", "titleFormat", "required", "language"],
  privacy: ["mask", "keepUrlParams"],
  ui: ["theme", "position", "shortcut", "color", "userCanChange"],
  build: ["version"],
  "features.screenshots": ["max"],
  "features.replay": ["minutes"],
  "features.flow": ["replay"]
};
function unknownKeys(obj, path, errors) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return;
  const known = KEYS[path];
  if (!known) return;
  for (const key of Object.keys(obj)) {
    const at = path ? `${path}.${key}` : key;
    if (!known.includes(key)) {
      const near = known.find((k) => close(k, key));
      errors.push(`${at} is not a setting.${near ? ` Did you mean ${path ? `${path}.` : ""}${near}?` : ` Known: ${known.join(", ")}.`}`);
      continue;
    }
    unknownKeys(obj[key], at, errors);
  }
}
function close(a, b) {
  const x = a.toLowerCase(), y = b.toLowerCase();
  if (x === y) return true;
  if (Math.abs(x.length - y.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < x.length && j < y.length) {
    if (x[i] === y[j]) {
      i++;
      j++;
      continue;
    }
    if (++edits > 1) return false;
    if (x.length > y.length) i++;
    else if (y.length > x.length) j++;
    else if (x[i] === y[j + 1] && x[i + 1] === y[j]) {
      i += 2;
      j += 2;
    } else {
      i++;
      j++;
    }
  }
  return edits + (x.length - i) + (y.length - j) <= 1;
}
var isStrings = (v) => Array.isArray(v) && v.every((s) => typeof s === "string");
var list = (v) => (_nullishCoalesce(v, () => ( ""))).split(",").map((s) => s.trim()).filter(Boolean);
function bool(v, name, errors) {
  if (v === void 0 || v.trim() === "") return void 0;
  const s = v.trim().toLowerCase();
  if (["1", "true", "on", "yes"].includes(s)) return true;
  if (["0", "false", "off", "no"].includes(s)) return false;
  errors.push(`${name} must be true or false, not "${v}".`);
  return void 0;
}
function passcodeText(passcode) {
  return `agentic-ui:${passcode.trim()}`;
}
function resolveConfig(input = {}) {
  const errors = [];
  const warnings = [];
  const raw = _nullishCoalesce(input.config, () => ( {}));
  const env = _nullishCoalesce(input.env, () => ( {}));
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) errors.push("The config must be an object, e.g. defineConfig({ ... }).");
  const c = typeof raw === "object" && raw !== null && !Array.isArray(raw) ? raw : {};
  unknownKeys(c, "", errors);
  const environment = (env.AGENTIC_UI_ENV || env.APP_ENV || input.fallbackEnvironment || "development").trim();
  let environments = ["development"];
  if (c.environments !== void 0) {
    if (isStrings(c.environments)) environments = c.environments.map((e) => e.trim());
    else errors.push('environments must be a list of names, e.g. ["development", "staging"].');
  }
  const forced = bool(env.AGENTIC_UI_ENABLED, "AGENTIC_UI_ENABLED", errors);
  const enabled = _nullishCoalesce(forced, () => ( environments.includes(environment)));
  const access = _nullishCoalesce(c.access, () => ( {}));
  let mode = environment === "development" ? "open" : "url-flag";
  const modeIn = _optionalChain([env, 'access', _ => _.AGENTIC_UI_ACCESS, 'optionalAccess', _2 => _2.trim, 'call', _3 => _3()]) || access.mode;
  if (modeIn !== void 0) {
    if (ACCESS_MODES.includes(modeIn)) mode = modeIn;
    else errors.push(`access.mode must be one of ${ACCESS_MODES.join(", ")}, not "${modeIn}".`);
  }
  let param = "feedback";
  if (access.param !== void 0) {
    if (typeof access.param === "string" && /^[\w-]+$/.test(access.param)) param = access.param;
    else errors.push("access.param must be a URL parameter name: letters, digits, - or _.");
  }
  const passcode = _nullishCoalesce(env.AGENTIC_UI_PASSCODE, () => ( access.passcode));
  let passcodeHash;
  if (mode === "passcode") {
    if (typeof passcode === "string" && passcode.trim()) {
      if (input.sha256) passcodeHash = input.sha256(passcodeText(passcode));
      else errors.push('access.mode is "passcode", which needs the build plugin to hash the passcode.');
    } else if (enabled) errors.push('access.mode is "passcode" but no passcode is set. Set AGENTIC_UI_PASSCODE.');
  } else if (passcode) {
    warnings.push(`A passcode is set but access.mode isn't "passcode", so it isn't used.`);
  }
  if (access.passcode && enabled && mode === "passcode") {
    warnings.push("access.passcode is in the config file. Prefer AGENTIC_UI_PASSCODE, so it isn't committed.");
  }
  let badge = environment === "development" ? void 0 : environment.charAt(0).toUpperCase() + environment.slice(1);
  const badgeIn = env.AGENTIC_UI_BADGE !== void 0 ? ["off", "false", ""].includes(env.AGENTIC_UI_BADGE.trim().toLowerCase()) ? false : env.AGENTIC_UI_BADGE.trim() : c.badge;
  if (badgeIn === false) badge = void 0;
  else if (typeof badgeIn === "string") badge = badgeIn.trim() || void 0;
  else if (badgeIn !== void 0) errors.push("badge must be text or false.");
  const features = resolveFeatures(c.features, env, environment, errors, warnings);
  const fields = resolveFields(c.fields, errors);
  const privacy = resolvePrivacy(c.privacy, errors);
  const ui = resolveUi(c.ui, errors);
  let version = _optionalChain([env, 'access', _4 => _4.AGENTIC_UI_VERSION, 'optionalAccess', _5 => _5.trim, 'call', _6 => _6()]) || void 0;
  if (!version && _optionalChain([c, 'access', _7 => _7.build, 'optionalAccess', _8 => _8.version]) !== void 0) {
    const v = c.build.version;
    if (typeof v !== "string") errors.push('build.version must be text, e.g. "env:GIT_SHA".');
    else if (v.startsWith("env:")) {
      const name = v.slice(4).trim();
      version = _optionalChain([env, 'access', _9 => _9[name], 'optionalAccess', _10 => _10.trim, 'call', _11 => _11()]) || void 0;
      if (!version && enabled) warnings.push(`build.version reads ${name}, which isn't set in this build.`);
    } else version = v.trim() || void 0;
  }
  const config = {
    version: 1,
    enabled,
    environment,
    access: passcodeHash ? { mode, param, passcodeHash } : { mode, param },
    ...badge ? { badge } : {},
    features,
    fields,
    privacy,
    ui,
    build: version ? { version } : {}
  };
  return { config, errors: errors.map((e) => `Agentic UI config: ${e}`), warnings: warnings.map((w) => `Agentic UI config: ${w}`) };
}
function resolveFeatures(f, env, environment, errors, warnings) {
  const out = {
    textComments: true,
    areaNotes: true,
    screenshots: { max: 5 },
    replay: { minutes: 3 },
    flow: { replay: true },
    console: true,
    network: true,
    sourceInfo: true,
    deviceInfo: true,
    export: [...EXPORT_FORMATS],
    import: environment === "development",
    improve: false,
    agent: environment === "development"
  };
  const asked = /* @__PURE__ */ new Set();
  const given = _nullishCoalesce(f, () => ( {}));
  if (typeof given !== "object" || Array.isArray(given)) {
    errors.push("features must be an object.");
    return out;
  }
  const flag = (name) => {
    const v = given[name];
    if (v === void 0) return;
    if (typeof v !== "boolean") {
      errors.push(`features.${name} must be true or false.`);
      return;
    }
    out[name] = v;
    if (v) asked.add(name);
  };
  for (const n of ["textComments", "areaNotes", "console", "network", "sourceInfo", "deviceInfo", "import", "improve", "agent"]) flag(n);
  const num = (v, at, min, max) => {
    if (v === void 0) return void 0;
    if (typeof v !== "number" || !Number.isInteger(v) || v < min || v > max) {
      errors.push(`${at} must be a whole number from ${min} to ${max}.`);
      return void 0;
    }
    return v;
  };
  if (given.screenshots !== void 0) {
    const s = given.screenshots;
    if (s === false) out.screenshots = false;
    else if (s === true) {
      out.screenshots = { max: 5 };
      asked.add("screenshots");
    } else if (typeof s === "object" && s) {
      out.screenshots = { max: _nullishCoalesce(num(s.max, "features.screenshots.max", 1, 5), () => ( 5)) };
      asked.add("screenshots");
    } else errors.push("features.screenshots must be true, false or { max }.");
  }
  if (given.replay !== void 0) {
    const r = given.replay;
    if (r === false) out.replay = false;
    else if (r === true) {
      out.replay = { minutes: 3 };
      asked.add("replay");
    } else if (typeof r === "object" && r) {
      out.replay = { minutes: _nullishCoalesce(num(r.minutes, "features.replay.minutes", 1, 10), () => ( 3)) };
      asked.add("replay");
    } else errors.push("features.replay must be true, false or { minutes }.");
  }
  if (given.flow !== void 0) {
    const fl = given.flow;
    if (fl === false) out.flow = false;
    else if (fl === true) {
      out.flow = { replay: true };
      asked.add("flow");
    } else if (typeof fl === "object" && fl) {
      if (fl.replay !== void 0 && typeof fl.replay !== "boolean") errors.push("features.flow.replay must be true or false.");
      out.flow = { replay: fl.replay !== false };
      asked.add("flow");
    } else errors.push("features.flow must be true, false or { replay }.");
  }
  if (given.export !== void 0) {
    const e = given.export;
    if (e === true) out.export = [...EXPORT_FORMATS];
    else if (e === false) out.export = [];
    else if (isStrings(e)) {
      const bad = e.filter((x) => !EXPORT_FORMATS.includes(x));
      if (bad.length) errors.push(`features.export has ${bad.map((b) => `"${b}"`).join(", ")}. Formats: ${EXPORT_FORMATS.join(", ")}.`);
      out.export = EXPORT_FORMATS.filter((x) => e.includes(x));
    } else errors.push(`features.export must be true, false or a list of ${EXPORT_FORMATS.join(", ")}.`);
  }
  for (const item of list(env.AGENTIC_UI_FEATURES)) {
    const off = item.startsWith("-");
    const name = off ? item.slice(1) : item.replace(/^\+/, "");
    if (!FEATURES.includes(name)) {
      const near = FEATURES.find((k) => close(k, name));
      errors.push(`AGENTIC_UI_FEATURES has "${item}", which isn't a feature.${near ? ` Did you mean ${off ? "-" : ""}${near}?` : ""}`);
      continue;
    }
    const n = name;
    if (n === "screenshots") out.screenshots = off ? false : out.screenshots || { max: 5 };
    else if (n === "replay") out.replay = off ? false : out.replay || { minutes: 3 };
    else if (n === "flow") out.flow = off ? false : out.flow || { replay: true };
    else if (n === "export") out.export = off ? [] : out.export.length ? out.export : [...EXPORT_FORMATS];
    else out[n] = !off;
    if (off) asked.delete(n);
    else asked.add(n);
  }
  for (const n of NOT_BUILT) {
    if (asked.has(n)) warnings.push(`features.${n} is on, but the npm package doesn't do it yet. It has no effect for now.`);
  }
  return out;
}
function resolveFields(f, errors) {
  if (f === void 0 || f === false) return null;
  if (typeof f !== "object" || f === null || Array.isArray(f)) {
    errors.push("fields must be false or an object.");
    return null;
  }
  const rules = { ...DEFAULT_RULES, severities: DEFAULT_RULES.severities.map((x) => ({ ...x })), types: [...DEFAULT_RULES.types], required: [] };
  if (f.types !== void 0) {
    if (isStrings(f.types) && f.types.some((t) => t.trim())) rules.types = f.types.map((t) => t.trim()).filter(Boolean);
    else errors.push("fields.types must be a list of names.");
  }
  if (f.severities !== void 0) {
    const sev = [];
    const ok = Array.isArray(f.severities) && f.severities.every((s) => {
      if (typeof s === "string" && s.trim()) {
        sev.push({ name: s.trim(), definition: "" });
        return true;
      }
      if (s && typeof s === "object" && typeof s.name === "string" && s.name.trim() && (s.definition === void 0 || typeof s.definition === "string")) {
        sev.push({ name: s.name.trim(), definition: _nullishCoalesce(_optionalChain([s, 'access', _12 => _12.definition, 'optionalAccess', _13 => _13.trim, 'call', _14 => _14()]), () => ( "")) });
        return true;
      }
      return false;
    });
    if (ok && sev.length) rules.severities = sev;
    else errors.push("fields.severities must be a list of names or { name, definition }, most severe first.");
  }
  if (f.titleFormat !== void 0) {
    if (typeof f.titleFormat === "string" && f.titleFormat.trim()) rules.titleFormat = f.titleFormat.trim();
    else errors.push('fields.titleFormat must be text, e.g. "[{type}] {summary}".');
  }
  if (f.required !== void 0) {
    if (isStrings(f.required) && f.required.every((s) => SECTIONS.includes(s))) rules.required = f.required;
    else errors.push(`fields.required must be a list of ${SECTIONS.join(", ")}.`);
  }
  if (f.language !== void 0) {
    if (typeof f.language === "string") rules.language = f.language.trim();
    else errors.push('fields.language must be text, e.g. "English".');
  }
  return rules;
}
function resolvePrivacy(p, errors) {
  const out = { mask: [], keepUrlParams: [] };
  if (p === void 0) return out;
  if (p.mask !== void 0) {
    if (isStrings(p.mask)) out.mask = p.mask.map((s) => s.trim()).filter(Boolean);
    else errors.push("privacy.mask must be a list of CSS selectors.");
  }
  if (p.keepUrlParams !== void 0) {
    if (isStrings(p.keepUrlParams)) out.keepUrlParams = p.keepUrlParams.map((s) => s.trim()).filter(Boolean);
    else errors.push("privacy.keepUrlParams must be a list of parameter names.");
  }
  return out;
}
function normalizeShortcut(input) {
  const parts = input.split("+").map((p) => p.trim()).filter(Boolean);
  const key = parts.pop();
  if (!key || parts.length === 0) return null;
  const names = { ctrl: "Ctrl", control: "Ctrl", alt: "Alt", option: "Alt", shift: "Shift", meta: "Meta", cmd: "Meta", command: "Meta" };
  const mods = parts.map((p) => names[p.toLowerCase()]);
  if (mods.some((m) => !m)) return null;
  const code = /^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : /^\d$/.test(key) ? `Digit${key}` : key;
  const out = [...new Set(mods)].join("+") + "+" + code;
  return parseShortcut(out) ? out : null;
}
function resolveUi(u, errors) {
  const out = { defaults: {}, userCanChange: [...UI_SETTINGS] };
  if (u === void 0) return out;
  if (u.theme !== void 0) {
    if (THEMES.includes(u.theme)) out.defaults.theme = u.theme;
    else errors.push(`ui.theme must be one of ${THEMES.join(", ")}.`);
  }
  if (u.position !== void 0) {
    if (POSITIONS.includes(u.position)) out.defaults.position = u.position;
    else errors.push(`ui.position must be one of ${POSITIONS.join(", ")}.`);
  }
  if (u.shortcut !== void 0) {
    const sc = typeof u.shortcut === "string" ? normalizeShortcut(u.shortcut) : null;
    if (sc) out.defaults.shortcut = sc;
    else errors.push('ui.shortcut must be modifiers and a key, e.g. "Alt+Shift+A" or "Ctrl+Shift+KeyF".');
  }
  if (u.color !== void 0) {
    if (typeof u.color === "string" && (u.color === "" || /^#[0-9a-f]{6}$/i.test(u.color))) out.defaults.color = u.color;
    else errors.push('ui.color must be a colour like "#0b7ae3", or "" for the default.');
  }
  if (u.userCanChange !== void 0) {
    if (isStrings(u.userCanChange) && u.userCanChange.every((s) => UI_SETTINGS.includes(s))) out.userCanChange = u.userCanChange;
    else errors.push(`ui.userCanChange must be a list of ${UI_SETTINGS.join(", ")}.`);
  }
  return out;
}

// packages/build-plugin/src/config.ts
var DEFINE_NAME = "__AGENTIC_UI__";
var AgenticUIConfigError = class extends Error {
  constructor(errors) {
    super(`Agentic UI: the config has ${errors.length === 1 ? "a mistake" : `${errors.length} mistakes`}:
${errors.map((e) => `  - ${e.replace(/^Agentic UI config: /, "")}`).join("\n")}`);
    this.errors = errors;
    this.name = "AgenticUIConfigError";
  }
  
};
function resolveForBuild(options, env, fallbackEnvironment) {
  const sha256 = (text) => _crypto.createHash.call(void 0, "sha256").update(text).digest("hex");
  const r = resolveConfig({ config: options.config, env, fallbackEnvironment, sha256 });
  if (r.errors.length) throw new AgenticUIConfigError(r.errors);
  const warn = _nullishCoalesce(options.warn, () => ( ((m) => console.warn(m))));
  if (r.config.enabled) for (const w of r.warnings) warn(w);
  return r.config;
}
function defineValue(config) {
  return config.enabled ? config : false;
}
function sourceOptions(options, config) {
  if (options.source === false || !config.enabled || !config.features.sourceInfo) return null;
  return { ..._nullishCoalesce(options.source, () => ( {})) };
}






exports.DEFINE_NAME = DEFINE_NAME; exports.resolveForBuild = resolveForBuild; exports.defineValue = defineValue; exports.sourceOptions = sourceOptions;
