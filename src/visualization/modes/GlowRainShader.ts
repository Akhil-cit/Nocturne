export const GLOW_RAIN_VERTEX_SHADER = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

export const GLOW_RAIN_FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 outColor;

uniform sampler2D u_textTex;
uniform vec2 u_resolution;
uniform float u_time;
uniform float u_energy;
uniform vec3 u_accent;
uniform float u_flicker;
uniform vec2 u_shake;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

// Fine, realistic wet-glass raindrop layer (no giant magnifying bubbles)
vec3 raindropLayer(vec2 uv, float scale, float speed, float t) {
  vec2 aspect = vec2(u_resolution.x / max(1.0, u_resolution.y), 1.0);
  vec2 st = (uv - 0.5) * aspect * scale;
  st.y += t * speed;

  vec2 id = floor(st);
  vec2 gv = fract(st) - 0.5;

  float n = hash21(id);
  float tDrop = t * speed * 1.2 + n * 6.2831;

  float x = (n - 0.5) * 0.6 + sin(tDrop * 0.6) * 0.05;
  float y = sin(tDrop + sin(tDrop)) * 0.25;
  vec2 dropPos = gv - vec2(x, y);

  dropPos.y *= 0.78;
  float d = length(dropPos);

  // Small, varied droplets
  float r = mix(0.0, 0.09, smoothstep(0.42, 0.96, hash21(id + 17.3)));
  float mask = smoothstep(r, r * 0.3, d);

  vec2 normal = (r > 0.001) ? (dropPos / max(r, 0.001)) * mask : vec2(0.0);

  // Fine water trail behind moving drops
  float trailDist = length(vec2(gv.x - x, max(0.0, gv.y - y)));
  float trail = smoothstep(0.025, 0.0, trailDist) * smoothstep(0.45, 0.0, gv.y - y) * step(0.6, n) * 0.28;

  return vec3(normal, max(mask, trail));
}

void main() {
  vec2 uv = v_uv + u_shake;

  // Gentle, natural optical lens curvature (preserves glyph proportions)
  vec2 p = uv - 0.5;
  float r2 = dot(p, p);
  float k1 = 0.14;
  float k2 = 0.04;
  vec2 distortedUv = p * (1.0 + k1 * r2 + k2 * r2 * r2) + 0.5;

  // Subtle wet-glass refraction across the viewport
  vec3 drop1 = raindropLayer(distortedUv, 11.0, 0.16, u_time);
  vec3 drop2 = raindropLayer(distortedUv + vec2(0.37, 0.19), 19.0, 0.09, u_time * 0.85);
  vec2 dropNormal = drop1.xy * 0.008 + drop2.xy * 0.004;
  float dropMask = clamp(drop1.z + drop2.z * 0.6, 0.0, 1.0);

  vec2 sampleUv = distortedUv - dropNormal;
  float inBounds = step(0.0, sampleUv.x) * step(sampleUv.x, 1.0) * step(0.0, sampleUv.y) * step(sampleUv.y, 1.0);
  vec4 core = texture(u_textTex, clamp(sampleUv, 0.0, 1.0)) * inBounds;

  // Crisp, controlled near-field glow & subtle wide bloom
  vec2 texel = 1.0 / max(u_resolution, vec2(1.0));
  vec4 bloom = vec4(0.0);
  float spread = 1.8 + u_energy * 1.0;
  for (int x = -2; x <= 2; x++) {
    for (int y = -2; y <= 2; y++) {
      vec2 offset = vec2(float(x), float(y)) * texel * spread;
      bloom += texture(u_textTex, clamp(sampleUv + offset, 0.0, 1.0));
    }
  }
  bloom /= 25.0;

  // Subtle TV Lines (fine horizontal scanlines)
  float scanline = 0.91 + 0.09 * sin(distortedUv.y * u_resolution.y * 1.15);

  vec3 litText = core.rgb * scanline + bloom.rgb * u_accent * (0.45 + u_energy * 0.25);
  litText *= u_flicker;

  // Deep atmospheric background with subtle album-derived center diffusion
  float centerGlow = exp(-r2 * 5.0) * (0.10 + u_energy * 0.05);
  vec3 bg = u_accent * centerGlow;

  // Subtle specular highlight on water droplets
  float spec = pow(clamp(dot(normalize(vec3(dropNormal, 0.08)), normalize(vec3(-0.4, 0.6, 0.7))), 0.0, 1.0), 14.0);
  vec3 dropletSpec = (u_accent * 0.6 + vec3(0.4)) * spec * dropMask * 0.25;

  vec3 finalRgb = bg + litText + dropletSpec;
  float alpha = clamp(max(core.a, bloom.a * 0.65) + centerGlow * 0.5 + dropMask * 0.08, 0.0, 1.0);

  outColor = vec4(finalRgb, alpha);
}
`;
