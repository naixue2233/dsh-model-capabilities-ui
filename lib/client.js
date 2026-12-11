/**
 * 客户端半边：在官方模型菜单里加一行「图片输入」开关。
 *
 * 位置用官方插槽 conversation.input.model.options —— 模型菜单在模型、推理等级之后
 * 追加会话选项的地方，所以这一行落在「启用智能体团队协作」同一列。
 *
 * 官方 provider（deepseek 官方模型）本来就不吃图片，选到它时整行隐藏。
 * 判定走共享的模型目录（ctx.modelDirectories），跟着菜单里的选择实时变，不用重启。
 *
 * 样式全走 inline style（React 写 CSSOM），不注入 <style>：CSP 下 <style> 可能被拦。
 */
window.__ModuleLoader__.load({
  id: "@custom/dsh-model-capabilities-ui",
  factory: function (require) {
    var module = { exports: {} };
    var exports = module.exports;

    var React = require("react");

    var SLOT_NAME = "conversation.input.model.options";
    var ENTRY_ID = "model-capabilities-ui";
    var STORE_KEY = "dsh-model-capabilities-ui.imageInput";

    /** 官方模型：provider id 以 deepseek 开头（deepseek-account 等）。 */
    var OFFICIAL_PROVIDER = /^deepseek(-|$)/i;

    // ponytail: 这两个色值是从官方开关的截图里取的（深色主题）。换浅色主题要换成 design token。
    var ON_COLOR = "var(--dsw-alias-state-business-primary-muted, #c6d0f5)";
    var OFF_COLOR = "var(--dsw-alias-bg-l2, #3d404e)";
    var KNOB_COLOR = "var(--dsw-alias-bg-base, #232634)";

    var ROW_STYLE = {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 16,
      minHeight: 34,
      padding: "0 8px",
      borderRadius: 8,
      color: "var(--dsw-alias-label-primary, #dfe3f0)",
      fontSize: 13,
      lineHeight: "20px",
      userSelect: "none",
    };

    var LABEL_STYLE = { display: "inline-flex", alignItems: "center", gap: 6, minWidth: 0 };

    var INPUT_STYLE = {
      position: "absolute",
      inset: 0,
      width: "100%",
      height: "100%",
      margin: 0,
      padding: 0,
      opacity: 0,
      cursor: "inherit",
      appearance: "none",
      WebkitAppearance: "none",
    };

    var KNOB_STYLE = {
      position: "absolute",
      top: 2,
      width: 14,
      height: 14,
      borderRadius: "50%",
      background: KNOB_COLOR,
      transition: "left .15s ease",
    };

    var IS_ZH = (function () {
      try {
        return /^zh/i.test(navigator.language || "");
      } catch (error) {
        return true;
      }
    })();

    var TEXT = IS_ZH
      ? { label: "图片输入", hint: "这条会话是否接收图片输入" }
      : { label: "Image input", hint: "Whether this session accepts image input" };

    function readEnabled() {
      try {
        return localStorage.getItem(STORE_KEY) !== "false";
      } catch (error) {
        return true;
      }
    }

    function writeEnabled(value) {
      try {
        localStorage.setItem(STORE_KEY, value ? "true" : "false");
      } catch (error) {
        /* 存不下只影响下次记不记得 */
      }
      return value;
    }

    /** 会话的共享模型目录；目录还没挂上时返回 null。 */
    function directoryOf(ctx, sessionId) {
      try {
        var directory = ctx.modelDirectories.directoryFor(sessionId);
        if (directory && directory.store && typeof directory.store.getSnapshot === "function") return directory;
      } catch (error) {
        /* 目录随会话作用域挂载，没就绪就当没有 */
      }
      return null;
    }

    var NO_SUBSCRIPTION = {
      get: function () {
        return null;
      },
      subscribe: function () {
        return function () {};
      },
    };

    function makeRow(ctx) {
      return function ImageInputRow(props) {
        var sessionId = props && props.sessionId;

        var subscription = React.useMemo(function () {
          var directory = directoryOf(ctx, sessionId);
          if (directory === null) return NO_SUBSCRIPTION;
          return {
            get: function () {
              return directory.store.getSnapshot();
            },
            subscribe: function (onChange) {
              return directory.store.subscribe(onChange);
            },
          };
        }, [sessionId]);

        var state = React.useSyncExternalStore(subscription.subscribe, subscription.get, subscription.get);

        var enabledState = React.useState(readEnabled);
        var enabled = enabledState[0];
        var setEnabled = enabledState[1];
        var focusState = React.useState(false);
        var focused = focusState[0];
        var setFocused = focusState[1];

        var current = state && state.current;
        // 官方模型不吃图片：整行不出现。
        if (current === null || current === undefined || OFFICIAL_PROVIDER.test(String(current.provider))) return null;

        var locked = !!props && props.locked;

        var switchStyle = {
          position: "relative",
          flex: "none",
          display: "inline-flex",
          alignItems: "center",
          width: 36,
          height: 18,
          cursor: locked ? "not-allowed" : "pointer",
          opacity: locked ? 0.5 : 1,
        };

        var trackStyle = {
          position: "relative",
          width: 36,
          height: 18,
          borderRadius: 9,
          background: enabled ? ON_COLOR : OFF_COLOR,
          boxShadow: focused ? "0 0 0 2px rgba(153,200,255,.55)" : "none",
          transition: "background .15s ease, box-shadow .15s ease",
          pointerEvents: "none",
        };

        var knobStyle = Object.assign({}, KNOB_STYLE, { left: enabled ? 20 : 2 });

        return React.createElement(
          "div",
          { "data-mcu-part": "row", style: ROW_STYLE, title: TEXT.hint },
          React.createElement("span", { "data-mcu-part": "label", style: LABEL_STYLE }, TEXT.label),
          React.createElement(
            "label",
            { "data-mcu-part": "switch", style: switchStyle },
            React.createElement("input", {
              type: "checkbox",
              role: "switch",
              "aria-label": TEXT.label,
              checked: enabled,
              disabled: locked,
              style: INPUT_STYLE,
              onFocus: function () {
                setFocused(true);
              },
              onBlur: function () {
                setFocused(false);
              },
              onChange: function (event) {
                setEnabled(writeEnabled(event.target.checked));
              },
            }),
            React.createElement(
              "span",
              { "data-mcu-part": "track", "aria-hidden": "true", style: trackStyle },
              React.createElement("span", { "data-mcu-part": "knob", style: knobStyle })
            )
          )
        );
      };
    }

    function apply(ctx) {
      try {
        var Row = makeRow(ctx);
        ctx.slots.inject(SLOT_NAME, function () {
          return ctx.slots.register(
            {
              name: SLOT_NAME,
              id: ENTRY_ID,
              // 会话 id 的标准来路；目录查询按会话走，缺它整行都藏起来。
              inject: function (sessionId) {
                return { sessionId: sessionId };
              },
            },
            Row
          );
        });
      } catch (error) {
        try {
          console.error("[model-capabilities-ui] 插槽注册失败，开关不会出现：", error);
        } catch (inner) {
          /* 忽略 */
        }
      }
    }

    exports.apply = apply;
    exports.inject = ["slots", "modelDirectories"];

    return module.exports;
  },
});
