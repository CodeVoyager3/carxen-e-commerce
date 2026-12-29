'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import { Footer } from '@/components/Footer';
import './garage.css';
import { fitsVehicle } from '@/lib/storefront/fitment';
import {
  VehicleMakeAutocomplete,
  VehicleModelAutocomplete,
  type VehicleCatalogModelOption,
} from '@/components/ui/VehicleAutocomplete';
import { getYearsForRange } from '@/data/indian-vehicles-master';

export default function GaragePage() {
  const router = useRouter();
  const { car, setVehicle, storefrontConfig, products, garageVehicles } = useApp();

  const [brand, setBrand] = useState(car?.b || '');
  const [model, setModel] = useState(car?.m || '');
  const [year, setYear] = useState(car?.y || '');
  const [fuel, setFuel] = useState(car?.f || 'Petrol');
  const [selectedModelMeta, setSelectedModelMeta] = useState<VehicleCatalogModelOption | null>(null);

  // The saved car arrives after this page first renders, so fill the form then,
  // but never over something the visitor has already started choosing.
  const touchedRef = useRef(false);
  useEffect(() => {
    if (!car || touchedRef.current) return;
    setBrand(car.b || '');
    setModel(car.m || '');
    setYear(car.y || '');
    setFuel(car.f || 'Petrol');
  }, [car]);

  const pickSavedVehicle = (vehicle: { b: string; m: string; y: string; f: string }) => {
    touchedRef.current = true;
    setSelectedModelMeta(null);
    setBrand(vehicle.b);
    setModel(vehicle.m);
    setYear(vehicle.y);
    setFuel(vehicle.f);
  };

  const fitmentConfig = storefrontConfig?.fitment;
  const fitmentImage =
    fitmentConfig?.image ||
    '/brand/seats-front.webp';

  const years = getYearsForRange(selectedModelMeta?.yearFrom, selectedModelMeta?.yearTo);
  const fuels = selectedModelMeta?.fuels?.length
    ? selectedModelMeta.fuels
    : ['Petrol', 'Diesel', 'CNG', 'Electric', 'Hybrid'];

  const stepCount = (brand ? 1 : 0) + (model ? 1 : 0) + (year ? 1 : 0);
  const isComplete = !!(brand && model && year);

  const currentVehicle = useMemo(
    () => ({
      b: brand || null,
      m: model || null,
      y: year || null,
      f: fuel || null,
    }),
    [brand, model, year, fuel]
  );

  const matchingStats = useMemo(() => {
    if (!products || products.length === 0) {
      return { total: 0, custom: 0, universal: 0 };
    }
    if (!model) {
      const custom = products.filter((p) => p.customFit !== false).length;
      const universal = products.length - custom;
      return { total: products.length, custom, universal };
    }
    let custom = 0;
    let universal = 0;
    for (const p of products) {
      if (fitsVehicle(p, currentVehicle)) {
        if (p.customFit !== false) {
          custom++;
        } else {
          universal++;
        }
      }
    }
    return { total: custom + universal, custom, universal };
  }, [products, model, currentVehicle]);

  const handleSave = () => {
    if (!isComplete) return;
    setVehicle({ b: brand, m: model, y: year, f: fuel });
    router.push('/shop');
  };

  const handleClear = () => {
    setBrand('');
    setModel('');
    setYear('');
    setFuel('Petrol');
    setSelectedModelMeta(null);
    setVehicle({ b: '', m: '', y: '', f: '' });
  };

  return (
    <>
    <div className="gr-w" role="main">
      <div className="gr-p" onChange={() => { touchedRef.current = true; }} onClick={() => { touchedRef.current = true; }}>
        <div className="gr-top">
          <div className="gr-top-heading">
            <h1 className="disp">
              What do you drive<span className="red">?</span>
            </h1>
            <p className="gr-s">
              Pick your car once to see exact-fit parts.
            </p>
          </div>
          <button className="xb" onClick={() => router.back()} aria-label="Close">
            <svg viewBox="0 0 24 24">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <div className="gr-steps" role="img" aria-label={`${stepCount} of 3 details selected`}>
          <i className={stepCount >= 1 ? 'on' : ''} />
          <i className={stepCount >= 2 ? 'on' : ''} />
          <i className={stepCount >= 3 ? 'on' : ''} />
        </div>

        {garageVehicles.length > 0 && (
          <div className="gr-saved" role="group" aria-label="Saved vehicles">
            {garageVehicles.map((vehicle) => {
              const selected = vehicle.b === brand && vehicle.m === model && vehicle.y === year;
              return (
                <button
                  key={vehicle.id}
                  type="button"
                  className={`gr-saved-car ${selected ? 'on' : ''}`}
                  aria-pressed={selected}
                  onClick={() => pickSavedVehicle(vehicle)}
                >
                  <strong>{vehicle.nickname || `${vehicle.b} ${vehicle.m}`}</strong>
                  <span>{[vehicle.y, vehicle.f].filter(Boolean).join(' · ')}</span>
                </button>
              );
            })}
          </div>
        )}

        <p className="gr-h">Brand</p>
        <div style={{ marginBottom: '12px' }}>
          <VehicleMakeAutocomplete
            value={brand}
            placeholder="Search brand (e.g. Maruti Suzuki, Hyundai, BMW)..."
            style={{
              width: '100%',
              height: '46px',
              borderRadius: '10px',
              border: '1px solid var(--cx-border-strong)',
              padding: '0 12px',
              fontSize: '16px',
              background: 'var(--cx-surface)',
              color: 'var(--cx-text)',
            }}
            onChange={(nextBrand) => {
              setBrand(nextBrand);
              if (nextBrand !== brand) setSelectedModelMeta(null);
            }}
            onSelectMake={(nextBrand) => {
              setBrand(nextBrand);
              setModel('');
              setYear('');
              setSelectedModelMeta(null);
            }}
          />
        </div>

        <p className="gr-h">Model</p>
        <div style={{ marginBottom: '12px' }}>
          <VehicleModelAutocomplete
            make={brand}
            value={model}
            placeholder={brand ? `Search ${brand} model...` : 'Pick a brand first, or type model...'}
            style={{
              width: '100%',
              height: '46px',
              borderRadius: '10px',
              border: '1px solid var(--cx-border-strong)',
              padding: '0 12px',
              fontSize: '16px',
              background: 'var(--cx-surface)',
              color: 'var(--cx-text)',
            }}
            onChange={(nextModel) => setModel(nextModel)}
            onSelectModel={(opt) => {
              setModel(opt.model);
              setSelectedModelMeta(opt);
              const validYears = getYearsForRange(opt.yearFrom, opt.yearTo);
              if (!validYears.includes(year)) setYear(validYears[0] || '');
              if (opt.fuels.length > 0 && !opt.fuels.includes(fuel)) setFuel(opt.fuels[0]);
            }}
            onCatalogLoaded={(modelsList) => {
              const match = modelsList.find((m) => m.model.toLowerCase() === model.trim().toLowerCase());
              if (match) setSelectedModelMeta(match);
            }}
          />
        </div>

        <p className="gr-h">Year</p>
        <div className="gr-chips">
          {model ? (
            years.map((y) => (
              <button
                key={y}
                type="button"
                aria-pressed={year === y}
                className={`pill ${year === y ? 'on' : ''}`}
                onClick={() => setYear(y)}
              >
                {y}
              </button>
            ))
          ) : (
            <p className="gr-hint">Pick a model first.</p>
          )}
        </div>

        <p className="gr-h">Fuel</p>
        <div className="gr-chips">
          {fuels.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={fuel === f}
              className={`pill ${fuel === f ? 'on' : ''}`}
              onClick={() => setFuel(f)}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Mobile inline match summary + primary CTA (replaces tall decorative dark card on <=768px) */}
        <div className="gr-mobile-footer">
          <div className="gr-mobile-summary">
            <span className="gr-mobile-summary-count">{matchingStats.total}</span>
            <span className="gr-mobile-summary-text">
              {model
                ? `compatible ${matchingStats.total === 1 ? 'part' : 'parts'} for ${brand} ${model}`
                : 'Select brand, model & year to match parts'}
            </span>
          </div>
          <div className="gr-mobile-actions">
            <button
              type="button"
              className="btn mag gr-cta-btn"
              disabled={!isComplete}
              onClick={handleSave}
            >
              <span>Show my accessories</span>
              <svg viewBox="0 0 24 24">
                <path d="M4 12h16M13 5l7 7-7 7" />
              </svg>
            </button>
            {(brand || model || car?.b) && (
              <button
                type="button"
                className="gr-mobile-clear-btn"
                onClick={handleClear}
              >
                Clear saved vehicle
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="gr-v">
        <div className="gr-visual-frame">
          <img
            src={fitmentImage}
            alt={fitmentConfig?.alt || (model ? `${brand} ${model} precision fitment` : 'Precision fit automotive interior')}
            className="gr-visual-img"
          />
          <div className="gr-visual-shade" />
          <div className="gr-visual-badge">
            <span className="gr-badge-dot" />
            <span>{model ? 'Precision Fit Guaranteed' : (fitmentConfig?.kicker || 'Precision Fitment')}</span>
          </div>
          {brand && (
            <div className="gr-visual-car-tag">
              <span>{brand}</span>
            </div>
          )}
        </div>

        <div className="gr-info-body">
          <div className="gr-model-meta">
            <span className="gr-brand-label">{brand || 'Vehicle Profile'}</span>
            <h3 className="gr-model-title">{model || 'Select Your Vehicle'}</h3>
            <div className="gr-spec-pills">
              {model ? (
                <>
                  <span className="gr-spec-chip">{year || 'All Years'}</span>
                  <span className="gr-spec-chip">{fuel}</span>
                  <span className="gr-spec-chip fit-verified">100% Fit Guaranteed</span>
                </>
              ) : (
                <span className="gr-spec-hint">Select brand, model, and year to see precision-fit parts</span>
              )}
            </div>
          </div>

          <div className="gr-parts-card">
            <div className="gr-parts-count-row">
              <span className="gr-parts-num">{matchingStats.total}</span>
              <div className="gr-parts-labels">
                <strong>{matchingStats.total === 1 ? 'Compatible Part' : 'Compatible Parts'}</strong>
                <span>{model ? `engineered for ${brand} ${model}` : 'in catalog'}</span>
              </div>
            </div>
            <div className="gr-parts-chips">
              <span className="gr-parts-chip custom">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="12" height="12">
                  <path d="M20 6L9 17l-5-5" />
                </svg>
                {matchingStats.custom} Custom-Fit
              </span>
              <span className="gr-parts-chip universal">
                {matchingStats.universal} Universal
              </span>
            </div>
          </div>

          <button
            className="btn mag gr-cta-btn"
            disabled={!isComplete}
            onClick={handleSave}
          >
            <span>Show my accessories</span>
            <svg viewBox="0 0 24 24">
              <path d="M4 12h16M13 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>
    </div>
    <Footer />
    </>
  );
}
