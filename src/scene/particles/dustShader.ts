export const dustVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uSpeed;
  uniform float uSize;

  attribute float aSeed;

  void main() {
    vec3 pos = position;
    float phase = uTime * uSpeed + aSeed * 6.2831853;
    pos.x += sin(phase) * 0.45;
    pos.z += cos(phase * 0.8) * 0.45;
    pos.y += sin(phase * 1.3) * 0.25;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = uSize * (30.0 / max(1.0, -mvPosition.z));
  }
`

export const dustFragmentShader = /* glsl */ `
  uniform vec3 uColor;

  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    float alpha = 1.0 - smoothstep(0.2, 0.5, dist);
    if (alpha <= 0.01) discard;
    gl_FragColor = vec4(uColor, alpha * 0.6);
  }
`
