import { supabaseDesktop } from "../utils/dbDesktop.js";
import {
  SupportTicket,
  SupportMessage,
  SupportTicketEvent,
  SupportTicketStatus,
  SupportTicketWithDetails,
} from "../types/support.js";

/**
 * Get all support tickets
 */
export const getAllSupportTickets = async (): Promise<SupportTicket[]> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("support_tickets")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data as SupportTicket[]) || [];
  } catch (error) {
    console.error("Error fetching support tickets:", error);
    throw error;
  }
};

/**
 * Get all support ticket events
 */
export const getAllSupportTicketEvents = async (): Promise<SupportTicketEvent[]> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("support_ticket_events")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data as SupportTicketEvent[]) || [];
  } catch (error) {
    console.error("Error fetching support ticket events:", error);
    throw error;
  }
};

/**
 * Get support ticket by ID
 */
export const getSupportTicketById = async (
  ticketId: string
): Promise<SupportTicket | null> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("support_tickets")
      .select("*")
      .eq("id", ticketId)
      .single();

    if (error && error.code !== "PGRST116") throw error;
    return (data as SupportTicket) || null;
  } catch (error) {
    console.error(`Error fetching support ticket ${ticketId}:`, error);
    throw error;
  }
};

/**
 * Get support ticket by code
 */
export const getSupportTicketByCode = async (
  ticketCode: string
): Promise<SupportTicket | null> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("support_tickets")
      .select("*")
      .eq("ticket_code", ticketCode)
      .single();

    if (error && error.code !== "PGRST116") throw error;
    return (data as SupportTicket) || null;
  } catch (error) {
    console.error(
      `Error fetching support ticket with code ${ticketCode}:`,
      error
    );
    throw error;
  }
};

/**
 * Get support tickets by status
 */
export const getSupportTicketsByStatus = async (
  status: SupportTicketStatus
): Promise<SupportTicket[]> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("support_tickets")
      .select("*")
      .eq("status", status)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data as SupportTicket[]) || [];
  } catch (error) {
    console.error(
      `Error fetching support tickets with status ${status}:`,
      error
    );
    throw error;
  }
};

/**
 * Get support tickets by category
 */
export const getSupportTicketsByCategory = async (
  category: string
): Promise<SupportTicket[]> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("support_tickets")
      .select("*")
      .eq("category", category)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data as SupportTicket[]) || [];
  } catch (error) {
    console.error(
      `Error fetching support tickets for category ${category}:`,
      error
    );
    throw error;
  }
};

/**
 * Get support tickets assigned to a user
 */
export const getSupportTicketsAssignedTo = async (
  userId: string
): Promise<SupportTicket[]> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("support_tickets")
      .select("*")
      .eq("assigned_to", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data as SupportTicket[]) || [];
  } catch (error) {
    console.error(
      `Error fetching support tickets assigned to ${userId}:`,
      error
    );
    throw error;
  }
};

/**
 * Get support tickets created by a user
 */
export const getSupportTicketsCreatedBy = async (
  userId: string
): Promise<SupportTicket[]> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("support_tickets")
      .select("*")
      .eq("created_by", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data as SupportTicket[]) || [];
  } catch (error) {
    console.error(
      `Error fetching support tickets created by ${userId}:`,
      error
    );
    throw error;
  }
};

/**
 * Get messages for a support ticket
 */
export const getSupportMessages = async (
  ticketId: string
): Promise<SupportMessage[]> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("support_messages")
      .select("*")
      .eq("ticket_id", ticketId)
      .order("created_at", { ascending: true });

    if (error) throw error;
    return (data as SupportMessage[]) || [];
  } catch (error) {
    console.error(`Error fetching messages for ticket ${ticketId}:`, error);
    throw error;
  }
};

/**
 * Get events for a support ticket
 */
export const getSupportTicketEvents = async (
  ticketId: string
): Promise<SupportTicketEvent[]> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("support_ticket_events")
      .select("*")
      .eq("ticket_id", ticketId)
      .order("created_at", { ascending: true });

    if (error) throw error;
    return (data as SupportTicketEvent[]) || [];
  } catch (error) {
    console.error(`Error fetching events for ticket ${ticketId}:`, error);
    throw error;
  }
};

/**
 * Get support ticket with details (messages and events)
 */
export const getSupportTicketWithDetails = async (
  ticketId: string
): Promise<SupportTicketWithDetails | null> => {
  try {
    const ticket = await getSupportTicketById(ticketId);
    if (!ticket) return null;

    const [messages, events] = await Promise.all([
      getSupportMessages(ticketId),
      getSupportTicketEvents(ticketId),
    ]);

    return {
      ...ticket,
      messages,
      events,
    };
  } catch (error) {
    console.error(
      `Error fetching support ticket with details for ${ticketId}:`,
      error
    );
    throw error;
  }
};

/**
 * Get open support tickets
 */
export const getOpenSupportTickets = async (): Promise<SupportTicket[]> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("support_tickets")
      .select("*")
      .eq("status", "Open")
      .order("created_at", { ascending: true });

    if (error) throw error;
    return (data as SupportTicket[]) || [];
  } catch (error) {
    console.error("Error fetching open support tickets:", error);
    throw error;
  }
};

/**
 * Get support ticket statistics
 */
export const getSupportTicketStatistics = async (): Promise<{
  total_tickets: number;
  open_count: number;
  pending_count: number;
  resolved_count: number;
  closed_count: number;
}> => {
  try {
    const { data, error } = await supabaseDesktop
      .from("support_tickets")
      .select("*");

    if (error) throw error;

    const tickets = (data as SupportTicket[]) || [];
    return {
      total_tickets: tickets.length,
      open_count: tickets.filter((t) => t.status === "Open").length,
      pending_count: tickets.filter((t) => t.status === "Pending").length,
      resolved_count: tickets.filter((t) => t.status === "Resolved").length,
      closed_count: tickets.filter((t) => t.status === "Closed").length,
    };
  } catch (error) {
    console.error("Error fetching support ticket statistics:", error);
    throw error;
  }
};

/**
 * Update the status of a support ticket and record the change as an event when possible.
 */
export const updateSupportTicketStatus = async (
  ticketId: string,
  status: SupportTicketStatus,
  actorId?: string
): Promise<SupportTicket | null> => {
  try {
    const existingTicket = await getSupportTicketById(ticketId);

    if (!existingTicket) {
      return null;
    }

    if (existingTicket.status === status) {
      return existingTicket;
    }

    const updatedAt = new Date().toISOString();
    const { data, error } = await supabaseDesktop
      .from("support_tickets")
      .update({
        status,
        updated_at: updatedAt,
      })
      .eq("id", ticketId)
      .select("*")
      .single();

    if (error) throw error;

    const updatedTicket = (data as SupportTicket) || null;

    if (!updatedTicket) {
      return null;
    }

    const { error: eventError } = await supabaseDesktop
      .from("support_ticket_events")
      .insert({
        ticket_id: ticketId,
        actor_id: actorId || null,
        event_type: "status_changed",
        metadata: {
          previousStatus: existingTicket.status,
          nextStatus: status,
        },
      });

    if (eventError) {
      console.warn(
        `Support ticket ${ticketId} status updated but event logging failed:`,
        eventError
      );
    }

    return updatedTicket;
  } catch (error) {
    console.error(`Error updating support ticket ${ticketId} status:`, error);
    throw error;
  }
};
