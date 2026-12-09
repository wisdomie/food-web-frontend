/**
 * Scan: capture a photo -> scanning (real progress steps) -> review & log.
 * The photo is processed entirely on this device.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import CaptureView from '../components/scan/CaptureView';
import ScanningView from '../components/scan/ScanningView';
import ResultView from '../components/scan/ResultView';
import { classifyPixels, loadModel } from '../lib/classifier';
import { decodeImage } from '../lib/preprocess';

const MIN_SCAN_MS = 1100; // long enough for the scan animation to register
const STEP_PAUSE_MS = 160;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function ScanPage() {
  const [phase, setPhase] = useState('capture'); // capture | scanning | result
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [predictions, setPredictions] = useState(null);
  const [step, setStep] = useState(0);
  const [error, setError] = useState(null);
  const [modelStatus, setModelStatus] = useState('loading'); // loading | ready | error
  const scanId = useRef(0);

  useEffect(() => {
    let cancelled = false;
    loadModel()
      .then(() => !cancelled && setModelStatus('ready'))
      .catch(() => !cancelled && setModelStatus('error'));
    return () => { cancelled = true; };
  }, []);

  useEffect(() => () => previewUrl && URL.revokeObjectURL(previewUrl), [previewUrl]);

  const scan = useCallback(async (selected) => {
    const id = ++scanId.current;
    const started = performance.now();
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
    setError(null);
    setStep(0);
    setPhase('scanning');

    try {
      const { data, width, height } = await decodeImage(selected);
      if (id !== scanId.current) return;
      setStep(1);

      let results;
      try {
        results = await classifyPixels(data, width, height);
        setModelStatus('ready');
      } catch (err) {
        setModelStatus('error');
        throw Object.assign(err, { stage: 'model' });
      }
      if (id !== scanId.current) return;

      for (const next of [2, 3]) {
        setStep(next);
        await wait(STEP_PAUSE_MS);
      }
      await wait(Math.max(0, MIN_SCAN_MS - (performance.now() - started)));
      if (id !== scanId.current) return;

      setStep(4);
      setPredictions(results);
      setPhase('result');
    } catch (err) {
      if (id !== scanId.current) return;
      console.error('Scan failed:', err);
      setError(err.stage === 'model'
        ? "The recognition model couldn't be loaded. Check your connection and try again."
        : "We couldn't read that image. Try a JPG, PNG or WebP photo.");
      setPhase('capture');
    }
  }, []);

  const reset = () => {
    scanId.current += 1;
    setPhase('capture');
    setPredictions(null);
    setFile(null);
    setPreviewUrl(null);
  };

  if (phase === 'scanning') {
    return <ScanningView previewUrl={previewUrl} step={step} modelReady={modelStatus === 'ready'} onCancel={reset} />;
  }
  if (phase === 'result') {
    return <ResultView file={file} previewUrl={previewUrl} predictions={predictions} onRetake={reset} />;
  }
  return <CaptureView modelStatus={modelStatus} error={error} onSelect={scan} onError={setError} />;
}

export default ScanPage;
