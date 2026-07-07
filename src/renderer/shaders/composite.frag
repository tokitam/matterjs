precision mediump float;

uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uBloomStrength;

varying vec2 vUV;

// Reinhard トーンマッピング
vec3 tonemap(vec3 c) {
  return c / (c + vec3(1.0));
}

void main() {
  vec3 scene = texture2D(uScene, vUV).rgb;
  vec3 bloom = texture2D(uBloom, vUV).rgb;

  vec3 color = scene + bloom * uBloomStrength;

  // ビネット
  vec2 uv = vUV - 0.5;
  float vignette = 1.0 - dot(uv, uv) * 1.6;
  color *= vignette;

  color = tonemap(color);

  gl_FragColor = vec4(color, 1.0);
}
