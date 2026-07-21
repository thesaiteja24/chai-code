import type { Database } from "@/types/database";

export type Visitor = Database["public"]["Tables"]["visitors"]["Row"];
export type VisitorRequest = Database["public"]["Tables"]["visitor_requests"]["Row"];
export type ResidentVisitor = Database["public"]["Tables"]["resident_visitors"]["Row"];
export type VisitEntry = Database["public"]["Tables"]["visit_entries"]["Row"];
export type VisitorType = Visitor["visitor_type"];

export type ResidentFlat = Pick<Database["public"]["Tables"]["flats"]["Row"], "id" | "flat_number">;

export type VisitorRequestDetails = VisitorRequest & {
  visitor: Visitor;
  flat: ResidentFlat;
};

export type VisitEntryDetails = VisitEntry & {
  visitor: Visitor;
  flat: ResidentFlat;
};

export type CreatePreapprovalPayload = {
  flatId: string;
  visitorName: string;
  visitorPhone?: string;
  visitorType: VisitorType;
  validFrom: string;
  validUntil: string;
  purpose?: string;
  vehicleNumber?: string;
  companyName?: string;
  guestCount?: number;
  expectedArrivalAt?: string;
  securityNotes?: string;
};

export type CreateGuardRequestPayload = Omit<CreatePreapprovalPayload, "validFrom">;
export type UpdatePreapprovalPayload = CreatePreapprovalPayload & { requestId: string };
