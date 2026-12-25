const RATIO = 3 / 4;
const TALLEST = 1920;
const FORMATS = [
  'video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm',
];

export const canFilm = Boolean(navigator.mediaDevices?.getUserMedia);

export function whyNot({ name }) {
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'La cámara está bloqueada para esta página. Permítela en los ajustes del navegador y vuelve a intentarlo, o elige una foto.';
  if (name === 'NotReadableError' || name === 'AbortError') return 'Otra aplicación está usando la cámara. Ciérrala y vuelve a intentarlo, o elige una foto.';
  return 'No se encontró ninguna cámara. Puedes elegir una foto.';
}

export function createCamera(video) {
  let stream;
  let turn = 0;
  let own = {};
  let others = [];

  function stop() {
    turn += 1;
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

  function shoot() {
    const { videoWidth: width, videoHeight: height } = video;
    const wide = Math.min(width, height * RATIO);
    const tall = wide / RATIO;
    const canvas = document.createElement('canvas');
    canvas.height = Math.round(Math.min(TALLEST, tall));
    canvas.width = Math.round(canvas.height * RATIO);
    const context = canvas.getContext('2d');
    context.imageSmoothingQuality = 'high';
    context.drawImage(video, (width - wide) / 2, (height - tall) / 2, wide, tall, 0, 0, canvas.width, canvas.height);
    return canvas;
  }

  function record() {
    const format = window.MediaRecorder && FORMATS.find((some) => MediaRecorder.isTypeSupported(some));
    if (!format || !stream) return { stop: async () => undefined, drop() {} };
    const pieces = [];
    let recorder;
    try {
      recorder = new MediaRecorder(stream, { mimeType: format, videoBitsPerSecond: 4.5e6 });
      recorder.addEventListener('dataavailable', ({ data }) => { if (data.size) pieces.push(data); });
      recorder.start();
    } catch {
      return { stop: async () => undefined, drop() {} };
    }
    const end = () => new Promise((resolve) => {
      if (recorder.state === 'inactive') resolve();
      recorder.addEventListener('stop', resolve, { once: true });
      recorder.addEventListener('error', resolve, { once: true });
      setTimeout(resolve, 2500);
      if (recorder.state !== 'inactive') recorder.stop();
    });
    return {
      async stop() {
        await end();
        return pieces.length ? new Blob(pieces, { type: format.split(';')[0] }) : undefined;
      },
      drop() { if (recorder.state !== 'inactive') recorder.stop(); },
    };
  }

  return {
    open,
    change,
    stop,
    shoot,
    record,
    get isOpen() { return Boolean(stream); },
    get isMirror() { return own.facingMode !== 'environment'; },
    get canChange() { return others.length > 0; },
  };
}
