attribute vec2 aPosition;
attribute vec2 aUV;
attribute vec3 aColor;
attribute float aBrightness;

uniform vec2 uResolution;
uniform float uTime;

varying vec2 vUV;
varying vec3 vColor;
varying float vBrightness;

void main() {
  vec2 clip = (aPosition / uResolution) * 2.0 - 1.0;
  clip.y = -clip.y;
  gl_Position = vec4(clip, 0.0, 1.0);
  vUV = aUV;
  vColor = aColor;
  vBrightness = aBrightness;
}
