export type CandidacyCategory =
  | 'Gobernador'
  | 'Intendente'
  | 'Senador'
  | 'Diputado'
  | 'Concejal';

export type AppSection =
  | 'dashboard'
  | 'territorio'
  | 'punteros'
  | 'fiscalizacion'
  | 'inteligencia'
  | 'agenda_notas'
  | 'documentos'
  | 'benchmark'
  | 'configuracion';

export interface LocalNewspaper {
  name: string;
  city: string;
  url: string;
  reach: string;
}

export interface KeyDistrict {
  name: string;
  lat: number;
  lng: number;
  mesas: number;
  electores: number;
  priority: 'Alta' | 'Media' | 'Consolidada';
}

export interface ProvinceData {
  id: string;
  code: string;
  name: string;
  region: 'AMBA y Pampa' | 'NOA' | 'NEA' | 'Cuyo' | 'Patagonia';
  capital: string;
  lat: number;
  lng: number;
  padron2027: number;
  mesasCount: number;
  municipiosCount: number;
  seccionesSummary: string;
  calendar2027: string;
  isDesdoblada: boolean;
  votingSystem: string;
  renewsGovernor2027: boolean;
  renewsNationalSenate2027: boolean;
  nationalDeputies2027: number;
  localLegislatureInfo: string;
  topIssues: string[];
  localNewspapers: LocalNewspaper[];
  keyDistricts: KeyDistrict[];
  // Baseline telemetry
  baselineIntentPct: number;
  undecidedPct: number;
  sentimentScore: number; // -100 to 100
}

export interface Puntero {
  id: string;
  name: string;
  phone: string; // e.g. +54 9 11 5555-1234
  provinceId: string;
  district: string;
  barrio: string;
  role: 'Coordinador Seccional' | 'Referente Barrial' | 'Puntero Territorial' | 'Voluntario Digital';
  committedVotes: number;
  targetVotes: number;
  lastContact: string;
  status: 'Activo' | 'Pendiente' | 'Alerta';
  notes: string;
}

export interface MesaFiscal {
  id: string;
  provinceId: string;
  district: string;
  escuela: string;
  escuelaAddress: string;
  mesaNumber: string;
  electores: number;
  lat: number;
  lng: number;
  fiscalName: string;
  fiscalPhone: string;
  suplenteName?: string;
  suplentePhone?: string;
  status: 'Cubierta' | 'Sin Fiscal' | 'Confirmado 8h' | 'Acta Cargada' | 'Incidencia';
  bupReady: boolean;
  turnout12h?: number;
  turnout16h?: number;
  votesOurList?: number;
  votesMainRival?: number;
  votesOthers?: number;
  votesBlankNull?: number;
  incidentNote?: string;
}

export interface RelevamientoEntry {
  id: string;
  provinceId: string;
  district: string;
  barrio: string;
  interviewer: string;
  date: string;
  topProblem: string;
  voteIntention: 'Favorable' | 'Indeciso' | 'Opositor' | 'No Contesta';
  contactPhone?: string;
  comment: string;
}

export interface CampaignNote {
  id: string;
  title: string;
  category: 'Territorio' | 'Discurso' | 'Medios' | 'Día D' | 'Oposición';
  provinceId: string;
  content: string;
  pinned: boolean;
  updatedAt: string;
}

export interface AgendaEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string;
  type: 'Electoral Oficial' | 'Recorrida' | 'Medios' | 'Capacitación Fiscales' | 'Reunión Equipo';
  provinceId: string;
  location: string;
  reminderMinutes: number;
  completed: boolean;
}

export interface CampaignDocument {
  id: string;
  title: string;
  category: 'Legal y BUP' | 'Manual Fiscal' | 'Plataforma' | 'Relevamiento';
  updatedAt: string;
  content: string;
}

export interface CandidateProfile {
  candidateName: string;
  partyName: string;
  slogan: string;
  defaultProvinceId: string;
  defaultCategory: CandidacyCategory;
  accentPreset: 'federal' | 'indigo' | 'territorio' | 'terracota' | 'grafito';
  avatarUrl: string;
  whatsappCoordinatorPhone: string;
}

export interface SmartNotification {
  id: string;
  title: string;
  detail: string;
  severity: 'alta' | 'media' | 'info';
  timestamp: string;
  targetSection: AppSection;
  read: boolean;
}
