export type KnowledgeLanguage = "en" | "ar" | "fr"

export interface KnowledgeArticle {
  id: string
  title: string
  summary: string
  languages: Record<KnowledgeLanguage, { title: string; summary: string; content: string }>
  keyPoints: string[]
}

export interface KnowledgeCategory {
  slug: string
  title: string
  tagline: string
  description: string
  icon: string
  focusAreas: string[]
  languages: Record<KnowledgeLanguage, { title: string; description: string }>
  articles: KnowledgeArticle[]
}

export const knowledgeCategories: KnowledgeCategory[] = [
  {
    slug: "smart-farming",
    title: "Smart Farming",
    tagline: "IoT connectivity and automation for every acre",
    description:
      "Deploy connected sensors, automate operations, and integrate field machinery into a unified command center.",
    icon: "SatelliteDish",
    focusAreas: [
      "Sensor calibration and placement",
      "Automated irrigation and fertigation",
      "Edge computing for field devices",
      "Farm operation orchestration",
    ],
    languages: {
      en: {
        title: "Smart Farming",
        description:
          "How to design sensor networks, automate irrigation, and orchestrate field equipment with IoT infrastructure.",
      },
      ar: {
        title: "الزراعة الذكية",
        description: "بناء شبكات الاستشعار، أتمتة الري، وربط المعدات الحقلية عبر بنية إنترنت الأشياء.",
      },
      fr: {
        title: "Agriculture intelligente",
        description:
          "Concevoir des réseaux de capteurs, automatiser l'irrigation et orchestrer les équipements agricoles connectés.",
      },
    },
    articles: [
      {
        id: "smart-farm-architecture",
        title: "Designing a Smart Farm Architecture",
        summary:
          "Blueprint for connecting soil, climate, and machinery telemetry into actionable agronomy workflows.",
        keyPoints: [
          "Map device density to crop variability",
          "Use LPWAN or 5G for backhaul redundancy",
          "Integrate machine data with agronomic recommendations",
        ],
        languages: {
          en: {
            title: "Designing a Smart Farm Architecture",
            summary:
              "A modular architecture that connects sensors, edge gateways, and cloud analytics for responsive field control.",
            content:
              "" +
              "\n## Core layers" +
              "\n1. **Field sensing** – multi-depth soil probes, canopy cameras, and weather stations." +
              "\n2. **Edge orchestration** – gateway rules for latency-sensitive actions such as frost alerts." +
              "\n3. **Cloud analytics** – normalization pipelines feeding machine-learning agronomy models." +
              "\n\n## Deployment roadmap" +
              "\n- Start with pilot plots and baseline telemetry benchmarks." +
              "\n- Roll out automation scenarios (irrigation, fertigation, equipment dispatch)." +
              "\n- Continuously evaluate ROI via yield variance, water savings, and labor efficiency.",
          },
          ar: {
            title: "تصميم بنية مزرعة ذكية",
            summary:
              "بنية معيارية تربط المجسات وبوابات الحافة والتحليلات السحابية لتحقيق تحكم حقلي سريع الاستجابة.",
            content:
              "" +
              "\n## الطبقات الأساسية" +
              "\n1. **الاستشعار الحقلي** – مجسات رطوبة متعددة الأعماق، كاميرات مظلة، ومحطات طقس." +
              "\n2. **التنسيق الطرفي** – قواعد عند البوابة للإجراءات الحساسة للكمون مثل تنبيهات الصقيع." +
              "\n3. **تحليلات سحابية** – خطوط معالجة لتغذية نماذج زراعية تعتمد على التعلم الآلي." +
              "\n\n## خطة التنفيذ" +
              "\n- البدء بقطع تجريبية ومقارنة خط أساس للقياسات." +
              "\n- نشر سيناريوهات الأتمتة (الري، التسميد، توجيه المعدات)." +
              "\n- تقييم العائد دورياً عبر تباين الغلة وتوفير المياه وكفاءة العمل.",
          },
          fr: {
            title: "Concevoir une architecture agricole intelligente",
            summary:
              "Architecture modulaire reliant capteurs, passerelles Edge et analyses cloud pour un contrôle de terrain réactif.",
            content:
              "" +
              "\n## Couches principales" +
              "\n1. **Capteurs de terrain** – sondes d'humidité multi-profondeurs, caméras de canopée et stations météo." +
              "\n2. **Orchestration Edge** – règles passerelle pour les actions à faible latence telles que les alertes gel." +
              "\n3. **Analytique cloud** – pipelines de normalisation alimentant les modèles agronomiques IA." +
              "\n\n## Feuille de route" +
              "\n- Démarrer sur des parcelles pilotes avec un référentiel de télémétrie." +
              "\n- Déployer des scénarios d'automatisation (irrigation, ferti-irrigation, logistique des équipements)." +
              "\n- Mesurer le ROI via la variance des rendements, l'économie d'eau et l'efficacité de la main-d'œuvre.",
          },
        },
      },
      {
        id: "iot-security",
        title: "Securing IoT Infrastructure",
        summary: "Checklist for protecting gateways, telemetry feeds, and firmware across the farm network.",
        keyPoints: [
          "Zero-trust device provisioning",
          "Over-the-air update governance",
          "Incident response for sensor anomalies",
        ],
        languages: {
          en: {
            title: "Securing IoT Infrastructure",
            summary:
              "Operational security controls for gateways, telemetry feeds, and firmware supply chains on the farm.",
            content:
              "" +
              "\n- Implement hardware root-of-trust and rotate credentials after seasonal campaigns." +
              "\n- Segment networks for sensors, edge automation, and enterprise services." +
              "\n- Monitor telemetry integrity with anomaly detection and signed payloads.",
          },
          ar: {
            title: "تأمين بنية إنترنت الأشياء",
            summary:
              "ضوابط أمنية تشغيلية لحماية البوابات والتغذية التليمترية وسلسلة توريد البرمجيات الثابتة في المزرعة.",
            content:
              "" +
              "\n- تطبيق جذر ثقة عتادي وتدوير بيانات الاعتماد بعد كل موسم." +
              "\n- تقسيم الشبكات بين المجسات والأتمتة الطرفية وخدمات المؤسسة." +
              "\n- مراقبة سلامة القياسات عبر كشف الشذوذ وتوقيع الحزم.",
          },
          fr: {
            title: "Sécuriser l'infrastructure IoT",
            summary:
              "Contrôles de sécurité opérationnels pour les passerelles, flux de télémétrie et firmwares agricoles.",
            content:
              "" +
              "\n- Mettre en œuvre une racine matérielle de confiance et faire pivoter les identifiants après chaque saison." +
              "\n- Segmenter les réseaux des capteurs, de l'automatisation Edge et des services d'entreprise." +
              "\n- Surveiller l'intégrité de la télémétrie via la détection d'anomalies et des charges utiles signées.",
          },
        },
      },
    ],
  },
  {
    slug: "precision-agriculture",
    title: "Precision Agriculture",
    tagline: "Variable-rate agronomy engineered by spatial analytics",
    description:
      "Leverage satellite data, drone mosaics, and in-field scouting to execute precise application maps and advisory services.",
    icon: "Ruler",
    focusAreas: ["Soil zoning", "Variable-rate prescriptions", "Multispectral imagery analysis", "Yield prediction models"],
    languages: {
      en: {
        title: "Precision Agriculture",
        description:
          "Combine remote sensing with ground truth to deliver site-specific crop nutrition and protection plans.",
      },
      ar: {
        title: "الزراعة الدقيقة",
        description: "دمج الاستشعار عن بعد والبيانات الحقلية لإعداد خطط تغذية وحماية لكل منطقة داخل الحقل.",
      },
      fr: {
        title: "Agriculture de précision",
        description:
          "Associer la télédétection et les observations terrain pour fournir des recommandations intraparcellaires.",
      },
    },
    articles: [
      {
        id: "vr-prescriptions",
        title: "Building Variable-Rate Prescriptions",
        summary: "From soil maps and biomass indices to executable application layers for equipment consoles.",
        keyPoints: [
          "Normalize multi-source layers",
          "Cluster management zones",
          "Export controller-ready shapefiles",
        ],
        languages: {
          en: {
            title: "Building Variable-Rate Prescriptions",
            summary:
              "Methodology for combining soil tests, yield data, and NDVI to produce prescription maps for controllers.",
            content:
              "" +
              "\n### Workflow" +
              "\n1. Harmonize soil chemistry and texture data." +
              "\n2. Overlay NDVI/EVI trends and yield monitor layers." +
              "\n3. Segment management zones and assign nutrient or seed rates." +
              "\n4. Export ISOXML or shapefiles with controller validation reports.",
          },
          ar: {
            title: "إنشاء وصفات معدلات متغيرة",
            summary:
              "من خرائط التربة ومؤشرات الكتلة الحيوية إلى طبقات تنفيذ جاهزة لأجهزة التحكم.",
            content:
              "" +
              "\n### سير العمل" +
              "\n1. توحيد بيانات كيمياء التربة وملمسها." +
              "\n2. دمج اتجاهات NDVI/EVI وطبقات بيانات الغلال." +
              "\n3. تقسيم مناطق الإدارة وتعيين معدلات المغذيات أو البذور." +
              "\n4. تصدير ملفات ISOXML أو أشكال مع تقارير تحقق للأجهزة.",
          },
          fr: {
            title: "Créer des prescriptions à dose variable",
            summary:
              "Des cartes de sols et indices de biomasse aux couches prêtes pour les consoles d'application.",
            content:
              "" +
              "\n### Étapes" +
              "\n1. Harmoniser la chimie et la texture des sols." +
              "\n2. Superposer NDVI/EVI et historiques de rendement." +
              "\n3. Segmenter les zones de gestion et définir les doses." +
              "\n4. Exporter ISOXML ou shapefiles avec validations pour consoles.",
          },
        },
      },
      {
        id: "scouting-analytics",
        title: "Analytics-Driven Field Scouting",
        summary: "Prioritize scouting missions with machine learning that flags variability and stress hot spots.",
        keyPoints: ["Scout scheduling", "Anomaly detection", "Geotagged reporting"],
        languages: {
          en: {
            title: "Analytics-Driven Field Scouting",
            summary:
              "Use NDVI change detection, soil moisture gradients, and weather anomalies to route scouts efficiently.",
            content:
              "" +
              "\n- Fuse satellite triggers with grower notes to create geofenced task lists." +
              "\n- Record multimedia observations on mobile apps linked to the variability polygons." +
              "\n- Convert findings into updated prescriptions or advisory bulletins.",
          },
          ar: {
            title: "الاستكشاف الحقلي المدفوع بالتحليلات",
            summary:
              "استخدم كشف تغير NDVI وتدرجات رطوبة التربة وشذوذ الطقس لتوجيه الزيارات الميدانية بكفاءة.",
            content:
              "" +
              "\n- دمج محفزات الأقمار الصناعية مع ملاحظات المزارع لإنشاء قوائم مهام محددة جغرافيًا." +
              "\n- تسجيل الملاحظات متعددة الوسائط عبر تطبيقات الهاتف المرتبطة بمضلعات التباين." +
              "\n- تحويل النتائج إلى وصفات محدّثة أو نشرات استشارية.",
          },
          fr: {
            title: "Prospection des champs guidée par l'analytique",
            summary:
              "Utiliser les changements NDVI, l'humidité du sol et la météo pour hiérarchiser les tournées.",
            content:
              "" +
              "\n- Fusionner les alertes satellites et les notes agriculteurs pour créer des tâches géolocalisées." +
              "\n- Consigner des observations multimédias liées aux polygones de variabilité." +
              "\n- Transformer les constats en prescriptions ou bulletins de conseil mis à jour.",
          },
        },
      },
    ],
  },
  {
    slug: "greenhouse-operations",
    title: "Greenhouse Operations",
    tagline: "Climate intelligence for controlled environments",
    description:
      "Manage climate recipes, fertigation loops, and labor efficiency to deliver consistent greenhouse yields.",
    icon: "Thermometer",
    focusAreas: ["Climate recipes", "Energy optimization", "Crop steering", "Integrated pest management"],
    languages: {
      en: {
        title: "Greenhouse Operations",
        description:
          "Optimize environmental control, fertigation plans, and scouting protocols for protected cultivation.",
      },
      ar: {
        title: "تشغيل البيوت المحمية",
        description: "تحسين التحكم البيئي وخطط التسميد وممارسات الاستكشاف للمحاصيل المحمية.",
      },
      fr: {
        title: "Exploitation des serres",
        description:
          "Optimiser les paramètres climatiques, la fertigation et la surveillance dans les serres modernes.",
      },
    },
    articles: [
      {
        id: "climate-recipes",
        title: "Designing Greenhouse Climate Recipes",
        summary: "Balancing temperature, humidity, CO₂, and light for each phenological stage.",
        keyPoints: ["VPD targets", "Lighting strategies", "Energy recovery"],
        languages: {
          en: {
            title: "Designing Greenhouse Climate Recipes",
            summary:
              "Parameter ranges and automation logic to keep climate within crop-specific envelopes.",
            content:
              "" +
              "\n- Use VPD-driven irrigation triggers synced with radiation sums." +
              "\n- Implement dynamic shading and supplemental lighting curves." +
              "\n- Capture waste heat via thermal storage or heat pumps.",
          },
          ar: {
            title: "تصميم وصفات مناخية للبيوت المحمية",
            summary:
              "نطاقات المعايير ومنطق الأتمتة للحفاظ على المناخ ضمن حدود المحصول المحددة.",
            content:
              "" +
              "\n- استخدام محفزات الري المعتمدة على فرق ضغط البخار المتزامنة مع مجموع الإشعاع." +
              "\n- تنفيذ التظليل الديناميكي ومنحنيات الإضاءة المساعدة." +
              "\n- استعادة الحرارة المهدورة عبر التخزين الحراري أو المضخات الحرارية.",
          },
          fr: {
            title: "Créer des recettes climatiques pour serres",
            summary:
              "Plages de paramètres et logique d'automatisation pour rester dans les enveloppes culturales.",
            content:
              "" +
              "\n- Déclencher l'irrigation selon le VPD synchronisé avec les sommes de radiation." +
              "\n- Ajuster ombrage dynamique et éclairage d'appoint." +
              "\n- Récupérer la chaleur perdue via stockage thermique ou pompes à chaleur.",
          },
        },
      },
      {
        id: "labor-automation",
        title: "Automation for Greenhouse Labor",
        summary: "Streamline task management, scouting, and harvest planning with digital workflows.",
        keyPoints: ["Digital twins", "Labor analytics", "Harvest forecasting"],
        languages: {
          en: {
            title: "Automation for Greenhouse Labor",
            summary: "Digitize work orders and integrate crop steering analytics into labor allocation dashboards.",
            content:
              "" +
              "\n- Model crop cycles to project harvest windows and labor peaks." +
              "\n- Use mobile checklists with QR checkpoints for compliance." +
              "\n- Integrate packhouse feedback to refine labor KPIs.",
          },
          ar: {
            title: "أتمتة عمالة البيوت المحمية",
            summary: "رقمنة أوامر العمل ودمج تحليلات توجيه المحاصيل في لوحات توزيع العمالة.",
            content:
              "" +
              "\n- نمذجة دورات المحصول لتوقع فترات الحصاد وذروة العمالة." +
              "\n- استخدام قوائم فحص عبر الهاتف مع نقاط تحقق QR." +
              "\n- دمج ملاحظات وحدة التعبئة لتحسين مؤشرات الأداء.",
          },
          fr: {
            title: "Automatiser le travail en serre",
            summary:
              "Numériser les ordres de travail et intégrer l'analytique de pilotage cultural aux tableaux de bord RH.",
            content:
              "" +
              "\n- Modéliser les cycles de culture pour anticiper récoltes et besoins en main-d'œuvre." +
              "\n- Utiliser des check-lists mobiles avec points QR pour la conformité." +
              "\n- Boucler l'information avec la station de conditionnement pour ajuster les indicateurs.",
          },
        },
      },
    ],
  },
  {
    slug: "satellite-monitoring",
    title: "Satellite Monitoring",
    tagline: "Planet-scale field intelligence with actionable alerts",
    description:
      "Monitor crop vigor, moisture stress, and land use change with satellite constellations and tasking workflows.",
    icon: "Scan",
    focusAreas: ["NDVI/EVI analytics", "SAR moisture sensing", "Alert automation", "Tasking workflows"],
    languages: {
      en: {
        title: "Satellite Monitoring",
        description: "Leverage multispectral and radar data for continuous crop monitoring and anomaly alerts.",
      },
      ar: {
        title: "المراقبة عبر الأقمار الصناعية",
        description: "استخدام بيانات متعددة الأطياف والرادار لمراقبة المحاصيل باستمرار وإصدار التنبيهات عن الشذوذ.",
      },
      fr: {
        title: "Surveillance satellite",
        description: "Exploiter les données multispectrales et radar pour suivre les cultures et détecter les anomalies.",
      },
    },
    articles: [
      {
        id: "ndvi-ops",
        title: "Operationalizing NDVI Alerts",
        summary: "Create thresholds, validate false positives, and loop findings back to field ops.",
        keyPoints: ["Threshold calibration", "Field validation", "Alert routing"],
        languages: {
          en: {
            title: "Operationalizing NDVI Alerts",
            summary:
              "Define NDVI baselines, calibrate sensitivity, and trigger field scouting workflows with context.",
            content:
              "" +
              "\n- Compare NDVI distributions year-over-year to set alert bands." +
              "\n- Pair alerts with soil moisture and weather patterns to avoid false positives." +
              "\n- Route confirmed anomalies to agronomists with mobile-ready task packets.",
          },
          ar: {
            title: "تشغيل تنبيهات NDVI",
            summary:
              "تحديد خطوط الأساس لـ NDVI، وضبط الحساسية، وتفعيل مهام الاستكشاف الميداني مع السياق المناسب.",
            content:
              "" +
              "\n- مقارنة توزيعات NDVI عبر السنوات لتحديد نطاقات التنبيه." +
              "\n- دمج التنبيهات مع بيانات رطوبة التربة والطقس لتجنب الإيجابيات الكاذبة." +
              "\n- توجيه الحالات المؤكدة إلى المهندسين الزراعيين مع حزم مهام جاهزة للهاتف المحمول.",
          },
          fr: {
            title: "Opérationnaliser les alertes NDVI",
            summary:
              "Définir les références NDVI, calibrer la sensibilité et déclencher les prospections terrain contextuelles.",
            content:
              "" +
              "\n- Comparer les distributions NDVI d'une année sur l'autre pour fixer les seuils." +
              "\n- Coupler les alertes avec l'humidité du sol et la météo pour limiter les faux positifs." +
              "\n- Aiguiller les anomalies confirmées vers les agronomes avec dossiers mobiles.",
          },
        },
      },
      {
        id: "sar-moisture",
        title: "SAR Moisture Workflows",
        summary: "Use radar imagery to monitor sub-canopy moisture and flooding risk during cloudy seasons.",
        keyPoints: ["Radar data fusion", "Moisture calibration", "Flood response"],
        languages: {
          en: {
            title: "SAR Moisture Workflows",
            summary:
              "Integrate Sentinel-1 radar backscatter with soil sensors to track moisture under dense canopy.",
            content:
              "" +
              "\n- Convert VH/VV polarization data into moisture indices with ground calibration." +
              "\n- Flag sustained anomalies to irrigation teams for rapid intervention." +
              "\n- Use historical flood records to prioritize floodplain parcels.",
          },
          ar: {
            title: "تدفقات رطوبة SAR",
            summary:
              "دمج صور الرادار مع حساسات التربة لمتابعة الرطوبة تحت المظلات الكثيفة." ,
            content:
              "" +
              "\n- تحويل بيانات الاستقطاب VH/VV إلى مؤشرات رطوبة باستخدام معايرة أرضية." +
              "\n- تنبيه فرق الري عند استمرار الشذوذ للرعاية السريعة." +
              "\n- استخدام سجلات الفيضانات التاريخية لتحديد أولويات قطع الأراضي المعرضة." ,
          },
          fr: {
            title: "Flux d'humidité SAR",
            summary:
              "Combiner le radar Sentinel-1 et les capteurs sols pour suivre l'humidité sous couvert dense.",
            content:
              "" +
              "\n- Transformer les données VH/VV en indices d'humidité avec calibration terrain." +
              "\n- Signaler les anomalies persistantes aux équipes d'irrigation." +
              "\n- Prioriser les zones inondables selon l'historique des crues.",
          },
        },
      },
    ],
  },
  {
    slug: "data-analytics",
    title: "Data Analytics",
    tagline: "Transform farm data into predictive agronomy",
    description:
      "Build data pipelines, dashboards, and AI models that synthesize agronomic datasets for decision intelligence.",
    icon: "BarChart",
    focusAreas: ["Data engineering", "Predictive modeling", "Decision dashboards", "Data governance"],
    languages: {
      en: {
        title: "Data Analytics",
        description: "Architect data platforms that transform agronomic data into actionable intelligence.",
      },
      ar: {
        title: "تحليلات البيانات",
        description: "تصميم منصات بيانات تحول معلومات الحقول إلى قرارات مدفوعة بالذكاء.",
      },
      fr: {
        title: "Analytique des données",
        description: "Construire des plateformes de données pour des décisions agronomiques éclairées.",
      },
    },
    articles: [
      {
        id: "agronomic-data-lake",
        title: "Building an Agronomic Data Lake",
        summary: "Ingest, normalize, and catalog telemetry for analytics and AI workloads.",
        keyPoints: ["Schema design", "Metadata governance", "ML readiness"],
        languages: {
          en: {
            title: "Building an Agronomic Data Lake",
            summary:
              "Data lake architecture covering ingestion, normalization, and metadata management for agronomy teams.",
            content:
              "" +
              "\n- Use streaming ingestion for telemetry and batch loads for lab results." +
              "\n- Apply semantic layer standards (AgGateway, ISO 11783) for interoperability." +
              "\n- Publish feature stores for AI yield and disease models.",
          },
          ar: {
            title: "بناء بحيرة بيانات زراعية",
            summary:
              "بنية بحيرة البيانات تشمل الالتقاط والبنية الدلالية وإدارة البيانات الوصفية لفِرَق الزراعة.",
            content:
              "" +
              "\n- استخدام الالتقاط المتدفق للتليمترية والتحميلات الدفعيّة لنتائج المختبر." +
              "\n- تطبيق معايير الطبقة الدلالية (AgGateway، ISO 11783) للتشغيل البيني." +
              "\n- نشر متاجر المزايا لنماذج الغلال والأمراض المعتمدة على الذكاء الاصطناعي.",
          },
          fr: {
            title: "Construire un data lake agronomique",
            summary:
              "Architecture de data lake couvrant ingestion, normalisation et gestion des métadonnées pour l'agronomie.",
            content:
              "" +
              "\n- Ingestion continue pour la télémétrie et traitements batch pour les analyses de laboratoire." +
              "\n- Appliquer des standards sémantiques (AgGateway, ISO 11783) pour l'interopérabilité." +
              "\n- Publier des feature stores pour les modèles IA de rendement et maladies.",
          },
        },
      },
      {
        id: "dashboards-roi",
        title: "Dashboards that Drive ROI",
        summary: "Design KPIs, alert logic, and executive views for agronomic programs.",
        keyPoints: ["KPI frameworks", "Alert automation", "Stakeholder reporting"],
        languages: {
          en: {
            title: "Dashboards that Drive ROI",
            summary:
              "Define KPIs, design alerting, and build stakeholder views that connect agronomy actions to ROI.",
            content:
              "" +
              "\n- Align KPIs with agronomic objectives (yield, input efficiency, sustainability)." +
              "\n- Automate alerts tied to thresholds and predictive models." +
              "\n- Provide multilingual narratives for board and cooperative updates.",
          },
          ar: {
            title: "لوحات تحليلات تحقق العائد",
            summary:
              "تحديد مؤشرات الأداء، تصميم التنبيهات، وبناء عروض توضح تأثير القرارات الزراعية على العائد.",
            content:
              "" +
              "\n- مواءمة مؤشرات الأداء مع أهداف الزراعة (الغلة، كفاءة المدخلات، الاستدامة)." +
              "\n- أتمتة التنبيهات المرتبطة بالعتبات والنماذج التنبؤية." +
              "\n- تقديم روايات متعددة اللغات لتقارير مجلس الإدارة والتعاونيات.",
          },
          fr: {
            title: "Tableaux de bord générateurs de ROI",
            summary:
              "Définir les KPI, automatiser les alertes et relier les décisions agronomiques à la valeur économique.",
            content:
              "" +
              "\n- Aligner les KPI sur les objectifs agronomiques (rendement, efficacité des intrants, durabilité)." +
              "\n- Automatiser les alertes liées aux seuils et modèles prédictifs." +
              "\n- Fournir des récits multilingues pour les rapports directionnels.",
          },
        },
      },
    ],
  },
  {
    slug: "remote-sensing",
    title: "Remote Sensing",
    tagline: "From drone mosaics to hyperspectral analytics",
    description:
      "Capture aerial data, process imagery, and translate spectral signatures into agronomic interventions.",
    icon: "ScanLine",
    focusAreas: ["Drone operations", "Hyperspectral processing", "Ground truthing", "Change detection"],
    languages: {
      en: {
        title: "Remote Sensing",
        description: "Plan flights, process imagery, and extract spectral features for agronomy teams.",
      },
      ar: {
        title: "الاستشعار عن بعد",
        description: "تخطيط الرحلات الجوية، معالجة الصور، واستخراج الميزات الطيفية للفرق الزراعية.",
      },
      fr: {
        title: "Télédétection",
        description: "Planifier les vols, traiter les images et extraire les signatures spectrales pour l'agronomie.",
      },
    },
    articles: [
      {
        id: "drone-flight-plans",
        title: "Drone Flight Planning",
        summary: "Mission templates, compliance checklists, and data quality controls for aerial surveys.",
        keyPoints: ["Regulatory prep", "Flight automation", "Imagery QA"],
        languages: {
          en: {
            title: "Drone Flight Planning",
            summary:
              "Design efficient drone missions, ensure compliance, and capture consistent imagery for analytics.",
            content:
              "" +
              "\n- Use overlapping flight lines (70/80) and maintain GSD under 3 cm for scouting." +
              "\n- Sync weather windows with phenological stages for comparative analytics." +
              "\n- Apply radiometric calibration panels for multispectral payloads.",
          },
          ar: {
            title: "تخطيط رحلات الطائرات بدون طيار",
            summary:
              "تصميم مهام فعالة، ضمان الامتثال، والتقاط صور متسقة للتحليلات." ,
            content:
              "" +
              "\n- استخدام خطوط طيران متداخلة (70/80) والحفاظ على دقة أرضية أقل من 3 سم للاستكشاف." +
              "\n- مزامنة نوافذ الطقس مع مراحل النمو لإجراء مقارنات دقيقة." +
              "\n- تطبيق معايرة إشعاعية للحمولات متعددة الأطياف." ,
          },
          fr: {
            title: "Planification de vols de drones",
            summary:
              "Concevoir des missions efficaces, assurer la conformité et garantir la qualité des images." ,
            content:
              "" +
              "\n- Tracer des lignes de vol chevauchantes (70/80) et maintenir une résolution <3 cm." +
              "\n- Synchroniser les fenêtres météo avec les stades phénologiques." +
              "\n- Utiliser des panneaux de calibration radiométrique pour les capteurs multispectraux." ,
          },
        },
      },
      {
        id: "spectral-analytics",
        title: "Spectral Analytics for Crop Stress",
        summary: "Interpret hyperspectral indices and thermal signatures to target interventions.",
        keyPoints: ["Hyperspectral indices", "Thermal stress mapping", "Prescription feedback"],
        languages: {
          en: {
            title: "Spectral Analytics for Crop Stress",
            summary:
              "Analyze hyperspectral signatures and thermal data to identify stress before it becomes visible.",
            content:
              "" +
              "\n- Track red-edge shifts to quantify nitrogen variability." +
              "\n- Use thermal maps to correlate canopy temperature with irrigation status." +
              "\n- Deliver corrective actions to farm management systems with geolocated context.",
          },
          ar: {
            title: "تحليلات طيفية لاجهاد المحاصيل",
            summary:
              "تحليل التغير في الحافة الحمراء والبيانات الحرارية للكشف المبكر عن الإجهاد." ,
            content:
              "" +
              "\n- تتبع انزياح الحافة الحمراء لقياس تباين النيتروجين." +
              "\n- استخدام الخرائط الحرارية لربط درجة حرارة المظلة بحالة الري." +
              "\n- إرسال إجراءات تصحيحية إلى أنظمة إدارة المزارع مع سياق جغرافي." ,
          },
          fr: {
            title: "Analytique spectrale du stress des cultures",
            summary:
              "Analyser les signatures hyperspectrales et thermiques pour détecter les stress précoces." ,
            content:
              "" +
              "\n- Suivre les décalages du red-edge pour estimer la variabilité azotée." +
              "\n- Exploiter les cartes thermiques pour relier température du couvert et irrigation." +
              "\n- Diffuser les actions correctives aux systèmes de gestion des exploitations." ,
          },
        },
      },
    ],
  },
]

export function getKnowledgeCategory(slug: string) {
  return knowledgeCategories.find((category) => category.slug === slug)
}

export function getArticle(categorySlug: string, articleId: string) {
  return getKnowledgeCategory(categorySlug)?.articles.find((article) => article.id === articleId)
}
