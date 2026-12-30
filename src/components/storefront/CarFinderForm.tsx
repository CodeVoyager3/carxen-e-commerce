'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import {
  VehicleMakeAutocomplete,
  VehicleModelAutocomplete,
  type VehicleCatalogModelOption,
} from '@/components/ui/VehicleAutocomplete';
import { getYearsForRange } from '@/data/indian-vehicles-master';

/** Make, model, year, then straight to the parts that fit. */
export function CarFinderForm({ idPrefix, onDone }: { idPrefix: string; onDone?: () => void }) {
  const { user, car, setVehicle } = useApp();
  const router = useRouter();
  const savedCar = user ? car : null;

  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [modelMeta, setModelMeta] = useState<VehicleCatalogModelOption | null>(null);
  const years = getYearsForRange(modelMeta?.yearFrom, modelMeta?.yearTo);

  // The saved car loads after first render; never overwrite a choice in progress.
  const touched = useRef(false);
  useEffect(() => {
    if (!savedCar || touched.current) return;
    setBrand(savedCar.b || '');
    setModel(savedCar.m || '');
    setYear(savedCar.y || '');
  }, [savedCar]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const b = brand.trim();
    const m = model.trim();
    if (b || m) setVehicle({ b, m, y: year, f: savedCar?.f || 'Petrol' });
    const params = new URLSearchParams();
    if (b) params.set('brand', b);
    if (m) params.set('model', m);
    if (year) params.set('year', year);
    onDone?.();
    const query = params.toString();
    router.push(`/shop${query ? `?${query}` : ''}`);
  };

  return (
    <form className="cx-finder" onSubmit={submit}>
      <div className="cx-field">
        <label htmlFor={`${idPrefix}-make`}>Brand</label>
        <VehicleMakeAutocomplete
          id={`${idPrefix}-make`}
          value={brand}
          placeholder="Tata, Hyundai, Maruti"
          onChange={(value) => {
            touched.current = true;
            if (value !== brand) setModelMeta(null);
            setBrand(value);
          }}
          onSelectMake={(value) => {
            touched.current = true;
            setBrand(value);
            setModel('');
            setYear('');
            setModelMeta(null);
          }}
        />
      </div>
      <div className="cx-field">
        <label htmlFor={`${idPrefix}-model`}>Model</label>
        <VehicleModelAutocomplete
          id={`${idPrefix}-model`}
          make={brand}
          value={model}
          placeholder={brand ? `Choose your ${brand}` : 'Choose a brand first'}
          onChange={(value) => {
            touched.current = true;
            setModel(value);
          }}
          onSelectModel={(option) => {
            touched.current = true;
            setModel(option.model);
            setModelMeta(option);
            if (!getYearsForRange(option.yearFrom, option.yearTo).includes(year)) setYear('');
          }}
        />
      </div>
      <div className="cx-field cx-field--year">
        <label htmlFor={`${idPrefix}-year`}>Year</label>
        <select id={`${idPrefix}-year`} value={year} onChange={(event) => setYear(event.target.value)}>
          <option value="">Any year</option>
          {years.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
      </div>
      <button type="submit" className="cx-btn cx-btn--primary">
        Show parts that fit <ArrowRight size={18} aria-hidden="true" />
      </button>
    </form>
  );
}
