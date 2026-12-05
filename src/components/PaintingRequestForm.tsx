import { ImagePlus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { paintingJobsApi } from '../api';
import type { CreatePaintingJobDto, PaintingJob, PaintingScope, PropertyType } from '../types/painting';
import { SafeImage } from './SafeImage';

interface PaintingRequestFormProps {
  defaultLocation: string;
  customerId?: string;
  onCreated: (job: PaintingJob) => void;
  onCancel: () => void;
}

const PROPERTY_TYPES: PropertyType[] = ['House', 'Office', 'Shop', 'Apartment', 'Warehouse', 'Other'];
const SCOPES: PaintingScope[] = ['Interior', 'Exterior', 'Interior & Exterior'];

const COLOR_PRESETS = [
  { name: 'Alabaster White', hex: '#F4F3EE' },
  { name: 'Warm Sand', hex: '#DDD3C5' },
  { name: 'Slate Blue', hex: '#415A6B' },
  { name: 'Sage Mist', hex: '#98A89D' },
  { name: 'Soft Linen', hex: '#EAE4DA' },
  { name: 'Charcoal Trim', hex: '#334155' },
  { name: 'Warm Limestone', hex: '#D6CFC2' },
  { name: 'Terracotta Clay', hex: '#B4694E' },
];

export function PaintingRequestForm({
  defaultLocation,
  customerId,
  onCreated,
  onCancel,
}: PaintingRequestFormProps) {
  const [propertyType, setPropertyType] = useState<PropertyType>('House');
  const [location, setLocation] = useState(defaultLocation);
  const [scope, setScope] = useState<PaintingScope>('Interior');
  const [roomsOrWalls, setRoomsOrWalls] = useState(1);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [customColor, setCustomColor] = useState('');
  const [desiredStartDate, setDesiredStartDate] = useState('');
  const [desiredEndDate, setDesiredEndDate] = useState('');
  const [estimatedCost, setEstimatedCost] = useState(0);
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<Array<{ url: string; caption: string }>>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleColor(colorName: string) {
    setSelectedColors((prev) =>
      prev.includes(colorName) ? prev.filter((c) => c !== colorName) : [...prev, colorName],
    );
  }

  function addCustomColor() {
    const trimmed = customColor.trim();
    if (!trimmed) return;
    if (!selectedColors.includes(trimmed)) {
      setSelectedColors((prev) => [...prev, trimmed]);
    }
    setCustomColor('');
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPhotos((prev) => [
            ...prev,
            { url: reader.result as string, caption: file.name.replace(/\.[^.]+$/, '') },
          ]);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (selectedColors.length === 0) {
      setError('Please select or enter at least one preferred paint color.');
      return;
    }

    setSubmitting(true);
    try {
      const dto: CreatePaintingJobDto = {
        propertyType,
        location: location.trim(),
        scope,
        roomsOrWalls: Number(roomsOrWalls),
        preferredColors: selectedColors,
        desiredStartDate,
        desiredEndDate: desiredEndDate || undefined,
        estimatedCost: Number(estimatedCost) || 0,
        customerId,
        description: description.trim(),
        initialPhotos: photos,
      };
      const created = await paintingJobsApi.create(dto);
      onCreated(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit painting request.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-3xl bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
      <div className="pb-5 border-b border-slate-200">
        <h1 className="font-display text-xl font-bold text-slate-900">
          Request Painting Service
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Provide your property details, preferred palette, and desired timeline to create a Painting Job Request.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-5 p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="prop-type" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Type of Property
            </label>
            <select
              id="prop-type"
              value={propertyType}
              onChange={(e) => setPropertyType(e.target.value as PropertyType)}
              className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            >
              {PROPERTY_TYPES.map((pt) => (
                <option key={pt} value={pt}>
                  {pt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="job-scope" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Interior or Exterior Painting
            </label>
            <select
              id="job-scope"
              value={scope}
              onChange={(e) => setScope(e.target.value as PaintingScope)}
              className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            >
              {SCOPES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="sm:col-span-2">
            <label htmlFor="job-location" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Property Location / Address
            </label>
            <input
              id="job-location"
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Street, estate, or building address"
              className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
          </div>

          <div>
            <label htmlFor="rooms-walls" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Number of Rooms / Walls
            </label>
            <input
              id="rooms-walls"
              type="number"
              min={1}
              max={100}
              required
              value={roomsOrWalls}
              onChange={(e) => setRoomsOrWalls(Number(e.target.value))}
              className="w-full px-3 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
          </div>
        </div>

        <div>
          <span className="block text-xs font-semibold text-slate-700 mb-2">
            Preferred Colors
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {COLOR_PRESETS.map((preset) => {
              const active = selectedColors.includes(preset.name);
              return (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => toggleColor(preset.name)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border text-xs font-medium text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-blue-700 bg-blue-50/70 text-blue-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <span
                    className="h-4 w-4 rounded border border-slate-300 shrink-0"
                    style={{ backgroundColor: preset.hex }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{preset.name}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex gap-2">
            <input
              type="text"
              value={customColor}
              onChange={(e) => setCustomColor(e.target.value)}
              placeholder="Add custom color name or paint code (e.g. Crown Silk Ivory)"
              className="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
            <button
              type="button"
              onClick={addCustomColor}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Add Color
            </button>
          </div>
          {selectedColors.length > 0 && (
            <div className="mt-2 text-xs text-slate-600">
              Selected: {selectedColors.join(' · ')}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div>
            <label htmlFor="start-date" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Desired Start Date
            </label>
            <input
              id="start-date"
              type="date"
              required
              value={desiredStartDate}
              onChange={(e) => setDesiredStartDate(e.target.value)}
              className="w-full px-3 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
          </div>
          <div>
            <label htmlFor="end-date" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Target End Date
            </label>
            <input
              id="end-date"
              type="date"
              min={desiredStartDate || undefined}
              value={desiredEndDate}
              onChange={(e) => setDesiredEndDate(e.target.value)}
              className="w-full px-3 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
          </div>
          <div>
            <label htmlFor="est-cost" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Estimated Budget (Ksh)
            </label>
            <input
              id="est-cost"
              type="number"
              min={0}
              value={estimatedCost}
              onChange={(e) => setEstimatedCost(Number(e.target.value))}
              className="w-full px-3 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
          </div>
        </div>

        <div>
          <label htmlFor="work-desc" className="block text-xs font-semibold text-slate-700 mb-1.5">
            Description of the Work
          </label>
          <textarea
            id="work-desc"
            rows={4}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe wall condition, ceiling/trim work, finish preference (matte, silk, weatherguard), or access hours..."
            className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
          />
        </div>

        <div>
          <div className="mb-2">
            <span className="text-xs font-semibold text-slate-700">
              Photos of Area to be Painted (Optional)
            </span>
          </div>

          <label className="flex items-center justify-center gap-2.5 px-4 py-5 border border-dashed border-slate-300 rounded-lg bg-slate-50 hover:bg-slate-100/70 transition-colors cursor-pointer">
            <ImagePlus className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <span className="text-xs font-medium text-slate-600">
              Upload photos from device (JPG, PNG)
            </span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileUpload}
              className="sr-only"
            />
          </label>

          {photos.length > 0 && (
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-3">
              {photos.map((photo, index) => (
                <div key={`${photo.caption}-${index}`} className="relative border border-slate-200 rounded-lg overflow-hidden bg-white">
                  <SafeImage
                    src={photo.url}
                    alt={photo.caption}
                    className="w-full h-28 object-cover"
                  />
                  <div className="p-2 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-600 truncate">{photo.caption}</span>
                    <button
                      type="button"
                      onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== index))}
                      className="text-slate-400 hover:text-red-600 cursor-pointer"
                      aria-label="Remove photo"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {submitting ? 'Submitting Request...' : 'Submit Painting Request'}
          </button>
        </div>
      </form>
    </div>
  );
}
