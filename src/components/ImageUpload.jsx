/**
 * ImageUpload Component
 *
 * Image selection by drag-and-drop, file picker, phone camera or a sample
 * image. The image never leaves the device.
 */

import React, { useCallback, useRef } from 'react';
import { useDropzone } from 'react-dropzone';

const MAX_FILE_SIZE = 25 * 1024 * 1024;

const SAMPLES = [
  { file: 'pizza.jpg', label: 'Pizza' },
  { file: 'burger.jpg', label: 'Burger' },
  { file: 'salad.jpg', label: 'Salad' },
  { file: 'salmon1.jpg', label: 'Salmon' },
  { file: 'cheesecake.jpg', label: 'Cheesecake' },
  { file: 'friedrice.jpg', label: 'Fried rice' },
];

function ImageUpload({
  selectedImage,
  previewUrl,
  loading,
  modelStatus,
  onImageSelect,
  onAnalyse,
  onError,
}) {
  const cameraInput = useRef(null);

  const selectFile = useCallback(
    (file) => {
      if (!file) return;
      if (file.size > MAX_FILE_SIZE) {
        onError('File too large. Maximum size: 25MB');
        return;
      }
      onImageSelect(file);
    },
    [onImageSelect, onError]
  );

  const onDrop = useCallback((acceptedFiles) => selectFile(acceptedFiles?.[0]), [selectFile]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/png': ['.png'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/webp': ['.webp'],
    },
    maxFiles: 1,
    multiple: false,
  });

  const loadSample = async (sample) => {
    try {
      const response = await fetch(`/samples/${sample.file}`);
      const blob = await response.blob();
      selectFile(new File([blob], sample.file, { type: blob.type }));
    } catch {
      onError('Could not load the sample image.');
    }
  };

  const modelNote = {
    loading: 'Downloading the recognition model (22 MB, first visit only)…',
    ready: 'Model ready. Your photo stays on this device.',
    error: "The model couldn't be downloaded. Analysis will retry when you press Analyse.",
  }[modelStatus];

  return (
    <div className="upload-container">
      {!selectedImage ? (
        <>
          <div
            {...getRootProps()}
            className={`dropzone ${isDragActive ? 'active' : ''}`}
          >
            <input {...getInputProps()} />
            <div className="dropzone-content">
              <div className="upload-icon">📷</div>
              <h2>Upload Food Image</h2>
              <p>
                {isDragActive
                  ? 'Drop image here...'
                  : 'Drag and drop an image, or click to select'}
              </p>
              <p className="upload-hint">
                Supported formats: JPG, PNG, WebP (max 25MB)
              </p>
            </div>
          </div>

          <div className="upload-options">
            <button className="btn-secondary btn-camera" onClick={() => cameraInput.current?.click()}>
              Take a photo
            </button>
            <input
              ref={cameraInput}
              type="file"
              accept="image/*"
              capture="environment"
              hidden
              onChange={(e) => {
                selectFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </div>

          <div className="sample-images">
            <p>Or try a sample:</p>
            <div className="sample-list">
              {SAMPLES.map((s) => (
                <button key={s.file} className="sample-thumb" onClick={() => loadSample(s)} title={s.label}>
                  <img src={`/samples/${s.file}`} alt={s.label} loading="lazy" />
                  <span>{s.label}</span>
                </button>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="preview-container">
          <div className="image-preview">
            <img src={previewUrl} alt="Food preview" />
          </div>

          <div className="upload-actions">
            {!loading ? (
              <>
                <button
                  onClick={onAnalyse}
                  className="btn-primary btn-analyze"
                >
                  Analyse Food
                </button>
                <button onClick={() => onImageSelect(null)} className="btn-secondary">
                  Choose Different Image
                </button>
              </>
            ) : (
              <div className="loading-container">
                <div className="spinner"></div>
                <p className="loading-text">Analysing your food...</p>
                <p className="loading-subtext">
                  {modelStatus === 'ready' ? 'Running the model on your device' : modelNote}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      <p className={`model-status model-status-${modelStatus}`}>{modelNote}</p>
    </div>
  );
}

export default ImageUpload;
