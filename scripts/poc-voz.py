"""Render one Portuguese narration to a PCM WAV using the local eSpeak NG library."""
import ctypes as c
import ctypes.util
import sys
import wave

lib = c.CDLL(ctypes.util.find_library('espeak-ng') or 'libespeak-ng.so.1')
sample_rate = lib.espeak_Initialize(2, 0, None, 0)  # synchronous PCM retrieval
if sample_rate <= 0 or lib.espeak_SetVoiceByName(b'pt-br') != 0:
    raise SystemExit('Instale libespeak-ng e a voz pt-br para o ensaio narrado.')
lib.espeak_SetParameter(1, 155, 0)  # words per minute
with wave.open(sys.argv[1], 'wb') as wav:
    wav.setparams((1, 2, sample_rate, 0, 'NONE', 'not compressed'))

    @c.CFUNCTYPE(c.c_int, c.POINTER(c.c_short), c.c_int, c.c_void_p)
    def write_samples(samples, size, _events):
        if samples and size:
            wav.writeframesraw(c.string_at(samples, size * 2))
        return 0

    lib.espeak_SetSynthCallback(write_samples)
    speech = sys.stdin.buffer.read() + b'\x00'
    if lib.espeak_Synth(speech, len(speech), 0, 1, 0, 1, None, None) != 0:
        raise SystemExit('Falha ao sintetizar a fala do ensaio.')
lib.espeak_Terminate()
