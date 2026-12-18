import type { Category, Form } from "../types";

export interface MedicineEntry {
  /** Generic (INN) name, or the ingredients of a fixed combination. */
  name: string;
  ar: string;
  category: Category;
  strengths: string[];
  forms: Form[];
  /** Usually needs refrigerated storage. */
  fridge?: boolean;
  /** Controlled or semi-controlled in the UAE. */
  controlled?: boolean;
}

type Row = [string, string, Category, string, Form[], ("fridge" | "controlled")?];

// Common generic medicines dispensed in the UAE. Names are generics, not brands.
const ROWS: Row[] = [
  // Pain and fever
  ["Paracetamol", "باراسيتامول", "analgesic", "500 mg|650 mg|1 g|120 mg/5 ml|250 mg/5 ml", ["tablet", "oral_liquid", "other"]],
  ["Ibuprofen", "إيبوبروفين", "analgesic", "200 mg|400 mg|600 mg|100 mg/5 ml", ["tablet", "capsule", "oral_liquid"]],
  ["Diclofenac sodium", "ديكلوفيناك الصوديوم", "analgesic", "25 mg|50 mg|75 mg|100 mg SR|1% gel", ["tablet", "cream", "other"]],
  ["Diclofenac potassium", "ديكلوفيناك البوتاسيوم", "analgesic", "25 mg|50 mg", ["tablet", "sachet"]],
  ["Naproxen", "نابروكسين", "analgesic", "250 mg|500 mg|550 mg", ["tablet"]],
  ["Mefenamic acid", "حمض الميفيناميك", "analgesic", "250 mg|500 mg|50 mg/5 ml", ["capsule", "tablet", "oral_liquid"]],
  ["Celecoxib", "سيليكوكسيب", "analgesic", "100 mg|200 mg", ["capsule"]],
  ["Etoricoxib", "إيتوريكوكسيب", "analgesic", "60 mg|90 mg|120 mg", ["tablet"]],
  ["Meloxicam", "ميلوكسيكام", "analgesic", "7.5 mg|15 mg", ["tablet"]],
  ["Aspirin (low dose)", "أسبرين بجرعة منخفضة", "cardiovascular", "75 mg|81 mg|100 mg", ["tablet"]],
  ["Tramadol", "ترامادول", "analgesic", "50 mg|100 mg SR", ["capsule", "tablet"], "controlled"],
  ["Paracetamol + codeine", "باراسيتامول مع كوديين", "analgesic", "500 mg/8 mg|500 mg/30 mg", ["tablet"], "controlled"],
  ["Orphenadrine + paracetamol", "أورفينادرين مع باراسيتامول", "analgesic", "35 mg/450 mg", ["tablet"]],
  ["Methocarbamol", "ميثوكاربامول", "analgesic", "500 mg|750 mg", ["tablet"]],
  ["Sumatriptan", "سوماتريبتان", "neuro", "50 mg|100 mg", ["tablet"]],
  // Anti-infectives
  ["Amoxicillin", "أموكسيسيلين", "anti_infective", "250 mg|500 mg|125 mg/5 ml|250 mg/5 ml", ["capsule", "oral_liquid"]],
  ["Amoxicillin + clavulanic acid", "أموكسيسيلين مع حمض الكلافولانيك", "anti_infective", "375 mg|625 mg|1 g|228 mg/5 ml|457 mg/5 ml", ["tablet", "oral_liquid"]],
  ["Azithromycin", "أزيثرومايسين", "anti_infective", "250 mg|500 mg|200 mg/5 ml", ["tablet", "capsule", "oral_liquid"]],
  ["Clarithromycin", "كلاريثرومايسين", "anti_infective", "250 mg|500 mg|125 mg/5 ml", ["tablet", "oral_liquid"]],
  ["Cefuroxime", "سيفوروكسيم", "anti_infective", "250 mg|500 mg|125 mg/5 ml", ["tablet", "oral_liquid"]],
  ["Cefixime", "سيفيكسيم", "anti_infective", "200 mg|400 mg|100 mg/5 ml", ["tablet", "capsule", "oral_liquid"]],
  ["Cefalexin", "سيفالكسين", "anti_infective", "250 mg|500 mg|250 mg/5 ml", ["capsule", "oral_liquid"]],
  ["Cefdinir", "سيفدينير", "anti_infective", "300 mg|125 mg/5 ml", ["capsule", "oral_liquid"]],
  ["Ciprofloxacin", "سيبروفلوكساسين", "anti_infective", "250 mg|500 mg|750 mg|0.3% drops", ["tablet", "drops"]],
  ["Levofloxacin", "ليفوفلوكساسين", "anti_infective", "250 mg|500 mg|750 mg", ["tablet"]],
  ["Moxifloxacin", "موكسيفلوكساسين", "anti_infective", "400 mg|0.5% eye drops", ["tablet", "drops"]],
  ["Doxycycline", "دوكسيسيكلين", "anti_infective", "100 mg", ["capsule", "tablet"]],
  ["Metronidazole", "ميترونيدازول", "anti_infective", "250 mg|500 mg|200 mg/5 ml", ["tablet", "oral_liquid"]],
  ["Nitrofurantoin", "نيتروفورانتوين", "anti_infective", "50 mg|100 mg", ["capsule"]],
  ["Trimethoprim + sulfamethoxazole", "تريميثوبريم مع سلفاميثوكسازول", "anti_infective", "80/400 mg|160/800 mg", ["tablet", "oral_liquid"]],
  ["Clindamycin", "كليندامايسين", "anti_infective", "150 mg|300 mg|1% gel", ["capsule", "cream"]],
  ["Fluconazole", "فلوكونازول", "anti_infective", "50 mg|150 mg|200 mg", ["capsule"]],
  ["Terbinafine", "تيربينافين", "anti_infective", "250 mg|1% cream", ["tablet", "cream"]],
  ["Aciclovir", "أسيكلوفير", "anti_infective", "200 mg|400 mg|800 mg|5% cream", ["tablet", "cream"]],
  ["Valaciclovir", "فالاسيكلوفير", "anti_infective", "500 mg|1 g", ["tablet"]],
  ["Oseltamivir", "أوسيلتاميفير", "anti_infective", "30 mg|45 mg|75 mg", ["capsule"]],
  ["Albendazole", "ألبيندازول", "anti_infective", "200 mg|400 mg|100 mg/5 ml", ["tablet", "oral_liquid"]],
  ["Mebendazole", "ميبندازول", "anti_infective", "100 mg|500 mg", ["tablet"]],
  ["Fusidic acid", "حمض الفوسيديك", "dermatological", "2% cream|2% ointment", ["cream"]],
  ["Mupirocin", "موبيروسين", "dermatological", "2% ointment", ["cream"]],
  // Diabetes
  ["Metformin", "ميتفورمين", "diabetes", "500 mg|850 mg|1000 mg|500 mg XR|750 mg XR", ["tablet"]],
  ["Gliclazide", "جليكلازيد", "diabetes", "30 mg MR|60 mg MR|80 mg", ["tablet"]],
  ["Glimepiride", "جليميبيريد", "diabetes", "1 mg|2 mg|3 mg|4 mg", ["tablet"]],
  ["Sitagliptin", "سيتاجليبتين", "diabetes", "25 mg|50 mg|100 mg", ["tablet"]],
  ["Sitagliptin + metformin", "سيتاجليبتين مع ميتفورمين", "diabetes", "50/500 mg|50/850 mg|50/1000 mg", ["tablet"]],
  ["Vildagliptin", "فيلداجليبتين", "diabetes", "50 mg", ["tablet"]],
  ["Vildagliptin + metformin", "فيلداجليبتين مع ميتفورمين", "diabetes", "50/850 mg|50/1000 mg", ["tablet"]],
  ["Linagliptin", "ليناجليبتين", "diabetes", "5 mg", ["tablet"]],
  ["Empagliflozin", "إمباجليفلوزين", "diabetes", "10 mg|25 mg", ["tablet"]],
  ["Dapagliflozin", "داباجليفلوزين", "diabetes", "5 mg|10 mg", ["tablet"]],
  ["Pioglitazone", "بيوجليتازون", "diabetes", "15 mg|30 mg|45 mg", ["tablet"]],
  ["Insulin glargine", "إنسولين جلارجين", "diabetes", "100 units/ml|300 units/ml", ["injection_pen"], "fridge"],
  ["Insulin aspart", "إنسولين أسبارت", "diabetes", "100 units/ml", ["injection_pen"], "fridge"],
  ["Insulin lispro", "إنسولين ليسبرو", "diabetes", "100 units/ml|200 units/ml", ["injection_pen"], "fridge"],
  ["Insulin degludec", "إنسولين ديجلوديك", "diabetes", "100 units/ml|200 units/ml", ["injection_pen"], "fridge"],
  ["Insulin isophane + regular (premixed)", "إنسولين مختلط", "diabetes", "70/30 100 units/ml", ["injection_pen"], "fridge"],
  ["Liraglutide", "ليراجلوتايد", "diabetes", "6 mg/ml pen", ["injection_pen"], "fridge"],
  ["Semaglutide", "سيماجلوتايد", "diabetes", "0.25 mg|0.5 mg|1 mg|2 mg pen|3 mg|7 mg|14 mg tablet", ["injection_pen", "tablet"], "fridge"],
  ["Dulaglutide", "دولاجلوتايد", "diabetes", "0.75 mg|1.5 mg|3 mg|4.5 mg", ["injection_pen"], "fridge"],
  // Cardiovascular
  ["Amlodipine", "أملوديبين", "cardiovascular", "5 mg|10 mg", ["tablet"]],
  ["Amlodipine + valsartan", "أملوديبين مع فالسارتان", "cardiovascular", "5/80 mg|5/160 mg|10/160 mg", ["tablet"]],
  ["Atorvastatin", "أتورفاستاتين", "cardiovascular", "10 mg|20 mg|40 mg|80 mg", ["tablet"]],
  ["Rosuvastatin", "روسوفاستاتين", "cardiovascular", "5 mg|10 mg|20 mg|40 mg", ["tablet"]],
  ["Simvastatin", "سيمفاستاتين", "cardiovascular", "10 mg|20 mg|40 mg", ["tablet"]],
  ["Ezetimibe", "إيزيتيميب", "cardiovascular", "10 mg", ["tablet"]],
  ["Bisoprolol", "بيسوبرولول", "cardiovascular", "1.25 mg|2.5 mg|5 mg|10 mg", ["tablet"]],
  ["Atenolol", "أتينولول", "cardiovascular", "25 mg|50 mg|100 mg", ["tablet"]],
  ["Carvedilol", "كارفيديلول", "cardiovascular", "6.25 mg|12.5 mg|25 mg", ["tablet"]],
  ["Metoprolol", "ميتوبرولول", "cardiovascular", "25 mg|50 mg|100 mg", ["tablet"]],
  ["Losartan", "لوسارتان", "cardiovascular", "25 mg|50 mg|100 mg", ["tablet"]],
  ["Losartan + hydrochlorothiazide", "لوسارتان مع هيدروكلوروثيازيد", "cardiovascular", "50/12.5 mg|100/25 mg", ["tablet"]],
  ["Valsartan", "فالسارتان", "cardiovascular", "80 mg|160 mg|320 mg", ["tablet"]],
  ["Valsartan + hydrochlorothiazide", "فالسارتان مع هيدروكلوروثيازيد", "cardiovascular", "80/12.5 mg|160/12.5 mg|160/25 mg", ["tablet"]],
  ["Telmisartan", "تيلميسارتان", "cardiovascular", "20 mg|40 mg|80 mg", ["tablet"]],
  ["Candesartan", "كانديسارتان", "cardiovascular", "8 mg|16 mg|32 mg", ["tablet"]],
  ["Lisinopril", "ليسينوبريل", "cardiovascular", "5 mg|10 mg|20 mg", ["tablet"]],
  ["Perindopril", "بيريندوبريل", "cardiovascular", "4 mg|5 mg|8 mg|10 mg", ["tablet"]],
  ["Ramipril", "راميبريل", "cardiovascular", "2.5 mg|5 mg|10 mg", ["capsule", "tablet"]],
  ["Hydrochlorothiazide", "هيدروكلوروثيازيد", "cardiovascular", "12.5 mg|25 mg", ["tablet"]],
  ["Indapamide", "إندابامايد", "cardiovascular", "1.5 mg SR|2.5 mg", ["tablet"]],
  ["Furosemide", "فوروسيميد", "cardiovascular", "20 mg|40 mg", ["tablet"]],
  ["Spironolactone", "سبيرونولاكتون", "cardiovascular", "25 mg|50 mg|100 mg", ["tablet"]],
  ["Clopidogrel", "كلوبيدوجريل", "cardiovascular", "75 mg", ["tablet"]],
  ["Apixaban", "أبيكسابان", "cardiovascular", "2.5 mg|5 mg", ["tablet"]],
  ["Rivaroxaban", "ريفاروكسابان", "cardiovascular", "10 mg|15 mg|20 mg", ["tablet"]],
  ["Warfarin", "وارفارين", "cardiovascular", "1 mg|3 mg|5 mg", ["tablet"]],
  ["Isosorbide mononitrate", "أيزوسوربيد أحادي النترات", "cardiovascular", "20 mg|30 mg SR|60 mg SR", ["tablet"]],
  // Respiratory
  ["Salbutamol", "سالبوتامول", "respiratory", "100 mcg/dose|2 mg/5 ml|2.5 mg/2.5 ml nebules", ["inhaler", "oral_liquid", "other"]],
  ["Budesonide + formoterol", "بوديزونيد مع فورموتيرول", "respiratory", "80/4.5 mcg|160/4.5 mcg|320/9 mcg", ["inhaler"]],
  ["Fluticasone + salmeterol", "فلوتيكازون مع سالميتيرول", "respiratory", "100/50 mcg|250/50 mcg|500/50 mcg|125/25 mcg", ["inhaler"]],
  ["Fluticasone propionate", "بروبيونات الفلوتيكازون", "respiratory", "50 mcg nasal|125 mcg inhaler", ["inhaler", "other"]],
  ["Beclometasone", "بيكلوميثازون", "respiratory", "50 mcg|100 mcg|250 mcg", ["inhaler"]],
  ["Tiotropium", "تيوتروبيوم", "respiratory", "18 mcg|2.5 mcg", ["inhaler"]],
  ["Montelukast", "مونتيلوكاست", "respiratory", "4 mg|5 mg|10 mg", ["tablet", "sachet"]],
  ["Mometasone nasal spray", "بخاخ موميتازون الأنفي", "respiratory", "50 mcg/dose", ["other"]],
  ["Xylometazoline nasal", "زيلوميتازولين للأنف", "respiratory", "0.05%|0.1%", ["drops", "other"]],
  ["Dextromethorphan", "ديكستروميثورفان", "respiratory", "15 mg/5 ml", ["oral_liquid"]],
  ["Guaifenesin", "جوايفينيسين", "respiratory", "100 mg/5 ml", ["oral_liquid"]],
  ["Ambroxol", "أمبروكسول", "respiratory", "30 mg|15 mg/5 ml|30 mg/5 ml", ["tablet", "oral_liquid"]],
  ["Carbocisteine", "كاربوسيستين", "respiratory", "375 mg|250 mg/5 ml", ["capsule", "oral_liquid"]],
  // Gastro
  ["Omeprazole", "أوميبرازول", "gastro", "10 mg|20 mg|40 mg", ["capsule"]],
  ["Esomeprazole", "إيزوميبرازول", "gastro", "20 mg|40 mg", ["tablet", "capsule", "sachet"]],
  ["Pantoprazole", "بانتوبرازول", "gastro", "20 mg|40 mg", ["tablet"]],
  ["Lansoprazole", "لانسوبرازول", "gastro", "15 mg|30 mg", ["capsule"]],
  ["Rabeprazole", "رابيبرازول", "gastro", "10 mg|20 mg", ["tablet"]],
  ["Famotidine", "فاموتيدين", "gastro", "20 mg|40 mg", ["tablet"]],
  ["Domperidone", "دومبيريدون", "gastro", "10 mg|5 mg/5 ml", ["tablet", "oral_liquid"]],
  ["Metoclopramide", "ميتوكلوبراميد", "gastro", "10 mg", ["tablet"]],
  ["Ondansetron", "أوندانسيترون", "gastro", "4 mg|8 mg", ["tablet"]],
  ["Hyoscine butylbromide", "هيوسين بيوتيل بروميد", "gastro", "10 mg", ["tablet"]],
  ["Mebeverine", "ميبيفرين", "gastro", "135 mg|200 mg MR", ["tablet", "capsule"]],
  ["Loperamide", "لوبيراميد", "gastro", "2 mg", ["capsule", "tablet"]],
  ["Lactulose", "لاكتولوز", "gastro", "3.3 g/5 ml", ["oral_liquid"]],
  ["Macrogol (polyethylene glycol)", "ماكروجول", "gastro", "13.8 g sachet|10 g sachet", ["sachet"]],
  ["Bisacodyl", "بيساكوديل", "gastro", "5 mg|10 mg suppository", ["tablet", "other"]],
  ["Oral rehydration salts", "أملاح الإرواء الفموي", "gastro", "sachet", ["sachet"]],
  ["Simethicone", "سيميثيكون", "gastro", "40 mg|80 mg|40 mg/ml drops", ["tablet", "drops"]],
  ["Alginate antacid", "مضاد حموضة بالألجينات", "gastro", "suspension|chewable tablet", ["oral_liquid", "tablet"]],
  // Allergy
  ["Cetirizine", "سيتريزين", "allergy", "10 mg|5 mg/5 ml", ["tablet", "oral_liquid"]],
  ["Levocetirizine", "ليفوسيتريزين", "allergy", "5 mg|2.5 mg/5 ml", ["tablet", "oral_liquid"]],
  ["Loratadine", "لوراتادين", "allergy", "10 mg|5 mg/5 ml", ["tablet", "oral_liquid"]],
  ["Desloratadine", "ديسلوراتادين", "allergy", "5 mg|2.5 mg/5 ml", ["tablet", "oral_liquid"]],
  ["Fexofenadine", "فيكسوفينادين", "allergy", "120 mg|180 mg|30 mg/5 ml", ["tablet", "oral_liquid"]],
  ["Chlorphenamine", "كلورفينامين", "allergy", "4 mg|2 mg/5 ml", ["tablet", "oral_liquid"]],
  ["Prednisolone", "بريدنيزولون", "other", "5 mg|20 mg|15 mg/5 ml", ["tablet", "oral_liquid"]],
  ["Olopatadine eye drops", "قطرة أولوباتادين", "allergy", "0.1%|0.2%", ["drops"]],
  // Vitamins and supplements
  ["Vitamin D3 (colecalciferol)", "فيتامين د3", "vitamins", "1000 IU|5000 IU|50000 IU|400 IU/drop", ["capsule", "tablet", "drops"]],
  ["Folic acid", "حمض الفوليك", "vitamins", "400 mcg|5 mg", ["tablet"]],
  ["Ferrous sulfate", "كبريتات الحديدوز", "vitamins", "200 mg|325 mg", ["tablet"]],
  ["Ferrous fumarate", "فومارات الحديدوز", "vitamins", "200 mg|305 mg", ["tablet", "capsule"]],
  ["Calcium carbonate + vitamin D3", "كربونات الكالسيوم مع فيتامين د3", "vitamins", "600 mg/400 IU|1000 mg/880 IU", ["tablet"]],
  ["Vitamin B12 (cyanocobalamin)", "فيتامين ب12", "vitamins", "1000 mcg", ["tablet"]],
  ["Vitamin B complex", "مركّب فيتامين ب", "vitamins", "standard", ["tablet", "capsule"]],
  ["Multivitamin", "فيتامينات متعددة", "vitamins", "standard", ["tablet", "capsule", "oral_liquid"]],
  ["Omega-3 fatty acids", "أحماض أوميغا 3", "vitamins", "1000 mg", ["capsule"]],
  ["Zinc", "زنك", "vitamins", "20 mg|50 mg", ["tablet"]],
  ["Magnesium", "مغنيسيوم", "vitamins", "250 mg|400 mg", ["tablet"]],
  // Dermatological
  ["Hydrocortisone", "هيدروكورتيزون", "dermatological", "1% cream|1% ointment", ["cream"]],
  ["Betamethasone", "بيتاميثازون", "dermatological", "0.05% cream|0.1% cream", ["cream"]],
  ["Mometasone (topical)", "موميتازون للجلد", "dermatological", "0.1% cream|0.1% ointment", ["cream"]],
  ["Clotrimazole", "كلوتريمازول", "dermatological", "1% cream|100 mg vaginal|500 mg vaginal", ["cream", "other"]],
  ["Miconazole", "ميكونازول", "dermatological", "2% cream|2% oral gel", ["cream"]],
  ["Benzoyl peroxide", "بيروكسيد البنزويل", "dermatological", "2.5%|5%", ["cream"]],
  ["Adapalene", "أدابالين", "dermatological", "0.1% gel|0.3% gel", ["cream"]],
  ["Permethrin", "بيرمثرين", "dermatological", "5% cream|1% lotion", ["cream", "other"]],
  // Neuro and mental health
  ["Sertraline", "سيرترالين", "neuro", "50 mg|100 mg", ["tablet"]],
  ["Escitalopram", "إسيتالوبرام", "neuro", "5 mg|10 mg|20 mg", ["tablet"]],
  ["Fluoxetine", "فلوكسيتين", "neuro", "20 mg", ["capsule"]],
  ["Amitriptyline", "أميتريبتيلين", "neuro", "10 mg|25 mg", ["tablet"]],
  ["Levetiracetam", "ليفيتيراسيتام", "neuro", "250 mg|500 mg|750 mg|1000 mg|100 mg/ml", ["tablet", "oral_liquid"]],
  ["Carbamazepine", "كاربامازيبين", "neuro", "200 mg|200 mg CR|400 mg CR", ["tablet"]],
  ["Sodium valproate", "فالبروات الصوديوم", "neuro", "200 mg|500 mg|200 mg/5 ml", ["tablet", "oral_liquid"]],
  ["Lamotrigine", "لاموتريجين", "neuro", "25 mg|50 mg|100 mg", ["tablet"]],
  ["Gabapentin", "جابابنتين", "neuro", "100 mg|300 mg|400 mg|600 mg", ["capsule", "tablet"]],
  ["Pregabalin", "بريجابالين", "neuro", "25 mg|75 mg|150 mg|300 mg", ["capsule"], "controlled"],
  ["Diazepam", "ديازيبام", "neuro", "2 mg|5 mg|10 mg", ["tablet"], "controlled"],
  ["Alprazolam", "ألبرازولام", "neuro", "0.25 mg|0.5 mg|1 mg", ["tablet"], "controlled"],
  ["Clonazepam", "كلونازيبام", "neuro", "0.5 mg|2 mg", ["tablet"], "controlled"],
  ["Betahistine", "بيتاهيستين", "neuro", "8 mg|16 mg|24 mg", ["tablet"]],
  // Endocrine and other
  ["Levothyroxine", "ليفوثيروكسين", "other", "25 mcg|50 mcg|75 mcg|100 mcg|125 mcg", ["tablet"]],
  ["Carbimazole", "كاربيمازول", "other", "5 mg|20 mg", ["tablet"]],
  ["Allopurinol", "ألوبيورينول", "other", "100 mg|300 mg", ["tablet"]],
  ["Colchicine", "كولشيسين", "other", "0.5 mg|0.6 mg", ["tablet"]],
  ["Alendronic acid", "حمض الأليندرونيك", "other", "70 mg", ["tablet"]],
  ["Tamsulosin", "تامسولوسين", "other", "0.4 mg", ["capsule"]],
  ["Finasteride", "فيناستيريد", "other", "1 mg|5 mg", ["tablet"]],
  ["Solifenacin", "سوليفيناسين", "other", "5 mg|10 mg", ["tablet"]],
  ["Dydrogesterone", "ديدروجستيرون", "other", "10 mg", ["tablet"]],
  ["Cyclopentolate eye drops", "قطرة سايكلوبنتولات", "other", "0.5%|1%", ["drops"]],
  ["Latanoprost eye drops", "قطرة لاتانوبروست", "other", "0.005%", ["drops"], "fridge"],
  ["Timolol eye drops", "قطرة تيمولول", "other", "0.25%|0.5%", ["drops"]],
  ["Artificial tears (lubricating eye drops)", "دموع اصطناعية", "other", "standard", ["drops"]],
  ["Tobramycin eye drops", "قطرة توبرامايسين", "anti_infective", "0.3%", ["drops"]],
  ["Chloramphenicol eye drops", "قطرة كلورامفينيكول", "anti_infective", "0.5%|1% ointment", ["drops", "cream"]],
  ["Enoxaparin", "إينوكسابارين", "cardiovascular", "20 mg|40 mg|60 mg|80 mg prefilled syringe", ["other"]],
  ["Epinephrine auto-injector", "حاقن إبينفرين الذاتي", "allergy", "0.15 mg|0.3 mg", ["injection_pen"]],
];

export const MEDICINES: MedicineEntry[] = ROWS.map(([name, ar, category, strengths, forms, flag]) => ({
  name,
  ar,
  category,
  strengths: strengths.split("|"),
  forms,
  ...(flag === "fridge" ? { fridge: true } : {}),
  ...(flag === "controlled" ? { controlled: true } : {}),
}));

/** Lowercases, strips Latin and Arabic diacritics, and folds Arabic letter variants. */
export function normalize(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

const INDEX = MEDICINES.map((m) => ({ m, en: normalize(m.name), ar: normalize(m.ar) }));

/** Ranks prefix matches first, then word-start matches, then substring matches. */
export function searchMedicines(query: string, limit = 12): MedicineEntry[] {
  const q = normalize(query);
  if (!q) return [];
  const scored: [number, MedicineEntry][] = [];
  for (const { m, en, ar } of INDEX) {
    let score = 0;
    for (const t of [en, ar]) {
      if (t.startsWith(q)) score = Math.max(score, 3);
      else if (t.split(/[\s+()-]+/).some((w) => w.startsWith(q))) score = Math.max(score, 2);
      else if (t.includes(q)) score = Math.max(score, 1);
    }
    if (score) scored.push([score, m]);
  }
  return scored
    .sort((a, b) => b[0] - a[0] || a[1].name.localeCompare(b[1].name))
    .slice(0, limit)
    .map(([, m]) => m);
}

const BY_LENGTH = INDEX.slice().sort((a, b) => b.en.length - a.en.length);

/** Category of a medicine name, including names typed with a strength after the generic name. */
export function medicineCategory(name: string): Category {
  const n = normalize(name);
  const hit = BY_LENGTH.find(({ en, ar }) => n === en || n.startsWith(en + " ") || n === ar || n.startsWith(ar + " "));
  return hit ? hit.m.category : "other";
}
