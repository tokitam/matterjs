export const PALETTE = [
  [1.0, 0.176, 0.471], // ホットピンク  #FF2D78
  [0.0, 0.961, 1.0],   // サイアン      #00F5FF
  [1.0, 0.902, 0.0],   // イエロー      #FFE600
  [0.482, 0.184, 1.0], // パープル      #7B2FFF
  [0.0, 1.0, 0.529],   // グリーン      #00FF87
  [1.0, 0.420, 0.0],   // オレンジ      #FF6B00
]

export function paletteColor(index) {
  return PALETTE[index % PALETTE.length]
}

// 衝突パーティクル用: ベースカラーに少しランダム変動を加える
export function jitterColor(rgb, amount = 0.15) {
  return rgb.map(c => Math.min(1, Math.max(0, c + (Math.random() - 0.5) * amount)))
}
