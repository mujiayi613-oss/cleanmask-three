# cleanmask-three

**给 Three.js 清扫游戏用的渐变污染层。** 刷子经过的地方污染连续变淡、
露出干净地面，不会一格一格突然跳变；自带清洁进度统计和存档/恢复。

[English](./README.md) · MIT 许可证 · 核心零依赖

## 为什么做这个

清扫/修复类游戏（高压水枪、海滩清理、星球清扫……）都要解决同一件事：
一层能被刷子平滑擦掉的污染、每个位置记着有多脏、还能存档恢复。
每个项目自己手写，往往要么是方格跳变，要么每帧全屏重绘。

本库把这一块抽成一个小而经过测试的工具：

- **`DirtMask`**：与渲染器无关的污染网格（`Float32Array`，值 0–1），
  平滑衰减的刷子、连续线条笔触、进度百分比、脏格追踪（局部上传纹理）、
  紧凑的 base64 存档。零依赖，Canvas 2D 也能用。
- **`DirtGround`**：Three.js 地面，着色器按污染值混合脏/净两种颜色
  （带程序噪声，大面积不发平）。按世界坐标清扫，UV 换算和纹理同步都包了。

## 快速开始

```bash
npm install cleanmask-three three
```

```js
import { DirtGround } from 'cleanmask-three/three';

const ground = new DirtGround({ size: 20, resolution: 256 });
scene.add(ground);

// 射线打到地面后，在命中点清扫：
ground.cleanAt(hitPoint, { radius: 0.055, strength: 0.35 });
console.log(Math.round(ground.progress() * 100) + '% 已清洁');

// 存档与恢复：
localStorage.setItem('save', JSON.stringify(ground.mask.serialize()));
```

## 示例

```bash
npm run demo   # 打开 http://localhost:5173
```

在地面上拖动即可清扫，进度自动存浏览器本地，Reset 按钮恢复全脏。
示例是单个 HTML 文件（import map），无需构建。

## 设计要点

- **连续而非二值**：每格存“有多脏”，刷子按衰减比例擦除——牙刷慢、
  工业清洗机快，只调 `strength` 一个参数。
- **手机友好**：清扫只碰刷子范围内的格子；纹理只同步变化的格子；
  256×256 网格仅 64 KB。
- **存档友好**：快照量化为字节再 base64，256×256 约 87 KB JSON，
  格式带版本号，旧存档可继续读。

## 参与贡献

欢迎 issue 和 PR，见 [CONTRIBUTING.md](./CONTRIBUTING.md)。
`npm test` 跑测试（Node 内置运行器，零依赖）。

## 许可证

[MIT](./LICENSE)
