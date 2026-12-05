export type Stop = { id: number; slug: string; name: string; color: string; position: number };
export type Line = { id: number; letter: string; team: string; color: string };
export type Photo = {
  id: string;
  storage_path: string;
  thumb_path: string | null;
  title: string | null;
  tags: string[];
  stop_id: number | null;
  route: string | null;
  uploader_name: string | null;
  width: number | null;
  height: number | null;
  format: string | null;
  size_bytes: number | null;
  taken_at: string | null;
  created_at: string;
  orientation: "landscape" | "portrait" | "square" | null;
  liked: number;
};
export type Share = {
  id: string;
  photo_ids: string[];
  ratio: string | null;
  format: string | null;
  note: string | null;
  created_at: string;
};
