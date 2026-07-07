# ネオン崩壊タワー — 設計書

## 概要

WebGL と matter.js を組み合わせたインタラクティブ物理デモ。  
ネオンカラーの発光ブロックが積み重なったタワーをクリックで崩す。  
ブルームグロー・残光・衝突パーティクルで視覚的インパクトを演出する。

---

## 技術スタック

| 役割 | 技術 | 理由 |
|------|------|------|
| 物理エンジン | matter.js 0.19.x | 剛体・衝突・Constraint が揃っている |
| レンダリング | WebGL (生 GLSL) | ブルームなどポストプロセスを自前実装するため |
| ビルド | Vite | 高速 HMR、ES モジュール対応 |
| 言語 | JavaScript (ES2022) | 型なしで素早く試作 |

外部依存は matter.js のみ。Three.js や PixiJS は使わない（シェーダー学習目的も兼ねるため）。

---

## アーキテクチャ

```
src/
├── main.js               # エントリポイント、ゲームループ
├── physics/
│   ├── world.js          # matter.js World / Engine の初期化
│   └── tower.js          # タワー生成・ブロック管理
├── renderer/
│   ├── WebGLRenderer.js  # WebGL コンテキスト・フレームバッファ管理
│   ├── shaders/
│   │   ├── block.vert    # ブロック頂点シェーダー
│   │   ├── block.frag    # ブロック フラグメントシェーダー（ネオン発光）
│   │   ├── particle.vert # パーティクル頂点シェーダー
│   │   ├── particle.frag # パーティクル フラグメントシェーダー
│   │   ├── bloom.frag    # ブルームブラー（水平・垂直 2 パス）
│   │   └── composite.frag # シーン + ブルーム合成
│   └── ParticleSystem.js # 衝突パーティクル管理
├── input/
│   └── mouse.js          # クリック・ドラッグ入力
└── utils/
    └── color.js          # HSL→RGB、パレット定義
```

---

## レンダリングパイプライン

```
[matter.js 物理更新]
        ↓
[ブロック描画] → FBO_scene (色 + 輝度マスク)
        ↓
[パーティクル描画] → FBO_scene に追記
        ↓
[ブルームパス 1] FBO_scene の輝度マスク → FBO_blur_h (水平ガウスブラー)
        ↓
[ブルームパス 2] FBO_blur_h → FBO_blur_v (垂直ガウスブラー)
        ↓
[合成パス] FBO_scene + FBO_blur_v → canvas (加算ブレンド)
```

### ブルームの実装方針

- 輝度閾値でマスク抽出（threshold = 0.7）
- 13-tap ガウスカーネル、2 パス分離フィルタ
- additive blending で元シーンに重ねる

---

## matter.js 設計

### タワー構造

```
ブロック数: 縦 12 段 × 横 3 列 = 36 ブロック（初期値）
ブロックサイズ: 60×25 px
段ごとに横方向にランダムオフセット ±5px（不安定感を演出）
床: 静的剛体（isStatic: true）、左右壁も静的
```

### 物理パラメータ

```js
Engine.create({
  gravity: { y: 1.5 }   // やや強めの重力でダイナミックに崩れる
})

Bodies.rectangle({
  friction: 0.3,
  restitution: 0.2,      // 少し跳ねる
  density: 0.002
})
```

### 衝突イベント

`Events.on(engine, 'collisionStart', ...)` でブロック同士・床との衝突を検知し、  
衝突速度に比例したパーティクルを `ParticleSystem` に追加する。

---

## インタラクション

| 操作 | 挙動 |
|------|------|
| クリック | クリック位置に爆発力（applyForce）を付与 |
| ドラッグ | matter.js MouseConstraint でブロックをつかんで投げる |
| スペースキー | タワーをリセット（アニメーション付き再生成） |

---

## パーティクルシステム

- GPU パーティクル：最大 2048 個を Float32Array で管理
- 各パーティクルの属性: `[x, y, vx, vy, life, r, g, b]`
- CPU で毎フレーム更新し `gl.bufferSubData` で転送
- ライフタイム: 0.3〜0.8 秒、フェードアウト
- 発光色はぶつかったブロックの色を継承

---

## ネオンカラーパレット

```js
const PALETTE = [
  '#FF2D78', // ホットピンク
  '#00F5FF', // サイアン
  '#FFE600', // イエロー
  '#7B2FFF', // パープル
  '#00FF87', // グリーン
  '#FF6B00', // オレンジ
]
```

段ごとにパレットを順番に割り当て、視覚的グラデーションを形成。

---

## シェーダー設計

### block.frag（ネオン発光）

```glsl
// エッジ検出で輪郭を明るくし、内部をやや暗くする
// フレネル的な輝き表現
float edge = 1.0 - smoothstep(0.0, 0.05, min(uv.x, min(uv.y, min(1.0-uv.x, 1.0-uv.y))));
vec3 glow = color * (0.4 + edge * 2.0);
```

### composite.frag（ブルーム合成）

```glsl
vec3 scene = texture2D(uScene, vUv).rgb;
vec3 bloom = texture2D(uBloom, vUv).rgb;
gl_FragColor = vec4(scene + bloom * 1.5, 1.0);
```

---

## パフォーマンス目標

| 指標 | 目標 |
|------|------|
| FPS | 60 fps（MacBook Pro M2 Chrome） |
| ブロック数上限 | 100 個 |
| パーティクル上限 | 2048 個 |
| JS ヒープ | GC スパイクなし（オブジェクトプール使用） |

---

## ファイル構成（最終形）

```
matterjs/
├── CLAUDE.md
├── README.md
├── package.json
├── vite.config.js
├── index.html
├── docs/
│   └── design.md          # 本ファイル
└── src/
    ├── main.js
    ├── physics/
    │   ├── world.js
    │   └── tower.js
    ├── renderer/
    │   ├── WebGLRenderer.js
    │   ├── shaders/
    │   │   ├── block.vert
    │   │   ├── block.frag
    │   │   ├── particle.vert
    │   │   ├── particle.frag
    │   │   ├── bloom.frag
    │   │   └── composite.frag
    │   └── ParticleSystem.js
    ├── input/
    │   └── mouse.js
    └── utils/
        └── color.js
```

---

## 実装フェーズ

| フェーズ | 内容 |
|----------|------|
| Phase 1 | プロジェクトセットアップ（Vite + matter.js） |
| Phase 2 | WebGL 基盤（コンテキスト・シェーダー・FBO） |
| Phase 3 | タワー生成 + 物理ループ + ブロック描画 |
| Phase 4 | ブルームポストプロセス |
| Phase 5 | パーティクルシステム |
| Phase 6 | インタラクション（クリック爆発・ドラッグ・リセット） |
| Phase 7 | チューニング・仕上げ |
