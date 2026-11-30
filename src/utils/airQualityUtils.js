/**
 * Air quality classification, pollutant metadata, and formatting utilities.
 * Supports both US AQI and European AQI scales without mixing them.
 */

export const US_AQI_BANDS = [
  {
    max: 50,
    label: 'Good',
    shortLabel: 'Good',
    color: '#059669',
    bgClass: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    badgeClass: 'bg-emerald-600 text-white',
    ringColor: '#10b981',
    advisory:
      'Air quality is satisfactory, and air pollution poses little or no risk for general outdoor activities.',
    severityLevel: 1,
  },
  {
    max: 100,
    label: 'Moderate',
    shortLabel: 'Moderate',
    color: '#d97706',
    bgClass: 'bg-amber-50 border-amber-200 text-amber-900',
    badgeClass: 'bg-amber-500 text-white',
    ringColor: '#f59e0b',
    advisory:
      'Air quality is acceptable. Unusually sensitive individuals should consider limiting prolonged strenuous outdoor exertion.',
    severityLevel: 2,
  },
  {
    max: 150,
    label: 'Unhealthy for Sensitive Groups',
    shortLabel: 'Sensitive Groups',
    color: '#ea580c',
    bgClass: 'bg-orange-50 border-orange-200 text-orange-900',
    badgeClass: 'bg-orange-500 text-white',
    ringColor: '#f97316',
    advisory:
      'Members of sensitive groups (children, older adults, people with respiratory or heart conditions) should reduce prolonged or heavy outdoor exertion.',
    severityLevel: 3,
  },
  {
    max: 200,
    label: 'Unhealthy',
    shortLabel: 'Unhealthy',
    color: '#dc2626',
    bgClass: 'bg-red-50 border-red-200 text-red-900',
    badgeClass: 'bg-red-600 text-white',
    ringColor: '#ef4444',
    advisory:
      'Everyone may begin to experience irritation or breathing discomfort; sensitive groups may experience more pronounced effects. Move intense exercise indoors.',
    severityLevel: 4,
  },
  {
    max: 300,
    label: 'Very Unhealthy',
    shortLabel: 'Very Unhealthy',
    color: '#9333ea',
    bgClass: 'bg-purple-50 border-purple-200 text-purple-900',
    badgeClass: 'bg-purple-600 text-white',
    ringColor: '#a855f7',
    advisory:
      'Health alert: everyone is more likely to experience effects. Avoid prolonged outdoor exertion, keep windows closed during peak smog, and check local official advisories.',
    severityLevel: 5,
  },
  {
    max: Infinity,
    label: 'Hazardous',
    shortLabel: 'Hazardous',
    color: '#881337',
    bgClass: 'bg-rose-950/10 border-rose-300 text-rose-950',
    badgeClass: 'bg-rose-900 text-white',
    ringColor: '#9f1239',
    advisory:
      'Emergency conditions: avoid all unnecessary outdoor physical activity, stay indoors with filtered air if available, and follow local public health guidance.',
    severityLevel: 6,
  },
];

export const EU_AQI_BANDS = [
  {
    max: 20,
    label: 'Good',
    shortLabel: 'Good',
    color: '#059669',
    bgClass: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    badgeClass: 'bg-emerald-600 text-white',
    ringColor: '#10b981',
    advisory: 'European AQI is Good (0–20). Conditions are favorable for usual outdoor activities.',
    severityLevel: 1,
  },
  {
    max: 40,
    label: 'Fair',
    shortLabel: 'Fair',
    color: '#0d9488',
    bgClass: 'bg-teal-50 border-teal-200 text-teal-800',
    badgeClass: 'bg-teal-600 text-white',
    ringColor: '#14b8a6',
    advisory: 'European AQI is Fair (21–40). Air quality is generally acceptable for most people.',
    severityLevel: 2,
  },
  {
    max: 60,
    label: 'Moderate',
    shortLabel: 'Moderate',
    color: '#d97706',
    bgClass: 'bg-amber-50 border-amber-200 text-amber-900',
    badgeClass: 'bg-amber-500 text-white',
    ringColor: '#f59e0b',
    advisory:
      'European AQI is Moderate (41–60). Sensitive individuals should consider reducing intense outdoor exercise if symptoms appear.',
    severityLevel: 3,
  },
  {
    max: 80,
    label: 'Poor',
    shortLabel: 'Poor',
    color: '#ea580c',
    bgClass: 'bg-orange-50 border-orange-200 text-orange-900',
    badgeClass: 'bg-orange-500 text-white',
    ringColor: '#f97316',
    advisory:
      'European AQI is Poor (61–80). Reduce intense outdoor exertion and monitor local health advisories.',
    severityLevel: 4,
  },
  {
    max: 100,
    label: 'Very Poor',
    shortLabel: 'Very Poor',
    color: '#dc2626',
    bgClass: 'bg-red-50 border-red-200 text-red-900',
    badgeClass: 'bg-red-600 text-white',
    ringColor: '#ef4444',
    advisory:
      'European AQI is Very Poor (81–100). Avoid strenuous outdoor activity and keep indoor air as clean as possible.',
    severityLevel: 5,
  },
  {
    max: Infinity,
    label: 'Extremely Poor',
    shortLabel: 'Extremely Poor',
    color: '#881337',
    bgClass: 'bg-rose-950/10 border-rose-300 text-rose-950',
    badgeClass: 'bg-rose-900 text-white',
    ringColor: '#9f1239',
    advisory:
      'European AQI is Extremely Poor (>100). Stay indoors when possible, limit outdoor exposure, and follow official public health alerts.',
    severityLevel: 6,
  },
];

export function getAQIInfo(value, scale = 'us') {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return {
      value: null,
      scaleLabel: scale === 'eu' ? 'European AQI' : 'US AQI',
      label: 'Unavailable',
      shortLabel: 'N/A',
      color: '#64748b',
      bgClass: 'bg-slate-100 border-slate-200 text-slate-700',
      badgeClass: 'bg-slate-500 text-white',
      ringColor: '#94a3b8',
      advisory: 'Air quality index is currently unavailable for this location.',
      severityLevel: 0,
      maxGauge: scale === 'eu' ? 120 : 500,
    };
  }

  const numeric = Math.round(Number(value));
  const bands = scale === 'eu' ? EU_AQI_BANDS : US_AQI_BANDS;
  const match = bands.find((b) => numeric <= b.max) || bands[bands.length - 1];

  return {
    ...match,
    value: numeric,
    scaleLabel: scale === 'eu' ? 'European AQI' : 'US AQI',
    maxGauge: scale === 'eu' ? 120 : 350,
  };
}

export const POLLUTANT_META = [
  {
    key: 'pm2_5',
    name: 'PM2.5',
    fullName: 'Fine Particulate Matter',
    description:
      'Microscopic particles (≤2.5 µm) from winter smog, vehicle exhaust, and combustion.',
    highThreshold: 75,
    moderateThreshold: 25,
    maxScale: 250,
  },
  {
    key: 'pm10',
    name: 'PM10',
    fullName: 'Coarse Particulate Matter',
    description: 'Inhalable dust, road resuspension, construction, and smoke particles (≤10 µm).',
    highThreshold: 150,
    moderateThreshold: 50,
    maxScale: 350,
  },
  {
    key: 'nitrogen_dioxide',
    name: 'NO₂',
    fullName: 'Nitrogen Dioxide',
    description:
      'Traffic and fuel-burning gas that irritates airways and contributes to urban smog.',
    highThreshold: 100,
    moderateThreshold: 40,
    maxScale: 200,
  },
  {
    key: 'ozone',
    name: 'O₃',
    fullName: 'Ground-Level Ozone',
    description:
      'Photochemical pollutant formed in sunlight from vehicle and industrial emissions.',
    highThreshold: 140,
    moderateThreshold: 80,
    maxScale: 240,
  },
  {
    key: 'sulphur_dioxide',
    name: 'SO₂',
    fullName: 'Sulphur Dioxide',
    description: 'Gas emitted from coal, heavy oil, and industrial heating processes.',
    highThreshold: 75,
    moderateThreshold: 30,
    maxScale: 200,
  },
  {
    key: 'carbon_monoxide',
    name: 'CO',
    fullName: 'Carbon Monoxide',
    description: 'Colorless gas from incomplete combustion and idling vehicles.',
    highThreshold: 4000,
    moderateThreshold: 1500,
    maxScale: 6000,
  },
  {
    key: 'dust',
    name: 'Dust',
    fullName: 'Mineral Dust',
    description: 'Airborne soil and mineral dust suspended in the lower atmosphere.',
    highThreshold: 100,
    moderateThreshold: 40,
    maxScale: 250,
  },
];

export function getPollutantStatus(meta, value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return {
      label: 'Unavailable',
      barColor: 'bg-slate-300',
      badgeClass: 'bg-slate-100 text-slate-600',
      pct: 0,
    };
  }
  const num = Number(value);
  const pct = Math.min(100, Math.max(4, Math.round((num / meta.maxScale) * 100)));

  if (num >= meta.highThreshold) {
    return {
      label: 'Elevated',
      barColor: 'bg-red-500',
      badgeClass: 'bg-red-50 text-red-700 border border-red-200',
      pct,
    };
  }
  if (num >= meta.moderateThreshold) {
    return {
      label: 'Moderate',
      barColor: 'bg-amber-500',
      badgeClass: 'bg-amber-50 text-amber-800 border border-amber-200',
      pct,
    };
  }
  return {
    label: 'Low',
    barColor: 'bg-emerald-500',
    badgeClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    pct,
  };
}

export function formatMeasurement(value, unit = '') {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return 'N/A';
  }
  const rounded = Number(value) >= 100 ? Math.round(Number(value)) : Number(value).toFixed(1);
  return unit ? `${rounded} ${unit}` : `${rounded}`;
}

export function formatTimestamp(isoString, timezone) {
  if (!isoString) return 'Timestamp unavailable';
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return isoString;
    return `${date.toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })}${timezone ? ` (${timezone})` : ''}`;
  } catch {
    return isoString;
  }
}

export function createDemoAirQualityData(locationName = 'Demo City') {
  const now = new Date();
  const hourlyTimes = Array.from({ length: 12 }, (_, idx) => {
    const d = new Date(now.getTime() + idx * 3600 * 1000);
    return d.toISOString().slice(0, 16);
  });

  return {
    isDemo: true,
    locationName,
    timezone: 'Local Demo Time',
    updatedAt: now.toISOString(),
    current: {
      us_aqi: 168,
      european_aqi: 86,
      pm2_5: 88.4,
      pm10: 142.0,
      nitrogen_dioxide: 64.5,
      ozone: 42.0,
      sulphur_dioxide: 24.1,
      carbon_monoxide: 1420,
      dust: 18.0,
    },
    units: {
      us_aqi: 'USAQI',
      european_aqi: 'EAQI',
      pm2_5: 'μg/m³',
      pm10: 'μg/m³',
      nitrogen_dioxide: 'μg/m³',
      ozone: 'μg/m³',
      sulphur_dioxide: 'μg/m³',
      carbon_monoxide: 'μg/m³',
      dust: 'μg/m³',
    },
    hourly: hourlyTimes.map((time, idx) => ({
      time,
      us_aqi: Math.max(95, 168 - idx * 4 + (idx % 3) * 6),
      european_aqi: Math.max(55, 86 - idx * 2),
      pm2_5: Number((88.4 - idx * 2.5).toFixed(1)),
      pm10: Number((142.0 - idx * 3.8).toFixed(1)),
    })),
  };
}
