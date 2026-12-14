// The shape of the Fiona Cup database, so the code editor can catch typos in
// table and column names. Matches supabase/migrations/20261214210000_initial_schema.sql.
// When a migration changes a table, update this file in the same pull request.

type Table<Row, Required extends keyof Row = never> = {
  Row: Row;
  Insert: Partial<Row> & Pick<Row, Required>;
  Update: Partial<Row>;
  Relationships: [];
};

export type EventStatus = "setup" | "live" | "final";

export type Database = {
  public: {
    Tables: {
      players: Table<{ id: string; name: string; created_at: string }, "name">;
      events: Table<
        {
          id: string;
          year: number;
          play_date: string;
          first_tee: string | null;
          status: EventStatus;
          course_name: string;
          tees: string;
          course_rating: number;
          slope: number;
          par: number;
          skins_on: boolean;
          closest_to_pin_on: boolean;
          snake_on: boolean;
          nassau_on: boolean;
          beer_putt_on: boolean;
          created_at: string;
          updated_at: string;
        },
        "year" | "play_date" | "course_name" | "tees" | "course_rating" | "slope" | "par"
      >;
      event_secrets: Table<
        { event_id: string; join_code: string; admin_code: string },
        "event_id" | "join_code" | "admin_code"
      >;
      holes: Table<
        { event_id: string; number: number; par: number; stroke_index: number },
        "event_id" | "number" | "par" | "stroke_index"
      >;
      event_players: Table<
        {
          event_id: string;
          player_id: string;
          foursome: 1 | 2;
          handicap_index: number | null;
          manual_course_handicap: number | null;
          course_handicap: number;
          nassau_team: "A" | "B" | null;
          is_admin: boolean;
          created_at: string;
        },
        "event_id" | "player_id" | "foursome" | "course_handicap"
      >;
      scores: Table<
        {
          event_id: string;
          player_id: string;
          hole_number: number;
          gross: number;
          putts: number | null;
          updated_at: string;
        },
        "event_id" | "player_id" | "hole_number" | "gross"
      >;
      closest_to_pin: Table<
        {
          event_id: string;
          hole_number: number;
          player_id: string | null;
          distance: string | null;
          updated_at: string;
        },
        "event_id" | "hole_number"
      >;
      beer_putts: Table<
        {
          id: string;
          event_id: string;
          hole_number: number;
          putter_id: string;
          made: boolean;
          created_at: string;
        },
        "event_id" | "hole_number" | "putter_id" | "made"
      >;
      beer_putt_callers: Table<{ beer_putt_id: string; caller_id: string }, "beer_putt_id" | "caller_id">;
      fiona_carriers: Table<
        {
          year: number;
          player_id: string | null;
          player_name: string;
          net_to_par: number | null;
          note: string | null;
        },
        "year" | "player_name"
      >;
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
