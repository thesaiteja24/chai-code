import { supabase } from "@/lib/supabase";

import type {
  CreateGuardRequestPayload,
  CreatePreapprovalPayload,
  UpdatePreapprovalPayload,
  ResidentFlat,
  ResidentVisitor,
  VisitEntry,
  VisitEntryDetails,
  Visitor,
  VisitorRequest,
  VisitorRequestDetails
} from "@/types/visitor";

async function getFlatsByIdsRequest(flatIds: string[]): Promise<ResidentFlat[]> {
  if (flatIds.length === 0) {
    return [];
  }

  const { data, error } = await supabase
    .from("flats")
    .select("id, flat_number")
    .in("id", flatIds);

  if (error) {
    throw error;
  }

  return data;
}

async function getVisitorsByIdsRequest(visitorIds: string[]): Promise<Visitor[]> {
  if (visitorIds.length === 0) {
    return [];
  }

  const { data, error } = await supabase
    .from("visitors")
    .select("id, society_id, full_name, phone, vehicle_number, visitor_type, company_name, photo_url, created_at")
    .in("id", visitorIds);

  if (error) {
    throw error;
  }

  return data;
}

async function hydrateVisitorRequests(requests: VisitorRequest[]): Promise<VisitorRequestDetails[]> {
  const [visitors, flats] = await Promise.all([
    getVisitorsByIdsRequest([...new Set(requests.map((request) => request.visitor_id))]),
    getFlatsByIdsRequest([...new Set(requests.map((request) => request.destination_flat_id))])
  ]);
  const visitorsById = new Map(visitors.map((visitor) => [visitor.id, visitor]));
  const flatsById = new Map(flats.map((flat) => [flat.id, flat]));

  return requests.flatMap((request) => {
    const visitor = visitorsById.get(request.visitor_id);
    const flat = flatsById.get(request.destination_flat_id);

    return visitor && flat ? [{ ...request, visitor, flat }] : [];
  });
}

async function expireVisitorRequests() {
  const { error } = await supabase.rpc("expire_visitor_requests");

  if (error) {
    throw error;
  }
}

export async function getResidentFlatsRequest(membershipId: string): Promise<ResidentFlat[]> {
  const { data, error } = await supabase
    .from("flat_members")
    .select("flat_id")
    .eq("membership_id", membershipId)
    .eq("can_approve_visitors", true);

  if (error) {
    throw error;
  }

  return getFlatsByIdsRequest(data.map((membership) => membership.flat_id));
}

export async function getSocietyFlatsRequest(societyId: string): Promise<ResidentFlat[]> {
  const { data, error } = await supabase
    .from("flats")
    .select("id, flat_number")
    .eq("society_id", societyId)
    .order("flat_number");

  if (error) {
    throw error;
  }

  return data;
}

export async function getResidentVisitorRequestsRequest(membershipId: string): Promise<VisitorRequestDetails[]> {
  const flats = await getResidentFlatsRequest(membershipId);

  if (flats.length === 0) {
    return [];
  }

  await expireVisitorRequests();

  const { data, error } = await supabase
    .from("visitor_requests")
    .select("id, society_id, visitor_id, destination_flat_id, requested_by, request_source, status, purpose, security_notes, expected_arrival_at, valid_from, valid_until, guest_count, pass_token, pass_pin, arrived_at, decided_by, decided_at, rejection_reason, created_at, updated_at")
    .in("destination_flat_id", flats.map((flat) => flat.id))
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return hydrateVisitorRequests(data);
}

export async function getResidentVisitorsRequest(membershipId: string): Promise<ResidentVisitor[]> {
  const { data, error } = await supabase
    .from("resident_visitors")
    .select("id, membership_id, flat_id, full_name, phone, visitor_type, company_name, vehicle_number, purpose, security_notes, guest_count, is_favorite, use_count, last_used_at, created_at, updated_at")
    .eq("membership_id", membershipId)
    .order("is_favorite", { ascending: false })
    .order("last_used_at", { ascending: false });

  if (error) {
    throw error;
  }

  return data;
}

export async function setResidentVisitorFavoriteRequest(visitorId: string, isFavorite: boolean) {
  const { data, error } = await supabase
    .from("resident_visitors")
    .update({ is_favorite: isFavorite, updated_at: new Date().toISOString() })
    .eq("id", visitorId)
    .select("id")
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function getGuardVisitorRequestsRequest(societyId: string): Promise<VisitorRequestDetails[]> {
  await expireVisitorRequests();

  const { data, error } = await supabase
    .from("visitor_requests")
    .select("id, society_id, visitor_id, destination_flat_id, requested_by, request_source, status, purpose, security_notes, expected_arrival_at, valid_from, valid_until, guest_count, pass_token, pass_pin, arrived_at, decided_by, decided_at, rejection_reason, created_at, updated_at")
    .eq("society_id", societyId)
    .in("status", ["pending", "approved"])
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return hydrateVisitorRequests(data);
}

export async function getGuardVisitorHistoryRequest(societyId: string): Promise<VisitorRequestDetails[]> {
  await expireVisitorRequests();

  const { data, error } = await supabase
    .from("visitor_requests")
    .select("id, society_id, visitor_id, destination_flat_id, requested_by, request_source, status, purpose, security_notes, expected_arrival_at, valid_from, valid_until, guest_count, pass_token, pass_pin, arrived_at, decided_by, decided_at, rejection_reason, created_at, updated_at")
    .eq("society_id", societyId)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    throw error;
  }

  return hydrateVisitorRequests(data);
}

export async function getActiveVisitEntriesRequest(societyId: string): Promise<VisitEntryDetails[]> {
  const { data, error } = await supabase
    .from("visit_entries")
    .select("id, society_id, visitor_request_id, visitor_id, flat_id, entry_gate_id, exit_gate_id, entered_by, exited_by, entered_at, exited_at, entry_method, notes")
    .eq("society_id", societyId)
    .is("exited_at", null)
    .order("entered_at", { ascending: false });

  if (error) {
    throw error;
  }

  const [visitors, flats] = await Promise.all([
    getVisitorsByIdsRequest([...new Set(data.map((entry) => entry.visitor_id))]),
    getFlatsByIdsRequest([...new Set(data.map((entry) => entry.flat_id))])
  ]);
  const visitorsById = new Map(visitors.map((visitor) => [visitor.id, visitor]));
  const flatsById = new Map(flats.map((flat) => [flat.id, flat]));

  return data.flatMap((entry) => {
    const visitor = visitorsById.get(entry.visitor_id);
    const flat = flatsById.get(entry.flat_id);

    return visitor && flat ? [{ ...entry, visitor, flat }] : [];
  });
}

export async function getResidentVisitEntriesRequest(membershipId: string): Promise<VisitEntryDetails[]> {
  const flats = await getResidentFlatsRequest(membershipId);
  if (flats.length === 0) {
    return [];
  }

  const { data, error } = await supabase
    .from("visit_entries")
    .select("id, society_id, visitor_request_id, visitor_id, flat_id, entry_gate_id, exit_gate_id, entered_by, exited_by, entered_at, exited_at, entry_method, notes")
    .in("flat_id", flats.map((flat) => flat.id))
    .order("entered_at", { ascending: false })
    .limit(50);

  if (error) {
    throw error;
  }

  const [visitors, entryFlats] = await Promise.all([
    getVisitorsByIdsRequest([...new Set(data.map((entry) => entry.visitor_id))]),
    getFlatsByIdsRequest([...new Set(data.map((entry) => entry.flat_id))])
  ]);
  const visitorsById = new Map(visitors.map((visitor) => [visitor.id, visitor]));
  const flatsById = new Map(entryFlats.map((flat) => [flat.id, flat]));

  return data.flatMap((entry) => {
    const visitor = visitorsById.get(entry.visitor_id);
    const flat = flatsById.get(entry.flat_id);
    return visitor && flat ? [{ ...entry, visitor, flat }] : [];
  });
}

export async function getVisitHistoryRequest(societyId: string): Promise<VisitEntryDetails[]> {
  const { data, error } = await supabase
    .from("visit_entries")
    .select("id, society_id, visitor_request_id, visitor_id, flat_id, entry_gate_id, exit_gate_id, entered_by, exited_by, entered_at, exited_at, entry_method, notes")
    .eq("society_id", societyId)
    .order("entered_at", { ascending: false })
    .limit(50);

  if (error) {
    throw error;
  }

  const [visitors, flats] = await Promise.all([
    getVisitorsByIdsRequest([...new Set(data.map((entry) => entry.visitor_id))]),
    getFlatsByIdsRequest([...new Set(data.map((entry) => entry.flat_id))])
  ]);
  const visitorsById = new Map(visitors.map((visitor) => [visitor.id, visitor]));
  const flatsById = new Map(flats.map((flat) => [flat.id, flat]));

  return data.flatMap((entry) => {
    const visitor = visitorsById.get(entry.visitor_id);
    const flat = flatsById.get(entry.flat_id);

    return visitor && flat ? [{ ...entry, visitor, flat }] : [];
  });
}

export async function createPreapprovedVisitRequest(payload: CreatePreapprovalPayload): Promise<VisitorRequest> {
  const { data, error } = await supabase.rpc("create_preapproved_visit", {
    p_flat_id: payload.flatId,
    p_visitor_name: payload.visitorName,
    p_visitor_phone: payload.visitorPhone ?? null,
    p_visitor_type: payload.visitorType,
    p_valid_from: payload.validFrom,
    p_valid_until: payload.validUntil,
    p_purpose: payload.purpose ?? null,
    p_vehicle_number: payload.vehicleNumber ?? null,
    p_company_name: payload.companyName ?? null,
    p_guest_count: payload.guestCount ?? 1,
    p_expected_arrival_at: payload.expectedArrivalAt ?? null,
    p_security_notes: payload.securityNotes ?? null
  });

  if (error) {
    throw error;
  }

  return data as VisitorRequest;
}

export async function createGuardVisitorRequest(payload: CreateGuardRequestPayload) {
  const { data, error } = await supabase.rpc("create_guard_visitor_request", {
    p_flat_id: payload.flatId,
    p_visitor_name: payload.visitorName,
    p_visitor_phone: payload.visitorPhone ?? null,
    p_visitor_type: payload.visitorType,
    p_purpose: payload.purpose ?? null,
    p_vehicle_number: payload.vehicleNumber ?? null,
    p_company_name: payload.companyName ?? null,
    p_expected_arrival_at: payload.expectedArrivalAt ?? new Date().toISOString(),
    p_valid_until: payload.validUntil,
    p_security_notes: payload.securityNotes ?? null
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function updatePreapprovedVisitRequest(payload: UpdatePreapprovalPayload): Promise<VisitorRequest> {
  const { data, error } = await supabase.rpc("update_preapproved_visit", {
    p_request_id: payload.requestId,
    p_visitor_name: payload.visitorName,
    p_visitor_phone: payload.visitorPhone ?? null,
    p_visitor_type: payload.visitorType,
    p_valid_from: payload.validFrom,
    p_valid_until: payload.validUntil,
    p_purpose: payload.purpose ?? null,
    p_vehicle_number: payload.vehicleNumber ?? null,
    p_company_name: payload.companyName ?? null,
    p_guest_count: payload.guestCount ?? 1,
    p_expected_arrival_at: payload.expectedArrivalAt ?? null,
    p_security_notes: payload.securityNotes ?? null
  });

  if (error) {
    throw error;
  }

  return data as VisitorRequest;
}

export async function approveVisitorRequest(requestId: string) {
  const { data, error } = await supabase.rpc("approve_visitor_request", { p_request_id: requestId });

  if (error) {
    throw error;
  }

  return data;
}

export async function rejectVisitorRequest(requestId: string) {
  const { data, error } = await supabase.rpc("reject_visitor_request", { p_request_id: requestId });

  if (error) {
    throw error;
  }

  return data;
}

export async function cancelVisitorRequest(requestId: string) {
  const { data, error } = await supabase.rpc("cancel_visitor_request", { p_request_id: requestId });

  if (error) {
    throw error;
  }

  return data;
}

export async function markVisitorEntryRequest(requestId: string) {
  const { data, error } = await supabase.rpc("mark_visitor_entry", { p_request_id: requestId });

  if (error) {
    throw error;
  }

  return data;
}

async function hydrateVerifiedPass(request: VisitorRequest): Promise<VisitorRequestDetails> {
  const [details] = await hydrateVisitorRequests([request]);
  if (!details) {
    throw new Error("Visitor details could not be loaded");
  }
  return details;
}

export async function verifyVisitorPassTokenRequest(passToken: string): Promise<VisitorRequestDetails> {
  const { data, error } = await supabase.rpc("verify_visitor_pass", { p_pass_token: passToken });
  if (error) {
    throw error;
  }
  return hydrateVerifiedPass(data);
}

export async function verifyVisitorPassPinRequest(passPin: string): Promise<VisitorRequestDetails> {
  const { data, error } = await supabase.rpc("verify_visitor_pass_pin", { p_pass_pin: passPin });
  if (error) {
    throw error;
  }
  return hydrateVerifiedPass(data);
}

export async function markVisitorExitRequest(entryId: string) {
  const { data, error } = await supabase.rpc("mark_visitor_exit", { p_entry_id: entryId });

  if (error) {
    throw error;
  }

  return data;
}
