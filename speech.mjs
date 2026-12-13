export const findJapaneseVoice = voices => voices.find(voice => /^ja(?:-|_|$)/i.test(voice.lang || ''));

export function speakJapanese(text, status, rate = 0.86) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
    status.textContent = '此浏览器不支持日语朗读；日语文本仍可阅读。';
    return false;
  }
  const synth = window.speechSynthesis;
  const voice = findJapaneseVoice(synth.getVoices());
  if (!voice) {
    status.textContent = '未检测到日语语音。请在设备的文字转语音设置中选择支持日语的引擎并安装日语语音数据，然后重试。';
    return false;
  }
  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'ja-JP';
  utterance.voice = voice;
  utterance.rate = rate;
  utterance.onstart = () => { status.textContent = '正在朗读日语。'; };
  utterance.onend = () => { status.textContent = '日语朗读完成。'; };
  utterance.onerror = () => { status.textContent = '日语朗读失败，请检查语音包和设备音量。'; };
  synth.speak(utterance);
  status.textContent = '准备朗读日语…';
  return true;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.getVoices();
