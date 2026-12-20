import React, { useEffect, useState } from 'react';
import { CheckCircle2, Image as ImageIcon, Loader2, Save, ScanText, Trash2, Upload } from 'lucide-react';
import type { LabelAnalysisResponse, SavedLabelRecord } from '../types/smartMeal';
import { NoticeBanner } from '../components/NoticeBanner';
import { apiFetch } from '../auth/apiClient';

const SAMPLE_LABEL_IMAGE = 'sample_nutrition_label_1797530138767.jpg';

const EXACT_OCR_WARNING =
  'OCR results may contain errors. Always verify extracted information against the original product packaging.';

export const LabelScannerPage: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [sampleName, setSampleName] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [saveMessage, setSaveMessage] = useState<string>('');

  // Editable / verifiable fields
  const [productName, setProductName] = useState<string>('');
  const [manualBarcode, setManualBarcode] = useState<string>('');
  const [extractedText, setExtractedText] = useState<string>('');
  const [energy, setEnergy] = useState<string>('');
  const [protein, setProtein] = useState<string>('');
  const [carbohydrates, setCarbohydrates] = useState<string>('');
  const [totalFat, setTotalFat] = useState<string>('');
  const [servingSize, setServingSize] = useState<string>('');
  const [ingredients, setIngredients] = useState<string>('');

  const [savedRecords, setSavedRecords] = useState<SavedLabelRecord[]>([]);
  const [hasRunOcr, setHasRunOcr] = useState<boolean>(false);

  const loadSavedRecords = async () => {
    try {
      const res = await apiFetch('/api/labels');
      const data = await res.json();
      if (Array.isArray(data.records)) {
        setSavedRecords(data.records);
      }
    } catch {
      // silent fallback
    }
  };

  useEffect(() => {
    void loadSavedRecords();
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    setSaveMessage('');
    const chosen = e.target.files?.[0];
    if (!chosen) return;

    const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!validTypes.includes(chosen.type.toLowerCase())) {
      setError('Invalid file type. Please upload a JPG, JPEG, or PNG image.');
      return;
    }
    if (chosen.size > 8 * 1024 * 1024) {
      setError('File size exceeds 8 MB. Please upload a smaller label image.');
      return;
    }

    setFile(chosen);
    setSampleName('');
    setPreviewUrl(URL.createObjectURL(chosen));
    setHasRunOcr(false);
  };

  const handleUseSample = () => {
    setError('');
    setSaveMessage('');
    setFile(null);
    setSampleName(SAMPLE_LABEL_IMAGE);
    setPreviewUrl(`/src/assets/images/${SAMPLE_LABEL_IMAGE}`);
    setProductName('Oatly Oat Cereal');
    setManualBarcode('7394376618342');
    setHasRunOcr(false);
  };

  const handleRunOcr = async () => {
    if (!file && !sampleName) {
      setError('Please upload a packaged food label image or load the sample label first.');
      return;
    }

    setLoading(true);
    setError('');
    setSaveMessage('');

    try {
      const formData = new FormData();
      if (file) {
        formData.append('image', file);
      } else {
        formData.append('sampleImage', sampleName);
      }
      if (manualBarcode.trim()) {
        formData.append('manualBarcode', manualBarcode.trim());
      }

      const res = await fetch('/api/labels/analyze', {
        method: 'POST',
        body: formData,
      });
      const data: LabelAnalysisResponse & { error?: string } = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'OCR analysis failed.');
      }

      setExtractedText(data.extractedText);
      setEnergy(data.parsedFields.energy);
      setProtein(data.parsedFields.protein);
      setCarbohydrates(data.parsedFields.carbohydrates);
      setTotalFat(data.parsedFields.totalFat);
      setServingSize(data.parsedFields.servingSize);
      setIngredients(data.parsedFields.ingredients);
      if (data.parsedFields.detectedBarcode && !manualBarcode) {
        setManualBarcode(data.parsedFields.detectedBarcode);
      }
      setHasRunOcr(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to run OCR on label.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaveMessage('');

    if (!productName.trim()) {
      setError('Please enter a Product Name before saving the label record.');
      return;
    }

    try {
      const res = await apiFetch('/api/labels/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productName,
          barcode: manualBarcode,
          extractedText,
          energy,
          protein,
          carbohydrates,
          totalFat,
          servingSize,
          ingredients,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not save label record.');
      }
      setSaveMessage(`Saved "${data.record.product_name}" to SQLite label_analysis table.`);
      await loadSavedRecords();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save label record.');
    }
  };

  const handleDeleteRecord = async (id: number) => {
    try {
      const res = await apiFetch(`/api/labels/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setSavedRecords((prev) => prev.filter((r) => r.record_id !== id));
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <p className="text-sm font-medium text-[#15803d] mb-1">
          Module 04 · Barcode & OCR Food Label Analysis
        </p>
        <h1 className="font-display text-3xl font-bold text-[#14221b] tracking-tight mb-2">
          Packaged Food Label Analyzer
        </h1>
        <p className="text-sm sm:text-base text-[#43564b] max-w-2xl">
          Upload a packaged-food Nutrition Facts label to extract text via Tesseract OCR, review
          and correct nutrition values, and log a manual barcode entry.
        </p>
      </div>

      <NoticeBanner
        variant="warning"
        title="OCR Accuracy Warning"
        message={EXACT_OCR_WARNING}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Upload + Manual Barcode */}
        <div className="lg:col-span-5 bg-white border border-[#e4e8e1] rounded-2xl p-6 space-y-5">
          <div>
            <label className="block text-sm font-semibold text-[#14221b] mb-2">
              1. Upload Packaged-Food Label (JPG, JPEG, PNG)
            </label>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#cdd8cf] rounded-xl p-6 cursor-pointer hover:border-[#15803d] hover:bg-[#f6faf7] transition-colors text-center">
              <Upload className="w-7 h-7 text-[#15803d] mb-2" aria-hidden="true" />
              <span className="text-sm font-medium text-[#14221b]">
                {file ? file.name : 'Choose Nutrition Facts label photo'}
              </span>
              <span className="text-xs text-[#5d6f64] mt-1">Clear, well-lit labels improve OCR</span>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>

            <div className="mt-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleUseSample}
                className="text-xs font-semibold text-[#15803d] hover:underline"
              >
                Use Sample Oat Cereal Label Photo
              </button>
              {previewUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    setSampleName('');
                    setPreviewUrl('');
                    setHasRunOcr(false);
                  }}
                  className="text-xs text-[#5d6f64] hover:text-[#14221b]"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Preview inside left panel for tight workflow */}
          {previewUrl ? (
            <div className="relative rounded-xl overflow-hidden border border-[#e4e8e1] bg-[#faf9f5] max-h-[260px] flex items-center justify-center">
              <img
                src={previewUrl}
                alt="Packaged food label preview"
                className="max-h-[260px] w-full object-contain"
              />
              {loading && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden bg-[#15803d]/5">
                  <div className="w-full h-14 bg-gradient-to-b from-transparent via-[#22c55e]/35 to-transparent border-b-2 border-[#16a34a] animate-scan-sweep" />
                </div>
              )}
            </div>
          ) : (
            <div className="h-44 rounded-xl bg-[#faf9f5] border border-[#e4e8e1] flex flex-col items-center justify-center text-[#5d6f64] text-sm">
              <ImageIcon className="w-7 h-7 mb-2 text-[#8fa196]" aria-hidden="true" />
              <p>Label preview will appear here</p>
            </div>
          )}

          <div>
            <label htmlFor="manual-barcode" className="block text-sm font-semibold text-[#14221b] mb-1.5">
              2. Manual Barcode Entry (Optional)
            </label>
            <input
              id="manual-barcode"
              type="text"
              placeholder="e.g. 7394376618342"
              value={manualBarcode}
              onChange={(e) => setManualBarcode(e.target.value)}
              className="w-full rounded-xl border border-[#cfd9d2] bg-white px-3.5 py-2.5 text-sm font-mono text-[#14221b] focus:outline-none focus:ring-2 focus:ring-[#15803d]"
            />
            <p className="text-xs text-[#5d6f64] mt-1.5">
              Live external barcode product database lookup is not configured in this prototype;
              entered barcodes are saved locally with your verified label notes.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleRunOcr()}
            disabled={loading}
            className="btn-spring w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#15803d] text-white text-sm font-semibold hover:bg-[#166534] disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                Running Tesseract OCR...
              </>
            ) : (
              <>
                <ScanText className="w-4 h-4" aria-hidden="true" />
                Extract Text from Label
              </>
            )}
          </button>
        </div>

        {/* Right: Extracted & Editable Organized Fields */}
        <form
          onSubmit={handleSaveRecord}
          className="lg:col-span-7 bg-white border border-[#e4e8e1] rounded-2xl p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-[#14221b]">
                Extracted Label Information
              </h2>
              <p className="text-xs text-[#5d6f64]">
                {hasRunOcr
                  ? 'Review and correct any OCR inaccuracies below before saving to SQLite.'
                  : 'Run OCR on a label image or enter/verify nutrition fields manually.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="label-product-name" className="block text-xs font-semibold text-[#14221b] mb-1.5">
                Product Name *
              </label>
              <input
                id="label-product-name"
                type="text"
                placeholder="e.g. Oat Cereal"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                className="w-full rounded-xl border border-[#cfd9d2] px-3 py-2 text-sm text-[#14221b] focus:outline-none focus:ring-2 focus:ring-[#15803d]"
              />
            </div>

            <div>
              <label htmlFor="label-serving-size" className="block text-xs font-semibold text-[#14221b] mb-1.5">
                Serving Size
              </label>
              <input
                id="label-serving-size"
                type="text"
                placeholder="e.g. 40g"
                value={servingSize}
                onChange={(e) => setServingSize(e.target.value)}
                className="w-full rounded-xl border border-[#cfd9d2] px-3 py-2 text-sm font-mono text-[#14221b] focus:outline-none focus:ring-2 focus:ring-[#15803d]"
              />
            </div>

            <div>
              <label htmlFor="label-energy" className="block text-xs font-semibold text-[#14221b] mb-1.5">
                Energy / Calories
              </label>
              <input
                id="label-energy"
                type="text"
                placeholder="e.g. 380 kcal"
                value={energy}
                onChange={(e) => setEnergy(e.target.value)}
                className="w-full rounded-xl border border-[#cfd9d2] px-3 py-2 text-sm font-mono text-[#14221b] focus:outline-none focus:ring-2 focus:ring-[#15803d]"
              />
            </div>

            <div>
              <label htmlFor="label-protein" className="block text-xs font-semibold text-[#14221b] mb-1.5">
                Protein
              </label>
              <input
                id="label-protein"
                type="text"
                placeholder="e.g. 13g"
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
                className="w-full rounded-xl border border-[#cfd9d2] px-3 py-2 text-sm font-mono text-[#14221b] focus:outline-none focus:ring-2 focus:ring-[#15803d]"
              />
            </div>

            <div>
              <label htmlFor="label-carbs" className="block text-xs font-semibold text-[#14221b] mb-1.5">
                Carbohydrates
              </label>
              <input
                id="label-carbs"
                type="text"
                placeholder="e.g. 66g"
                value={carbohydrates}
                onChange={(e) => setCarbohydrates(e.target.value)}
                className="w-full rounded-xl border border-[#cfd9d2] px-3 py-2 text-sm font-mono text-[#14221b] focus:outline-none focus:ring-2 focus:ring-[#15803d]"
              />
            </div>

            <div>
              <label htmlFor="label-fat" className="block text-xs font-semibold text-[#14221b] mb-1.5">
                Total Fat
              </label>
              <input
                id="label-fat"
                type="text"
                placeholder="e.g. 7g"
                value={totalFat}
                onChange={(e) => setTotalFat(e.target.value)}
                className="w-full rounded-xl border border-[#cfd9d2] px-3 py-2 text-sm font-mono text-[#14221b] focus:outline-none focus:ring-2 focus:ring-[#15803d]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="label-ingredients" className="block text-xs font-semibold text-[#14221b] mb-1.5">
              Ingredients (if printed)
            </label>
            <input
              id="label-ingredients"
              type="text"
              placeholder="e.g. Whole grain oats, sugar, salt..."
              value={ingredients}
              onChange={(e) => setIngredients(e.target.value)}
              className="w-full rounded-xl border border-[#cfd9d2] px-3 py-2 text-sm text-[#14221b] focus:outline-none focus:ring-2 focus:ring-[#15803d]"
            />
          </div>

          <div>
            <label htmlFor="label-raw-text" className="block text-xs font-semibold text-[#14221b] mb-1.5">
              Extracted Raw OCR Text (Editable for Correction)
            </label>
            <textarea
              id="label-raw-text"
              rows={5}
              value={extractedText}
              onChange={(e) => setExtractedText(e.target.value)}
              placeholder="Extracted OCR text will appear here. You can edit any misread characters directly."
              className="w-full rounded-xl border border-[#cfd9d2] bg-[#faf9f5] px-3.5 py-2.5 text-xs font-mono text-[#14221b] focus:outline-none focus:ring-2 focus:ring-[#15803d]"
            />
          </div>

          {error && (
            <div role="alert" className="p-3.5 rounded-xl bg-[#fef2f2] border border-[#fecaca] text-sm text-[#991b1b]">
              {error}
            </div>
          )}

          {saveMessage && (
            <div className="p-3.5 rounded-xl bg-[#edf7f0] border border-[#cde2d3] flex items-center gap-2 text-sm text-[#166534]">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{saveMessage}</span>
            </div>
          )}

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#15803d] text-white text-sm font-semibold hover:bg-[#166534] transition-colors"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            Save Verified Label to Database
          </button>
        </form>
      </div>

      {/* Saved Label Records */}
      <section className="bg-white border border-[#e4e8e1] rounded-2xl p-6">
        <h2 className="font-display text-lg font-semibold text-[#14221b] mb-4">
          Saved Label Analysis Records
        </h2>
        {savedRecords.length === 0 ? (
          <p className="text-sm text-[#5d6f64]">
            No packaged-food labels saved yet. Scan or enter a label above and save it to store it
            in the SQLite `label_analysis` table.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-[#e4e8e1] text-xs text-[#5d6f64]">
                  <th className="py-2.5 pr-4 font-semibold">Product</th>
                  <th className="py-2.5 pr-4 font-semibold">Barcode</th>
                  <th className="py-2.5 pr-4 font-semibold">Serving</th>
                  <th className="py-2.5 pr-4 font-semibold">Energy</th>
                  <th className="py-2.5 pr-4 font-semibold">Protein / Carbs / Fat</th>
                  <th className="py-2.5 pr-4 font-semibold">Date</th>
                  <th className="py-2.5 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef1ec]">
                {savedRecords.map((rec) => (
                  <tr key={rec.record_id}>
                    <td className="py-2.5 pr-4 font-semibold text-[#14221b]">{rec.product_name}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-[#43564b]">
                      {rec.barcode || '—'}
                    </td>
                    <td className="py-2.5 pr-4 text-[#43564b]">{rec.serving_size || '—'}</td>
                    <td className="py-2.5 pr-4 font-mono text-[#14221b]">{rec.energy || '—'}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-[#43564b]">
                      {rec.protein || '—'} / {rec.carbohydrates || '—'} / {rec.total_fat || '—'}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-[#5d6f64]">
                      {rec.analysis_date}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => void handleDeleteRecord(rec.record_id)}
                        className="inline-flex items-center gap-1 text-xs text-[#b91c1c] hover:underline"
                        aria-label={`Delete ${rec.product_name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
