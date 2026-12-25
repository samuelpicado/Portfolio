const RATIO = 3 / 4;
const TALLEST = 1920;
const FILMED_TALL = 1080;
const BEAT = 26;
const FORMATS = [
  'video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm',
];

export const canFilm = Boolean(navigator.mediaDevices?.getUserMedia);

export function whyNot({ name }) {
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'La cámara está bloqueada para esta página. Permítela en los ajustes del navegador y vuelve a intentarlo, o elige una foto.';
  if (name === 'NotReadableError' || name === 'AbortError') return 'Otra aplicación está usando la cámara. Ciérrala y vuelve a intentarlo, o elige una foto.';
  return 'No se encontró ninguna cámara. Puedes elegir una foto.';
}

async function isSeen(clip) {
  if (!clip.size) return false;
  const player = document.createElement('video');
  Object.assign(player, { muted: true, playsInline: true, src: URL.createObjectURL(clip) });
  try {
    await Promise.race([player.play(), new Promise((resolve, reject) => { setTimeout(reject, 2500, new Error('El clip no se abre')); })]);
    const context = Object.assign(document.createElement('canvas'), { width: 12, height: 16 }).getContext('2d');
    context.drawImage(player, 0, 0, 12, 16);
    return context.getImageData(0, 0, 12, 16).data.some((value, i) => i % 4 < 3 && value > 12);
  } catch (problem) {
    console.warn(problem);
    return false;
  } finally {
    player.pause();
    URL.revokeObjectURL(player.src);
  }
}

export function createCamera(video, screen, onFrame) {
  let stream;
  let turn = 0;
  let own = {};
  let others = [];
  let isWarm = false;
  let rolling = 0;

  function stop() {
    turn += 1;
    cancelAnimationFrame(rolling);
    stream?.getTracks().forEach((track) => track.stop());
    stream = undefined;
    video.srcObject = null;
  }

  async function open(choice = { facingMode: 'user' }) {
    stop();
    const mine = turn;
    const found = await navigator.mediaDevices.getUserMedia({
      audio: false, video: { ...choice, width: { ideal: 1920 }, height: { ideal: 1440 } },
    });
    if (mine !== turn) {
      found.getTracks().forEach((track) => track.stop());
      return false;
    }
    stream = found;
    own = found.getVideoTracks()[0].getSettings();
    video.srcObject = found;
    await video.play();
    if (mine !== turn) return false;
    roll();
    others = await navigator.mediaDevices.enumerateDevices()
      .then((all) => all.filter(({ kind, deviceId }) => kind === 'videoinput' && deviceId !== own.deviceId), () => []);
    return mine === turn;
  }

  async function change() {
    const before = own;
    const next = own.facingMode
      ? { facingMode: { exact: own.facingMode === 'environment' ? 'user' : 'environment' } }
      : { deviceId: { exact: others[0].deviceId } };
    try {
      return await open(next);
    } catch {
      return open(before.deviceId ? { deviceId: { exact: before.deviceId } } : undefined);
    }
  }

  const isMirror = () => own.facingMode !== 'environment';

  function lay(canvas, tallest) {
    const tall = Math.min(tallest, video.videoHeight, video.videoWidth / RATIO);
    canvas.height = Math.round(tall / 2) * 2;
    canvas.width = Math.round((canvas.height * RATIO) / 2) * 2;
    const context = canvas.getContext('2d', { alpha: false });
    context.imageSmoothingQuality = 'high';
    context.setTransform(isMirror() ? -1 : 1, 0, 0, 1, isMirror() ? canvas.width : 0, 0);
    return context;
  }

  function copy(context) {
    const { videoWidth: width, videoHeight: height } = video;
    const wide = Math.min(width, height * RATIO);
    const tall = wide / RATIO;
    context.drawImage(video, (width - wide) / 2, (height - tall) / 2, wide, tall, 0, 0, context.canvas.width, context.canvas.height);
  }

  function roll() {
    cancelAnimationFrame(rolling);
    const context = lay(screen, FILMED_TALL);
    let shown = -1;
    let last = 0;
    const next = (time) => {
      rolling = requestAnimationFrame(next);
      if (video.currentTime === shown || time - last < BEAT) return;
      [shown, last] = [video.currentTime, time];
      copy(context);
      onFrame();
    };
    copy(context);
    rolling = requestAnimationFrame(next);
  }

  function shoot() {
    const context = lay(document.createElement('canvas'), TALLEST);
    copy(context);
    return context.canvas;
  }

  function record() {
    const format = window.MediaRecorder && FORMATS.find((some) => MediaRecorder.isTypeSupported(some));
    const pieces = [];
    let recorder;
    let filmed;
    try {
      filmed = screen.captureStream(30);
      recorder = new MediaRecorder(filmed, { mimeType: format, videoBitsPerSecond: 4.5e6 });
      recorder.addEventListener('dataavailable', ({ data }) => { if (data.size) pieces.push(data); });
      recorder.start();
    } catch (problem) {
      console.warn(problem);
      return { stop: async () => undefined, drop() {} };
    }
    const drop = () => {
      if (recorder.state !== 'inactive') recorder.stop();
      filmed.getTracks().forEach((track) => track.stop());
    };
    return {
      async stop() {
        const over = new Promise((resolve) => {
          ['stop', 'error'].forEach((name) => recorder.addEventListener(name, resolve, { once: true }));
          setTimeout(resolve, 2500);
        });
        drop();
        await over;
        const clip = new Blob(pieces, { type: format.split(';')[0] });
        return await isSeen(clip) ? clip : undefined;
      },
      drop,
    };
  }

  async function warm() {
    if (isWarm) return;
    isWarm = true;
    const trial = record();
    await new Promise((resolve) => { setTimeout(resolve, 240); });
    trial.drop();
  }

  return {
    open,
    warm,
    change,
    stop,
    shoot,
    record,
    get isOpen() { return Boolean(stream); },
    get canChange() { return others.length > 0; },
  };
}
