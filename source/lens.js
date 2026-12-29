import * as T from "three";

// Thin lens on the foreground only. The sky canvas remains an independent
// infinity plane and the text, waypoints and navigation are never filtered.
export function lens(renderer, camera, horizon) {
  const gl = renderer.getContext();
  const lowPower = matchMedia("(max-width:760px)").matches;
  const target = new T.WebGLRenderTarget(1, 1, {
    colorSpace: T.SRGBColorSpace,
    samples: Math.min(lowPower ? 2 : 4, gl.getParameter(gl.MAX_SAMPLES)),
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
  });
  const uniforms = {
    sceneColor: { value: target.texture },
    zBuffer: { value: target.depthTexture },
    texel: { value: new T.Vector2() },
    cameraNear: { value: camera.near },
    cameraFar: { value: camera.far },
    focus: { value: 3 },
    aperture: { value: 0 },
  };
  const pass = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms,
    blending: T.NoBlending,
    vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
      varying vec2 st;
      uniform sampler2D sceneColor,zBuffer;
      uniform vec2 texel;
      uniform float cameraNear,cameraFar,focus,aperture;
      float distanceAt(vec2 uv){
        float d=texture2D(zBuffer,uv).x;
        return cameraNear*cameraFar/(cameraFar-d*(cameraFar-cameraNear));
      }
      void main(){
        vec4 base=texture2D(sceneColor,st);
        float z=distanceAt(st);
        float coc=min(4.,aperture*abs(1.-focus/z));
        vec4 result=base;
        if(base.a>.05 && coc>.43){
          vec4 accum=base;
          float weight=1.;
          vec2 unit=vec2(1.,0.);
          for(int i=0;i<12;i++){
             unit=mat2(-.73737,.67549,-.67549,-.73737)*unit;
             vec2 uv=st+texel*unit*sqrt((float(i)+.5)/12.)*coc;
             float sampleDepth=distanceAt(uv);
             float w=1.-smoothstep(.05,.26,z-sampleDepth);
             accum+=texture2D(sceneColor,uv)*w;
             weight+=w;
          }
          result=mix(base,accum/weight,smoothstep(.61,1.36,coc));
        }
        if(result.a>.001)result.rgb/=result.a;
        // Fine sepia linework at occlusion boundaries, inside the silhouette.
        if(base.a>.3){
          vec2 dx=vec2(texel.x,0.), dy=vec2(0.,texel.y);
          float gap=max(max(distanceAt(st+dx),distanceAt(st-dx)),
                        max(distanceAt(st+dy),distanceAt(st-dy)))-z;
          float edge=smoothstep(.011,.043,gap/max(.7,z));
          result.rgb=mix(result.rgb,vec3(.009,.005,.014),edge*.72);
        }
        gl_FragColor=result;
        #include <colorspace_fragment>
        gl_FragColor.rgb*=gl_FragColor.a;
      }`,
  });
  const plane = new T.Mesh(new T.PlaneGeometry(2, 2), pass);
  const screen = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  screen.add(plane);
  const head = new T.Vector3(),
    leaf = new T.Vector3(),
    drawing = new T.Vector2();
  let oldBlur = -1;
  return {
    reset() {
      horizon.style.filter = "";
      oldBlur = -1;
    },
    draw(stage, bones, close, read) {
      const blur = Math.round(close * (lowPower ? 14 : 22)) / 10;
      if (blur !== oldBlur) {
        horizon.style.filter = blur > 0 ? "blur(" + blur + "px)" : "";
        oldBlur = blur;
      }
      if (close < 0.035) {
        renderer.render(stage, camera);
        return;
      }
      renderer.getDrawingBufferSize(drawing);
      if (target.width !== drawing.x || target.height !== drawing.y) {
        target.setSize(drawing.x, drawing.y);
        uniforms.texel.value.set(1 / drawing.x, 1 / drawing.y);
      }
      camera.updateMatrixWorld();
      bones.Head.getWorldPosition(head).applyMatrix4(camera.matrixWorldInverse);
      bones.Journal.getWorldPosition(leaf).applyMatrix4(
        camera.matrixWorldInverse,
      );
      uniforms.focus.value = -T.MathUtils.lerp(head.z, leaf.z, read * 0.63);
      uniforms.aperture.value = (lowPower ? 3.6 : 4.4) * close;
      renderer.setRenderTarget(target);
      renderer.render(stage, camera);
      renderer.setRenderTarget(null);
      renderer.render(screen, ortho);
    },
  };
}
