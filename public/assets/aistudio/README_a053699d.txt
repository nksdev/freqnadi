NAMANMIC FREQNADI v1.0
Discover your own frequency.

QUICK START
1. Extract the ZIP and open index.html in a current desktop browser.
2. Set hardware volume low before pressing Play.
3. For microphone access or reliable browser-origin storage, use a local server:
   Open Terminal in the extracted folder, run:
       python3 -m http.server 8080 --bind 127.0.0.1
   Then visit http://127.0.0.1:8080 in Chrome or Safari.
   Python is only an optional local file server, not an app dependency.
4. Keep the same browser and origin for stored data; export backups regularly.

MODULES
- 65 presets: chakra and musical-note mappings, sacred and Solfeggio tones,
  beats, Earth-inspired beats, colored noise, procedural nature approximations,
  instrument approximations, original musical tuning examples, silence.
- Discovery: ascending, octave, manual, randomized blind with silence; 20–2000 Hz,
  increments down to 0.1 Hz, rate and save, fine search around saved frequency.
- Profile: average ratings by purpose, trial counts, CSV and backup/restore.
- Mixer: up to 8 simultaneous layers, adjustable frequency/level/pan,
  JSON import/export, local presets, stereo 44.1 kHz PCM WAV export up to 120 sec.
- Custom signals: sine/triangle/square/sawtooth, binaural, monaural, AM,
  isochronic, linear sweep and harmonics, noise and instruments.
- Meditation: chakra sequence, editable routines, breathing pacer, japa counter.
- Acoustic lab: output and microphone FFT, rolling spectrogram, waveform, pitch
  estimate, digital RMS, local audio files, local recordings, FFT CSV,
  spectral-peak extraction into mixer, text sonification, mathematical patterns,
  illustrative standing-wave simulation.
- Experiment lab: reaction, digit recall, color attention and CSV results.
- Journal, completed-session history, evidence library with source links.

LIMITS AND SAFETY
No AI, analytics, cloud storage or external runtime dependencies. Research links
are optional and require internet. Direct file-origin localStorage varies by
browser; localhost is recommended. The source is one self-contained HTML file.
This is not a clinical instrument; preference is not biological resonance.
No calibrated SPL measurement, medical claims, sensor integrations, automatic
clinical interpretation, or native installers. Nature/instrument sounds are
synthesized approximations. Peak reconstruction is not full voice synthesis.
Microphone access and recording depend on browser permissions and codecs.
The FSK tool encodes but does not provide a decoder. Experimental tests are
informal and can be affected by practice, fatigue, loudness and expectation.

VERIFICATION
JavaScript syntax checked. Chromium headless harness verified preset count,
scanner and marking, profile-to-mixer flow, blind save/reveal, mix playback
state, saved mixer, WAV output (6 seconds, stereo 44100 Hz, spectral components
369 and 432 Hz), FFT of 440 Hz tone (~441.4 Hz bin), peak-to-mixer capture,
chakra stage loading, breathing and japa controls, journal serialization, and
no uncaught browser errors during these checks. The sandbox blocked navigation
to file and HTTP origins, so HTML was injected into Chromium and localStorage
was mocked. Real microphone permissions, real browser-origin persistence,
Safari/iOS, physical audio output and every feature path were not verified.
