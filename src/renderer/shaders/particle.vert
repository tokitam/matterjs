attribute vec2 aPosition;
attribute vec3 aColor;
attribute float aLife;
attribute float aSize;

uniform vec2 uResolution;

varying vec3 vColor;
varying float vLife;

void main() {
  vec2 clip = (aPosition / uResolution) * 2.0 - 1.0;
  clip.y = -clip.y;
  gl_Position = vec4(clip, 0.0, 1.0);
  gl_PointSize = aSize * aLife;
  vColor = aColor;
  vLife = aLife;
}
