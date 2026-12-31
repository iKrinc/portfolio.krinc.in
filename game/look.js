// Lighting and the final picture: studio reflections, depth of field, glow and film colour.
import * as THREE from 'three';

/** A made-up photo studio, turned into a reflection map. No image download. */
export function studio(renderer) {
  const s = new THREE.Scene(); const g = new THREE.BoxGeometry(); const used = [];
  const add = (x, y, z, w, h, d, c, p) => { const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(p) }); used.push(mat); const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.scale.set(w, h, d); s.add(m); return mat; };
  add(0, 0, 0, 40, 40, 40, 0x1b2a33, 1).side = THREE.BackSide;
  add(0, -19, 0, 40, .1, 40, 0x7a4a22, .8);
  add(-4, 17, -11, 13, .2, 5, 0xffffff, 6);     // big softbox, over the back
  add(14, 13, 4, 1.6, .2, 18, 0xffe2b8, 7);     // warm strip
  add(-18, 7, 4, .2, 9, 12, 0x9fd4ff, 3);       // cool window
  add(4, 7, 18, 18, 5, .2, 0xffffff, 1.4);      // soft fill behind the camera
  add(16, 4, -16, 5, 9, .2, 0xff9a5c, 3);
  const p = new THREE.PMREMGenerator(renderer); const target = p.fromScene(s, .025); p.dispose(); g.dispose(); used.forEach((m) => m.dispose()); return target;
}

// Solid surfaces write how much light they give off into the alpha channel, so only real lamps and screens glow,
// never a bright reflection.
THREE.ShaderChunk.opaque_fragment = THREE.ShaderChunk.opaque_fragment.replace(/gl_FragColor = .*;/, `gl_FragColor = vec4( outgoingLight, diffuseColor.a );
#if defined( OPAQUE )
  #if defined( STANDARD )
    vec3 lampLight = totalEmissiveRadiance;
  #else
    vec3 lampLight = max( outgoingLight - 1.0, 0.0 );
  #endif
  gl_FragColor.a = 1.0 - clamp( max( lampLight.r, max( lampLight.g, lampLight.b ) ) * 0.25, 0.0, 1.0 );
#endif`);

const vert = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export function film(renderer) {
  const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
  const main = rt({ depthBuffer: true, samples: 4 }); main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const [h1, h2, q1, q2, g1, g2] = Array.from({ length: 6 }, () => rt());
  const plane = new THREE.PlaneGeometry(2, 2); const quad = new THREE.Mesh(plane); quad.frustumCulled = false; const cam = new THREE.Camera();
  const mat = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: `varying vec2 u; ${frag}`, uniforms, depthTest: false, depthWrite: false });
  const blur = mat(`uniform sampler2D t; uniform vec2 d; uniform float lamps;
    vec3 s(vec2 p){ vec4 k = texture2D(t, p); vec3 c = k.rgb; if (!(c.r + c.g + c.b < 1e4)) c = vec3(0.); c = min(c, vec3(12.)); return lamps > 0. ? c * clamp(1. - k.a, 0., 1.) : c; }
    void main(){ vec3 c = s(u) * .227; c += (s(u + d * 1.385) + s(u - d * 1.385)) * .316; c += (s(u + d * 3.231) + s(u - d * 3.231)) * .0703; gl_FragColor = vec4(c, 1.); }`, { t: { value: null }, d: { value: new THREE.Vector2() }, lamps: { value: 0 } });
  const end = mat(`uniform sampler2D a, h, q, g, z; uniform float near, far, focus, range, dof, glow, tape, time;
    void main(){ vec2 p = u; float line = step(.86, fract(u.y * 3. + time * 1.7)) * tape; p.x += line * .012 * sin(u.y * 260. + time * 50.) + tape * .0012 * sin(u.y * 900.);
      float d = texture2D(z, p).r; float v = near * far / (far - d * (far - near));
      float c = dof * clamp((abs(v - focus) - range) / (range * 2.6), 0., 1.);
      vec3 sharp = texture2D(a, p).rgb; if (!(sharp.r + sharp.g + sharp.b < 1e4)) sharp = texture2D(h, p).rgb;
      vec3 col = mix(sharp, texture2D(h, p).rgb, smoothstep(0., .4, c)); col = mix(col, texture2D(q, p).rgb, smoothstep(.35, 1., c));
      col += texture2D(g, p).rgb * glow; vec2 k = u - .5; col *= 1. - dot(k, k) * .55; col *= 1. - tape * .14 * step(.5, fract(gl_FragCoord.y / 4.)); col = mix(col, vec3(dot(col, vec3(.3, .6, .1))) * vec3(1.05, 1., .88), tape * .45);
      gl_FragColor = vec4(col, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`, { a: { value: main.texture }, h: { value: h1.texture }, q: { value: q1.texture }, g: { value: g1.texture }, z: { value: main.depthTexture }, near: { value: 1 }, far: { value: 1 }, focus: { value: 30 }, range: { value: 5 }, dof: { value: 1 }, glow: { value: 1.1 }, tape: { value: 0 }, time: { value: 0 } });
  const pass = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(quad, cam); };
  const soft = (from, a, b, r, lamps = 0) => { const n = blur.uniforms; n.t.value = from.texture; n.lamps.value = lamps; n.d.value.set(r / a.width, 0); pass(blur, b); n.t.value = b.texture; n.lamps.value = 0; n.d.value.set(0, r / a.height); pass(blur, a); };
  return {
    end,
    samples(n) { if (main.samples !== n) { main.samples = n; main.dispose(); } },
    size(w, h) { const W = Math.max(8, Math.round(w)); const H = Math.max(8, Math.round(h)); main.setSize(W, H); [[h1, 1], [h2, 1], [q1, 2], [q2, 2], [g1, 3], [g2, 3]].forEach(([r, k]) => r.setSize(Math.max(1, W >> k), Math.max(1, H >> k))); },
    render(scene, camera, focus, range) {
      renderer.setRenderTarget(main); renderer.render(scene, camera);
      const n = end.uniforms; n.near.value = camera.near; n.far.value = camera.far; n.focus.value = focus; n.range.value = range;
      if (n.dof.value) { soft(main, h1, h2, 1); soft(h1, q1, q2, 1.25); }
      if (n.glow.value) { soft(main, g1, g2, 1.2, 1); soft(g1, g1, g2, 1.8); }
      pass(end, null);
    },
    dispose() { [main, h1, h2, q1, q2, g1, g2].forEach((r) => r.dispose()); plane.dispose(); blur.dispose(); end.dispose(); },
  };
}
