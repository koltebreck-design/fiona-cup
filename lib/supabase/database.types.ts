// The shape of the Fiona Golf database, so the code editor can catch typos in
// table and column names. Matches the migrations in supabase/migrations.
// When a migration changes a table, update this file in the same pull request.

type Table<Row, Required extends keyof Row = never> = {
  Row: Row;
  Insert: Partial<Row> & Pick<Row, Required>;
  Update: Partial<Row>;
  Relationships: [];
};

export type EventStatus = "setup" | "live" | "final";
/** "cup" is the yearly Fiona Cup (one per year); "regular" is any other round. */
export type RoundKind = "cup" | "regular";

export type Database = {
  public: {
    Tables: {
      players: Table<{ id: string; name: string; created_at: string }, "name">;
      profiles: Table<
        {
          id: string;
          display_name: string;
          nickname: string | null;
          handicap_index: number | null;
          color: string;
          photo_path: string | null;
          player_id: string | null;
          /** A key from lib/personas.ts, or null. */
          persona: string | null;
          created_at: string;
          updated_at: string;
        },
        "id" | "display_name"
      >;
      events: Table<
        {
          id: string;
          kind: RoundKind;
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
          /** Which holes the round plays: "all" 18, "front" 9 (1-9) or "back" 9 (10-18). */
          holes_played: "all" | "front" | "back";
          /** The hole the round starts on (one of the holes played). */
          start_hole: number;
          /** The signed-in person who set the round up, if any. */
          created_by: string | null;
          created_at: string;
          updated_at: string;
        },
        "year" | "play_date" | "course_name" | "tees" | "course_rating" | "slope" | "par"
      >;
      event_secrets: Table<{ event_id: string; join_code: string }, "event_id" | "join_code">;
      holes: Table<
        { event_id: string; number: number; par: number; stroke_index: number; /** Length in yards; null when not known. */ yards: number | null },
        "event_id" | "number" | "par" | "stroke_index"
      >;
      event_players: Table<
        {
          event_id: string;
          player_id: string;
          foursome: number;
          handicap_index: number | null;
          manual_course_handicap: number | null;
          usual_score: number | null;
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
          /** The admin's link to the person's profile (Hall). */
          profile_id: string | null;
          player_name: string;
          net_to_par: number | null;
          note: string | null;
        },
        "year" | "player_name"
      >;
      cup_winners: Table<
        {
          year: number;
          player_id: string | null;
          /** The admin's link to the person's profile (Hall). */
          profile_id: string | null;
          player_name: string;
          net_to_par: number | null;
          note: string | null;
        },
        "year" | "player_name"
      >;
      tee_orders: Table<
        {
          event_id: string;
          foursome: number;
          player_ids: string[];
          updated_at: string;
        },
        "event_id" | "foursome" | "player_ids"
      >;
      reactions: Table<
        {
          event_id: string;
          moment_key: string;
          player_id: string;
          emoji: "fire" | "clap" | "laugh" | "skull" | "beer";
          created_at: string;
        },
        "event_id" | "moment_key" | "player_id" | "emoji"
      >;
      /** Friends lists: profile_id added friend_id (one-way, one tap). */
      friends: Table<{ profile_id: string; friend_id: string; created_at: string }, "profile_id" | "friend_id">;
      /** Courses kept from GolfCourseAPI. Server only: phones can't read it. */
      courses: Table<
        {
          id: string;
          name: string;
          place: string;
          /** The course as GolfCourseAPI sent it (ApiCourse in lib/course-data.ts). */
          data: unknown;
          fetched_at: string;
          used_at: string;
        },
        "id" | "name" | "data"
      >;
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
