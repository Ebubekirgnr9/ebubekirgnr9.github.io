// Zaman çizelgesini gerçek zamanlı oynatır; istenirse tuvali video dosyasına kaydeder.
import { buildTimeline, drawFrame, loadAssets, placesLayout, FORMATS, FADE } from './render.js';
import { preloadMap, fitZoom } from './mapdraw.js';

let audio; // AudioContext ve kaynaklar bir kez kurulur
const sources = new WeakMap();

function audioSource(el) {
  if (!sources.has(el)) sources.set(el, audio.createMediaElementSource(el));
  return sources.get(el);
}

function seekStart(video) {
  video.pause();
  if (video.currentTime === 0 && video.readyState >= 2) return Promise.resolve();
  return new Promise((done) => {
    video.addEventListener('seeked', done, { once: true });
    video.currentTime = 0;
  });
}

// Ses, düğmeye basıldığı anda açılmalı; araya ağ isteği girecekse önce bu çağrılır
export function audioUnlock() {
  audio ||= new AudioContext();
  audio.resume();
}

export function pickMimeType() {
  // Önce H.264 MP4 (WhatsApp/Instagram uyumlu); çıplak 'video/mp4' bazı tarayıcılarda VP9 üretir, en sona kalır
  const types = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.4d0028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2',
    'video/webm;codecs=vp9,opus', 'video/webm', 'video/mp4'];
  return types.find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
}

export async function play(canvas, state, { record = false, signal, onProgress, onStatus }) {
  [canvas.width, canvas.height] = FORMATS[state.format];
  const timeline = buildTimeline(state);
  if (record && !pickMimeType()) throw new Error('Bu tarayıcı video kaydını desteklemiyor. Chrome veya Edge kullan.');

  // Sesler: kullanıcı tıklaması sırasında başlatılmalı, bu yüzden en başta
  audio ||= new AudioContext();
  const resumed = audio.resume();
  const out = audio.createGain(), tape = audio.createMediaStreamDestination();
  out.connect(audio.destination);
  out.connect(tape);
  const wired = [];
  const wire = (el, volume) => {
    const gain = audio.createGain();
    gain.gain.value = volume;
    audioSource(el).connect(gain).connect(out);
    wired.push([el, gain]);
    return gain;
  };
  let musicGain, recorder, frame;
  try {
    await resumed;
    for (const { video } of state.clips) { video.muted = false; wire(video, state.origSound ? 1 : 0); }
    if (state.music) { state.music.currentTime = 0; state.music.loop = true; musicGain = wire(state.music, 0.7); }

    onStatus('Hazırlanıyor…');
    await Promise.all([loadAssets(), ...state.clips.map((c) => seekStart(c.video))]);
    if (state.center && !state.drone) {
      const [w, h] = FORMATS[state.format];
      let ok = await preloadMap(state.center, 11, 15, w, h);
      const places = timeline.scenes.find((s) => s.type === 'places')?.places;
      if (places) {
        const { mapW: mw, mapH: mh } = placesLayout(w, h);
        const z = Math.floor(fitZoom(state.center, places, mw * 0.78, mh * 0.72));
        ok = (await preloadMap(state.center, z, z, mw, mh)) && ok;
      }
      if (!ok) throw new Error('Harita görüntüleri indirilemedi. İnternet bağlantını kontrol edip tekrar dene.');
    }
    signal.throwIfAborted();
    drawFrame(canvas.getContext('2d'), state, timeline, 0);

    const chunks = [];
    if (record) {
      const stream = canvas.captureStream(30);
      for (const track of tape.stream.getAudioTracks()) stream.addTrack(track);
      recorder = new MediaRecorder(stream, { mimeType: pickMimeType(), videoBitsPerSecond: 10_000_000 });
      recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      recorder.start(1000);
    }
    state.music?.play();
    onStatus(record ? 'Video kaydediliyor… Bu sekmeyi açık ve önde tut.' : 'Önizleme oynuyor');

    const ctx = canvas.getContext('2d'), started = performance.now();
    await new Promise((done, fail) => {
      const tick = () => {
        if (signal.aborted) return fail(signal.reason);
        const t = Math.min(timeline.duration, (performance.now() - started) / 1000);
        for (const s of timeline.scenes) {
          if (s.type !== 'clip') continue;
          const active = t >= s.start && t < s.start + s.dur, v = s.clip.video;
          if (active && v.paused && !v.ended) v.play().catch(() => {});
          else if (!active && !v.paused) v.pause();
        }
        if (musicGain) musicGain.gain.value = 0.7 * Math.min(1, (timeline.duration - t) / (FADE * 2));
        drawFrame(ctx, state, timeline, t);
        onProgress(t / timeline.duration);
        if (t >= timeline.duration) return done();
        frame = requestAnimationFrame(tick);
      };
      tick();
    });

    if (!recorder) return null;
    await new Promise((done) => { recorder.onstop = done; recorder.stop(); });
    return new Blob(chunks, { type: recorder.mimeType });
  } finally {
    cancelAnimationFrame(frame);
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    state.music?.pause();
    for (const { video } of state.clips) video.pause();
    for (const [el, gain] of wired) { audioSource(el).disconnect(); gain.disconnect(); }
    out.disconnect();
  }
}
