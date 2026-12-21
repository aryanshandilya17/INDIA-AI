export type ViewId =
  | 'overview'
  | 'architecture'
  | 'benchmarks'
  | 'milestones'
  | 'team';

export type BenchmarkCategory = 'Accuracy' | 'Latency' | 'Fairness';

export type MilestoneStatus = 'Completed' | 'In Progress' | 'Planned';

export type RoundPhase =
  | 'Round 1: Ideation'
  | 'Round 2: Prototype'
  | 'Round 3: Semi-Finals'
  | 'Grand Finale';

export interface ProjectKpi {
  id: string;
  label: string;
  value: string;
  unit: string;
  context: string;
}

export interface PipelineSample {
  id: string;
  language: string;
  region: string;
  durationSec: number;
  audioNote: string;
  transcript: string;
  englishTranslation: string;
  extractedJson: {
    chief_complaint: string;
    duration_days: number;
    severity_flag: 'Routine' | 'Priority' | 'Urgent';
    vitals_mentioned: string[];
    recommended_desk: string;
    follow_up_action: string;
  };
  confidence: number;
  latencyMs: number;
}

export interface ArchitectureLayer {
  id: string;
  step: number;
  name: string;
  component: string;
  technology: string;
  role: string;
  latencyBudgetMs: number;
  memoryMb: number;
  designRationale: string;
  keyTradeoff: string;
}

export interface LanguageComparison {
  language: string;
  ours: number;
  baseline: number;
  cloudApi: number;
}

export interface BenchmarkEntry {
  id: string;
  runName: string;
  category: BenchmarkCategory;
  metric: string;
  value: number;
  unit: string;
  baselineValue: number;
  datasetSplit: string;
  evaluatedDate: string;
  notes: string;
}

export interface ErrorAnalysisItem {
  id: string;
  issue: string;
  sharePct: number;
  mitigation: string;
  status: string;
}

export interface MilestoneItem {
  id: string;
  round: RoundPhase;
  title: string;
  deliverable: string;
  dueDate: string;
  status: MilestoneStatus;
  owner: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  caption: string;
  date: string;
  location: string;
  imageUrl: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  institution: string;
  email: string;
  contribution: string;
  avatarUrl?: string;
  githubUrl?: string;
  linkedinUrl?: string;
}

export interface SubmissionLink {
  id: string;
  label: string;
  url: string;
  description: string;
  ready: boolean;
}

export interface ShowcaseProject {
  projectName: string;
  tagline: string;
  competitionName: string;
  organizer: string;
  track: string;
  currentRound: RoundPhase;
  teamName: string;
  institution: string;
  location: string;
  lastUpdated: string;
  showSampleBanner: boolean;
  heroImageUrl: string;
  architectureImageUrl: string;
  problemSummary: string;
  solutionSummary: string;
  impactSummary: string;
  kpis: ProjectKpi[];
  pipelineSamples: PipelineSample[];
  architectureLayers: ArchitectureLayer[];
  languageComparisons: LanguageComparison[];
  benchmarks: BenchmarkEntry[];
  errorAnalysis: ErrorAnalysisItem[];
  milestones: MilestoneItem[];
  gallery: GalleryItem[];
  teamMembers: TeamMember[];
  links: SubmissionLink[];
}
