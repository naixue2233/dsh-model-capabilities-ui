import { readFileSync } from "node:fs";
import vm from "node:vm";

const src = readFileSync(new URL("lib/client.js", import.meta.url), "utf8");

const sandbox = {
  window: { __ModuleLoader__: { load: () => {} } },
  navigator: { language: "zh-CN" },
  localStorage: {
    _d: {},
    getItem(k) { return this._d[k] ?? null; },
    setItem(k, v) { this._d[k] = String(v); },
  },
  console,
};
vm.createContext(sandbox);
new vm.Script(src).runInContext(sandbox);

const script = new vm.Script(src);

function load(ctx) {
  let loaded = null;
  sandbox.window.__ModuleLoader__.load = (m) => { loaded = m; };
  script.runInContext(sandbox);

  const mod = loaded.factory((name) => {
    if (name === "react") {
      return {
        createElement: (type, props, ...kids) => ({ type, props, kids }),
        useState: (init) => [typeof init === "function" ? init() : init, () => {}],
        useMemo: (fn) => fn(),
        useSyncExternalStore: (subscribe, get) => get(),
      };
    }
    throw new Error("unexpected require: " + name);
  });
  let registered = null;
  const slots = {
    inject: (name, fn) => { registered = { injected: name, reg: fn() }; },
    register: (opts, comp) => ({ opts, comp }),
  };
  mod.apply({ ...ctx, slots });
  return { mod, opts: registered?.reg?.opts, Row: registered?.reg?.comp, injected: registered?.injected };
}

const directoryCtx = (current) => ({
  modelDirectories: {
    directoryFor: () => ({
      store: {
        getSnapshot: () => ({
          current, routable: true, groups: [], failures: [], status: "ready", pending: null, error: null,
        }),
        subscribe: () => () => {},
      },
    }),
  },
});

const official = load(directoryCtx({ provider: "deepseek-account", model: "deepseek-flash" }));
const thirdParty = load(directoryCtx({ provider: "sakura", model: "claude-opus-5-5" }));
const noDirectory = load({ modelDirectories: { directoryFor: () => { throw new Error("not ready"); } } });

const tree = thirdParty.Row({ sessionId: "s", locked: false });
const part = (node, name) => node?.kids?.find?.((k) => k?.props?.["data-mcu-part"] === name);
const label = part(tree, "label");
const switchEl = part(tree, "switch");
const input = switchEl?.kids?.[0];
const track = switchEl?.kids?.[1];
const knob = track?.kids?.[0];

sandbox.localStorage._d = {};
input?.props?.onChange?.({ target: { checked: false } });
const storedFalse = sandbox.localStorage.getItem("dsh-model-capabilities-ui.imageInput");

const lockedTree = thirdParty.Row({ sessionId: "s", locked: true });
const lockedSwitch = part(lockedTree, "switch");
const lockedInput = lockedSwitch?.kids?.[0];

const ok = [
  ["id matches package", thirdParty.mod.__esModule === undefined && src.includes('id: "@custom/dsh-model-capabilities-ui"')],
  ["exports.apply is fn", typeof thirdParty.mod.apply === "function"],
  ["inject declares slots + modelDirectories", JSON.stringify(thirdParty.mod.inject) === '["slots","modelDirectories"]'],
  ["injected model-menu slot", thirdParty.injected === "conversation.input.model.options"],
  ["registered row id", thirdParty.opts?.id === "model-capabilities-ui"],
  ["registration carries the session id", thirdParty.opts?.inject?.("sess-1")?.sessionId === "sess-1"],
  ["official provider hides the row", official.Row({ sessionId: "s" }) === null],
  ["unresolvable directory hides the row", noDirectory.Row({ sessionId: "s" }) === null],
  ["third-party provider shows the row", tree !== null && tree !== undefined],
  ["row is laid out as a menu row", tree?.props?.style?.minHeight === 34 && tree.props.style.justifyContent === "space-between"],
  ["row never injects a style tag", /createElement\(\s*["']style["']/.test(src) === false && /document\.head/.test(src) === false],
  ["label before switch", label !== undefined && switchEl !== undefined && tree.kids[0] === label && tree.kids[1] === switchEl],
  ["switch is role=switch checkbox", input?.props?.type === "checkbox" && input?.props?.role === "switch"],
  ["switch is labelled for a11y", (input?.props?.["aria-label"] || "").length > 0],
  ["checkbox hidden but hit-sized", input?.props?.style?.opacity === 0 && input?.props?.style?.position === "absolute"],
  ["switch tracks stored state", input?.props?.checked === true],
  ["6x3 pill, knob at right when on", switchEl?.props?.style?.width === 36 && knob?.props?.style?.left === 20],
  ["track paints on/off differently", /c6d0f5/.test(track?.props?.style?.background ?? "")],
  ["disabled while menu locked", lockedInput?.props?.disabled === true],
  ["toggling off persists", storedFalse === "false"],
];

let bad = 0;
for (const [name, pass] of ok) { if (!pass) bad++; console.log((pass ? "PASS " : "FAIL ") + name); }
console.log(bad === 0 ? `\nALL PASS (${ok.length})` : `\n${bad} FAILED`);
process.exit(bad === 0 ? 0 : 1);
