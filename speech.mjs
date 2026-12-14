export const findJapaneseVoice = voices => voices.find(voice => /^ja(?:-|_|$)/i.test(voice.lang || ''));
let activeUtterance;

export function speakJapanese(text, status, rate = 0.86) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
    status.textContent = '此浏览器不支持日语朗读；日语文本仍可阅读。';
    return false;
  }
  const synth = window.speechSynthesis;
  const voice = findJapaneseVoice(synth.getVoices());
  if (!voice) {
    status.textContent = '日语语音尚未就绪。请稍后再点朗读；如果一直如此，请在手机设置中安装日语语音。';
    if (typeof synth.addEventListener === 'function') synth.addEventListener('voiceschanged', () => {
      if (findJapaneseVoice(synth.getVoices())) status.textContent = '日语语音已就绪，请再次点朗读。';
    }, {once:true});
    return false;
  }
  if (synth.speaking || synth.pending) synth.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  activeUtterance = utterance;
  utterance.lang = 'ja-JP';
  utterance.voice = voice;
  utterance.rate = rate;
  utterance.onstart = () => { status.textContent = '正在朗读日语。'; };
  utterance.onend = () => { if (activeUtterance === utterance) activeUtterance = undefined; status.textContent = '日语朗读完成。'; };
  utterance.onerror = () => { if (activeUtterance === utterance) activeUtterance = undefined; status.textContent = '日语朗读失败，请检查日语语音、手机音量和静音设置。'; };
  synth.speak(utterance);
  status.textContent = '准备朗读日语…';
  return true;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.getVoices();
