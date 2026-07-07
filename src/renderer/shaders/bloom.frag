precision mediump float;

uniform sampler2D uTexture;
uniform vec2 uResolution;
uniform vec2 uDirection;

varying vec2 vUV;

// 輝度閾値抽出（ブルーム対象ピクセルのみ通す）
vec3 threshold(vec3 c) {
  float luma = dot(c, vec3(0.299, 0.587, 0.114));
  float t = smoothstep(0.3, 0.7, luma);
  return c * t;
}

// 7-tap 分離ガウスブラー（GLSL ES 1.00 互換: 配列初期化なし）
void main() {
  vec2 texel = 1.0 / uResolution;
  vec2 dir = uDirection * texel;

  vec3 color = vec3(0.0);

  color += threshold(texture2D(uTexture, vUV + dir * -3.0).rgb) * 0.0044;
  color += threshold(texture2D(uTexture, vUV + dir * -2.0).rgb) * 0.0540;
  color += threshold(texture2D(uTexture, vUV + dir * -1.0).rgb) * 0.2420;
  color += threshold(texture2D(uTexture, vUV + dir *  0.0).rgb) * 0.3990;
  color += threshold(texture2D(uTexture, vUV + dir *  1.0).rgb) * 0.2420;
  color += threshold(texture2D(uTexture, vUV + dir *  2.0).rgb) * 0.0540;
  color += threshold(texture2D(uTexture, vUV + dir *  3.0).rgb) * 0.0044;

  gl_FragColor = vec4(color, 1.0);
}
