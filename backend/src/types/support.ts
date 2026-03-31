export type SupportTicketStatus = "Open" | "Pending" | "Resolved" | "Closed";

export interface SupportTicket {
  id: string;
  seq: number;
  ticket_code: string | null;
  category: string;
  subject: string;
  description: string;
  status: SupportTicketStatus;
  created_by: string;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
}

export interface SupportMessage {
  id: string;
  ticket_id: string;
  sender_id: string;
  content: string;
  attachments: Record<string, any> | null;
  created_at: string;
}

export interface SupportTicketEvent {
  id: string;
  ticket_id: string;
  actor_id: string | null;
  event_type:
    | "created"
    | "status_changed"
    | "assigned"
    | "message"
    | "attachment";
  metadata: Record<string, any>;
  created_at: string;
}

export interface SupportTicketWithDetails extends SupportTicket {
  messages?: SupportMessage[];
  events?: SupportTicketEvent[];
}
