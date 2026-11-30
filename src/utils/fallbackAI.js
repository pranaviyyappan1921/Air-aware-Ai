/**
 * Rule-based environmental guidance engine used ONLY when Gemini API
 * is unavailable or unconfigured (Demo / Fallback Mode).
 */

function getSeverityTier(aqi, scale = 'us') {
  if (aqi === null || aqi === undefined || Number.isNaN(Number(aqi))) return 'unknown';
  const val = Number(aqi);
  if (scale === 'eu') {
    if (val <= 20) return 'low';
    if (val <= 60) return 'moderate';
    if (val <= 80) return 'elevated';
    return 'severe';
  }
  if (val <= 50) return 'low';
  if (val <= 100) return 'moderate';
  if (val <= 150) return 'elevated';
  return 'severe';
}

function getLifestyleLabel(lifestyle) {
  const map = {
    student: 'Student',
    office_worker: 'Office Worker',
    outdoor_worker: 'Outdoor Worker',
    parent_caregiver: 'Parent / Caregiver',
    general: 'General Resident',
  };
  return map[lifestyle] || 'General Resident';
}

export function buildFallbackAdvisor({ airQuality, locationLabel, profile }) {
  const scale = profile?.aqiScale || 'us';
  const aqiVal = scale === 'eu' ? airQuality?.current?.european_aqi : airQuality?.current?.us_aqi;
  const scaleName = scale === 'eu' ? 'European AQI' : 'US AQI';
  const tier = getSeverityTier(aqiVal, scale);
  const pm25 = airQuality?.current?.pm2_5;
  const pm10 = airQuality?.current?.pm10;
  const lifestyleLabel = getLifestyleLabel(profile?.lifestyle);
  const transport = profile?.transport || 'public_transit';
  const activity = profile?.activityHabit || 'moderate';

  const aqiText =
    aqiVal !== null && aqiVal !== undefined
      ? `${Math.round(aqiVal)} (${scaleName})`
      : 'unavailable';

  const isSevere = tier === 'severe';
  const isElevated = tier === 'elevated';
  const isModerate = tier === 'moderate';

  const todaysRecommendations = isSevere
    ? [
        `Shift vigorous exercise indoors today while ${locationLabel || 'your area'} shows ${aqiText}.`,
        'Keep exterior windows and doors closed during dense smog hours, and rely on recirculated indoor air or a HEPA filter if available.',
        'Consolidate essential errands into a single public transit trip to cut both personal exposure and tailpipe emissions.',
        'Use wet mopping or a damp cloth instead of dry sweeping so settled dust does not re-enter indoor air.',
        'Check local official public health advisories before planning outdoor group activities, especially for children or older adults.',
      ]
    : isElevated
      ? [
          'Keep outdoor walks or commutes brief and choose tree-lined or low-traffic side streets away from idling traffic.',
          'Schedule any outdoor movement for midday if morning/evening winter inversions trap smog near ground level.',
          'Turn on kitchen exhaust ventilation while cooking and avoid incense, candles, or indoor smoke.',
          'Prefer metro, bus, or carpooling over solo driving to reduce local nitrogen dioxide and fine particle emissions.',
        ]
      : [
          `Current conditions (${aqiText}) are generally suitable for normal outdoor routines for a ${lifestyleLabel.toLowerCase()}.`,
          'Choose walking, cycling, or public transit for short trips to help keep local urban air cleaner.',
          'Open windows briefly during cleaner midday hours to refresh indoor air, while using exhaust fans during cooking.',
          'Check hourly AQI trends before evening outdoor plans, as winter evenings can trap emissions quickly.',
        ];

  const outdoorPrecautions = isSevere
    ? [
        'Postpone high-intensity outdoor running, cycling sprints, or heavy sports; substitute indoor stretching or home workouts.',
        'If commuting or working outdoors is unavoidable, take frequent indoor breaks and consider a well-fitting particulate mask (e.g., N95/FFP2) according to local guidance.',
        'Avoid walking along congested arterial roads where exhaust concentrations peak.',
        'For outdoor workers, rotate heavy tasks into less polluted periods when possible and monitor local safety advisories.',
      ]
    : isElevated
      ? [
          activity === 'vigorous'
            ? 'Scale back intense outdoor running to moderate indoor workouts or shorter, lower-intensity walks.'
            : 'Keep outdoor walks moderate and pause if you notice throat or eye irritation.',
          'Commute outside peak traffic windows if your schedule permits, and stay back from curb lanes with idling buses or trucks.',
          'Check hourly forecasts to pick the cleanest 1–2 hour window for essential outdoor errands.',
        ]
      : [
          'Outdoor walking, jogging, and cycling are generally appropriate today; still avoid busy highway corridors when greener routes exist.',
          isModerate
            ? 'Sensitive individuals should keep an eye on comfort levels during prolonged strenuous exertion.'
            : 'Take advantage of cleaner conditions for outdoor activity before evening cooling traps pollutants.',
        ];

  const indoorPrecautions = [
    isSevere || isElevated
      ? 'Keep windows closed during smoggy morning/evening peaks; wait for cleaner outdoor windows before cross-ventilating.'
      : 'Cross-ventilate rooms for 15–20 minutes during cleaner outdoor hours to clear indoor CO₂ and cooking byproducts.',
    'Run a kitchen hood vented outdoors (or crack a window briefly while cooking if outdoor air is cleaner) and cover pots to reduce smoke and grease aerosols.',
    'Clean floors with a damp mop or HEPA-equipped vacuum rather than dry brooms or feather dusters.',
    'If using a portable air purifier with a true HEPA filter, keep doors to the target room closed and run it on a steady medium setting.',
    'Avoid burning candles, incense, wood, or waste indoors, which adds fine particles directly into living spaces.',
  ];

  const sustainableChoices = [
    transport === 'car'
      ? 'Replace at least one solo car trip today with public transit, carpooling, or trip-chaining to reduce exhaust emissions.'
      : 'Continue prioritizing metro, bus, rail, or carpooling for medium-to-long urban commutes.',
    isSevere
      ? 'Avoid unnecessary discretionary driving and switch off your vehicle engine if stopped for more than 30 seconds outside traffic flow.'
      : 'Walk or cycle short neighborhood errands along low-traffic streets instead of starting a cold car engine.',
    'Bundle deliveries and errands into fewer trips, and keep tires properly inflated if driving is unavoidable.',
  ];

  const whatToAvoid = isSevere
    ? [
        'Avoid morning or late-evening outdoor jogging when temperature inversions often concentrate winter smog.',
        'Do not burn leaves, trash, charcoal, or unnecessary wood outdoors or indoors.',
        'Avoid leaving vehicle engines idling while waiting at school gates, shops, or driveways.',
        'Avoid dry sweeping or aerosol sprays indoors without ventilation.',
      ]
    : [
        'Avoid exercising directly beside heavy rush-hour traffic.',
        'Avoid unnecessary vehicle idling during drop-offs or pickups.',
        'Avoid indoor smoke sources such as unfiltered frying smoke, incense, or tobacco smoke.',
      ];

  const pollutantNotes = [];
  if (pm25 !== null && pm25 !== undefined) pollutantNotes.push(`PM2.5 is ${pm25} μg/m³`);
  if (pm10 !== null && pm10 !== undefined) pollutantNotes.push(`PM10 is ${pm10} μg/m³`);

  const explanation = `This guidance is tailored for a ${lifestyleLabel} in ${
    locationLabel || 'your selected area'
  } with ${scaleName} at ${aqiText}${
    pollutantNotes.length ? ` (${pollutantNotes.join(', ')})` : ''
  }. ${
    isSevere
      ? 'At elevated pollution levels, breathing harder outdoors increases the volume of fine particles inhaled, so shifting exertion indoors, sealing peak smog out, and cutting unnecessary vehicle emissions helps protect comfort while reducing local emission load.'
      : isElevated
        ? 'Moderately elevated particulate or traffic pollutants warrant pacing outdoor exertion, avoiding roadside exhaust hotspots, and maintaining clean indoor air.'
        : 'Current readings indicate relatively favorable conditions, making it a good window for low-emission walking or cycling while maintaining smoke-free indoor habits.'
  } Always follow official local health advisories for personal health decisions.`;

  const dailyRoutine = buildFallbackRoutine({ tier, lifestyleLabel, transport, locationLabel });

  return {
    mode: 'demo',
    provider: 'rule-based-fallback',
    notice:
      'Demo Mode: Generated using AirAware rule-based environmental guidance (Gemini API key not configured or unavailable).',
    todaysRecommendations,
    outdoorPrecautions,
    indoorPrecautions,
    sustainableChoices,
    whatToAvoid,
    explanation,
    dailyRoutine,
  };
}

export function buildFallbackRoutine({ tier, lifestyleLabel, transport, locationLabel }) {
  const isSevere = tier === 'severe' || tier === 'elevated';
  const transitChoice =
    transport === 'walk_cycle' && !isSevere
      ? 'Walk or cycle along quiet side streets'
      : 'Take metro, bus, or carpool';

  return {
    morning: [
      {
        activity: isSevere
          ? 'Indoor mobility & stretching session'
          : 'Brisk morning walk on green route',
        period: '07:00 – 08:30',
        reason: isSevere
          ? 'Cool morning air often traps winter smog close to street level.'
          : 'Air quality is within manageable levels for light-to-moderate morning movement.',
        benefit: isSevere
          ? 'Reduces inhalation of peak morning particulates compared to outdoor running.'
          : 'Zero-emission movement supporting daily fitness.',
        alternative: isSevere
          ? 'Do 20 minutes of indoor bodyweight or yoga exercises.'
          : 'Walk in a neighborhood park away from main roads.',
      },
      {
        activity: `${transitChoice} for commute`,
        period: '08:30 – 09:30',
        reason: `Tailored for a ${lifestyleLabel.toLowerCase()} heading out in ${
          locationLabel || 'the city'
        }.`,
        benefit: 'Replaces solo tailpipe emissions and lowers roadside congestion.',
        alternative:
          'Combine errands with a colleague or family carpool if transit is unavailable.',
      },
    ],
    afternoon: [
      {
        activity: 'Midday indoor air refresh check',
        period: '12:30 – 14:00',
        reason:
          'Daytime warming can temporarily disperse surface-level smog compared to early morning.',
        benefit:
          'Clears indoor buildup when outdoor AQI dips, or keeps polluted air out if AQI stays high.',
        alternative: isSevere
          ? 'Keep windows closed and run a HEPA purifier or recirculate mode instead.'
          : 'Open opposite windows for 15 minutes if outdoor AQI is moderate or better.',
      },
      {
        activity: 'Zero-idle errands & eco-lunch break',
        period: '14:00 – 16:30',
        reason: 'Short cold-start drives and idling emit concentrated exhaust near entrances.',
        benefit: 'Cuts unnecessary localized fuel burn and NO₂ around schools and offices.',
        alternative: 'Walk between nearby errands or consolidate tasks into one afternoon stop.',
      },
    ],
    evening: [
      {
        activity: 'Low-smoke cooking & damp dust wipe-down',
        period: '18:00 – 20:00',
        reason: 'Evening cooking and dry dusting are major controllable sources of indoor PM2.5.',
        benefit: 'Keeps indoor living spaces noticeably fresher during evening inversion hours.',
        alternative:
          'Use lids on pans, run the range hood, and wipe surfaces with a damp microfiber cloth.',
      },
      {
        activity: isSevere
          ? 'Indoor family reading / home workout'
          : 'Light evening stroll & next-day AQI check',
        period: '20:00 – 21:30',
        reason: isSevere
          ? 'Evening traffic and cooling air frequently push winter smog higher.'
          : 'Checking next-morning conditions helps plan tomorrow’s commute early.',
        benefit: 'Protects evening rest and supports consistent low-emission habits.',
        alternative: 'Prepare reusable transit cards or bags for tomorrow’s zero-idle commute.',
      },
    ],
  };
}

function fmtReading(val, unit = 'µg/m³') {
  if (val === null || val === undefined || Number.isNaN(Number(val))) {
    return null;
  }
  const num = Number(val);
  const formatted = num >= 100 ? Math.round(num) : num.toFixed(1);
  return unit ? `${formatted} ${unit}` : `${formatted}`;
}

export function buildCasualChatReply(casualType, context = {}) {
  const activeCity = context.location;
  if (casualType === 'greeting') {
    return (
      "Hi! I'm AirAware AI. I can help you understand local air quality, make pollution-aware decisions, and find practical ways to keep your indoor environment cleaner.\n\n" +
      'What would you like to explore today?'
    );
  }
  if (casualType === 'smalltalk') {
    return "I'm doing well, thanks for asking! Ready whenever you are—feel free to ask about the air quality in any city, safe outdoor workout timing, or ways to keep your home air fresh.";
  }
  if (casualType === 'thanks') {
    return "You're very welcome! Feel free to reach out anytime if you want to check another city or plan around today's air quality.";
  }
  if (casualType === 'ack') {
    return activeCity
      ? `Sounds good. Whenever you're ready, we can look into outdoor timing, indoor air tips for **${activeCity}**, or check a different city.`
      : 'Sounds good! Let me know if there is a city you would like me to check or any air quality question on your mind.';
  }
  return null;
}

function getNaturalCityGuidance(tier, scale, aqi, category, location) {
  if (tier === 'severe') {
    return (
      `At **${Math.round(aqi)} (${category})** on the ${scale}, pollution levels in ${location} are quite high. ` +
      'It is safest to move vigorous workouts indoors, keep exterior windows closed during peak smog hours, and rely on enclosed public transit if you need to commute. ' +
      'Children, older adults, and anyone sensitive to air pollution should keep outdoor time brief and follow local official health advisories.'
    );
  }
  if (tier === 'elevated') {
    return (
      `With ${scale} at **${Math.round(aqi)} (${category})**, sensitive groups—including children, older adults, and people with respiratory or heart sensitivities—may feel effects from prolonged outdoor exertion. ` +
      "If you're heading outside, consider keeping strenuous workouts shorter or choosing quieter, tree-lined streets away from heavy traffic."
    );
  }
  if (tier === 'moderate') {
    return (
      `At **${Math.round(aqi)} (${category})**, air quality is generally acceptable for most people. ` +
      'Light-to-moderate outdoor activity is reasonable, though anyone unusually sensitive to pollution may want to avoid heavy exertion right next to busy roads.'
    );
  }
  return `At **${Math.round(aqi)} (${category})**, air quality looks quite favorable right now—a great window for normal outdoor walks, cycling, or airing out your home briefly.`;
}

export function buildFallbackChatReply(userMessage, context = {}, history = []) {
  const msg = (userMessage || '').toLowerCase();
  const aqi = context.aqi;
  const scaleKey = context.aqiScale === 'eu' ? 'eu' : 'us';
  const scale = scaleKey === 'eu' ? 'European AQI' : 'US AQI';
  const category = context.category || 'Unavailable';
  const location = context.location || 'your selected area';
  const pm25 = fmtReading(context.pm2_5);
  const pm10 = fmtReading(context.pm10);
  const no2 = fmtReading(context.nitrogen_dioxide);
  const hasLiveData = aqi !== null && aqi !== undefined && !Number.isNaN(Number(aqi));
  const tier = getSeverityTier(aqi, scaleKey);
  const lastAssistantText =
    [...(Array.isArray(history) ? history : [])].reverse().find((h) => h?.role === 'assistant')
      ?.content || '';
  const alreadySentPreventive = lastAssistantText.includes('protecting yourself');

  // 1. City-specific AQI / status lookup
  const isStatusLookup =
    Boolean(context.isCityLookup) ||
    (/\b(fetch|check|details|status|what is the aqi|how is the air|air quality in|aqi in|pollution in|my city)\b/.test(
      msg
    ) &&
      !msg.includes('what is aqi') &&
      !msg.includes('difference'));

  if (isStatusLookup) {
    if (!hasLiveData) {
      return {
        mode: 'demo',
        provider: 'rule-based-fallback',
        reply: `I checked for **${location}**, but live air quality readings aren't available from Open-Meteo right now. Try refreshing in a moment or checking your local environmental monitor before planning heavy outdoor exertion.`,
      };
    }

    const metricsParts = [`the current ${scale} is **${Math.round(aqi)} (${category})**`];
    if (pm25) metricsParts.push(`PM2.5 is measured at **${pm25}**`);
    if (pm10) metricsParts.push(`PM10 is **${pm10}**`);
    if (no2 && tier !== 'low') metricsParts.push(`NO₂ is **${no2}**`);

    const metricsSentence =
      metricsParts.length > 1
        ? `${metricsParts[0]}, and ${metricsParts.slice(1).join(', ')}.`
        : `${metricsParts[0]}.`;

    const guidance = getNaturalCityGuidance(tier, scale, aqi, category, location);
    const sourceNote = context.isDemoData
      ? '*(Based on the active Demo Snapshot rather than live sensor readings.)*'
      : "*(Readings are from Open-Meteo's air quality data.)*";

    return {
      mode: 'demo',
      provider: 'rule-based-fallback',
      reply: `Sure! I checked the available air quality data for **${location}**.\n\nRight now, ${metricsSentence}\n\n${guidance}\n\n${sourceNote}`,
    };
  }

  // 2. Concept questions: PM2.5 vs PM10
  if (
    (msg.includes('pm2.5') || msg.includes('pm 2.5')) &&
    (msg.includes('pm10') || msg.includes('difference'))
  ) {
    const currentNote =
      hasLiveData && (pm25 || pm10)
        ? `\n\nFor reference, in **${location}** right now, PM2.5 is **${pm25 || 'unavailable'}** and PM10 is **${pm10 || 'unavailable'}**.`
        : '';
    return {
      mode: 'demo',
      provider: 'rule-based-fallback',
      reply:
        '**PM2.5** and **PM10** are both airborne particulate matter, grouped by particle size:\n\n' +
        '- **PM2.5** are microscopic particles 2.5 micrometers or smaller—about 30× thinner than a human hair—mostly from vehicle exhaust, winter wood or coal burning, and cooking smoke. Because they are so tiny, they stay airborne longer and travel deeper into the lungs.\n' +
        '- **PM10** are slightly larger particles up to 10 micrometers, like road dust, pollen, and construction debris, which tend to settle out of the air faster.' +
        currentNote,
    };
  }

  // 3. Concept question: What is PM2.5?
  if (msg.includes('pm2.5') || msg.includes('pm 2.5')) {
    const currentNote =
      hasLiveData && pm25 ? ` In **${location}**, PM2.5 is currently **${pm25}**.` : '';
    return {
      mode: 'demo',
      provider: 'rule-based-fallback',
      reply:
        '**PM2.5** stands for fine particulate matter—microscopic airborne particles that are **2.5 micrometers or smaller** in diameter. ' +
        'They mostly come from combustion sources like car and truck exhaust, winter heating fires, cooking smoke, and power generation.\n\n' +
        'Because they are so small, they can linger in the air for hours and reach deep into the respiratory tract. Keeping indoor air filtered, running kitchen exhaust while cooking, and easing up on heavy outdoor workouts during high-PM2.5 days are practical ways to cut your exposure.' +
        currentNote,
    };
  }

  // 4. Concept question: What is PM10?
  if (msg.includes('pm10') || msg.includes('pm 10')) {
    const currentNote =
      hasLiveData && pm10 ? ` Currently, PM10 in **${location}** is **${pm10}**.` : '';
    return {
      mode: 'demo',
      provider: 'rule-based-fallback',
      reply:
        '**PM10** refers to inhalable coarse particles **10 micrometers or smaller**, such as kicked-up road dust, construction dust, ash, and pollen. ' +
        'Wiping surfaces with a damp cloth, leaving outdoor shoes at the door, and avoiding dusty roadsides are easy ways to limit exposure.' +
        currentNote,
    };
  }

  // 5. Concept question: What is AQI?
  if (/\bwhat is aqi\b|\bexplain aqi\b|\baqi scale\b|\beuropean aqi\b|\bus aqi\b/.test(msg)) {
    const currentNote = hasLiveData
      ? `\n\nYour current context for **${location}** uses **${scale}**, which reads **${Math.round(aqi)} (${category})**.`
      : '';
    return {
      mode: 'demo',
      provider: 'rule-based-fallback',
      reply:
        'The **Air Quality Index (AQI)** turns pollutant measurements (like PM2.5, PM10, NO₂, and ozone) into an easy-to-read scale showing potential health impact.\n\n' +
        '- **US AQI (0–500)** runs from Good (0–50) and Moderate (51–100) up through Unhealthy, Very Unhealthy, and Hazardous.\n' +
        '- **European AQI (0–100+)** uses bands from Good (0–20) and Fair (21–40) up to Extremely Poor (>100).' +
        currentNote,
    };
  }

  // 6. Outdoor activities / cycling / jogging follow-ups
  if (
    /\b(jog|jogging|run|running|cycle|cycling|bike|biking|exercise|workout|outdoor|outside|walk|walking|sport|sports)\b/.test(
      msg
    )
  ) {
    if (!hasLiveData) {
      return {
        mode: 'demo',
        provider: 'rule-based-fallback',
        reply:
          "Since I don't have a live AQI reading for your area right now, take a quick look at local air conditions before heading out. If it looks hazy or smoky, an indoor workout is the safer bet; otherwise, sticking to quiet side streets away from traffic helps.",
      };
    }

    const activityWord =
      msg.includes('cycl') || msg.includes('bike')
        ? 'cycling'
        : msg.includes('jog') || msg.includes('run')
          ? 'jogging'
          : 'outdoor activity';

    if (tier === 'severe') {
      return {
        mode: 'demo',
        provider: 'rule-based-fallback',
        reply: `Given **${location}** is at **${Math.round(aqi)} (${category})** on the ${scale}, I'd skip outdoor ${activityWord} today. When you breathe harder during exercise, you inhale a lot more fine particles—switching to an indoor workout or stretching session is much gentler on your airways.`,
      };
    }
    if (tier === 'elevated') {
      return {
        mode: 'demo',
        provider: 'rule-based-fallback',
        reply: `In **${location}** (${scale} **${Math.round(aqi)}, ${category}**), intense outdoor ${activityWord} isn't ideal right now, especially for sensitive individuals. If you do head out, keep the pace moderate, shorten your session, and stick to parks or low-traffic streets rather than main roads.`,
      };
    }
    if (tier === 'moderate') {
      return {
        mode: 'demo',
        provider: 'rule-based-fallback',
        reply: `For **${location}** (${scale} **${Math.round(aqi)}, ${category}**), light-to-moderate ${activityWord} is generally fine for most people. Choosing greener routes away from idling traffic—and easing off if you're sensitive to pollution—is a smart approach.`,
      };
    }
    return {
      mode: 'demo',
      provider: 'rule-based-fallback',
      reply: `Conditions in **${location}** are **${category}** (${scale} **${Math.round(aqi)}**), so outdoor ${activityWord} is a great option today! Avoiding busy intersections will keep the air even fresher.`,
    };
  }

  // 7. Indoor air quality / home follow-ups
  if (/\b(indoor|home|house|room|ventilation|window|filter|hepa|cook|dust)\b/.test(msg)) {
    const ventTip =
      hasLiveData && (tier === 'severe' || tier === 'elevated')
        ? `Because outdoor air in **${location}** is currently **${category}** (${Math.round(aqi)} ${scale}), keep exterior windows closed during smoggy hours and wait for a cleaner midday dip before airing out rooms.`
        : `When outdoor air in **${location}** is relatively calm, opening opposite windows for 15–20 minutes midday is a great way to refresh stale indoor air.`;

    return {
      mode: 'demo',
      provider: 'rule-based-fallback',
      reply:
        'A few practical habits make a big difference for indoor air:\n\n' +
        `- **Time your ventilation:** ${ventTip}\n` +
        '- **Clear cooking smoke:** Turn on your kitchen exhaust hood (or cover pans) whenever frying or searing.\n' +
        '- **Damp-clean dust:** Use a damp mop or microfiber cloth instead of dry sweeping so dust does not float back into the air.\n' +
        '- **Skip indoor smoke & filter if needed:** Avoid incense, candles, and tobacco smoke indoors, and run a true HEPA purifier in bedrooms or living spaces if you have one.',
    };
  }

  // 8. Sustainable commuting
  if (/\b(commute|transport|sustainable|car|bus|metro|train|carpool|idle|driving)\b/.test(msg)) {
    return {
      mode: 'demo',
      provider: 'rule-based-fallback',
      reply:
        'A few realistic ways to cut commuting emissions while protecting your own exposure:\n\n' +
        '- **Public transit or carpooling:** Sharing a metro, bus, or ride lowers per-person tailpipe exhaust along busy corridors.\n' +
        '- **Bundle errands:** Combining stops into one trip reduces cold engine starts, which emit more pollutants.\n' +
        '- **Turn off idling engines:** Switching off the ignition when parked for more than 30 seconds avoids exhaust pooling around schools and entrances.\n' +
        `- **Walk or cycle short trips:** ${
          hasLiveData && tier === 'severe'
            ? `Since ${location} currently has high pollution (${Math.round(aqi)} ${scale}), enclosed transit is preferable to long outdoor rides today.`
            : 'Great for short neighborhood errands along quieter side streets.'
        }`,
    };
  }

  // 9. Severe winter smog
  if (/\b(smog|winter|family|protect|episode|haze|kids|children)\b/.test(msg)) {
    return {
      mode: 'demo',
      provider: 'rule-based-fallback',
      reply:
        'During winter smog episodes, cold air acts like a lid that traps pollution close to the ground—especially early in the morning and late in the evening.\n\n' +
        '- **Shift outdoor plans:** Keep kids and older adults indoors during peak morning/evening haze, and move heavy exercise inside.\n' +
        '- **Protect indoor air:** Keep windows shut during spikes, skip candles or incense, run kitchen exhaust while cooking, and damp-mop dust.\n' +
        '- **Follow local advisories:** Keep an eye on local public health alerts for school guidance and particulate mask (e.g., N95/FFP2) recommendations.',
    };
  }

  // 10. Preventive measures / how to reduce or decrease pollution & exposure
  if (
    /\b(prevent|preventive|precaution|precautions|measure|measures|decrease|reduce|lower|cut|mitigate|control|steps|tips|what should i do|what else|more details)\b/.test(
      msg
    )
  ) {
    if (alreadySentPreventive || /\b(what else|more details)\b/.test(msg)) {
      return {
        mode: 'demo',
        provider: 'rule-based-fallback',
        reply:
          `To actively reduce emissions and lower day-to-day pollution around **${location}**, focus on the biggest controllable sources:\n\n` +
          '- **Cut tailpipe trips:** Swap short solo car or two-wheeler errands for walking, public transit, or carpooling, and switch off your engine when stopped for over 30 seconds.\n' +
          '- **Eliminate burning:** Never burn dry leaves, household waste, charcoal, or unnecessary incense/candles—open burning spikes PM2.5 locally.\n' +
          '- **Keep home air clean:** Always vent cooking smoke outdoors, damp-wipe surfaces instead of dry sweeping, and time window airing to cleaner midday hours.',
      };
    }

    const exposureBullet =
      hasLiveData && (tier === 'severe' || tier === 'elevated')
        ? `- **Protect your airways right now:** With **${location}** at **${Math.round(aqi)} (${category})** on the ${scale}, shorten vigorous outdoor workouts, stay away from congested roads, and consider a well-fitting N95/FFP2 mask if commuting outdoors.`
        : `- **Time outdoor activity smartly:** Check AQI before heavy exercise and choose parks or quiet side streets away from vehicle exhaust.`;

    return {
      mode: 'demo',
      provider: 'rule-based-fallback',
      reply:
        `Here are the most effective preventive measures for both **protecting yourself** and **helping decrease local pollution**${
          hasLiveData ? ` in **${location}** (${scale} **${Math.round(aqi)}**)` : ''
        }:\n\n` +
        `${exposureBullet}\n` +
        '- **Keep indoor air clean:** Close windows during morning/evening traffic or smog peaks, run your kitchen exhaust while cooking, avoid incense or candles, and damp-mop dust.\n' +
        '- **Lower your emissions:** Use public transit or carpool instead of solo driving, bundle errands into fewer trips, never idle a parked engine, and avoid burning waste or leaves.',
    };
  }

  // 11. General fallback grounded in current active context
  if (hasLiveData) {
    const guidance = getNaturalCityGuidance(tier, scale, aqi, category, location);
    return {
      mode: 'demo',
      provider: 'rule-based-fallback',
      reply: `Looking at **${location}** right now (${scale} **${Math.round(aqi)}, ${category}**): ${guidance}\n\nFeel free to ask about outdoor workouts, indoor air tips, or check a different city!`,
    };
  }

  return {
    mode: 'demo',
    provider: 'rule-based-fallback',
    reply:
      'I can help you check live air quality for any city, decide whether outdoor exercise makes sense today, or share practical indoor air and low-emission commuting tips. What would you like to look at?',
  };
}
