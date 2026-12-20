import React, { useEffect, useState } from 'react';
import { Eye, Image as ImageIcon, Loader2, Upload } from 'lucide-react';
import type { FreshnessAnalysisResponse } from '../types/smartMeal';
import { NoticeBanner } from '../components/NoticeBanner';

const SAMPLE_PRODUCE_IMAGE = 'sample_fresh_produce_1797530136886.jpg';

const EXACT_SAFETY_WARNING =
  'Image-based freshness observations are not a food-safety test. Lighting, camera quality, packaging and food variety can affect the results. Always follow proper food-storage practices and do not rely on this analysis alone to decide whether food is safe.';

export const FreshnessAnalysisPage: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [sampleName, setSampleName] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [result, setResult] = useState<FreshnessAnalysisResponse | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const chosen = e.target.files?.[0];
    if (!chosen) return;

    const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!validTypes.includes(chosen.type.toLowerCase())) {
      setError('Invalid file type. Please upload a JPG, JPEG, or PNG image.');
      return;
    }
    if (chosen.size > 8 * 1024 * 1024) {
      setError('File size exceeds 8 MB. Please upload a smaller photo.');
      return;
    }

    setFile(chosen);
    setSampleName('');
    setPreviewUrl(URL.createObjectURL(chosen));
    setResult(null);
  };

  const handleUseSample = () => {
    setError('');
    setFile(null);
    setSampleName(SAMPLE_PRODUCE_IMAGE);
    setPreviewUrl(`/src/assets/images/${SAMPLE_PRODUCE_IMAGE}`);
    setResult(null);
  };

  const handleAnalyze = async () => {
    if (!file && !sampleName) {
      setError('Please upload a food image or load the sample produce photo first.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const formData = new FormData();
      if (file) {
        formData.append('image', file);
      } else {
        formData.append('sampleImage', sampleName);
      }

      const res = await fetch('/api/freshness/analyze', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to inspect image.');
      }
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze food appearance.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <p className="text-sm font-medium text-[#15803d] mb-1">
          Module 03 · Freshness & Food Appearance Analysis
        </p>
        <h1 className="font-display text-3xl font-bold text-[#14221b] tracking-tight mb-2">
          Freshness & Appearance Inspector
        </h1>
        <p className="text-sm sm:text-base text-[#43564b] max-w-2xl">
          Inspect visible RGB color channels, perceived brightness, contrast spread, and surface
          sharpness characteristics from uploaded food photographs.
        </p>
      </div>

      <NoticeBanner
        variant="warning"
        title="Important Food-Safety Disclaimer"
        message={EXACT_SAFETY_WARNING}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Upload Controls */}
        <div className="lg:col-span-5 bg-white border border-[#e4e8e1] rounded-2xl p-6 space-y-5">
          <label className="block text-sm font-semibold text-[#14221b]">
            Upload Food / Produce Image (JPG, JPEG, PNG · Max 8 MB)
          </label>
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#cdd8cf] rounded-xl p-6 cursor-pointer hover:border-[#15803d] hover:bg-[#f6faf7] transition-colors text-center">
            <Upload className="w-7 h-7 text-[#15803d] mb-2" aria-hidden="true" />
            <span className="text-sm font-medium text-[#14221b]">
              {file ? file.name : 'Select a food image to inspect'}
            </span>
            <span className="text-xs text-[#5d6f64] mt-1">JPG, JPEG, or PNG up to 8 MB</span>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,image/jpeg,image/png"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleUseSample}
              className="text-xs font-semibold text-[#15803d] hover:underline"
            >
              Use Sample Produce Photo (Apples, Bananas, Spinach)
            </button>
            {previewUrl && (
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setSampleName('');
                  setPreviewUrl('');
                  setResult(null);
                  setError('');
                }}
                className="text-xs text-[#5d6f64] hover:text-[#14221b]"
              >
                Clear
              </button>
            )}
          </div>

          {error && (
            <div role="alert" className="p-3.5 rounded-xl bg-[#fef2f2] border border-[#fecaca] text-sm text-[#991b1b]">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleAnalyze()}
            disabled={loading}
            className="btn-spring w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#15803d] text-white text-sm font-semibold hover:bg-[#166534] disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                Inspecting Pixels...
              </>
            ) : (
              <>
                <Eye className="w-4 h-4" aria-hidden="true" />
                Analyze Image Appearance
              </>
            )}
          </button>
        </div>

        {/* Preview & Appearance Observations */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#e4e8e1] rounded-2xl p-6">
            <h2 className="font-display text-lg font-semibold text-[#14221b] mb-4">Image Preview</h2>
            {previewUrl ? (
              <div className="relative rounded-xl overflow-hidden border border-[#e4e8e1] bg-[#faf9f5] max-h-[340px] flex items-center justify-center">
                <img
                  src={previewUrl}
                  alt="Food appearance preview"
                  className="max-h-[340px] w-full object-contain"
                />
                {loading && (
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden bg-[#15803d]/5">
                    <div className="w-full h-16 bg-gradient-to-b from-transparent via-[#22c55e]/35 to-transparent border-b-2 border-[#16a34a] animate-scan-sweep" />
                  </div>
                )}
              </div>
            ) : (
              <div className="h-56 rounded-xl bg-[#faf9f5] border border-[#e4e8e1] flex flex-col items-center justify-center text-[#5d6f64] text-sm">
                <ImageIcon className="w-8 h-8 mb-2 text-[#8fa196]" aria-hidden="true" />
                <p>Upload an image or load the sample produce photo to inspect</p>
              </div>
            )}
          </div>

          {result && (
            <div className="bg-white border border-[#e4e8e1] rounded-2xl p-6 space-y-6">
              <div>
                <p className="text-xs font-medium text-[#5d6f64] mb-1">
                  Freshness Model Status: Not Integrated (Displaying Pixel Observations Only)
                </p>
                <h2 className="font-display text-xl font-bold text-[#14221b]">
                  Visible Image & Color Characteristics
                </h2>
                <p className="text-sm text-[#43564b] mt-1">{result.modelNotice}</p>
              </div>

              {/* Mean RGB Channel Bars */}
              <div className="space-y-3 p-4 rounded-xl bg-[#faf9f5] border border-[#e4e8e1]">
                <div className="flex items-center justify-between text-xs font-semibold text-[#14221b]">
                  <span>Mean RGB Color Profile</span>
                  <span className="font-mono">{result.imageProperties.dominantTone}</span>
                </div>

                {[
                  { label: 'Red Channel', val: result.imageProperties.meanRGB.r, color: '#dc2626' },
                  { label: 'Green Channel', val: result.imageProperties.meanRGB.g, color: '#16a34a' },
                  { label: 'Blue Channel', val: result.imageProperties.meanRGB.b, color: '#2563eb' },
                ].map((ch) => (
                  <div key={ch.label} className="space-y-1">
                    <div className="flex justify-between text-xs text-[#43564b]">
                      <span>{ch.label}</span>
                      <span className="font-mono tabular-nums">{ch.val} / 255</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#e4e8e1] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.round((ch.val / 255) * 100)}%`,
                          backgroundColor: ch.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Image Properties Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                <div className="p-3.5 rounded-xl bg-[#faf9f5] border border-[#e4e8e1]">
                  <p className="text-xs text-[#5d6f64]">Brightness</p>
                  <p className="font-mono text-lg font-bold text-[#14221b] tabular-nums">
                    {result.imageProperties.brightnessPercent}%
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#faf9f5] border border-[#e4e8e1]">
                  <p className="text-xs text-[#5d6f64]">Contrast Spread</p>
                  <p className="font-mono text-lg font-bold text-[#14221b] tabular-nums">
                    {result.imageProperties.contrastSpread}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#faf9f5] border border-[#e4e8e1]">
                  <p className="text-xs text-[#5d6f64]">Saturation</p>
                  <p className="font-mono text-lg font-bold text-[#14221b] tabular-nums">
                    {result.imageProperties.saturationEstimate}%
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#faf9f5] border border-[#e4e8e1]">
                  <p className="text-xs text-[#5d6f64]">Edge Sharpness</p>
                  <p className="font-mono text-lg font-bold text-[#14221b] tabular-nums">
                    {result.imageProperties.sharpnessScore}
                  </p>
                </div>
              </div>

              {/* Observational Explanation */}
              <div>
                <h3 className="text-sm font-semibold text-[#14221b] mb-2">
                  Analysis Explanation
                </h3>
                <ul className="space-y-2 text-sm text-[#43564b]">
                  {result.observations.map((obs) => (
                    <li
                      key={obs}
                      className="p-3 rounded-xl bg-[#faf9f5] border border-[#e4e8e1]"
                    >
                      {obs}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
