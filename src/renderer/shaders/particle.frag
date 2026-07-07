precision mediump float;

varying vec3 vColor;
varying float vLife;

void main() {
  // ポイントスプライト: 中心から円形フェードアウト
  vec2 uv = gl_PointCoord * 2.0 - 1.0;
  float dist = length(uv);
  if (dist > 1.0) discard;

  float alpha = (1.0 - dist) * vLife;
  // ブルームに通すため強発光
  gl_FragColor = vec4(vColor * (1.5 + vLife), alpha);
}
