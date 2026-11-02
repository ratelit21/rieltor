import type { PlanLightModel } from "./plan-light";

export type Property = {
  id: string; slug: string; title: string; rooms: number; area: number | null; price: number;
  district: string; districtSlug: string; complex: string; complexSlug: string;
  completion: string; floor: string; finish: string; comment: string; demonstration: true;
  plan: string; planWidth: number; planHeight: number; planHash: string;
  lightModel?: PlanLightModel;
  source: { filename: string; sha256: string };
};
