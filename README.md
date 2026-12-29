# 点心连连看

竖屏手机玩的 3D 连连看：两个一样的点心，连线最多拐两次弯就能消。主要为 iPhone 做，手感和流畅度第一。

试玩：https://wangyuanpei8-del.github.io/link-match/

- 不用引擎，直接写 WebGL2，没有构建步骤，静态文件就能跑。
- `js/rules.js` 规则和关卡数值，`js/main.js` 流程和手感，`js/gl.js` 画面，`js/audio.js` 合成声音。
- `tools/sweets.mjs` 是十六种点心的雕刻脚本。改完在 `tools/` 里跑 `npm install`、`node bake.mjs`，会重新生成 `assets/` 和 `js/sweets.js`。
- `node tools/test-rules.mjs` 检查连线判断，并自动打完 400 盘。
