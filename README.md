# ネオン崩壊タワー

WebGL + matter.js を使ったインタラクティブ物理デモ。  
ネオンカラーの発光ブロックで作られたタワーをクリックで崩す。

![demo image placeholder](docs/screenshot.png)

<img width="449" height="432" alt="スクリーンショット 2026-07-07 19 00 33" src="https://github.com/user-attachments/assets/7498a429-bfb2-4d56-9cef-327f248b4cd1" />


## デモ

ブロックをクリックして爆発させるか、ドラッグしてつかんで投げてください。

| 操作 | 挙動 |
|------|------|
| クリック | クリック位置に爆発力を付与 |
| ドラッグ | ブロックをつかんで投げる |
| スペースキー | タワーをリセット |

## 特徴

- **ブルームグロー** — 輝度マスク + 2 パスガウスブラーによるネオン発光
- **衝突パーティクル** — ブロック衝突時に発光パーティクルが飛び散る
- **リアルタイム物理** — matter.js による剛体シミュレーション（摩擦・反発）
- **ネオンカラーパレット** — ホットピンク、サイアン、パープルなど 6 色

## セットアップ

```bash
npm install
npm run dev
```

ブラウザで http://localhost:5173 を開く。

## ビルド

```bash
npm run build    # dist/ に出力
npm run preview  # ビルド確認
```

## 技術スタック

- [matter.js](https://brm.io/matter-js/) — 物理エンジン
- WebGL2 — レンダリング（生 GLSL、外部ライブラリなし）
- [Vite](https://vitejs.dev/) — ビルドツール

## 設計書

詳細なアーキテクチャ・シェーダー設計・実装フェーズは [`docs/design.md`](docs/design.md) を参照。
