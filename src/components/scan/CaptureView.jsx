/**
 * Camera-first capture screen: take a photo, drop/upload one, or try a sample.
 */

import React, { useCallback, useRef } from 'react';
import { useDropzone } from 'react-dropzone';
import Icon from '../Icon';

const MAX_FILE_SIZE = 25 * 1024 * 1024;

const SAMPLES = [
  { file: 'pizza.jpg', label: 'Pizza' },
  { file: 'burger.jpg', label: 'Burger' },
  { file: 'salad.jpg', label: 'Greek salad' },
  { file: 'salmon1.jpg', label: 'Salmon' },
  { file: 'friedrice.jpg', label: 'Fried rice' },
  { file: 'cheesecake.jpg', label: 'Cheesecake' },
];

const MODEL_TEXT = {
  loading: 'Downloading the recognition model (22 MB, first visit only)…',
  ready: 'Model ready on this device',
  error: "Model couldn't download. We'll retry when you scan.",
};

function CaptureView({ modelStatus, error, onSelect, onError }) {
  const cameraInput = useRef(null);

  const select = useCallback((file) => {
    if (!file) return;
    if (file.size > MAX_FILE_SIZE) {
      onError('That file is over 25 MB. Please choose a smaller photo.');
      return;
    }
    onSelect(file);
  }, [onSelect, onError]);

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop: (files) => select(files?.[0]),
    accept: { 'image/png': ['.png'], 'image/jpeg': ['.jpg', '.jpeg'], 'image/webp': ['.webp'] },
    maxFiles: 1,
    multiple: false,
    noClick: true,
    noKeyboard: true,
  });

  const loadSample = async (sample) => {
    try {
      const blob = await (await fetch(`/samples/${sample.file}`)).blob();
      select(new File([blob], sample.file, { type: blob.type }));
    } catch {
      onError("Couldn't load that sample image.");
    }
  };

  return (
    <section className="capture page-enter">
      <div className="capture-copy">
        <p className="eyebrow">Snap · Score · Swap</p>
        <h1>What’s on your <em>plate?</em></h1>
        <p className="lead">
          Take a photo of your meal and get its calories, macros and a health score in seconds.
        </p>
        <div className="capture-facts">
          <span className="privacy-pill"><Icon name="lock" size={14} />Photo never leaves your device</span>
          <span className="privacy-pill">101 dishes · 86% accurate</span>
          <span className="privacy-pill">USDA nutrition data</span>
        </div>
      </div>

      <div>
        <div {...getRootProps({ className: `dropzone${isDragActive ? ' active' : ''}` })}>
          <input {...getInputProps()} />
          <div className="dropzone-plate"><Icon name="camera" size={44} strokeWidth={1.6} /></div>
          <h2>{isDragActive ? 'Drop it on the plate' : 'Scan a meal'}</h2>
          <p>One dish per photo works best, shot from above.</p>
          <div className="dropzone-actions">
            <button type="button" className="btn btn-primary" onClick={() => cameraInput.current?.click()}>
              <Icon name="camera" />Take photo
            </button>
            <button type="button" className="btn btn-ghost" onClick={open}>
              <Icon name="upload" />Upload
            </button>
          </div>
          <input
            ref={cameraInput}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={(e) => {
              select(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <p className={`model-line ${modelStatus}`} role="status">
            <span className="pulse" />{MODEL_TEXT[modelStatus]}
          </p>
        </div>

        {error && (
          <div className="error-banner" role="alert">
            <Icon name="alert" />{error}
          </div>
        )}

        <div className="samples">
          <p className="eyebrow">No food handy? Try one</p>
          <div className="sample-row">
            {SAMPLES.map((s) => (
              <button key={s.file} type="button" className="sample" onClick={() => loadSample(s)}>
                <img src={`/samples/${s.file}`} alt="" loading="lazy" />
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default CaptureView;
