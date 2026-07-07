# CLAUDE.md — ネオン崩壊タワー

## プロジェクト概要

WebGL + matter.js を使ったインタラクティブ物理デモ。  
設計の詳細は `docs/design.md` を参照。

## 開発コマンド

```bash
npm install       # 依存インストール
npm run dev       # Vite 開発サーバー起動 (http://localhost:5173)
npm run build     # 本番ビルド → dist/
npm run preview   # ビルド結果をローカルでプレビュー
```

## 技術スタック

- **物理**: matter.js 0.19.x
- **レンダリング**: 生 WebGL（Three.js / PixiJS 不使用）
- **ビルド**: Vite
- **言語**: JavaScript ES2022（TypeScript 不使用）

## ディレクトリ構造

```
src/
├── main.js                 # エントリポイント、ゲームループ
├── physics/
│   ├── world.js            # matter.js Engine / World 初期化
│   └── tower.js            # タワー生成・ブロック管理
├── renderer/
│   ├── WebGLRenderer.js    # WebGL コンテキスト・FBO 管理
│   ├── shaders/            # GLSL シェーダーファイル群
│   └── ParticleSystem.js   # GPU パーティクル管理
├── input/
│   └── mouse.js            # クリック・ドラッグ入力
└── utils/
    └── color.js            # カラーパレット・変換ユーティリティ
```

## レンダリングパイプライン

```
物理更新 → ブロック+パーティクル描画 (FBO_scene)
→ ブルーム水平ブラー (FBO_blur_h)
→ ブルーム垂直ブラー (FBO_blur_v)
→ 合成 (FBO_scene + FBO_blur_v → canvas)
```

## コーディング規約

- コメントは「なぜ」が非自明な箇所のみ記述する（「何をしているか」は書かない）
- グローバル変数禁止。モジュール間はクラスのインスタンスを引数で渡す
- シェーダーは `.vert` / `.frag` ファイルに分離し、Vite の `?raw` インポートで読み込む
- `gl.bufferSubData` など毎フレーム呼ぶ処理はオブジェクト再生成しない（GC 対策）
- パフォーマンス目標: 60 fps、ブロック最大 100 個、パーティクル最大 2048 個

## 注意事項

- WebGL2 を前提とする（`getContext('webgl2')`）
- matter.js の `Render`（Canvas2D レンダラー）は使用しない。物理計算のみ利用する
- ブルームに Three.js の EffectComposer は使わない。自前の 2 パス Gaussian blur を使う
