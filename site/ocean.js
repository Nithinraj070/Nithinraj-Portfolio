// A curved ray surface, shaded and banked in perspective. The illustration
// supplies the markings, and a separately painted sky lets the wings lift away.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion:reduce)");
  const swimmer = document.querySelector("#swimmer"),
    weather = document.querySelector("#weather");
  const sky = document.querySelector("#sky"),
    ray = new Image();
  ray.src = "home.webp";
  const uniforms = "uniform float t, scroll, turn; varying vec2 v;";
  const vertex = "precision mediump float;attribute vec2 p;" + uniforms;
  const fragment =
    "precision mediump float; uniform sampler2D painting;" + uniforms;
  const wingVertex =
    vertex +
    `
  varying float highlight;
  void main(){
    v=p;
    // Axis through the spine in the perspective of the painted texture.
    vec2 d=p-vec2(.697,.302);
    float span=clamp((d.y+.52*d.x)*3.35,-1.,1.);
    float s=abs(span);
    float stroke=t*1.3-2.6*s+1.6*d.x;
    float flap=.43*sin(stroke)+.14*sin(t*.59)+turn*.18;
    float angle=flap*s+.085*sin(.89*t)-.14*scroll;
    float depth=.057*(1.-s*s)+s*sin(angle)*.34;
    float lift=span*(1.-cos(angle))*.23;
    vec2 uv=p+vec2(lift*.2,-lift-depth*.34);
    uv+=vec2(.009*sin(t*.69)+.011*turn+.075*scroll,.013*sin(t*.92)-.078*scroll);
    highlight=1.+.13*sin(stroke+.8)*s+.035*sin(t*1.1);
    float w=1.-depth*.33;
    gl_Position=vec4((uv-vec2(.697,.302))*vec2(2.,-2.)+vec2(.394,.396)*w,-depth,w);
  }`;
  const wingFragment =
    fragment +
    `
  varying float highlight;
  void main(){
    vec4 a=texture2D(painting,v);
    float glint=pow(max(0.,cos(v.x*17.+v.y*4.-t*1.45)),9.);
    a.rgb*=highlight;
    a.rgb+=a.a*glint*vec3(.09,.124,.12)*smoothstep(.2,.87,a.b);
    gl_FragColor=a;
  }`;
  const windVertex =
    vertex +
    `void main(){v=p;gl_Position=vec4(p*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}`;
  const windFragment =
    fragment +
    `
    float zone(vec2 pos,vec2 size){return 1.-smoothstep(.55,1.,length((v-pos)/size));}
    float stream(float x,float y,float w,float lengthY){
      vec2 p=(v-vec2(x,y))/vec2(w,lengthY);
      float m=1.-smoothstep(.5,1.,length(p));
      return m*(.5+.5*sin(p.y*10.-t*5.+sin(p.x*7.)))*(.6+.4*sin(p.x*14.));
    }
    void main(){
      vec2 u=v;
      float fabric=zone(vec2(.105,.623),vec2(.074,.066));
      u.y+=fabric*(.007*sin(t*3.+v.x*56.)+.005*sin(t*1.8+v.x*23.));
      float grass=zone(vec2(.01,.78),vec2(.143,.14));
      u.x+=grass*(.004+.004*sin(3.*t+v.x*47.))*cos(v.y*20.+t*.6);
      // Move clouds in separate bands clear of the traveller and cliff.
      float veil=zone(vec2(.5,.64),vec2(.27,.086))+zone(vec2(.92,.49),vec2(.21,.13))
                  +zone(vec2(.73,.99),vec2(.25,.13))+zone(vec2(.12,.44),vec2(.23,.095));
      u.x+=veil*(.009*sin(t*.24+v.y*22.)+.017*scroll+.004*turn);
      u.y+=veil*.005*sin(.51*t+v.x*15.);
      float drift=zone(vec2(.77,.83),vec2(.085,.105))+zone(vec2(.42,.761),vec2(.057,.069))
               +zone(vec2(.905,.71),vec2(.083,.109));
      u.y+=drift*.0042*sin(t*.7+v.x*15.);
      vec4 a=texture2D(painting,u);
      float water=stream(.877,.742,.012,.082)+stream(.805,.86,.011,.067)+stream(.427,.766,.009,.058)+stream(.78,.855,.005,.06);
      a.rgb+=vec3(.26,.31,.35)*water;
      a.rgb+=zone(vec2(.66,.69),vec2(.2,.135))*(.5+.5*sin(.84*t))*vec3(.12,.061,.015);
      a.rgb*=1.-scroll*vec3(.24,.18,.07);
      gl_FragColor=a;
    }`;
  function renderer(canvas, image, vs, fs, n, m) {
    const gl = canvas.getContext("webgl", {
      antialias: false,
      alpha: true,
      depth: false,
      powerPreference: "low-power",
    });
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [kind, code] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const points = [],
      index = [];
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        points.push(i / n, j / m);
        const a = j * (n + 1) + i;
        if (i < n && j < m)
          index.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1);
      }
    for (const [type, data] of [
      [gl.ARRAY_BUFFER, new Float32Array(points)],
      [gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index)],
    ]) {
      gl.bindBuffer(type, gl.createBuffer());
      gl.bufferData(type, data, gl.STATIC_DRAW);
    }
    const a = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    const keys = ["t", "scroll", "turn"].map((k) =>
      gl.getUniformLocation(program, k),
    );
    let invalid = true;
    addEventListener("resize", () => {
      invalid = true;
    });
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      canvas.parentElement.classList.remove("rendering");
    });
    const draw = (time, progress, aim) => {
      if (gl.isContextLost()) return;
      if (invalid) {
        const w = canvas.clientWidth,
          h = canvas.clientHeight;
        const scale = Math.min(
          1.5,
          devicePixelRatio,
          Math.sqrt(1850000 / (w * h)),
        );
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
        gl.viewport(0, 0, canvas.width, canvas.height);
        invalid = false;
      }
      gl.uniform1f(keys[0], time % 1800);
      gl.uniform1f(keys[1], progress);
      gl.uniform1f(keys[2], aim);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
      if (!canvas.parentElement.classList.contains("rendering"))
        canvas.parentElement.classList.add("rendering");
    };
    draw.available = () => !gl.isContextLost();
    draw.paint = (img) =>
      !gl.isContextLost() &&
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    return draw;
  }
  const plate = new Image();
  let bare = false;
  window.cleanBackdrop = new Promise((resolve) => {
    function load() {
      if (reduce.matches) return;
      reduce.removeEventListener("change", load);
      plate.onload = () => resolve(true);
      plate.onerror = () => resolve(false);
      plate.src = "cliff.webp";
    }
    reduce.addEventListener("change", load);
    load();
  });
  window.setBackdrop = (active) => {
    if (!wind || !plate.naturalWidth || (active && !wind.available()))
      return false;
    if (bare !== active) {
      bare = active;
      wind.paint(active ? plate : sky);
    }
    return true;
  };
  let fly,
    wind,
    aim = 0,
    ready = false;
  function activate() {
    if (reduce.matches || !ready) return;
    try {
      if (!fly) {
        const markings = document.createElement("canvas");
        markings.width = 1672;
        markings.height = 941;
        const pen = markings.getContext("2d");
        pen.clip(
          new Path2D(
            document.querySelector("#silhouette path").getAttribute("d"),
          ),
        );
        pen.drawImage(ray, 0, 0);
        fly = renderer(swimmer, markings, wingVertex, wingFragment, 76, 48);
      }
      if (!wind)
        wind = renderer(
          weather,
          bare ? plate : sky,
          windVertex,
          windFragment,
          1,
          1,
        );
    } catch (e) {
      console.warn("Keeping the painted Sky Ocean fallback.", e.message);
    }
  }
  for (const canvas of [weather, swimmer])
    canvas.addEventListener("webglcontextrestored", () => {
      if (canvas === weather) wind = null;
      else fly = null;
      activate();
    });
  Promise.all([ray.decode(), sky.decode()])
    .then(() => {
      ready = true;
      activate();
    })
    .catch(() => {});
  reduce.addEventListener("change", () => {
    for (const canvas of [weather, swimmer])
      canvas.parentElement.classList.remove("rendering");
    activate();
  });
  window.skyFlight = (y, t, hero, scene, w, h, pointer, speed) => {
    window.drawTraveller?.(y, t, hero, scene, w, h, pointer, speed);
    if (y < scene[0].y) {
      aim += ((pointer ? (pointer.x / w) * 2 - 1 : 0) - aim) * 0.035;
      fly?.(t, Math.min(1, y / hero.h), aim);
      wind?.(t, Math.min(1, y / hero.h), aim);
    }
    window.journeyFrame?.(y, t, scene, w, h, speed);
  };
})();
