import * as T from "three";

// Repeating dry-brush marks. Generate once, then sample in bind space so
// marks move with the sleeves, scarf and page turns rather than the camera.
export function brushSheet() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const c = canvas.getContext("2d");
  let state = 7182;
  const rand = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  c.fillStyle = "#808080";
  c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5400; i++) {
    const x = rand() * 512,
      y = rand() * 512,
      r = i < 800 ? 12 : 2.7;
    const w = 0.5 + rand() * r,
      h = w * (2 + rand() * 5),
      s = (rand() - 0.5) * h;
    c.fillStyle = rand() < 0.5 ? "rgba(0,0,0,.18)" : "rgba(255,255,255,.18)";
    for (const dx of [0, x < 256 ? 512 : -512])
      for (const dy of [0, y < 256 ? 512 : -512]) {
        c.beginPath();
        c.moveTo(x + dx, y + dy);
        c.lineTo(x + dx + w + s * 0.4, y + dy + h * 0.45);
        c.lineTo(x + dx + s, y + dy + h);
        c.lineTo(x + dx - w * 0.6 + s * 0.35, y + dy + h * 0.37);
        c.fill();
      }
  }
  const tex = new T.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  return tex;
}

export function paintTraveller(material, sheet, name, paper) {
  const before = material.onBeforeCompile;
  const kind = paper ? "paper" : name;
  material.customProgramCacheKey = () => "sky-paint-" + kind;
  material.onBeforeCompile = function (shader, renderer) {
    before.call(this, shader, renderer);
    shader.uniforms.pigmentSheet = { value: sheet };
    shader.vertexShader =
      "varying vec3 bindPoint;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n bindPoint=position;",
      );
    shader.fragmentShader =
      `
      varying vec3 bindPoint;
      uniform sampler2D pigmentSheet;
      #define PAINT_${kind.toUpperCase()} 1
    ` +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      vec3 P=bindPoint;
      vec2 brushUV=vec2(P.x+.71*P.z,P.y+.33*P.x-.26*P.z);
      float dab=texture2D(pigmentSheet,brushUV*2.1).r-.5;
      float streak=texture2D(pigmentSheet,brushUV*vec2(6.,3.)).r-.5;
      vec3 N=normalize(normal);
      vec3 V=normalize(vViewPosition);
      float facing=abs(dot(N,V));
      vec3 sun=normalize(vec3(.86,.66,-.32));
      float incidence=dot(N,sun);
      float wash=dab*.44+streak*.19;
      float tone=incidence+wash;
      vec3 basePaint=diffuseColor.rgb;
      vec3 night=vec3(.44,.46,.69);
      vec3 day=vec3(1.42,1.16,.96);
      float goldStrength=1.;
      #ifdef PAINT_CLOTH
        // Broken diagonal planes suggest gathers at the elbow and waist.
        float folds=sin(84.*P.y+4.*sin(11.*P.x+9.*P.z)+3.*sin(22.*P.y+16.*P.z)+wash*2.);
        float gather=.25+.75*max(exp(-abs(P.y-1.09)*12.),exp(-abs(P.y-.48)*11.));
        tone+=.19*folds*gather;
        basePaint*=1.+gather*(.28*folds-.24*smoothstep(.65,.95,-folds));
        basePaint*=vec3(.77,.80,.92);
        night=vec3(.29,.33,.55);
      #elif defined(PAINT_SKIN)
        night=vec3(.64,.43,.47);
        day=vec3(1.64,1.46,1.18);
        tone+=.24-wash*.65;
        basePaint*=vec3(1.18,1.25,1.13);
      #elif defined(PAINT_LEATHER)
        night=vec3(.34,.35,.46);
        day=vec3(1.34,1.16,.93);
        basePaint*=.85;
      #elif defined(PAINT_SCARF)
        night=vec3(.42,.31,.48);
        day=vec3(1.34,1.37,.99);
      #elif defined(PAINT_HAIR)
        basePaint*=vec3(.52,.61,.92);
        night=vec3(.24,.26,.40);
        goldStrength=1.24;
      #endif
      float halfTone=smoothstep(-.19,-.10,tone);
      float sunlight=smoothstep(.33,.405,tone);
      float high=smoothstep(.74,.82,tone);
      vec3 tint=mix(night,vec3(.84,.81,.97),halfTone);
      tint=mix(tint,day,sunlight)+high*vec3(.54,.34,.13);
      vec3 gouache=basePaint*tint*(1.+wash*1.24);
      gouache+=vec3(.017,.021,.043)*halfTone*(1.-sunlight);
      float rim=incidence+.65*(1.-facing)+wash*.7;
      float glint=smoothstep(.965,1.075,rim);
      float edge=smoothstep(1.125,1.21,rim);
      vec3 gold=vec3(.78,.365,.072)*(.34*glint+.85*edge)*goldStrength;
      #if defined(PAINT_PAPER)
        outgoingLight=outgoingLight*vec3(1.06,1.02,.94)*(1.+.16*wash);
      #elif defined(PAINT_BRASS)
        outgoingLight+=gold*.63;
      #else
        vec3 painted=mix(gouache,outgoingLight,.24)+gold;
        float contour=1.-smoothstep(.035,.19,facing);
        outgoingLight=mix(painted,vec3(.008,.005,.015),.75*contour*(1.-glint));
      #endif
      #include <opaque_fragment>
    `,
      );
  };
}
