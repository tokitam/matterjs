precision mediump float;

varying vec2 vUV;
varying vec3 vColor;
varying float vBrightness;

void main() {
  // ネオン輪郭: エッジほど明るくなるフレネル的効果
  float ex = min(vUV.x, 1.0 - vUV.x);
  float ey = min(vUV.y, 1.0 - vUV.y);
  float edge = 1.0 - smoothstep(0.0, 0.12, min(ex, ey));

  // 内部はほどよく、エッジは強発光
  float inner = 0.5 + edge * 3.0;
  vec3 color = vColor * inner * vBrightness;

  gl_FragColor = vec4(color, 1.0);
}
