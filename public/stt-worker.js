// Speech to text inside the kiosk's own browser (Whisper). No key and no account; the recording never leaves the laptop.
// The model is downloaded once from Hugging Face, then kept in the browser's cache.
// In:  {type:"load"} or {type:"run", id, audio: Float32Array at 16 kHz, lang: "ur" or null to detect}
// Out: {type:"progress", pct} {type:"ready", device} {type:"error", message} {type:"result", id, text, lang}
import { AutoProcessor, AutoTokenizer, WhisperForConditionalGeneration, Tensor } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1';

const LANGS = ['en', 'ar', 'fa', 'ur', 'id', 'hi', 'tr', 'bn'];
// With a capable graphics card: the large model, far better for Urdu, Hindi and Bengali. Otherwise a small one on the processor.
// The fp16 encoder is a bigger download (1.4 GB in all) but runs about four times faster than the q4f16 one.
const GPU = { id: 'onnx-community/whisper-large-v3-turbo', device: 'webgpu', dtype: { encoder_model: 'fp16', decoder_model_merged: 'q4f16' } };
const CPU = { id: 'onnx-community/whisper-base', device: 'wasm', dtype: { encoder_model: 'q8', decoder_model_merged: 'q8' } };
let model, processor, tokenizer, loading;

async function pick() {
  const force = new URL(self.location).searchParams.get('stt');
  if (force === 'cpu') return [CPU];
  try { const a = navigator.gpu && await navigator.gpu.requestAdapter(); if (a && a.features.has('shader-f16')) return [GPU, CPU]; } catch { /* no usable graphics card */ }
  return [CPU];
}

async function load() {
  let last;
  for (const m of await pick()) {
    const seen = {};
    const progress_callback = p => {
      if (!p.total || !/\.onnx/.test(p.file || '')) return;
      seen[p.file] = [p.loaded, p.total];
      const v = Object.values(seen);
      if (v.length > 1) postMessage({ type: 'progress', pct: Math.floor(100 * v.reduce((a, x) => a + x[0], 0) / v.reduce((a, x) => a + x[1], 0)) });
    };
    try {
      [processor, tokenizer, model] = await Promise.all([
        AutoProcessor.from_pretrained(m.id), AutoTokenizer.from_pretrained(m.id),
        WhisperForConditionalGeneration.from_pretrained(m.id, { device: m.device, dtype: m.dtype, progress_callback })]);
      await transcribe(new Float32Array(16000), 'en'); // warm up, so the first pilgrim does not wait
      postMessage({ type: 'ready', device: m.device });
      return;
    } catch (e) { last = e; model = null; }
  }
  throw last;
}

// Ask the model which of our eight languages it hears.
async function detect(input_features) {
  const ids = tokenizer.model.convert_tokens_to_ids(['<|startoftranscript|>', ...LANGS.map(l => `<|${l}|>`)]);
  const { logits } = await model({ input_features, decoder_input_ids: new Tensor('int64', [BigInt(ids[0])], [1, 1]) });
  const row = (logits.type === 'float32' ? logits : logits.to('float32')).data;
  return LANGS[ids.slice(1).map((id, i) => [row[id], i]).sort((a, b) => b[0] - a[0])[0][1]];
}

async function transcribe(audio, lang) {
  const { input_features } = await processor(audio);
  lang = lang || await detect(input_features);
  // Bengali is written down in Hindi letters, which the model does far better; stt.js turns them into Bengali ones.
  const out = await model.generate({ input_features, language: lang === 'bn' ? 'hi' : lang, task: 'transcribe', max_new_tokens: 96 });
  return { lang, text: tokenizer.batch_decode(out, { skip_special_tokens: true })[0].trim() };
}

let queue = Promise.resolve();
onmessage = ({ data }) => {
  if (data.type === 'load') {
    loading = loading || load();
    loading.catch(e => postMessage({ type: 'error', message: String(e && e.message || e) }));
  } else if (data.type === 'run') {
    queue = queue.then(() => loading).then(() => transcribe(data.audio, data.lang))
      .then(r => postMessage({ type: 'result', id: data.id, ...r }), e => postMessage({ type: 'result', id: data.id, text: '', error: String(e && e.message || e) }));
  }
};
