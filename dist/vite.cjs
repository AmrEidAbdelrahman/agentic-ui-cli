"use strict";Object.defineProperty(exports, "__esModule", {value: true}); function _interopRequireWildcard(obj) { if (obj && obj.__esModule) { return obj; } else { var newObj = {}; if (obj != null) { for (var key in obj) { if (Object.prototype.hasOwnProperty.call(obj, key)) { newObj[key] = obj[key]; } } } newObj.default = obj; return newObj; } } function _nullishCoalesce(lhs, rhsFn) { if (lhs != null) { return lhs; } else { return rhsFn(); } }




var _chunkRFBOEZ6Fcjs = require('./chunk-RFBOEZ6F.cjs');



var _chunkIJKBK4CHcjs = require('./chunk-IJKBK4CH.cjs');

// packages/build-plugin/src/vite.ts
var _path = require('path');
function agenticSource(options = {}) {
  let root = options.root;
  return {
    name: "agentic-ui:source",
    enforce: "pre",
    apply: (_config, env) => options.enabled !== false && (options.dev === true || env.command === "build"),
    configResolved(config) {
      root ??= config.root;
    },
    transform(code, id) {
      if (!_chunkIJKBK4CHcjs.shouldTransform.call(void 0, id, options)) return null;
      return _chunkIJKBK4CHcjs.transformSource.call(void 0, code, id, { ...options, root });
    }
  };
}
var vite_default = agenticSource;
function agenticUI(options = {}) {
  let resolved;
  let source = null;
  let command = "serve";
  return {
    name: "agentic-ui",
    enforce: "pre",
    async config(user, env) {
      command = env.command;
      const root = _path.resolve.call(void 0, _nullishCoalesce(user.root, () => ( process.cwd())));
      const envDir = typeof user.envDir === "string" ? _path.resolve.call(void 0, root, user.envDir) : root;
      const { loadEnv } = await Promise.resolve().then(() => _interopRequireWildcard(require("vite")));
      const vars = { ...loadEnv(env.mode, envDir, ""), ...process.env };
      resolved = _chunkRFBOEZ6Fcjs.resolveForBuild.call(void 0, options, vars, env.mode);
      return { define: { [_chunkRFBOEZ6Fcjs.DEFINE_NAME]: JSON.stringify(_chunkRFBOEZ6Fcjs.defineValue.call(void 0, resolved)) } };
    },
    configResolved(config) {
      const s = resolved ? _chunkRFBOEZ6Fcjs.sourceOptions.call(void 0, options, resolved) : null;
      source = s && (s.dev === true || command === "build") ? { ...s, root: _nullishCoalesce(s.root, () => ( config.root)) } : null;
    },
    transform(code, id) {
      if (!source || !_chunkIJKBK4CHcjs.shouldTransform.call(void 0, id, source)) return null;
      return _chunkIJKBK4CHcjs.transformSource.call(void 0, code, id, source);
    }
  };
}




exports.agenticSource = agenticSource; exports.agenticUI = agenticUI; exports.default = vite_default;
