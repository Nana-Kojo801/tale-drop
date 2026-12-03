export { AudioEngine, createAudioEngine, type EngineOptions, type PlayOptions, type AudioPrefs, type SfxFn } from './engine.ts';
export { compileTrack, type TrackSpec, type StemSpec, type CompiledTrack } from './track.ts';
export { parsePattern, transpose, type NoteEvent } from './pattern.ts';
export {
  playSynth,
  playDrum,
  makeImpulse,
  noiseBuffer,
  tone,
  noiseBurst,
  type SynthSpec,
  type DrumSpec,
  type InstrumentSpec,
  type Envelope,
  type DrumKind,
} from './voices.ts';
export {
  barDuration,
  stepDuration,
  stepsPerBar,
  secondsPerBeat,
  nextBarTime,
  stepIndexAt,
  stepTime,
  stepsToSchedule,
  noteToMidi,
  midiToFreq,
  dbToGain,
  type Meter,
} from './timing.ts';
