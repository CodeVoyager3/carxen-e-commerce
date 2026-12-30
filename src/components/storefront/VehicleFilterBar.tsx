'use client';

import React, { useState } from 'react';
import { CarFront, ChevronDown, ChevronUp, Globe, RotateCcw, Sparkles } from 'lucide-react';
import {
  VehicleMakeAutocomplete,
  VehicleModelAutocomplete,
  type VehicleCatalogModelOption,
} from '@/components/ui/VehicleAutocomplete';
import { getYearsForRange } from '@/data/indian-vehicles-master';
import type { GarageVehicle } from '@/lib/storefront/fitment';

export interface VehicleFilterState {
  brand: string;
  model: string;
  year: string;
  fuel: string;
}

export interface VehicleFilterBarProps {
  value: VehicleFilterState;
  onChange: (next: VehicleFilterState) => void;
  includeUniversal?: boolean;
  onToggleUniversal?: (next: boolean) => void;
  activeGarageCar?: GarageVehicle | null;
  title?: string;
}

export function VehicleFilterBar({
  value,
  onChange,
  includeUniversal = true,
  onToggleUniversal,
  activeGarageCar,
  title = 'Filter by Vehicle',
}: VehicleFilterBarProps) {
  const [modelMeta, setModelMeta] = useState<VehicleCatalogModelOption | null>(null);
  const [isMobileExpanded, setIsMobileExpanded] = useState(false);

  const hasSelection = Boolean(value.brand || value.model || value.year || value.fuel);
  const activeSummary = [value.brand, value.model, value.year].filter(Boolean).join(' ');
  const garageSummary = activeGarageCar
    ? [activeGarageCar.b, activeGarageCar.m].filter(Boolean).join(' ')
    : '';
  const years = getYearsForRange(modelMeta?.yearFrom, modelMeta?.yearTo);
  const fuels = modelMeta?.fuels?.length
    ? modelMeta.fuels
    : ['Petrol', 'Diesel', 'CNG', 'Electric', 'Hybrid'];

  const inputStyle: React.CSSProperties = {
    height: '38px',
    width: '100%',
    borderRadius: 'var(--cx-radius-md)',
    border: '1px solid var(--cx-border-strong)',
    padding: '0 10px',
    fontSize: '13px',
    color: 'var(--cx-text)',
    background: 'var(--cx-surface)',
    outline: 'none',
  };

  return (
    <div className={`vfb-card ${isMobileExpanded ? 'vfb-expanded' : ''}`}>
      {/* Mobile compact 1-line trigger (hidden on desktop > 768px) */}
      <button
        type="button"
        className="vfb-mobile-trigger"
        onClick={() => setIsMobileExpanded((prev) => !prev)}
        aria-expanded={isMobileExpanded}
      >
        <span className="vfb-mobile-trigger-left">
          <CarFront size={15} style={{ color: 'var(--cx-text-brand)', flexShrink: 0 }} />
          <span className="vfb-mobile-trigger-label">
            {hasSelection ? activeSummary : title}
          </span>
          {!hasSelection && garageSummary && (
            <span className="vfb-mobile-garage-pill">{garageSummary}</span>
          )}
        </span>
        <span className="vfb-mobile-trigger-right">
          <span>{isMobileExpanded ? 'Hide' : hasSelection ? 'Change' : 'Select'}</span>
          {isMobileExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </span>
      </button>

      <div className="vfb-body">
        <div
          className="vfb-header-row"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            marginBottom: '10px',
          }}
        >
          <div className="vfb-desktop-title" style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '12.5px', fontWeight: 700, color: 'var(--cx-text)' }}>
            <CarFront size={15} style={{ color: 'var(--cx-text-brand)' }} />
            <span>{title}</span>
          </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
          {activeGarageCar && (activeGarageCar.b || activeGarageCar.m) && (
            <button
              type="button"
              onClick={() =>
                onChange({
                  brand: activeGarageCar.b || '',
                  model: activeGarageCar.m || '',
                  year: activeGarageCar.y || '',
                  fuel: activeGarageCar.f || '',
                })
              }
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '4px 10px',
                borderRadius: 'var(--cx-radius-pill)',
                border: '1px solid var(--cx-red-100)',
                background: 'var(--cx-red-50)',
                color: 'var(--cx-text-brand)',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Sparkles size={12} />
              My Car: {[activeGarageCar.b, activeGarageCar.m, activeGarageCar.y].filter(Boolean).join(' ')}
            </button>
          )}

          {onToggleUniversal && (
            <button
              type="button"
              onClick={() => onToggleUniversal(!includeUniversal)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '4px 10px',
                borderRadius: 'var(--cx-radius-pill)',
                border: `1px solid ${includeUniversal ? 'var(--cx-green-200)' : 'var(--cx-border)'}`,
                background: includeUniversal ? 'var(--cx-green-50)' : 'var(--cx-ink-50)',
                color: includeUniversal ? 'var(--cx-text-success)' : 'var(--cx-text-2)',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Globe size={12} />
              {includeUniversal ? 'Universal Fit Included' : 'Exact Vehicle Fit Only'}
            </button>
          )}

          {hasSelection && (
            <button
              type="button"
              onClick={() => {
                setModelMeta(null);
                onChange({ brand: '', model: '', year: '', fuel: '' });
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '4px 9px',
                borderRadius: 'var(--cx-radius-pill)',
                border: '1px solid var(--cx-border)',
                background: 'var(--cx-surface)',
                color: 'var(--cx-text-2)',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <RotateCcw size={11} />
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="vfb-fields-grid">
        <VehicleMakeAutocomplete
          value={value.brand}
          style={inputStyle}
          placeholder="Make / Brand (e.g. Maruti Suzuki)..."
          onChange={(brand) => {
            if (brand !== value.brand) setModelMeta(null);
            onChange({ ...value, brand });
          }}
          onSelectMake={(brand) => {
            setModelMeta(null);
            onChange({ brand, model: '', year: '', fuel: '' });
          }}
        />

        <VehicleModelAutocomplete
          make={value.brand}
          value={value.model}
          style={inputStyle}
          placeholder={value.brand ? `Search ${value.brand} model...` : 'Model (select brand first)...'}
          onChange={(model) => onChange({ ...value, model })}
          onSelectModel={(opt) => {
            setModelMeta(opt);
            onChange({
              ...value,
              model: opt.model,
              year: value.year && years.includes(value.year) ? value.year : '',
              fuel: value.fuel && opt.fuels.includes(value.fuel) ? value.fuel : '',
            });
          }}
          onCatalogLoaded={(models) => {
            const match = models.find((m) => m.model.toLowerCase() === value.model.trim().toLowerCase());
            if (match) setModelMeta(match);
          }}
        />

        <select
          value={value.year}
          onChange={(e) => onChange({ ...value, year: e.target.value })}
          style={inputStyle}
          aria-label="Filter by vehicle year"
        >
          <option value="">All Years</option>
          {years.map((yr) => (
            <option key={yr} value={yr}>
              {yr}
            </option>
          ))}
        </select>

        <select
          value={value.fuel}
          onChange={(e) => onChange({ ...value, fuel: e.target.value })}
          style={inputStyle}
          aria-label="Filter by vehicle fuel"
        >
          <option value="">All Fuels</option>
          {fuels.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
      </div>
      </div>
    </div>
  );
}
