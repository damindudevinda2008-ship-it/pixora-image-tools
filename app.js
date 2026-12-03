const $ = (id) => document.getElementById(id);
const state = { tool: "compress", file: null, image: null, rotation: 0, flipX: false, flipY: false, resultUrl: null };
const toolInfo = {
  compress: ["Image Compressor","Make your image file smaller while keeping good visual quality."],
  resize: ["Image Resizer","Set new dimensions for your image."],
  convert: ["Image Converter","Convert your image to JPG, PNG or WebP."],
  crop: ["Image Cropper","Crop from the top-left corner using pixel dimensions."],
  rotate: ["Rotate Image","Rotate your image in 90-degree steps."],
  flip: ["Flip Image","Flip your image horizontally or vertically."],
  gray: ["Grayscale Converter","Turn your image into black and white."],
  blur: ["Image Blur","Apply a soft blur effect."],
  adjust: ["Color Adjuster","Adjust brightness and contrast."]
};
let activeObjectUrl = null;

function setTool(tool) {
  state.tool = tool; state.rotation = 0; state.flipX = false; state.flipY = false;
  document.querySelectorAll(".tool-card").forEach(b => b.classList.toggle("selected", b.dataset.tool === tool));
  $("workspace-title").textContent = toolInfo[tool][0];
  $("workspace-desc").textContent = toolInfo[tool][1];
  $("result").classList.add("hidden");
  renderControls();
  $("workspace").scrollIntoView({behavior:"smooth", block:"start"});
}
document.querySelectorAll(".tool-card").forEach(b => b.addEventListener("click", () => setTool(b.dataset.tool)));
$("year").textContent = new Date().getFullYear();

$("choose-file").addEventListener("click", () => $("file-input").click());
$("reset-btn").addEventListener("click", () => $("file-input").click());
$("file-input").addEventListener("change", e => loadFile(e.target.files[0]));
const drop = $("drop-zone");
["dragenter","dragover"].forEach(ev => drop.addEventListener(ev, e => {e.preventDefault();drop.classList.add("dragging")}));
["dragleave","drop"].forEach(ev => drop.addEventListener(ev, e => {e.preventDefault();drop.classList.remove("dragging")}));
drop.addEventListener("drop", e => loadFile(e.dataTransfer.files[0]));

function loadFile(file) {
  if (!file) return;
  if (!file.type.startsWith("image/")) return alert("Please choose an image file.");
  if (file.size > 20 * 1024 * 1024) return alert("Please choose an image smaller than 20 MB.");
  if (activeObjectUrl) URL.revokeObjectURL(activeObjectUrl);
  activeObjectUrl = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    state.file = file; state.image = img; state.rotation = 0; state.flipX = false; state.flipY = false;
    $("preview").src = activeObjectUrl;
    $("file-name").textContent = file.name;
    $("file-info").textContent = `${img.naturalWidth} × ${img.naturalHeight} · ${formatBytes(file.size)}`;
    $("drop-zone").classList.add("hidden"); $("editor-panel").classList.remove("hidden");
    $("result").classList.add("hidden"); renderControls();
  };
  img.onerror = () => alert("This image could not be opened by your browser.");
  img.src = activeObjectUrl;
}
function formatBytes(bytes) { return bytes < 1024*1024 ? `${(bytes/1024).toFixed(1)} KB` : `${(bytes/1024/1024).toFixed(2)} MB`; }
function control(label, content) { return `<label class="control"><span>${label}</span>${content}</label>`; }
function renderControls() {
  if (!state.image) return;
  const w = state.image.naturalWidth, h = state.image.naturalHeight;
  let html = "";
  if (state.tool === "compress") html = control("Output quality <b id='quality-value'>80%</b>", `<input id="quality" type="range" min="10" max="100" value="80">`) + control("Output format", `<select id="format"><option value="image/webp">WebP (smaller)</option><option value="image/jpeg">JPG</option><option value="image/png">PNG</option></select>`);
  if (state.tool === "resize") html = `<div class="inline-fields">${control("Width (px)",`<input id="width" type="number" min="1" max="12000" value="${w}">`)}${control("Height (px)",`<input id="height" type="number" min="1" max="12000" value="${h}">`)}</div><label class="checkline"><input type="checkbox" id="lock" checked> Keep aspect ratio</label>`;
  if (state.tool === "convert") html = control("Convert to",`<select id="format"><option value="image/webp">WebP</option><option value="image/jpeg">JPG</option><option value="image/png">PNG</option></select>`);
  if (state.tool === "crop") html = `<div class="inline-fields">${control("Width (px)",`<input id="cropw" type="number" min="1" max="${w}" value="${w}">`)}${control("Height (px)",`<input id="croph" type="number" min="1" max="${h}" value="${h}">`)}</div><small>Crop starts at the top-left corner.</small>`;
  if (state.tool === "rotate") html = `<p>Current rotation: <b id="rotation-value">0°</b></p><button type="button" class="secondary-btn" id="rotate-left">↶ Rotate left 90°</button><button type="button" class="secondary-btn" id="rotate-right">↷ Rotate right 90°</button>`;
  if (state.tool === "flip") html = `<label class="checkline"><input type="checkbox" id="flipx"> Flip horizontally</label><label class="checkline"><input type="checkbox" id="flipy"> Flip vertically</label>`;
  if (state.tool === "gray") html = `<p>Convert all colors to grayscale.</p>`;
  if (state.tool === "blur") html = control("Blur strength <b id='blur-value'>2 px</b>",`<input id="blur" type="range" min="0" max="20" value="2">`);
  if (state.tool === "adjust") html = control("Brightness <b id='brightness-value'>100%</b>",`<input id="brightness" type="range" min="0" max="200" value="100">`) + control("Contrast <b id='contrast-value'>100%</b>",`<input id="contrast" type="range" min="0" max="200" value="100">`);
  $("controls").innerHTML = html;
  const quality = $("quality"); if (quality) quality.addEventListener("input", () => $("quality-value").textContent = quality.value + "%");
  const blur = $("blur"); if (blur) blur.addEventListener("input", () => $("blur-value").textContent = blur.value + " px");
  ["brightness","contrast"].forEach(id => {const el=$(id); if(el) el.addEventListener("input",()=>$(id+"-value").textContent=el.value+"%")});
  if ($("width")) $("width").addEventListener("input", () => {if($("lock").checked && $("width").value) $("height").value=Math.max(1,Math.round(Number($("width").value)*h/w))});
  if ($("height")) $("height").addEventListener("input", () => {if($("lock").checked && $("height").value) $("width").value=Math.max(1,Math.round(Number($("height").value)*w/h))});
  if ($("lock")) $("lock").addEventListener("change",()=>{if($("lock").checked) $("height").value=Math.max(1,Math.round(Number($("width").value)*h/w))});
  if ($("rotate-left")) $("rotate-left").addEventListener("click",()=>{state.rotation=(state.rotation+270)%360;$("rotation-value").textContent=state.rotation+"°"});
  if ($("rotate-right")) $("rotate-right").addEventListener("click",()=>{state.rotation=(state.rotation+90)%360;$("rotation-value").textContent=state.rotation+"°"});
}
function getFormat() { return $("format")?.value || "image/png"; }
function extension(type) { return type==="image/jpeg"?"jpg":type==="image/png"?"png":"webp"; }
function safeNumber(id, fallback, max=12000) { const n=Number($(id)?.value); return Number.isFinite(n)&&n>0 ? Math.min(Math.round(n),max) : fallback; }

$("process-btn").addEventListener("click", async () => {
  if (!state.image) return;
  const img=state.image, originalW=img.naturalWidth, originalH=img.naturalHeight;
  let sw=originalW, sh=originalH, sx=0, sy=0, outW=originalW, outH=originalH;
  if(state.tool==="resize"){outW=safeNumber("width",originalW);outH=safeNumber("height",originalH)}
  if(state.tool==="crop"){sw=safeNumber("cropw",originalW,originalW);sh=safeNumber("croph",originalH,originalH);outW=sw;outH=sh}
  const rotated=[90,270].includes(state.rotation);
  if(rotated){const t=outW;outW=outH;outH=t}
  const canvas=document.createElement("canvas");canvas.width=outW;canvas.height=outH;
  const ctx=canvas.getContext("2d");
  if(state.tool==="gray") ctx.filter="grayscale(1)";
  if(state.tool==="blur") ctx.filter=`blur(${Number($("blur").value)}px)`;
  if(state.tool==="adjust") ctx.filter=`brightness(${Number($("brightness").value)}%) contrast(${Number($("contrast").value)}%)`;
  if(state.tool==="flip"){state.flipX=$("flipx").checked;state.flipY=$("flipy").checked}
  ctx.save();
  ctx.translate(outW/2,outH/2);
  if(state.rotation) ctx.rotate(state.rotation*Math.PI/180);
  ctx.scale(state.flipX?-1:1,state.flipY?-1:1);
  // Draw source region around the output center; crop uses the top-left source region.
  if(state.tool==="crop") ctx.drawImage(img,0,0,sw,sh,-outW/2,-outH/2,outW,outH);
  else ctx.drawImage(img,-(rotated?outH:outW)/2,-(rotated?outW:outH)/2,rotated?outH:outW,rotated?outW:outH);
  ctx.restore();
  let type = state.tool==="compress" || state.tool==="convert" ? getFormat() : "image/png";
  if(type==="image/jpeg"){const bg=document.createElement("canvas");bg.width=canvas.width;bg.height=canvas.height;const b=bg.getContext("2d");b.fillStyle="#fff";b.fillRect(0,0,bg.width,bg.height);b.drawImage(canvas,0,0);canvas.width=bg.width;canvas.height=bg.height;canvas.getContext("2d").drawImage(bg,0,0)}
  const quality = state.tool==="compress" ? Number($("quality").value)/100 : 0.9;
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,type,quality));
  if(!blob) return alert("Your browser could not create this output. Try another format.");
  if(state.resultUrl) URL.revokeObjectURL(state.resultUrl);
  state.resultUrl=URL.createObjectURL(blob);
  const original=state.file.size, diff=((original-blob.size)/original*100);
  $("result-title").textContent="Your image is ready";
  $("result-info").textContent=`${canvas.width} × ${canvas.height} · ${formatBytes(blob.size)} · ${diff>=0?diff.toFixed(1)+"% smaller":Math.abs(diff).toFixed(1)+"% larger"} than original`;
  $("download-btn").href=state.resultUrl;
  $("download-btn").download=`pixora-${state.tool}.${extension(blob.type)}`;
  $("result").classList.remove("hidden");
});
