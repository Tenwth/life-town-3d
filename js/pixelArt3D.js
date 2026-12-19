/**
 * 高清 3D 像素风渲染引擎与像素贴图库 (TownPixelArt3D)
 * 设计理念：HD-2D / MagicaVoxel / Minecraft 级锐利高清像素质感
 * - 默认以原生全分辨率渲染（彻底告别低分辨率糊屏马赛克），靠 16x16 / 32x32 NearestFilter 像素贴图 + 精细 1px 深度描边实现锐利像素风
 * - 严格避免半透明粒子/炊烟产生灰框杂斑（透明材质关闭 depthWrite）
 * - 支持按 X 键在「高清像素（默认）/ 轻复古 2px / 纯净体素」间随时切换
 */
(function () {
  function makePixelTex(w, h, drawFn, repeatX = 1, repeatY = 1) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    drawFn(ctx, w, h);

    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    return tex;
  }

  function hash2(x, y, seed = 1) {
    const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
    return n - Math.floor(n);
  }

  // ==================== 1. 高对比度 16x16 / 32x32 锐利像素贴图库 ====================
  function createPixelTextures() {
    // 1. 像素草地（清新明快像素颗粒 + 像素草芽 + 2px 小野花）
    const grass = makePixelTex(32, 32, (ctx, w, h) => {
      ctx.fillStyle = "#eef5e1";
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const r = hash2(x, y, 1);
          if (r < 0.16) {
            ctx.fillStyle = "#cde0b6";
            ctx.fillRect(x, y, 1, 1);
          } else if (r > 0.88) {
            ctx.fillStyle = "#f9fff0";
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
      // 清晰草芽像素块
      const tufts = [[3, 5], [14, 10], [24, 4], [7, 21], [19, 25], [27, 17]];
      ctx.fillStyle = "#adc98f";
      tufts.forEach(([tx, ty]) => {
        ctx.fillRect(tx, ty, 1, 2);
        ctx.fillRect(tx + 1, ty + 1, 1, 2);
      });
      // 精致像素小白/黄花
      ctx.fillStyle = "#fff6b8";
      ctx.fillRect(10, 16, 2, 1);
      ctx.fillRect(10, 17, 1, 1);
      ctx.fillStyle = "#ffd6df";
      ctx.fillRect(25, 24, 1, 2);
    }, 46, 34);

    // 2. 像素柏油公路（深沉干净，颗粒分明）
    const road = makePixelTex(32, 32, (ctx, w, h) => {
      ctx.fillStyle = "#525761";
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const r = hash2(x, y, 2);
          if (r < 0.18) {
            ctx.fillStyle = "#444852";
            ctx.fillRect(x, y, 1, 1);
          } else if (r > 0.88) {
            ctx.fillStyle = "#666c78";
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    }, 18, 2);

    // 3. 像素青石板路（分明砖缝 + 亮边高光）
    const path = makePixelTex(16, 16, (ctx, w, h) => {
      ctx.fillStyle = "#ded3be";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#b5a68c";
      for (let y = 0; y < h; y += 8) {
        ctx.fillRect(0, y, w, 1);
        const off = (y / 8) % 2 === 0 ? 0 : 4;
        for (let x = off; x < w; x += 8) {
          ctx.fillRect(x, y, 1, 8);
        }
      }
      ctx.fillStyle = "#f2eadb";
      ctx.fillRect(1, 1, 6, 1);
      ctx.fillRect(5, 9, 6, 1);
    }, 6, 6);

    // 4. 像素清溪河水（鲜亮波光像素条纹，实时滚动）
    const water = makePixelTex(32, 32, (ctx, w, h) => {
      ctx.fillStyle = "#dcf3fa";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#b6e3f2";
      for (let y = 0; y < h; y += 4) {
        for (let x = (y % 8 === 0 ? 0 : 3); x < w; x += 8) {
          ctx.fillRect(x, y, 4, 1);
        }
      }
      ctx.fillStyle = "#ffffff";
      const glints = [[2, 5, 5], [17, 9, 5], [8, 17, 4], [23, 22, 5], [4, 28, 4], [16, 29, 4]];
      glints.forEach(([gx, gy, gl]) => ctx.fillRect(gx, gy, gl, 1));
    }, 26, 2);

    // 5. 像素砖墙（清晰错缝小砖 + 柔和阴影）
    const wall = makePixelTex(16, 16, (ctx, w, h) => {
      ctx.fillStyle = "#f7f3eb";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#d9d0c1";
      for (let y = 0; y < h; y += 4) {
        ctx.fillRect(0, y, w, 1);
        const off = (y / 4) % 2 === 0 ? 0 : 4;
        for (let x = off; x < w; x += 8) {
          ctx.fillRect(x, y, 1, 4);
        }
      }
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(1, 1, 6, 1);
      ctx.fillRect(5, 5, 6, 1);
      ctx.fillRect(1, 9, 6, 1);
      ctx.fillRect(5, 13, 6, 1);
    }, 4, 3);

    // 6. 像素瓦片屋顶（整齐立体条瓦像素）
    const roof = makePixelTex(16, 16, (ctx, w, h) => {
      ctx.fillStyle = "#f0f0f0";
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 4) {
        ctx.fillStyle = "#b8b8b8";
        ctx.fillRect(0, y + 3, w, 1);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, y, w, 1);
        const off = (y / 4) % 2 === 0 ? 0 : 2;
        ctx.fillStyle = "#cccccc";
        for (let x = off; x < w; x += 4) {
          ctx.fillRect(x, y, 1, 4);
        }
      }
    }, 5, 4);

    // 7. 像素木板
    const wood = makePixelTex(16, 16, (ctx, w, h) => {
      ctx.fillStyle = "#ebd6b7";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#b39470";
      for (let y = 0; y < h; y += 4) {
        ctx.fillRect(0, y, w, 1);
      }
      ctx.fillStyle = "#c9ae89";
      ctx.fillRect(4, 2, 5, 1);
      ctx.fillRect(10, 6, 4, 1);
      ctx.fillRect(2, 10, 6, 1);
      ctx.fillRect(8, 14, 5, 1);
    }, 2, 2);

    // 8. 像素树冠叶簇（清晰明暗像素方块叶）
    const foliage = makePixelTex(16, 16, (ctx, w, h) => {
      ctx.fillStyle = "#e8f2db";
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 2) {
        for (let x = 0; x < w; x += 2) {
          const r = hash2(x, y, 8);
          if (r < 0.28) {
            ctx.fillStyle = "#b5cca0";
            ctx.fillRect(x, y, 2, 2);
          } else if (r > 0.72) {
            ctx.fillStyle = "#fafff2";
            ctx.fillRect(x, y, 2, 2);
          }
        }
      }
    }, 2, 2);

    // 9. 像素玻璃窗格
    const winPane = makePixelTex(16, 16, (ctx, w, h) => {
      ctx.fillStyle = "#8bc2db";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#4d4136";
      ctx.fillRect(0, 0, w, 2);
      ctx.fillRect(0, h - 2, w, 2);
      ctx.fillRect(0, 0, 2, h);
      ctx.fillRect(w - 2, 0, 2, h);
      ctx.fillRect(7, 0, 2, h);
      ctx.fillRect(0, 7, w, 2);
      ctx.fillStyle = "#eefaff";
      ctx.fillRect(3, 3, 2, 1);
      ctx.fillRect(3, 4, 1, 2);
      ctx.fillRect(10, 10, 2, 1);
      ctx.fillRect(10, 11, 1, 2);
    }, 1, 1);

    // 10. 精致小花瓣/雪花像素粒子贴图（彻底取代难看的实心大方块！）
    const petal = makePixelTex(8, 8, (ctx) => {
      ctx.clearRect(0, 0, 8, 8);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(3, 1, 2, 6);
      ctx.fillRect(1, 3, 6, 2);
      ctx.fillRect(2, 2, 4, 4);
    }, 1, 1);

    return { grass, road, path, water, wall, roof, wood, foliage, winPane, petal };
  }

  // ==================== 2. 像素角色 16x16 精致面部贴图（支持微表情与真实人类不完美细节） ====================
  function createPixelCharFace(skinHex, hairHex, isCat, traits = {}, expr = "normal") {
    return makePixelTex(16, 16, (ctx) => {
      ctx.fillStyle = skinHex || "#f5d0b3";
      ctx.fillRect(0, 0, 16, 16);
      if (isCat) {
        ctx.fillStyle = "#fff4df";
        ctx.fillRect(4, 9, 8, 6);
        ctx.fillStyle = "#1f1b18";
        if (expr === "blink") {
          ctx.fillRect(3, 6, 2, 1);
          ctx.fillRect(11, 6, 2, 1);
        } else {
          ctx.fillRect(3, 5, 2, expr === "surprised" ? 4 : 3);
          ctx.fillRect(11, 5, 2, expr === "surprised" ? 4 : 3);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(3, 5, 1, 1);
          ctx.fillRect(11, 5, 1, 1);
        }
        ctx.fillStyle = "#eb8888";
        ctx.fillRect(7, 9, 2, 1);
        ctx.fillStyle = "#5c4a38";
        ctx.fillRect(6, 11, 1, 1);
        ctx.fillRect(9, 11, 1, 1);
        ctx.fillRect(7, 10, 2, 1);
        return;
      }

      // 轻微面部左右不对称阴影（告别塑料对称感）
      ctx.fillStyle = "rgba(135, 82, 54, 0.14)";
      ctx.fillRect(0, 13, 16, 3);
      ctx.fillRect(14, 4, 2, 10);

      // 像素刘海（带自然不对称碎发）
      ctx.fillStyle = traits.elder ? "#d6d2c9" : (hairHex || "#2c241e");
      ctx.fillRect(0, 0, 16, 3);
      ctx.fillRect(0, 3, 2, 2);
      ctx.fillRect(14, 3, 2, 2);
      ctx.fillRect(4, 3, 2, 1);
      ctx.fillRect(9, 3, 3, 1);

      // 眉毛（长辈银白粗眉 / 平时自然眉）
      ctx.fillStyle = traits.elder ? "#cfcbc2" : (hairHex || "#2c241e");
      const browY = expr === "surprised" ? 4 : 5;
      ctx.fillRect(3, browY, 3, 1);
      ctx.fillRect(10, browY, 3, 1);

      // 程序员黑眼圈 / 长辈岁月眼纹
      if (traits.eyebags) {
        ctx.fillStyle = "rgba(92, 74, 108, 0.38)";
        ctx.fillRect(3, 9, 3, 1);
        ctx.fillRect(10, 9, 3, 1);
      }
      if (traits.wrinkles) {
        ctx.fillStyle = "rgba(130, 88, 62, 0.36)";
        ctx.fillRect(1, 8, 1, 1);
        ctx.fillRect(14, 8, 1, 1);
        ctx.fillRect(4, 11, 1, 2);
        ctx.fillRect(11, 11, 1, 2);
      }

      // 日漫风格眼睛（双层虹膜 + 闪烁大高光 + 细腻睫毛，支持正常/眨眼/开心弯眼/惊讶圆眼）
      if (expr === "blink") {
        ctx.fillStyle = "#1c1816";
        ctx.fillRect(2, 7, 4, 1);
        ctx.fillRect(10, 7, 4, 1);
      } else if (expr === "happy") {
        ctx.fillStyle = "#1c1816";
        ctx.fillRect(2, 7, 1, 1); ctx.fillRect(3, 6, 2, 1); ctx.fillRect(5, 7, 1, 1);
        ctx.fillRect(10, 7, 1, 1); ctx.fillRect(11, 6, 2, 1); ctx.fillRect(13, 7, 1, 1);
      } else if (expr === "surprised") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(2, 5, 4, 4);
        ctx.fillRect(10, 5, 4, 4);
        ctx.fillStyle = "#1c1816";
        ctx.fillRect(3, 6, 2, 2);
        ctx.fillRect(11, 6, 2, 2);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(3, 6, 1, 1);
        ctx.fillRect(11, 6, 1, 1);
      } else {
        // 眼白打底
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(2, 6, 4, 3);
        ctx.fillRect(10, 6, 4, 3);
        // 上睫毛加粗
        ctx.fillStyle = "#1c1816";
        ctx.fillRect(2, 5, 4, 1);
        ctx.fillRect(10, 5, 4, 1);
        // 虹膜主色（深邃动漫眼眸）
        const irisCol = traits.elder ? "#3a3532" : "#252940";
        const irisGlow = traits.elder ? "#665c55" : "#4b6cb7";
        ctx.fillStyle = irisCol;
        ctx.fillRect(3, 6, 2, 2);
        ctx.fillRect(11, 6, 2, 2);
        ctx.fillStyle = irisGlow;
        ctx.fillRect(3, 8, 2, 1);
        ctx.fillRect(11, 8, 2, 1);
        // 日漫标志性纯白高光点
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(3, 6, 1, 1);
        ctx.fillRect(11, 6, 1, 1);
      }

      // 日漫粉嫩腮红 + 角色不完美细节
      if (traits.freckles) {
        ctx.fillStyle = "rgba(166, 98, 64, 0.55)";
        ctx.fillRect(2, 9, 1, 1); ctx.fillRect(4, 10, 1, 1);
        ctx.fillRect(13, 9, 1, 1); ctx.fillRect(11, 10, 1, 1);
      } else {
        ctx.fillStyle = "rgba(255, 134, 152, 0.52)";
        ctx.fillRect(1, 9, 3, 1);
        ctx.fillRect(12, 9, 3, 1);
      }
      if (traits.beautyMark) {
        ctx.fillStyle = "#3a251c";
        ctx.fillRect(12, 10, 1, 1);
      }
      if (traits.glasses) {
        ctx.fillStyle = "#22262e";
        ctx.fillRect(2, 5, 5, 1); ctx.fillRect(2, 9, 5, 1); ctx.fillRect(2, 5, 1, 5); ctx.fillRect(6, 5, 1, 5);
        ctx.fillRect(9, 5, 5, 1); ctx.fillRect(9, 9, 5, 1); ctx.fillRect(9, 5, 1, 5); ctx.fillRect(13, 5, 1, 5);
        ctx.fillRect(7, 7, 2, 1);
      }

      // 嘴巴（随微表情联动）
      if (expr === "surprised") {
        ctx.fillStyle = "#8a3830";
        ctx.fillRect(7, 11, 2, 2);
      } else if (expr === "happy") {
        ctx.fillStyle = "#b54940";
        ctx.fillRect(5, 11, 6, 2);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(6, 11, 4, 1);
      } else {
        ctx.fillStyle = "#9e4d40";
        ctx.fillRect(6, 11, 4, 1);
        ctx.fillRect(5, 10, 1, 1);
        ctx.fillRect(10, 10, 1, 1);
      }

      if (traits.beard) {
        ctx.fillStyle = traits.elder ? "#d6d2c9" : (hairHex || "#382f28");
        ctx.fillRect(4, 13, 8, 2);
        ctx.fillRect(5, 15, 6, 1);
      }
    }, 1, 1);
  }

  // ==================== 3. 高清锐利像素渲染管线（默认原生全分辨 + 1px 精致轮廓描边） ====================
  class PixelRenderer3D {
    constructor(renderer, scene, camera) {
      this.renderer = renderer;
      this.scene = scene;
      this.camera = camera;

      // 默认「高清像素」：原生清晰度 + 16x16 锐利像素贴图 + 精致 1px 轮廓描边（绝不糊屏！）
      this.modes = [
        { key: "hd_pixel", label: "像素: 高清", pixelSize: 1,   outline: 0.34, dither: 0.0,  colorSteps: 0.0,  direct: false },
        { key: "crisp_2x", label: "像素: 复古", pixelSize: 2,   outline: 0.42, dither: 0.28, colorSteps: 32.0, direct: false },
        { key: "clean",    label: "像素: 纯净", pixelSize: 1,   outline: 0.0,  dither: 0.0,  colorSteps: 0.0,  direct: true  }
      ];
      this.modeIndex = 0;

      this.hasDepthTex = Boolean(
        renderer.capabilities.isWebGL2 || renderer.extensions.get("WEBGL_depth_texture")
      );

      this.target = null;
      this.quadScene = new THREE.Scene();
      this.quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

      this.shaderMat = new THREE.ShaderMaterial({
        uniforms: {
          tDiffuse: { value: null },
          tDepth: { value: null },
          uUseDepth: { value: this.hasDepthTex ? 1.0 : 0.0 },
          uResolution: { value: new THREE.Vector2(960, 580) },
          uCameraNear: { value: camera.near },
          uCameraFar: { value: camera.far },
          uOutlineStrength: { value: 0.34 },
          uDitherStrength: { value: 0.0 },
          uColorSteps: { value: 0.0 }
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = vec4(position.xy, 0.0, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D tDiffuse;
          uniform sampler2D tDepth;
          uniform float uUseDepth;
          uniform vec2 uResolution;
          uniform float uCameraNear;
          uniform float uCameraFar;
          uniform float uOutlineStrength;
          uniform float uDitherStrength;
          uniform float uColorSteps;
          varying vec2 vUv;

          float linearizeDepth(float d) {
            float z = d * 2.0 - 1.0;
            return (2.0 * uCameraNear * uCameraFar) / (uCameraFar + uCameraNear - z * (uCameraFar - uCameraNear));
          }

          float bayer4(vec2 p) {
            int x = int(mod(p.x, 4.0));
            int y = int(mod(p.y, 4.0));
            int idx = y * 4 + x;
            float m = 0.0;
            if (idx == 0) m = 0.0;   else if (idx == 1) m = 8.0;  else if (idx == 2) m = 2.0;  else if (idx == 3) m = 10.0;
            else if (idx == 4) m = 12.0; else if (idx == 5) m = 4.0; else if (idx == 6) m = 14.0; else if (idx == 7) m = 6.0;
            else if (idx == 8) m = 3.0;  else if (idx == 9) m = 11.0; else if (idx == 10) m = 1.0; else if (idx == 11) m = 9.0;
            else if (idx == 12) m = 15.0; else if (idx == 13) m = 7.0; else if (idx == 14) m = 13.0; else m = 5.0;
            return (m / 16.0) - 0.5;
          }

          void main() {
            vec2 pxCoord = floor(vUv * uResolution);
            vec2 uv = (pxCoord + 0.5) / uResolution;
            vec2 texel = 1.0 / uResolution;

            vec3 col = texture2D(tDiffuse, uv).rgb;

            // 鲜明自然的轻微饱和度与对比度提振（拒绝发灰发白！）
            float luma = dot(col, vec3(0.299, 0.587, 0.114));
            col = mix(vec3(luma), col, 1.14);
            col = clamp((col - 0.5) * 1.06 + 0.5, 0.0, 1.0);

            // 精致 1px 深度轮廓描边（只勾物体外沿，不脏画面）
            if (uUseDepth > 0.5 && uOutlineStrength > 0.01) {
              float dC = linearizeDepth(texture2D(tDepth, uv).r);
              float dL = linearizeDepth(texture2D(tDepth, uv - vec2(texel.x, 0.0)).r);
              float dR = linearizeDepth(texture2D(tDepth, uv + vec2(texel.x, 0.0)).r);
              float dU = linearizeDepth(texture2D(tDepth, uv + vec2(0.0, texel.y)).r);
              float dD = linearizeDepth(texture2D(tDepth, uv - vec2(0.0, texel.y)).r);

              float diff = max(max(dL - dC, dR - dC), max(dU - dC, dD - dC));
              float thresh = max(1.1, dC * 0.042);
              float edge = smoothstep(thresh, thresh * 2.0, diff);

              col = mix(col, col * vec3(0.36, 0.32, 0.34), edge * uOutlineStrength);
            }

            // 复古 2px 档可选轻度有序像素抖动
            if (uColorSteps > 1.0) {
              float b = bayer4(pxCoord) * (uDitherStrength / uColorSteps);
              col = floor((col + b) * uColorSteps + 0.5) / uColorSteps;
            }

            gl_FragColor = vec4(col, 1.0);
          }
        `,
        depthWrite: false,
        depthTest: false
      });

      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.shaderMat);
      this.quadScene.add(quad);

      this.lastW = 0;
      this.lastH = 0;
      this.resize(renderer.domElement.clientWidth || 960, renderer.domElement.clientHeight || 580);
    }

    getMode() {
      return this.modes[this.modeIndex];
    }

    cycleMode() {
      this.modeIndex = (this.modeIndex + 1) % this.modes.length;
      this.resize(this.lastW || 960, this.lastH || 580);
      return this.getMode();
    }

    resize(w, h) {
      this.lastW = Math.max(1, Math.floor(w));
      this.lastH = Math.max(1, Math.floor(h));
      const mode = this.getMode();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rtW = Math.max(320, Math.floor((this.lastW * dpr) / mode.pixelSize));
      const rtH = Math.max(200, Math.floor((this.lastH * dpr) / mode.pixelSize));

      if (this.target) {
        if (this.target.depthTexture) this.target.depthTexture.dispose();
        this.target.dispose();
      }

      const rtOpts = {
        minFilter: THREE.NearestFilter,
        magFilter: THREE.NearestFilter,
        format: THREE.RGBAFormat,
        stencilBuffer: false
      };
      this.target = new THREE.WebGLRenderTarget(rtW, rtH, rtOpts);
      if (this.hasDepthTex) {
        const dt = new THREE.DepthTexture(rtW, rtH);
        dt.format = THREE.DepthFormat;
        dt.type = this.renderer.capabilities.isWebGL2 ? THREE.UnsignedIntType : THREE.UnsignedShortType;
        dt.minFilter = THREE.NearestFilter;
        dt.magFilter = THREE.NearestFilter;
        this.target.depthTexture = dt;
      }

      this.shaderMat.uniforms.tDiffuse.value = this.target.texture;
      this.shaderMat.uniforms.tDepth.value = this.target.depthTexture || null;
      this.shaderMat.uniforms.uResolution.value.set(rtW, rtH);
      this.shaderMat.uniforms.uOutlineStrength.value = mode.outline;
      this.shaderMat.uniforms.uDitherStrength.value = mode.dither;
      this.shaderMat.uniforms.uColorSteps.value = mode.colorSteps;
    }

    render() {
      const r = this.renderer;
      const cam = this.camera;
      const mode = this.getMode();
      const prevAutoClear = r.autoClear;
      const prevBg = this.scene.background;
      const prevFog = this.scene.fog;

      if (mode.direct) {
        // 纯净直出模式（原生全分辨，最高帧率）
        cam.layers.enableAll();
        r.autoClear = true;
        r.setRenderTarget(null);
        r.render(this.scene, cam);
        cam.layers.set(0);
        r.autoClear = prevAutoClear;
        return;
      }

      // Pass 1：渲染 Layer 0 的 3D 像素世界（高清全分辨或轻复古 2px）
      cam.layers.set(0);
      r.autoClear = true;
      r.setRenderTarget(this.target);
      r.clear();
      r.render(this.scene, cam);

      // 输出带精致 1px 描边与鲜明色彩的画面到主画布
      r.setRenderTarget(null);
      r.clear();
      r.render(this.quadScene, this.quadCamera);

      // Pass 2：透明叠加 Layer 1 高清中文招牌、名字与气泡
      this.scene.background = null;
      this.scene.fog = null;
      r.autoClear = false;
      r.clearDepth();
      cam.layers.set(1);
      r.render(this.scene, cam);

      this.scene.background = prevBg;
      this.scene.fog = prevFog;
      cam.layers.set(0);
      r.autoClear = prevAutoClear;
    }
  }

  window.TownPixelArt3D = {
    createPixelTextures,
    createPixelCharFace,
    PixelRenderer3D
  };
})();
