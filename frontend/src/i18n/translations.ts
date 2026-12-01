export type Locale = "en" | "ta";

export interface TranslationDictionary {
  brandTitle: string;
  brandSubtitle: string;
  tagline: string;
  pilotLabel: string;
  simulatedBanner: string;
  healthOnline: string;
  healthOffline: string;
  healthChecking: string;
  localityAll: string;
  recalculateBtn: string;
  analyzing: string;
  demoResetBtn: string;
  connectivityIndex: string;
  meanUncertainty: string;
  criticalHazards: string;
  isolatedCommunities: string;
  mapTitle: string;
  mapSubtitle: string;
  fitPilotOverviewBtn: string;
  resetMapLayersBtn: string;
  tilesLoading: string;
  tilesError: string;
  zoomToTargetBtn: string;
  inspectorTitle: string;
  secondaryTabs: {
    overview: string;
    uav: string;
    lenslock: string;
    roads: string;
    deadAngle: string;
    gnss: string;
  };
  layerLabels: {
    wetland: string;
    hazards: string;
    uncertainty: string;
    uav: string;
    roads: string;
    routes: string;
    communities: string;
    nbo: string;
  };
  legendLabels: {
    wetland: string;
    suspectedFlood: string;
    criticalHazard: string;
    uncertainty: string;
    uavLive: string;
    uavHistory: string;
    nboTarget: string;
    rescueRoute: string;
    altRoute: string;
    noVisibleLayers: string;
  };
  uavPanelTitle: string;
  uavPanelSubtitle: string;
  uavSelectMission: string;
  uavStartBtn: string;
  uavPauseBtn: string;
  uavResumeBtn: string;
  uavStopBtn: string;
  uavResetBtn: string;
  uavTelemetryLabels: {
    status: string;
    latLng: string;
    heading: string;
    altitude: string;
    speed: string;
    battery: string;
    travelled: string;
    remaining: string;
    waypoint: string;
    observations: string;
    elapsed: string;
  };
  uavStatusLabels: Record<string, string>;
  nboTitle: string;
  nboSubtitle: string;
  nboWeightsHeading: string;
  nboResetWeightsBtn: string;
  nboSaveWeightsBtn: string;
  nboSavedNotice: string;
  lenslockTitle: string;
  lenslockSubtitle: string;
  deadAngleTitle: string;
  communitiesTitle: string;
  corridorTitle: string;
  gnssTitle: string;
  aiBriefTitle: string;
  changesTitle: string;
  eventsEmpty: string;
  noAltRoute: string;
  submitEvidenceBtn: string;
  closeRoadBtn: string;
  restoreRoadBtn: string;
  verifyBtn: string;
  flagBtn: string;
  useBrowserGeoBtn: string;
  saveManualGeoBtn: string;
  statusLabels: Record<string, string>;
  assetLabels: Record<string, string>;
  localityLabels: Record<string, string>;
  errorBanner: string;
}

export const translations: Record<Locale, TranslationDictionary> = {
  en: {
    brandTitle: "MUNAI",
    brandSubtitle: "Multi-Utility Network for Assistance Intelligence",
    tagline: "See Beyond the Visible. Act Before It's Too Late.",
    pilotLabel: "Velachery – Pallikaranai – Madipakkam Pilot",
    simulatedBanner: "Simulation Workspace: All fixtures, UAV telemetry & closures are simulated",
    healthOnline: "Backend Connected",
    healthOffline: "Backend Offline",
    healthChecking: "Checking API",
    localityAll: "All Localities",
    recalculateBtn: "Recalculate Analysis",
    analyzing: "Recalculating...",
    demoResetBtn: "Demo Reset",
    connectivityIndex: "Network Connectivity",
    meanUncertainty: "Mean Uncertainty",
    criticalHazards: "Active Hazards",
    isolatedCommunities: "Communities Requiring Attention",
    mapTitle: "Geospatial Operations Map",
    mapSubtitle: "Velachery – Pallikaranai – Madipakkam · Simulated demonstration data",
    fitPilotOverviewBtn: "Pilot Overview",
    resetMapLayersBtn: "Reset Layers",
    tilesLoading: "Loading map tiles...",
    tilesError: "Some OpenStreetMap tiles failed to load; overlays remain active.",
    zoomToTargetBtn: "Focus on Map",
    inspectorTitle: "Selected Map Feature",
    secondaryTabs: {
      overview: "Operations Map",
      uav: "UAV Mission Control",
      lenslock: "LensLock Queue",
      roads: "Road Network",
      deadAngle: "Dead Angle Blind Spots",
      gnss: "GNSS / NavIC",
    },
    layerLabels: {
      wetland: "Wetland",
      hazards: "Hazards",
      uncertainty: "Uncertainty",
      uav: "UAV Footprint",
      roads: "Roads",
      routes: "Rescue Routes",
      communities: "Communities",
      nbo: "NBO Targets",
    },
    legendLabels: {
      wetland: "Wetland Boundary (Not Flood)",
      suspectedFlood: "Suspected Flood (Simulated)",
      criticalHazard: "Critical Hazard / Closed Road",
      uncertainty: "Uncertainty / Blind Spot",
      uavLive: "Live Simulated UAV Coverage",
      uavHistory: "Historical UAV Coverage",
      nboTarget: "NBO Inspection Target",
      rescueRoute: "Rescue Route (Primary)",
      altRoute: "Alternative Route",
      noVisibleLayers: "All overlay layers are currently hidden.",
    },
    uavPanelTitle: "UAV Flight Simulator (Software Simulation)",
    uavPanelSubtitle: "Smooth waypoint traversal generating simulated LensLock observations",
    uavSelectMission: "Mission Route",
    uavStartBtn: "Start Mission",
    uavPauseBtn: "Pause",
    uavResumeBtn: "Resume",
    uavStopBtn: "Stop",
    uavResetBtn: "Reset Mission",
    uavTelemetryLabels: {
      status: "Mission Status",
      latLng: "Sim Coordinates",
      heading: "Heading",
      altitude: "Sim Altitude",
      speed: "Ground Speed",
      battery: "Sim Battery",
      travelled: "Travelled",
      remaining: "Remaining",
      waypoint: "Waypoint",
      observations: "Obs Generated",
      elapsed: "Elapsed Time",
    },
    uavStatusLabels: {
      idle: "Ready (Idle)",
      flying: "In Flight (Simulated)",
      paused: "Paused",
      completed: "Completed",
      stopped: "Stopped",
    },
    nboTitle: "Next-Best Observation (NBO)",
    nboSubtitle: "Weighted heuristic: w1·Unc + w2·Sev + w3·Iso + w4·Age + w5·Gap",
    nboWeightsHeading: "NBO Heuristic Weights (Auto-Normalized)",
    nboResetWeightsBtn: "Reset Defaults",
    nboSaveWeightsBtn: "Save Session Config",
    nboSavedNotice: "Weights saved for session.",
    lenslockTitle: "LensLock Observation Queue & Ingestion",
    lenslockSubtitle: "Evidence ingestion with provenance, CEP uncertainty, and human review",
    deadAngleTitle: "Dead Angle / Blind Spots",
    communitiesTitle: "Community Isolation & Priority",
    corridorTitle: "Corridor Network & Closure Simulation",
    gnssTitle: "GNSS / NavIC Positioning Status",
    aiBriefTitle: "Operational Intelligence Brief",
    changesTitle: "Recent State & Recommendation Changes",
    eventsEmpty: "No state transitions recorded yet.",
    noAltRoute: "No alternative route available in current graph.",
    submitEvidenceBtn: "Submit Observation",
    closeRoadBtn: "Simulate Closure",
    restoreRoadBtn: "Restore Road",
    verifyBtn: "Verify",
    flagBtn: "Flag",
    useBrowserGeoBtn: "Use Browser Geolocation",
    saveManualGeoBtn: "Apply Manual Coordinates",
    statusLabels: {
      open: "Open",
      restricted: "Restricted",
      blocked: "Blocked",
      uncertain: "Uncertain",
      reachable: "Reachable",
      degraded: "Degraded",
      cut_off: "Cut Off",
      critical: "Critical",
      high: "High",
      moderate: "Moderate",
      low: "Low",
      simulated: "Simulated",
      unverified: "Unverified",
      verified: "Verified",
      pending: "Pending",
      approved: "Approved",
      flagged: "Flagged",
    },
    assetLabels: {
      uav_recon: "UAV Nadir Recon",
      navic_ground_scout: "Ground Scout",
      amphibious_unit: "Amphibious Unit",
    },
    localityLabels: {
      Velachery: "Velachery",
      Pallikaranai: "Pallikaranai",
      Madipakkam: "Madipakkam",
    },
    errorBanner: "Unable to reach backend analytical engine. Verify FastAPI is running on port 8000.",
  },
  ta: {
    brandTitle: "முனை (MUNAI)",
    brandSubtitle: "பல்துறை அவசர உதவி நுண்ணறிவு வலையமைப்பு",
    tagline: "தெரிவதைத் தாண்டிப் பார். தாமதமாகும் முன் செயல்படு.",
    pilotLabel: "வேளச்சேரி – பள்ளிக்கரணை – மடிப்பாக்கம் முன்னோடி",
    simulatedBanner: "செயல்முறை மாதிரி: அனைத்து தரவுகள், UAV இயக்கம் & சாலை மூடல்கள் உருவகப்படுத்தப்பட்டவை",
    healthOnline: "இணைப்பு செயலில்",
    healthOffline: "இணைப்பு இல்லை",
    healthChecking: "சரிபார்க்கிறது",
    localityAll: "அனைத்து பகுதிகளும்",
    recalculateBtn: "பகுப்பாய்வை மீண்டும் கணக்கிடு",
    analyzing: "கணக்கிடுகிறது...",
    demoResetBtn: "மாதிரி மீட்டமை",
    connectivityIndex: "சாலை இணைப்பு குறியீடு",
    meanUncertainty: "சராசரி நிச்சயமற்ற தன்மை",
    criticalHazards: "செயலில் உள்ள அபாயங்கள்",
    isolatedCommunities: "கவனம் தேவைப்படும் சமூகங்கள்",
    mapTitle: "புவியியல் செயல்பாட்டு வரைபடம்",
    mapSubtitle: "வேளச்சேரி – பள்ளிக்கரணை – மடிப்பாக்கம் · மாதிரி தரவுகள்",
    fitPilotOverviewBtn: "முழுப் பகுதி",
    resetMapLayersBtn: "அடுக்குகளை மீட்டமை",
    tilesLoading: "வரைபடப் படங்கள் ஏற்றப்படுகின்றன...",
    tilesError: "சில OpenStreetMap படங்கள் ஏற்றப்படவில்லை; அடுக்குகள் செயலில் உள்ளன.",
    zoomToTargetBtn: "வரைபடத்தில் காட்டு",
    inspectorTitle: "தேர்ந்தெடுக்கப்பட்ட அம்சம்",
    secondaryTabs: {
      overview: "செயல்பாட்டு வரைபடம்",
      uav: "UAV பணி கட்டுப்பாடு",
      lenslock: "LensLock வரிசை",
      roads: "சாலை வலையமைப்பு",
      deadAngle: "குருட்டுக் கோணங்கள்",
      gnss: "GNSS / NavIC",
    },
    layerLabels: {
      wetland: "சதுப்புநிலம்",
      hazards: "அபாயங்கள்",
      uncertainty: "நிச்சயமற்றது",
      uav: "UAV வரம்பு",
      roads: "சாலைகள்",
      routes: "மீட்பு வழிகள்",
      communities: "சமூகங்கள்",
      nbo: "NBO இலக்குகள்",
    },
    legendLabels: {
      wetland: "சதுப்புநில எல்லை (வெள்ளம் அல்ல)",
      suspectedFlood: "சந்தேக வெள்ளம் (மாதிரி)",
      criticalHazard: "அவசர அபாயம் / மூடிய சாலை",
      uncertainty: "நிச்சயமற்ற / குருட்டுக்கோணம்",
      uavLive: "நிகழ்நேர மாதிரி UAV வரம்பு",
      uavHistory: "முந்தைய UAV வரம்பு",
      nboTarget: "NBO ஆய்வு இலக்கு",
      rescueRoute: "முதன்மை மீட்பு வழி",
      altRoute: "மாற்று வழி",
      noVisibleLayers: "தற்போது அனைத்து அடுக்குகளும் மறைக்கப்பட்டுள்ளன.",
    },
    uavPanelTitle: "UAV விமான உருவகப்படுத்தி (மென்பொருள் மாதிரி)",
    uavPanelSubtitle: "புள்ளிகள் வழியே பறந்து LensLock தரவுகளை உருவாக்குகிறது",
    uavSelectMission: "பணிப் பாதை",
    uavStartBtn: "பணியைத் தொடங்கு",
    uavPauseBtn: "இடைநிறுத்து",
    uavResumeBtn: "தொடர்",
    uavStopBtn: "நிறுத்து",
    uavResetBtn: "பணியை மீட்டமை",
    uavTelemetryLabels: {
      status: "பணி நிலை",
      latLng: "மாதிரி ஆயத்தொலைவு",
      heading: "திசைக்கோணம்",
      altitude: "மாதிரி உயரம்",
      speed: "தரை வேகம்",
      battery: "மாதிரி மின்கலம்",
      travelled: "கடந்த தூரம்",
      remaining: "மீதமுள்ள தூரம்",
      waypoint: "வழிப்புள்ளி",
      observations: "உருவாக்கப்பட்ட ஆய்வுகள்",
      elapsed: "கழிந்த நேரம்",
    },
    uavStatusLabels: {
      idle: "தயார் நிலை",
      flying: "பறக்கிறது (மாதிரி)",
      paused: "இடைநிறுத்தப்பட்டது",
      completed: "முடிந்தது",
      stopped: "நிறுத்தப்பட்டது",
    },
    nboTitle: "அடுத்த சிறந்த ஆய்வு (NBO)",
    nboSubtitle: "எடை சூத்திரம்: w1·நிச்சயமற்றது + w2·தீவிரம் + w3·தனிமை + w4·பழமை + w5·இடைவெளி",
    nboWeightsHeading: "NBO எடை அமைப்பு (தானியங்கி சமன்படுத்தல்)",
    nboResetWeightsBtn: "இயல்புநிலை மீட்டமை",
    nboSaveWeightsBtn: "அமைப்பை சேமி",
    nboSavedNotice: "எடை அமைப்பு சேமிக்கப்பட்டது.",
    lenslockTitle: "LensLock கண்காணிப்பு வரிசை & பதிவு",
    lenslockSubtitle: "ஆதாரம், CEP நிச்சயமற்ற தன்மை & மனித சரிபார்ப்பு",
    deadAngleTitle: "குருட்டுக் கோணம் / தகவல் இடைவெளிகள்",
    communitiesTitle: "சமூகத் தனிமை & முன்னுரிமை",
    corridorTitle: "சாலை வலையமைப்பு & மூடல் பயிற்சி",
    gnssTitle: "GNSS / NavIC நிலைப்படுத்தல்",
    aiBriefTitle: "கள செயல்பாட்டு சுருக்கம்",
    changesTitle: "சமீபத்திய மாற்றங்கள் & நிகழ்வு வரலாறு",
    eventsEmpty: "இதுவரை நிகழ்வுகள் எதுவும் பதிவாகவில்லை.",
    noAltRoute: "தற்போதைய வலையமைப்பில் மாற்று வழி இல்லை.",
    submitEvidenceBtn: "ஆய்வுத் தகவல் சமர்ப்பி",
    closeRoadBtn: "சாலை மூடலை உருவகப்படுத்து",
    restoreRoadBtn: "சாலையை மீட்டெடு",
    verifyBtn: "உறுதிப்படுத்து",
    flagBtn: "குறி",
    useBrowserGeoBtn: "உலாவி இருப்பிடத்தைப் பயன்படுத்து",
    saveManualGeoBtn: "கைமுறை ஆயத்தொலைவுகளைப் பயன்படுத்து",
    statusLabels: {
      open: "திறந்தது",
      restricted: "கட்டுப்படுத்தப்பட்டது",
      blocked: "தடைபட்டது",
      uncertain: "நிச்சயமற்றது",
      reachable: "அணுகக்கூடியது",
      degraded: "சிரமமானது",
      cut_off: "துண்டிக்கப்பட்டது",
      critical: "அவசரம்",
      high: "அதிகம்",
      moderate: "மிதமானது",
      low: "குறைவு",
      simulated: "மாதிரி",
      unverified: "உறுதிசெய்யப்படாதது",
      verified: "உறுதிசெய்யப்பட்டது",
      pending: "நிலுவையில்",
      approved: "ஏற்கப்பட்டது",
      flagged: "குறிக்கப்பட்டது",
    },
    assetLabels: {
      uav_recon: "வானூர்தி (UAV) ஆய்வு",
      navic_ground_scout: "தரைக் குழு",
      amphibious_unit: "நீர்-நில மீட்பு வாகனம்",
    },
    localityLabels: {
      Velachery: "வேளச்சேரி",
      Pallikaranai: "பள்ளிக்கரணை",
      Madipakkam: "மடிப்பாக்கம்",
    },
    errorBanner: "பின்தள பகுப்பாய்வு சேவையுடன் இணைக்க முடியவில்லை. FastAPI இயங்குகிறதா என சரிபார்க்கவும்.",
  },
};
