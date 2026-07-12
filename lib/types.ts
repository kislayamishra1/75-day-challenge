export type Task = { id: string; challenge_id: string; label: string; position: number };
export type Challenge = { id: string; title: string; start_date: string; duration_days: number; owner_id: string };
export type Member = { user_id: string; display_name: string };
export type Checkin = { user_id: string; task_id: string; checkin_date: string; completed: boolean };
