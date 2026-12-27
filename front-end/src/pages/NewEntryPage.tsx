import { useEffect, useRef, useState } from 'react';
import type { DragEvent, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { createEntry } from '../api';
import { Masthead } from '../components/Masthead';
import uploadIcon from '../upload.svg';
import './NewEntryPage.css';

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function NewEntryPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Leaving the page cancels a save that is still running.
  const saveRef = useRef<AbortController | null>(null);
  useEffect(() => () => saveRef.current?.abort(), []);

  // Make a temporary address for the chosen photo, and free it afterwards.
  useEffect(() => {
    if (!photo) return setPreviewUrl(null);
    const url = URL.createObjectURL(photo);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  function addPhoto(file: File | undefined) {
    if (!file || saving) return;
    if (!PHOTO_TYPES.includes(file.type)) return setError('Choose a JPG, PNG, or WebP photo.');
    setPhoto(file);
    setError('');
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    addPhoto(event.dataTransfer.files[0]);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    if (!photo && !caption.trim()) return setError('Add a photo or write a caption first.');
    const save = new AbortController();
    saveRef.current = save;
    setSaving(true);
    setError('');
    try {
      const entry = await createEntry(photo, caption.trim(), save.signal);
      navigate(`/entries/${entry.id}`, { replace: true });
    } catch (problem) {
      if (save.signal.aborted) return;
      setError(problem instanceof Error ? problem.message : 'This entry couldn’t be saved. Try again.');
      setSaving(false);
    }
  }

  return (
    <>
      <Masthead />
      {/* Photos can be dropped anywhere on the form. */}
      <main
        className="composer page-width"
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={handleDrop}
      >
        <div className="composer-heading">
          <h1>New entry</h1>
          <p>Add a photo and caption to your journal.</p>
        </div>
        <form className="composer-form" onSubmit={handleSubmit}>
          <div className="composer-fields">
            <div className="field composer-field">
              <span className="field-label">Photo</span>
              <div className={dragging ? 'upload upload-dragging' : 'upload'}>
                {photo && previewUrl ? (
                  <img className="upload-preview" src={previewUrl} alt="Your chosen photo" />
                ) : (
                  <>
                    <img src={uploadIcon} alt="" />
                    <p className="upload-instruction">Drag and drop a photo here</p>
                  </>
                )}
                <div className="upload-actions">
                  <button
                    type="button"
                    className="button button-outline"
                    disabled={saving}
                    onClick={() => fileInputRef.current!.click()}
                  >
                    {photo ? 'Change photo' : 'Choose photo'}
                  </button>
                  {photo && (
                    <button type="button" className="button button-text" disabled={saving} onClick={() => setPhoto(null)}>
                      Remove
                    </button>
                  )}
                </div>
                {!photo && <p className="upload-formats">JPG, PNG, or WebP</p>}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={PHOTO_TYPES.join(',')}
                  hidden
                  onChange={(event) => {
                    addPhoto(event.target.files?.[0]);
                    event.target.value = ''; // so the same photo can be picked again
                  }}
                />
              </div>
            </div>
            <div className="field composer-field">
              <label htmlFor="caption">Caption</label>
              <textarea
                id="caption"
                value={caption}
                placeholder="Write a caption…"
                maxLength={2200}
                disabled={saving}
                onChange={(event) => setCaption(event.target.value)}
              />
            </div>
          </div>
          <div className="composer-footer">
            {error && (
              <p className="error-text" role="alert">
                {error}
              </p>
            )}
            <div className="composer-actions">
              <Link to="/" className="button button-text">
                Cancel
              </Link>
              <button type="submit" className="button button-primary" disabled={saving}>
                {saving ? 'Finding songs…' : 'Save entry'}
              </button>
            </div>
          </div>
        </form>
      </main>
    </>
  );
}
