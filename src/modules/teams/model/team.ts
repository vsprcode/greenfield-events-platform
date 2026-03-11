export interface Team {
  id: string;
  slug: string;
  name: string;
  mission: string;
  lead: string;
  targetCapacity: number;
  minimumPerEvent: number;
  onboardingTrack: string;
  focusLabel: string;
  requiredSkills: string[];
}
