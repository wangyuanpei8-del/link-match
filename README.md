# 点心连连看

两种玩法：连连看（限时，有蒸笼、饼干砖、快糊的点心三种机关）和消消乐（限步数，收够目标过关）。

竖屏手机玩的 3D 连连看：两个一样的点心，连线最多拐两次弯就能消。主要为 iPhone 做，手感和流畅度第一。

试玩：https://wangyuanpei8-del.github.io/link-match/

- 不用引擎，直接写 WebGL2，没有构建步骤，静态文件就能跑。
- `js/rules.js` 规则和关卡数值，`js/main.js` 流程和手感，`js/gl.js` 画面，`js/audio.js` 合成声音。
- `tools/sweets.mjs` 是十六种点心的雕刻脚本。改完在 `tools/` 里跑 `npm install`、`node bake.mjs`，会重新生成 `assets/` 和 `js/sweets.js`。
- `js/rules3.js` 消消乐规则和关卡，`js/play3.js` 消消乐演出，`js/guide.js` 玩法说明。
- `node tools/test-match3.mjs` 用三种机器人试打各关，看过关率。
- `node tools/test-rules.mjs` 检查连线判断，并自动打完 400 盘。

每次发布前，把 `?v=` 后面的数字统一加一（index.html、style.css、js/ 里的 import 和 assets 地址），免得手机把新旧文件混着用。

## 每次发布

1. 把所有 `?v=` 数字统一加一。
2. 在 `js/guide.js` 的 `NEWS` 最前面加一条（`v` 加一），玩家下次打开会看到一次版本公告。
