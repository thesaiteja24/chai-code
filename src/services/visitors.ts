import { supabase } from "@/lib/supabase";

import type {
  CreateGuardRequestPayload,
  CreatePreapprovalPayload,
  ResidentFlat,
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

  const { data, error } = await supabase
    .from("visitor_requests")
    .select("id, society_id, visitor_id, destination_flat_id, requested_by, request_source, status, purpose, expected_arrival_at, valid_from, valid_until, decided_by, decided_at, rejection_reason, created_at, updated_at")
    .in("destination_flat_id", flats.map((flat) => flat.id))
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return hydrateVisitorRequests(data);
}

export async function getGuardVisitorRequestsRequest(societyId: string): Promise<VisitorRequestDetails[]> {
  const { data, error } = await supabase
    .from("visitor_requests")
    .select("id, society_id, visitor_id, destination_flat_id, requested_by, request_source, status, purpose, expected_arrival_at, valid_from, valid_until, decided_by, decided_at, rejection_reason, created_at, updated_at")
    .eq("society_id", societyId)
    .in("status", ["pending", "approved"])
    .order("created_at", { ascending: false });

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

export async function createPreapprovedVisitRequest(payload: CreatePreapprovalPayload) {
  const { data, error } = await supabase.rpc("create_preapproved_visit", {
    p_flat_id: payload.flatId,
    p_visitor_name: payload.visitorName,
    p_visitor_phone: payload.visitorPhone ?? null,
    p_visitor_type: payload.visitorType,
    p_valid_from: payload.validFrom,
    p_valid_until: payload.validUntil,
    p_purpose: payload.purpose ?? null,
    p_vehicle_number: payload.vehicleNumber ?? null,
    p_company_name: payload.companyName ?? null
  });

  if (error) {
    throw error;
  }

  return data;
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
    p_expected_arrival_at: new Date().toISOString(),
    p_valid_until: payload.validUntil
  });

  if (error) {
    throw error;
  }

  return data;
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

export async function markVisitorExitRequest(entryId: string) {
  const { data, error } = await supabase.rpc("mark_visitor_exit", { p_entry_id: entryId });

  if (error) {
    throw error;
  }

  return data;
}
