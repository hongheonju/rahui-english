export const speakEnglishWord = (word: string, onChange?: (speaking: boolean) => void) => {
  try {
    const cleanWord = word.trim()
    if (!cleanWord || !('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) return false

    const synth = window.speechSynthesis
    let completed = false
    let retryCount = 0
    let safetyTimer = 0
    const finish = () => {
      if (completed) return
      completed = true
      window.clearTimeout(safetyTimer)
      onChange?.(false)
    }
    const startSpeech = () => {
      completed = false
      window.clearTimeout(safetyTimer)
      // Android Chrome에서는 이전에 멈춘 발화가 남아 있으면 다음 발화가 나오지 않을 수 있습니다.
      synth.cancel()
      synth.resume()

      const utterance = new SpeechSynthesisUtterance(cleanWord)
      const voices = synth.getVoices()
      const englishVoice = voices.find((voice) => /^en(?:-|_)/i.test(voice.lang))
      if (englishVoice) utterance.voice = englishVoice
      utterance.lang = englishVoice?.lang || 'en-US'
      utterance.rate = 0.8
      utterance.pitch = 1
      utterance.volume = 1
      utterance.onstart = () => onChange?.(true)
      utterance.onend = finish
      utterance.onerror = () => {
        // 모바일 엔진이 첫 요청을 놓치는 경우 한 번만 새 발화로 다시 시도합니다.
        if (retryCount < 1) {
          retryCount += 1
          window.setTimeout(startSpeech, 120)
          return
        }
        finish()
      }

      onChange?.(true)
      synth.speak(utterance)
      synth.resume()
      safetyTimer = window.setTimeout(finish, Math.max(5000, cleanWord.length * 750))
    }

    // 버튼 클릭 흐름 안에서 바로 재생을 시작해 Android의 사용자 동작 제한을 피합니다.
    startSpeech()
    if (synth.getVoices().length === 0) {
      const refreshVoices = () => synth.getVoices()
      synth.addEventListener('voiceschanged', refreshVoices, { once: true })
    }
    return true
  } catch {
    onChange?.(false)
    return false
  }
}

export const playChime = () => {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (!AudioContextClass) return
    const context = new AudioContextClass()
    const now = context.currentTime
    const notes = [659.25, 783.99, 1046.5]
    notes.forEach((frequency, index) => {
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      const start = now + index * 0.09
      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(frequency, start)
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.13, start + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.32)
      oscillator.connect(gain)
      gain.connect(context.destination)
      oscillator.start(start)
      oscillator.stop(start + 0.34)
    })
    window.setTimeout(() => context.close().catch(() => undefined), 750)
  } catch {
    // 소리를 지원하지 않는 환경에서도 퀴즈는 정상적으로 진행합니다.
  }
}

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext
  }
}
