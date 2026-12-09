import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../services/api';

/**
 * Records one ayah and asks the server to check it against the reference text.
 *
 * The browser only records and uploads. Recognition, alignment and the
 * wrong-word decision all happen on the server, so the verdict does not depend
 * on which browser the reciter happens to use.
 *
 * States: idle -> recording -> processing -> result (or error).
 */
const SILENCE_RMS = 0.012;
const SILENCE_MS = 2500;
const MAX_MS = 30000;

export const useRecitationCheck = ({ surah, ayahFrom, ayahTo, onResult } = {}) => {
  const [phase, setPhase] = useState('idle'); // idle | recording | processing | result | error
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const audioCtxRef = useRef(null);
  const rafRef = useRef(null);
  const startedAtRef = useRef(0);
  const silenceSinceRef = useRef(0);

  const cleanup = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    recorderRef.current = null;
  }, []);

  useEffect(() => cleanup, [cleanup]);

  const upload = useCallback(async (blob) => {
    setPhase('processing');
    setError(null);
    try {
      const form = new FormData();
      form.append('surah', String(surah));
      form.append('ayahFrom', String(ayahFrom));
      form.append('ayahTo', String(ayahTo || ayahFrom));
      form.append('audio', blob, 'recitation.webm');

      const { data } = await api.post('/ai/recite', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setResult(data);
      setPhase('result');
      if (onResult) onResult(data);
      return data;
    } catch (err) {
      const payload = err?.response?.data || {};
      setError({
        code: payload.code || 'network',
        message: payload.message || 'تعذّر التحقق من التسميع. تحقق من الاتصال وحاول مرة أخرى.',
      });
      setPhase('error');
      return null;
    }
  }, [surah, ayahFrom, ayahTo, onResult]);

  const stop = useCallback(() => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    }
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
  }, []);

  const start = useCallback(async () => {
    if (phase === 'recording' || phase === 'processing') return;
    setResult(null);
    setError(null);

    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
    } catch {
      setError({ code: 'mic', message: 'لم نتمكن من الوصول إلى الميكروفون.' });
      setPhase('error');
      return;
    }

    streamRef.current = stream;
    const preferred = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];
    const mimeType = preferred.find((type) => window.MediaRecorder?.isTypeSupported?.(type));
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    chunksRef.current = [];
    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) chunksRef.current.push(event.data);
    };
    recorder.onstop = () => {
      const type = recorder.mimeType || 'audio/webm';
      const blob = new Blob(chunksRef.current, { type });
      cleanup();
      setPhase('processing');
      if (blob.size < 1200) {
        setError({ code: 'too_short', message: 'التسجيل قصير جدًا. اضغط ثم ابدأ التسميع.' });
        setPhase('error');
        return;
      }
      upload(blob);
    };
    recorderRef.current = recorder;
    recorder.start();
    setPhase('recording');
    startedAtRef.current = Date.now();
    silenceSinceRef.current = 0;

    // Stop on silence so the user does not have to press again after the ayah.
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      const buffer = new Float32Array(analyser.fftSize);

      const tick = () => {
        if (!recorderRef.current || recorderRef.current.state === 'inactive') return;
        analyser.getFloatTimeDomainData(buffer);
        let sum = 0;
        for (let i = 0; i < buffer.length; i += 1) sum += buffer[i] * buffer[i];
        const rms = Math.sqrt(sum / buffer.length);
        const now = Date.now();

        if (rms > SILENCE_RMS) silenceSinceRef.current = 0;
        else if (!silenceSinceRef.current) silenceSinceRef.current = now;

        const silentFor = silenceSinceRef.current ? now - silenceSinceRef.current : 0;
        const spokeAtLeast = now - startedAtRef.current > 1500;
        if ((silentFor > SILENCE_MS && spokeAtLeast) || now - startedAtRef.current > MAX_MS) {
          stop();
          return;
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      // No analyser: recording still works, the user presses stop themselves.
    }
  }, [phase, cleanup, stop, upload]);

  const reset = useCallback(() => {
    stop();
    cleanup();
    setResult(null);
    setError(null);
    setPhase('idle');
  }, [stop, cleanup]);

  return {
    phase,
    isRecording: phase === 'recording',
    isProcessing: phase === 'processing',
    result,
    error,
    start,
    stop,
    reset,
  };
};

export default useRecitationCheck;
