/*
 * schema.js — single source of truth for the questionnaire in the browser.
 * Electricity connections and WASH facilities are counted separately:
 * one consumption profile is filled per electricity connection, and each
 * profile records which WASH facility it serves.
 * The same rules are repeated in apps-script/Code.gs, because the server
 * must never trust validation done in the browser. Keep both in step.
 */
(function () {
  'use strict';

  const MAX_PER_TYPE = 500;        // facilities of one type
  const MAX_CONNECTIONS = 2000;    // electricity connections per ULB
  const PAGE_SIZE = 20;            // connections per page (list and data sheet)

  const categories = [
    { key: 'water',      label: 'Water supply' },
    { key: 'sanitation', label: 'Sanitation' },
    { key: 'swm',        label: 'Solid waste' }
  ];

  // City profile: facility types, grouped by category
  const facilityTypes = [
    { key: 'jackwell',     cat: 'water',      code: 'JW',   label: 'Jackwell / Main source' },
    { key: 'tubewell',     cat: 'water',      code: 'TW',   label: 'Groundwater tubewell / Borewell' },
    { key: 'wtp',          cat: 'water',      code: 'WTP',  label: 'Water Treatment Plant' },
    { key: 'filter_house', cat: 'water',      code: 'FH',   label: 'Filter house' },
    { key: 'esr',          cat: 'water',      code: 'ESR',  label: 'Elevated Storage Reservoir' },
    { key: 'sump',         cat: 'water',      code: 'GSR',  label: 'Sump / Ground storage reservoir' },
    { key: 'sps',          cat: 'sanitation', code: 'SPS',  label: 'Sewage Pumping Station' },
    { key: 'stp',          cat: 'sanitation', code: 'STP',  label: 'Sewage Treatment Plant' },
    { key: 'fstp',         cat: 'sanitation', code: 'FSTP', label: 'Faecal Sludge Treatment Plant' },
    { key: 'swm',          cat: 'swm',        code: 'SWM',  label: 'Solid waste processing facility' }
  ];

  const BILLS_HINT = 'Average of last 12 monthly bills';

  // Consumption profile questions, in the order they are asked (TOD rows share one question number)
  const fields = [
    { key: 'facility_types',      label: 'Facility types served', type: 'facilityTypes', hint: 'Select multiple facility, if applicable' },
    { key: 'facility_name',       label: 'Facility name', type: 'text', maxLen: 120 },
    { key: 'consumer_no',         label: 'Consumer number (MSEDCL)', type: 'consumerNo', maxLen: 20, placeholder: '16 digits, e.g. 1234567890123456-AB' },
    { key: 'connection_category', label: 'Connection category', type: 'select', options: ['HT I','HT II','HT III','HT IV','HT V', 'HT VI','HT VIII','HT IX', 'LT I(B)','LT I','LT II','LT III','LT IV','LT V','LT VI','LT VII','LT VIII'] },
    { key: 'connection_type',     label: 'Connection type', type: 'select', options: ['Urban', 'Rural'] },
    { key: 'solar_installed',     label: 'Solar installed', type: 'select', options: ['Yes', 'No'] },
    { key: 'solar_kw',            label: 'Solar capacity', unit: 'kW', type: 'number', min: 0, max: 100000, na: true },
    { key: 'connected_load_kw',   label: 'Connected load', unit: 'kW', type: 'number', min: 0, max: 1000000 },
    { key: 'contract_demand_kva', label: 'Contract demand', unit: 'kVA', type: 'number', min: 0, max: 1000000 },
    { key: 'avg_max_demand_kva',  label: 'Avg. monthly maximum demand', unit: 'kVA', type: 'number', min: 0, max: 1000000, hint: BILLS_HINT },
    { key: 'avg_units_kvah',      label: 'Avg. monthly consumption', unit: 'kVAh', type: 'number', min: 0, max: 100000000, hint: BILLS_HINT },
    { key: 'avg_pf',              label: 'Avg. billed power factor', unit: 'P.F.', type: 'number', min: 0, minExclusive: true, max: 1, placeholder: '0.95', hint: BILLS_HINT },
    { key: 'avg_bill_amount',     label: 'Avg. monthly bill amount', unit: '₹', type: 'number', min: 0, max: 10000000000, hint: BILLS_HINT },

    { key: 'tod_00_06',           group: 'tod', label: '00:00 – 06:00', type: 'tod' },
    { key: 'tod_06_12',           group: 'tod', label: '06:00 – 12:00', type: 'tod' },
    { key: 'tod_12_18',           group: 'tod', label: '12:00 – 18:00', type: 'tod' },
    { key: 'tod_18_24',           group: 'tod', label: '18:00 – 24:00', type: 'tod' }
  ];
  const groups = { tod: { label: 'Operating hours by time-of-day slab', hint: 'Hours per slab' } };

  const todOptions = [{ value: 'NA', label: 'NA' }]
    .concat([1, 2, 3, 4, 5, 6].map(n => ({ value: String(n), label: n + ' h' })));

  // Sample electricity bill: optional, one file per connection
  const BILL = {
    maxBytes: 10 * 1024 * 1024,
    accept: '.pdf,.jpg,.jpeg,.png',
    mimes: ['application/pdf', 'image/jpeg', 'image/png']
  };

  /** Accepts ['esr','sump'] or 'esr,sump'; returns a de-duplicated array in schema order. */
  function parseTypes(v) {
    const list = Array.isArray(v) ? v : String(v || '').split(',');
    const set = new Set(list.map(x => String(x).trim()).filter(Boolean));
    const known = facilityTypes.map(t => t.key).filter(k => set.has(k));
    const unknown = [...set].filter(k => known.indexOf(k) === -1);
    return known.concat(unknown);
  }

  /** Returns { valid, errors: {key: msg}, clean: {key: value} } */
  function validateFacility(input) {
    const errors = {}, clean = {};

    fields.forEach(f => {
      let v = input[f.key];
      if (f.type === 'facilityTypes') v = parseTypes(v).join(',');
      v = (v === null || v === undefined) ? '' : String(v).trim();

      if (f.na && v.toUpperCase() === 'NA') { clean[f.key] = 'NA'; return; }
      if (v === '') { errors[f.key] = f.type === 'facilityTypes' ? 'Select at least one facility type.' : f.type === 'tod' ? 'Select hours or NA.' : 'Required.'; return; }

      switch (f.type) {
        case 'text':
          if (v.length > f.maxLen) errors[f.key] = 'Keep this under ' + f.maxLen + ' characters.';
          else clean[f.key] = v;
          break;
        case 'digits':
          if (!/^\d+$/.test(v)) errors[f.key] = 'Use digits only.';
          else if (v.length < f.minLen || v.length > f.maxLen) errors[f.key] = 'Enter ' + f.minLen + ' to ' + f.maxLen + ' digits.';
          else clean[f.key] = v;
          break;
        case 'consumerNo':   // 16 digits, optionally followed by a hyphen and 1-3 letters/digits (16 or 18-20 characters)
          v = v.replace(/\s+/g, '').toUpperCase();
          if (!/^\d{16}(-[A-Z0-9]{1,3})?$/.test(v)) errors[f.key] = 'Enter 16 digits, optionally followed by a hyphen and up to 3 letters/digits (e.g. 1234567890123456-AB).';
          else clean[f.key] = v;
          break;
        case 'number': {
          const n = Number(v.replace(/,/g, ''));
          if (!Number.isFinite(n)) errors[f.key] = 'Enter a number.';
          else if (f.minExclusive && (n <= f.min || n > f.max)) errors[f.key] = 'Enter a value greater than ' + f.min + ' and up to ' + f.max + '.';
          else if (n < f.min || n > f.max) errors[f.key] = 'Enter a value from ' + f.min + ' to ' + f.max + '.';
          else clean[f.key] = n;
          break;
        }
        case 'facilityTypes': {
          const keys = parseTypes(input[f.key]);
          if (!keys.length) errors[f.key] = 'Select at least one facility type.';
          else if (keys.some(k => !facilityTypes.some(t => t.key === k))) errors[f.key] = 'Unknown facility type.';
          else clean[f.key] = keys;
          break;
        }
        case 'select':
          if (f.options.indexOf(v) === -1) errors[f.key] = 'Choose ' + f.options.join(' / ') + '.';
          else clean[f.key] = v;
          break;
        case 'tod':
          if (!todOptions.some(o => o.value === v)) errors[f.key] = 'Select hours or NA.';
          else clean[f.key] = v === 'NA' ? 'NA' : Number(v);
          break;
      }
    });

    // Solar: capacity only when solar is installed
    if (clean.solar_installed === 'No') clean.solar_kw = 'NA', delete errors.solar_kw;
    else if (clean.solar_installed === 'Yes' && clean.solar_kw === 'NA') errors.solar_kw = 'Enter the solar capacity.';

    return { valid: Object.keys(errors).length === 0, errors, clean };
  }

  window.SCHEMA = Object.freeze({
    MAX_PER_TYPE, MAX_CONNECTIONS, PAGE_SIZE, categories, facilityTypes, groups, fields, todOptions, BILL, validateFacility, parseTypes
  });
})();
