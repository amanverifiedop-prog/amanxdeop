import {
  AppState,
  Chapter,
  ExamDateEntry,
  StudentProfile,
  SubjectConfig,
  SubjectId,
} from '../types/tracker';

export const STORAGE_KEY = 'cbse_class12_2027_tracker_v1';

export const SUBJECT_ORDER: SubjectId[] = ['physics', 'chemistry', 'biology', 'pe'];

export const COLOR_SWATCHES = [
  { name: 'Cyan', hex: '#06B6D4' },
  { name: 'Violet', hex: '#8B5CF6' },
  { name: 'Emerald', hex: '#10B981' },
  { name: 'Amber', hex: '#F59E0B' },
  { name: 'Blue', hex: '#3B82F6' },
  { name: 'Rose', hex: '#F43F5E' },
  { name: 'Indigo', hex: '#6366F1' },
  { name: 'Teal', hex: '#14B8A6' },
];

export const DEFAULT_SUBJECTS: Record<SubjectId, SubjectConfig> = {
  physics: {
    id: 'physics',
    name: 'Physics',
    shortName: 'Physics',
    code: '042',
    theoryMarks: 70,
    practicalMarks: 30,
    color: '#06B6D4',
  },
  chemistry: {
    id: 'chemistry',
    name: 'Chemistry',
    shortName: 'Chemistry',
    code: '043',
    theoryMarks: 70,
    practicalMarks: 30,
    color: '#8B5CF6',
  },
  biology: {
    id: 'biology',
    name: 'Biology',
    shortName: 'Biology',
    code: '044',
    theoryMarks: 70,
    practicalMarks: 30,
    color: '#10B981',
  },
  pe: {
    id: 'pe',
    name: 'Physical Education',
    shortName: 'Phy. Ed.',
    code: '048',
    theoryMarks: 70,
    practicalMarks: 30,
    color: '#F59E0B',
  },
};

export const DEFAULT_PROFILE: StudentProfile = {
  name: 'Class 12 Scholar',
  school: 'CBSE Senior Secondary School',
  board: 'CBSE',
  className: 'Class 12th',
  stream: 'Science (PCB)',
  examYear: 2027,
  targetPercentage: 95,
  dailyGoalHours: 6,
  weeklyGoalHours: 40,
  weeklyChapterTarget: 3,
  personalGoalNote: 'Master NCERT line-by-line, solve 10 years of CBSE PYQs, and complete 3 full revisions before February 2027.',
};

export const DEFAULT_EXAM_DATES: ExamDateEntry[] = [
  {
    id: 'exam-physics',
    subjectId: 'physics',
    subjectName: 'Physics',
    subjectCode: '042',
    date: '2027-02-16',
    time: '10:30 AM – 01:30 PM',
    venueOrNotes: 'First Board Exam · Theory 70 Marks',
  },
  {
    id: 'exam-pe',
    subjectId: 'pe',
    subjectName: 'Physical Education',
    subjectCode: '048',
    date: '2027-02-18',
    time: '10:30 AM – 01:30 PM',
    venueOrNotes: 'Theory 70 Marks · 1 Day Gap After Physics',
  },
  {
    id: 'exam-chemistry',
    subjectId: 'chemistry',
    subjectName: 'Chemistry',
    subjectCode: '043',
    date: '2027-02-27',
    time: '10:30 AM – 01:30 PM',
    venueOrNotes: 'Theory 70 Marks · Physical, Inorganic & Organic',
  },
  {
    id: 'exam-biology',
    subjectId: 'biology',
    subjectName: 'Biology',
    subjectCode: '044',
    date: '2027-03-25',
    time: '10:30 AM – 01:30 PM',
    venueOrNotes: 'Theory 70 Marks · Genetics, Biotech & Ecology',
  },
];

export const MOTIVATIONAL_QUOTES: { text: string; author: string }[] = [
  { text: 'Success in board exams comes from consistent daily NCERT revision, not last-minute cramming.', author: 'Exam Strategy' },
  { text: 'Every solved PYQ removes one surprise from the 2027 examination hall.', author: 'Board Prep Principle' },
  { text: 'Clarity in fundamentals turns tough numericals into guaranteed marks.', author: 'Physics Maxim' },
  { text: 'Master the mechanisms and named reactions once; revise them three times.', author: 'Chemistry Maxim' },
  { text: 'In Biology, every NCERT diagram and bold line is a potential 3-mark answer.', author: 'Biology Maxim' },
  { text: 'Discipline today builds calm confidence on 16 February 2027.', author: 'Daily Focus' },
  { text: 'Small, tracked progress every single day compounds into a 95%+ scorecard.', author: 'Consistency Rule' },
  { text: 'Test your recall actively—close the book, write the derivation, then verify.', author: 'Active Recall' },
];

interface RawChapterSeed {
  title: string;
  unit: string;
  marksWeightage: number;
  subtopics: string[];
}

function buildChapters(subjectId: SubjectId, seeds: RawChapterSeed[]): Chapter[] {
  return seeds.map((seed, idx) => ({
    id: `${subjectId}-ch-${idx + 1}`,
    subjectId,
    order: idx + 1,
    title: seed.title,
    unit: seed.unit,
    marksWeightage: seed.marksWeightage,
    subtopics: seed.subtopics.map((topic, tIdx) => ({
      id: `${subjectId}-ch-${idx + 1}-t-${tIdx + 1}`,
      title: topic,
      completed: false,
    })),
    progress: 0,
    ncertRead: false,
    lectureDone: false,
    revision1: false,
    revision2: false,
    revision3: false,
    pyqDone: false,
    mockTestDone: false,
    practiceCount: 0,
    revisionNotes: '',
    weakTopicNotes: '',
    isWeak: false,
    revisionDueDate: '',
    lastStudiedAt: null,
    lastRevisedAt: null,
    completedAt: null,
  }));
}

// Verified against rationalized CBSE Class 12 Curriculum (2026-27)
const PHYSICS_SEEDS: RawChapterSeed[] = [
  {
    title: 'Electric Charges and Fields',
    unit: 'Unit I: Electrostatics',
    marksWeightage: 6,
    subtopics: [
      'Electric charges, conservation and quantisation of charge',
      'Coulomb’s law and force between multiple charges (superposition)',
      'Continuous charge distribution',
      'Electric field, field lines, electric dipole and torque in uniform field',
      'Electric flux & Gauss’s theorem (infinite wire, plane sheet, thin spherical shell)',
    ],
  },
  {
    title: 'Electrostatic Potential and Capacitance',
    unit: 'Unit I: Electrostatics',
    marksWeightage: 5,
    subtopics: [
      'Electric potential and potential difference (point charge, dipole, system)',
      'Equipotential surfaces and electrostatic potential energy',
      'Conductors, insulators, free and bound charges; dielectrics and polarisation',
      'Capacitors, series and parallel combinations',
      'Parallel plate capacitor with and without dielectric; energy stored',
    ],
  },
  {
    title: 'Current Electricity',
    unit: 'Unit II: Current Electricity',
    marksWeightage: 5,
    subtopics: [
      'Electric current, drift velocity, mobility and relation with current',
      'Ohm’s law, V-I characteristics (linear & non-linear), resistivity and conductivity',
      'Temperature dependence of resistance',
      'Internal resistance, EMF and potential difference of a cell; series & parallel cells',
      'Kirchhoff’s rules and Wheatstone bridge',
    ],
  },
  {
    title: 'Moving Charges and Magnetism',
    unit: 'Unit III: Magnetic Effects of Current',
    marksWeightage: 6,
    subtopics: [
      'Concept of magnetic field & Oersted’s experiment',
      'Biot-Savart law and application to current-carrying circular loop',
      'Ampere’s circuital law: infinitely long straight wire & solenoid (qualitative)',
      'Force on moving charge in uniform B and E fields; force on current-carrying conductor',
      'Force between two parallel conductors (definition of ampere) & torque on current loop',
      'Moving coil galvanometer: current sensitivity and conversion to ammeter/voltmeter',
    ],
  },
  {
    title: 'Magnetism and Matter',
    unit: 'Unit III: Magnetic Effects of Current',
    marksWeightage: 3,
    subtopics: [
      'Bar magnet as equivalent solenoid (qualitative); magnetic field along axis & equator',
      'Torque on a magnetic dipole in uniform magnetic field; magnetic field lines',
      'Magnetic properties: Para-, dia- and ferromagnetic substances with examples',
      'Magnetisation of materials & effect of temperature (Curie’s law)',
    ],
  },
  {
    title: 'Electromagnetic Induction',
    unit: 'Unit IV: EMI and AC',
    marksWeightage: 4,
    subtopics: [
      'Faraday’s laws of electromagnetic induction',
      'Induced EMF and current',
      'Lenz’s law and conservation of energy',
      'Self induction and mutual induction (solenoids)',
    ],
  },
  {
    title: 'Alternating Current',
    unit: 'Unit IV: EMI and AC',
    marksWeightage: 4,
    subtopics: [
      'Alternating currents, peak and RMS value of AC/voltage',
      'Reactance and impedance in AC circuits',
      'LCR series circuit, phasor diagram and resonance',
      'Power in AC circuits, power factor and wattless current',
      'AC generator and Transformer',
    ],
  },
  {
    title: 'Electromagnetic Waves',
    unit: 'Unit V: Electromagnetic Waves',
    marksWeightage: 3,
    subtopics: [
      'Basic idea of displacement current',
      'Electromagnetic waves, characteristics and transverse nature',
      'Electromagnetic spectrum (radio to gamma rays) and elementary uses',
    ],
  },
  {
    title: 'Ray Optics and Optical Instruments',
    unit: 'Unit VI: Optics',
    marksWeightage: 9,
    subtopics: [
      'Reflection of light, spherical mirrors and mirror formula',
      'Refraction of light, total internal reflection and optical fibres',
      'Refraction at spherical surfaces, thin lens formula & lens maker’s formula',
      'Magnification, power of a lens & combination of thin lenses in contact',
      'Refraction through a prism and minimum deviation',
      'Microscopes and astronomical telescopes (reflecting & refracting) magnifying power',
    ],
  },
  {
    title: 'Wave Optics',
    unit: 'Unit VI: Optics',
    marksWeightage: 6,
    subtopics: [
      'Wavefront and Huygens’ principle',
      'Proof of laws of reflection and refraction using Huygens’ principle',
      'Interference, Young’s double slit experiment & fringe width expression',
      'Coherent sources and sustained interference of light',
      'Diffraction due to a single slit and width of central maximum',
    ],
  },
  {
    title: 'Dual Nature of Radiation and Matter',
    unit: 'Unit VII: Dual Nature',
    marksWeightage: 4,
    subtopics: [
      'Dual nature of radiation & Photoelectric effect (Hertz & Lenard’s observations)',
      'Einstein’s photoelectric equation and particle nature of light',
      'Experimental study of photoelectric effect (stopping potential, threshold frequency)',
      'Matter waves, wave nature of particles and de-Broglie relation',
    ],
  },
  {
    title: 'Atoms',
    unit: 'Unit VIII: Atoms and Nuclei',
    marksWeightage: 4,
    subtopics: [
      'Alpha-particle scattering experiment & Rutherford’s nuclear model',
      'Bohr model of hydrogen atom (radius, velocity and energy levels)',
      'Hydrogen line spectra (Lyman, Balmer, Paschen series — qualitative)',
    ],
  },
  {
    title: 'Nuclei',
    unit: 'Unit VIII: Atoms and Nuclei',
    marksWeightage: 4,
    subtopics: [
      'Composition and size of nucleus; nuclear density',
      'Nuclear force and its characteristics',
      'Mass-energy relation, mass defect and binding energy per nucleon curve',
      'Nuclear fission and nuclear fusion',
    ],
  },
  {
    title: 'Semiconductor Electronics',
    unit: 'Unit IX: Electronic Devices',
    marksWeightage: 7,
    subtopics: [
      'Energy bands in conductors, semiconductors and insulators (qualitative)',
      'Intrinsic and extrinsic semiconductors (p-type and n-type)',
      'p-n junction formation, depletion layer and barrier potential',
      'Semiconductor diode: I-V characteristics in forward and reverse bias',
      'Application of junction diode as half-wave and full-wave rectifier',
    ],
  },
];

// Verified against rationalized CBSE Class 12 Chemistry Curriculum (2026-27)
const CHEMISTRY_SEEDS: RawChapterSeed[] = [
  {
    title: 'Solutions',
    unit: 'Unit I: Physical Chemistry',
    marksWeightage: 7,
    subtopics: [
      'Types of solutions & expressing concentration (molarity, molality, mole fraction)',
      'Solubility of gases in liquids (Henry’s law) and solid solutions',
      'Raoult’s law; ideal and non-ideal solutions (positive/negative deviations)',
      'Colligative properties: vapour pressure lowering, boiling elevation, freezing depression, osmotic pressure',
      'Determination of molecular masses & abnormal molecular mass (van’t Hoff factor)',
    ],
  },
  {
    title: 'Electrochemistry',
    unit: 'Unit II: Physical Chemistry',
    marksWeightage: 9,
    subtopics: [
      'Redox reactions, Galvanic cells, EMF and standard electrode potential',
      'Nernst equation and its application to chemical cells',
      'Relation between Gibbs energy change and EMF of a cell',
      'Conductance in electrolytic solutions, specific & molar conductivity, Kohlrausch’s law',
      'Electrolysis, Faraday’s laws (elementary), dry cell, lead accumulator, fuel cells & corrosion (as per NCERT)',
    ],
  },
  {
    title: 'Chemical Kinetics',
    unit: 'Unit III: Physical Chemistry',
    marksWeightage: 7,
    subtopics: [
      'Rate of reaction (average and instantaneous) & factors affecting rate',
      'Order and molecularity of a reaction; rate law and specific rate constant',
      'Integrated rate equations and half-life for zero and first-order reactions',
      'Collision theory (elementary idea, no mathematical treatment)',
      'Activation energy and Arrhenius equation',
    ],
  },
  {
    title: 'The d- and f-Block Elements',
    unit: 'Unit IV: Inorganic Chemistry',
    marksWeightage: 7,
    subtopics: [
      'Electronic configuration, occurrence and general characteristics of transition metals',
      'First-row trends: metallic character, ionisation enthalpy, oxidation states, ionic radii',
      'Colour, catalytic property, magnetic properties, interstitial compounds & alloys',
      'Preparation and properties of K2Cr2O7 and KMnO4',
      'Lanthanoids: configuration, oxidation states, reactivity & lanthanoid contraction',
      'Actinoids: configuration, oxidation states & comparison with lanthanoids',
    ],
  },
  {
    title: 'Coordination Compounds',
    unit: 'Unit V: Inorganic Chemistry',
    marksWeightage: 7,
    subtopics: [
      'Werner’s theory, ligands, coordination number, colour, magnetic properties and shapes',
      'IUPAC nomenclature of mononuclear coordination compounds',
      'Isomerism (structural and stereoisomerism)',
      'Bonding: Valence Bond Theory (VBT) and Crystal Field Theory (CFT)',
      'Importance in qualitative analysis, extraction of metals and biological systems',
    ],
  },
  {
    title: 'Haloalkanes and Haloarenes',
    unit: 'Unit VI: Organic Chemistry',
    marksWeightage: 6,
    subtopics: [
      'Haloalkanes: nomenclature, nature of C–X bond, physical & chemical properties',
      'Optical rotation and mechanisms of SN1 and SN2 reactions',
      'Haloarenes: nature of C–X bond and electrophilic substitution (directive influence)',
      'Uses and environmental effects of dichloromethane, trichloromethane, tetrachloromethane, iodoform, freons, DDT',
    ],
  },
  {
    title: 'Alcohols, Phenols and Ethers',
    unit: 'Unit VII: Organic Chemistry',
    marksWeightage: 6,
    subtopics: [
      'Alcohols: nomenclature, preparation, properties of primary alcohols & dehydration mechanism',
      'Identification of primary, secondary and tertiary alcohols (Lucas test); methanol & ethanol',
      'Phenols: nomenclature, preparation, acidic nature & electrophilic substitution reactions',
      'Ethers: nomenclature, Williamson synthesis, physical & chemical properties',
    ],
  },
  {
    title: 'Aldehydes, Ketones and Carboxylic Acids',
    unit: 'Unit VIII: Organic Chemistry',
    marksWeightage: 8,
    subtopics: [
      'Aldehydes & Ketones: nomenclature, nature of carbonyl group, preparation methods',
      'Mechanism of nucleophilic addition, Aldol condensation, Cannizzaro reaction',
      'Reactivity of alpha hydrogen in aldehydes; Tollens’ & Fehling’s tests',
      'Carboxylic Acids: nomenclature, acidic nature, preparation & chemical properties',
    ],
  },
  {
    title: 'Amines',
    unit: 'Unit IX: Organic Chemistry',
    marksWeightage: 6,
    subtopics: [
      'Amines: nomenclature, classification, structure & preparation (Gabriel phthalimide, Hoffmann bromamide)',
      'Basic character, physical & chemical properties; identification of 1°, 2° and 3° amines (Hinsberg)',
      'Diazonium salts: preparation, chemical reactions & importance in synthetic organic chemistry',
    ],
  },
  {
    title: 'Biomolecules',
    unit: 'Unit X: Organic Chemistry',
    marksWeightage: 7,
    subtopics: [
      'Carbohydrates: aldoses/ketoses, glucose & fructose (D-L configuration), sucrose, lactose, maltose, starch, cellulose, glycogen',
      'Proteins: alpha-amino acids, peptide bond, polypeptides, 1°/2°/3°/4° structures, denaturation & enzymes',
      'Hormones (elementary idea excluding structure)',
      'Vitamins: classification and functions',
      'Nucleic Acids: DNA and RNA composition and double helix structure',
    ],
  },
];

// Verified against rationalized CBSE Class 12 Biology Curriculum (2026-27)
const BIOLOGY_SEEDS: RawChapterSeed[] = [
  {
    title: 'Sexual Reproduction in Flowering Plants',
    unit: 'Unit VI: Reproduction',
    marksWeightage: 6,
    subtopics: [
      'Flower structure; development of male and female gametophytes',
      'Pollination: types, agencies and examples; outbreeding devices',
      'Pollen-pistil interaction and double fertilization',
      'Post-fertilization events: endosperm & embryo development, seed and fruit formation',
      'Special modes: apomixis, parthenocarpy, polyembryony',
    ],
  },
  {
    title: 'Human Reproduction',
    unit: 'Unit VI: Reproduction',
    marksWeightage: 6,
    subtopics: [
      'Male and female reproductive systems; microscopic anatomy of testis and ovary',
      'Gametogenesis: spermatogenesis and oogenesis',
      'Menstrual cycle and hormonal regulation',
      'Fertilization, embryo development up to blastocyst, implantation',
      'Pregnancy, placenta formation, parturition and lactation',
    ],
  },
  {
    title: 'Reproductive Health',
    unit: 'Unit VI: Reproduction',
    marksWeightage: 4,
    subtopics: [
      'Need for reproductive health and prevention of Sexually Transmitted Infections (STIs)',
      'Birth control: need and methods (natural, barrier, IUDs, oral, surgical)',
      'Medical Termination of Pregnancy (MTP) & Amniocentesis',
      'Infertility and Assisted Reproductive Technologies (IVF, ZIFT, GIFT)',
    ],
  },
  {
    title: 'Principles of Inheritance and Variation',
    unit: 'Unit VII: Genetics and Evolution',
    marksWeightage: 8,
    subtopics: [
      'Mendelian inheritance; deviations (incomplete dominance, co-dominance, multiple alleles, pleiotropy)',
      'Polygenic inheritance & chromosomal theory of inheritance',
      'Linkage and crossing over (Morgan’s Drosophila experiments)',
      'Sex determination in humans, birds and honey bee',
      'Sex-linked inheritance (haemophilia, colour blindness) & Mendelian disorders (thalassemia)',
      'Chromosomal disorders: Down’s, Turner’s and Klinefelter’s syndromes',
    ],
  },
  {
    title: 'Molecular Basis of Inheritance',
    unit: 'Unit VII: Genetics and Evolution',
    marksWeightage: 7,
    subtopics: [
      'Search for genetic material and DNA as genetic material; structure of DNA & RNA',
      'DNA packaging and DNA replication (Meselson & Stahl experiment)',
      'Central dogma, transcription, genetic code and translation',
      'Regulation of gene expression: Lac operon',
      'Human Genome Project (goals & salient features) and DNA fingerprinting',
    ],
  },
  {
    title: 'Evolution',
    unit: 'Unit VII: Genetics and Evolution',
    marksWeightage: 5,
    subtopics: [
      'Origin of life (Oparin-Haldane & Miller’s experiment)',
      'Biological evolution and evidences (paleontology, comparative anatomy, embryology, molecular)',
      'Darwin’s contribution, modern synthetic theory, mechanism of evolution (mutation, natural selection)',
      'Types of natural selection, gene flow, genetic drift & Hardy-Weinberg principle',
      'Adaptive radiation and human evolution',
    ],
  },
  {
    title: 'Human Health and Disease',
    unit: 'Unit VIII: Biology and Human Welfare',
    marksWeightage: 7,
    subtopics: [
      'Pathogens & parasites causing human diseases (malaria, dengue, chikungunya, filariasis, ascariasis, typhoid, pneumonia, common cold, amoebiasis, ringworm)',
      'Basic concepts of immunology: innate & acquired immunity, antibodies, vaccination',
      'Allergies, autoimmunity, Cancer, HIV and AIDS',
      'Adolescence: drug and alcohol abuse',
    ],
  },
  {
    title: 'Microbes in Human Welfare',
    unit: 'Unit VIII: Biology and Human Welfare',
    marksWeightage: 5,
    subtopics: [
      'Microbes in household food processing and industrial production (fermented beverages, antibiotics, chemicals)',
      'Microbes in sewage treatment (primary & secondary)',
      'Microbes in production of biogas',
      'Microbes as biocontrol agents (Bt, Trichoderma, Baculoviruses) and biofertilizers',
    ],
  },
  {
    title: 'Biotechnology: Principles and Processes',
    unit: 'Unit IX: Biotechnology',
    marksWeightage: 6,
    subtopics: [
      'Genetic Engineering (Recombinant DNA Technology)',
      'Tools of rDNA technology: restriction enzymes, cloning vectors (pBR322), competent host',
      'Processes: isolation of DNA, gel electrophoresis, PCR amplification, bioreactors & downstream processing',
    ],
  },
  {
    title: 'Biotechnology and its Applications',
    unit: 'Unit IX: Biotechnology',
    marksWeightage: 6,
    subtopics: [
      'Applications in agriculture: Bt cotton, pest-resistant plants (RNA interference)',
      'Applications in medicine: human insulin (Humulin), gene therapy (ADA deficiency), molecular diagnosis (ELISA, PCR)',
      'Transgenic animals and ethical issues (biopiracy and patents)',
    ],
  },
  {
    title: 'Organisms and Populations',
    unit: 'Unit X: Ecology and Environment',
    marksWeightage: 4,
    subtopics: [
      'Population attributes: birth rate, death rate, sex ratio, age pyramids',
      'Population growth: exponential and logistic growth models',
      'Population interactions: mutualism, competition, predation, parasitism, commensalism, amensalism',
    ],
  },
  {
    title: 'Ecosystem',
    unit: 'Unit X: Ecology and Environment',
    marksWeightage: 3,
    subtopics: [
      'Ecosystem patterns, components and productivity (GPP, NPP)',
      'Decomposition steps and factors affecting decomposition',
      'Energy flow (10% law) and ecological pyramids (number, biomass, energy)',
    ],
  },
  {
    title: 'Biodiversity and Conservation',
    unit: 'Unit X: Ecology and Environment',
    marksWeightage: 3,
    subtopics: [
      'Concept and patterns of biodiversity (latitudinal gradients, species-area relationship)',
      'Importance of biodiversity & loss of biodiversity (Evil Quartet)',
      'Biodiversity conservation: hotspots, endangered organisms, Red Data Book, sacred groves',
      'In-situ (biosphere reserves, national parks, sanctuaries) & Ex-situ conservation',
    ],
  },
];

// Verified against rationalized CBSE Class 12 Physical Education Curriculum (2026-27)
const PE_SEEDS: RawChapterSeed[] = [
  {
    title: 'Management of Sporting Events',
    unit: 'Unit I',
    marksWeightage: 7,
    subtopics: [
      'Functions of Sports Events Management (Planning, Organising, Staffing, Directing, Controlling)',
      'Various Committees and their responsibilities (Pre, During and Post)',
      'Fixtures & procedures: Knock-Out (Bye & Seeding) and League (Staircase & Cyclic)',
      'Intramural & Extramural tournaments: meaning, objectives and significance',
      'Community Sports Programs (Sports Day, Health Run, Run for Fun, Run for Unity)',
    ],
  },
  {
    title: 'Children and Women in Sports',
    unit: 'Unit II',
    marksWeightage: 7,
    subtopics: [
      'Exercise guidelines of WHO for different age groups',
      'Common postural deformities (Knock Knees, Flat Foot, Round Shoulders, Lordosis, Kyphosis, Scoliosis, Bow Legs) & corrective measures',
      'Women’s participation in sports: physical, psychological and social benefits',
      'Special considerations: Menarche and Menstrual Dysfunction',
      'Female Athlete Triad (Osteoporosis, Amenorrhea, Eating Disorders)',
    ],
  },
  {
    title: 'Yoga as Preventive Measure for Lifestyle Disease',
    unit: 'Unit III',
    marksWeightage: 7,
    subtopics: [
      'Obesity: Procedure, benefits & contraindications of prescribed Asanas',
      'Diabetes: Procedure, benefits & contraindications of prescribed Asanas',
      'Asthma: Procedure, benefits & contraindications of prescribed Asanas & Pranayama',
      'Hypertension: Procedure, benefits & contraindications of prescribed Asanas',
      'Back Pain and Arthritis: Procedure, benefits & contraindications of prescribed Asanas',
    ],
  },
  {
    title: 'Physical Education and Sports for CWSN',
    unit: 'Unit IV',
    marksWeightage: 7,
    subtopics: [
      'Concept of Disability and Disorder; types of Disability (Intellectual & Physical)',
      'Organizations promoting Disability Sports (Special Olympics, Paralympics, Deaflympics)',
      'Advantages of physical activities for children with special needs',
      'Strategies to make physical activities accessible for CWSN',
    ],
  },
  {
    title: 'Sports and Nutrition',
    unit: 'Unit V',
    marksWeightage: 7,
    subtopics: [
      'Balanced diet and nutrition: Macro and Micro nutrients (meaning, sources, functions)',
      'Nutritive and Non-Nutritive components of diet',
      'Eating for weight control: healthy weight, pitfalls of dieting, food intolerance & food myths',
      'Importance of diet in sports: pre-, during- and post-competition requirements',
    ],
  },
  {
    title: 'Test and Measurement in Sports',
    unit: 'Unit VI',
    marksWeightage: 7,
    subtopics: [
      'Fitness Test – SAI Khelo India Fitness Test in School (Age 5–8 and 9–18 years)',
      'Measurement of Cardio-Vascular Fitness: Harvard Step Test & fitness index computation',
      'Computing Basal Metabolic Rate (BMR)',
      'Rikli and Jones Senior Citizen Fitness Test (6 test items & scoring)',
    ],
  },
  {
    title: 'Physiology and Injuries in Sports',
    unit: 'Unit VII',
    marksWeightage: 7,
    subtopics: [
      'Physiological factors determining components of physical fitness',
      'Effect of exercise on Muscular System and Cardio-Respiratory System',
      'Physiological changes due to aging',
      'Sports injuries classification: Soft tissue (abrasion, contusion, laceration, incision, sprain, strain) & Bone/Joint (dislocation, fractures)',
    ],
  },
  {
    title: 'Biomechanics and Sports',
    unit: 'Unit VIII',
    marksWeightage: 7,
    subtopics: [
      'Newton’s Laws of Motion and their application in sports',
      'Types of Levers and their application in sports',
      'Equilibrium (Dynamic & Static), Centre of Gravity and application in sports',
      'Friction and Sports; Projectile in Sports',
    ],
  },
  {
    title: 'Psychology and Sports',
    unit: 'Unit IX',
    marksWeightage: 7,
    subtopics: [
      'Personality: definition, types (Jung’s classification & Big Five Theory)',
      'Motivation: types (Intrinsic & Extrinsic) and techniques',
      'Exercise adherence: reasons, benefits and strategies for enhancing it',
      'Meaning, concept & types of Aggression in sports',
      'Psychological attributes in sports: Self-esteem, Mental imagery, Self-talk, Goal setting',
    ],
  },
  {
    title: 'Training in Sports',
    unit: 'Unit X',
    marksWeightage: 7,
    subtopics: [
      'Concept of Talent Identification and Talent Development in Sports',
      'Introduction to Sports Training Cycle: Micro, Meso and Macro Cycle',
      'Types & methods to develop Strength (Isometric, Isotonic, Isokinetic), Endurance (Continuous, Interval, Fartlek) & Speed (Acceleration, Pace)',
      'Types & methods to develop Flexibility and Coordinative Abilities',
      'Circuit Training: introduction and importance',
    ],
  },
];

export function createInitialChapters(): Chapter[] {
  return [
    ...buildChapters('physics', PHYSICS_SEEDS),
    ...buildChapters('chemistry', CHEMISTRY_SEEDS),
    ...buildChapters('biology', BIOLOGY_SEEDS),
    ...buildChapters('pe', PE_SEEDS),
  ];
}

export function createInitialAppState(): AppState {
  return {
    version: 1,
    profile: { ...DEFAULT_PROFILE },
    subjects: JSON.parse(JSON.stringify(DEFAULT_SUBJECTS)),
    chapters: createInitialChapters(),
    tests: [],
    examDates: JSON.parse(JSON.stringify(DEFAULT_EXAM_DATES)),
    tasks: [],
    studyLogs: [],
    settings: {
      theme: 'dark',
      staleRevisionDays: 10,
      pomodoro: {
        focusMinutes: 25,
        shortBreakMinutes: 5,
        longBreakMinutes: 15,
        soundEnabled: true,
      },
    },
    lastSavedAt: new Date().toISOString(),
  };
}
