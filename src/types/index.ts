export interface Project {
  id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface Transcript {
  id: string;
  project_id: string;
  file_name: string;
  file_path: string;
  mime_type?: string | null;
  size_bytes?: number | null;
  created_at: string;
}

export interface Code {
  id: string;
  project_id: string;
  name: string;
  color?: string | null;
  created_at: string;
}

export interface AnnotationRect {
  x: number; // normalized 0..1 relative to page width
  y: number; // normalized 0..1 relative to page height
  width: number;  // normalized 0..1
  height: number; // normalized 0..1
}

export interface Annotation {
  id: string;
  transcript_id: string;
  code_id: string;
  // Text-based indexing (optional, used by earlier version)
  start_index?: number | null;
  end_index?: number | null;
  quote?: string | null;
  // Overlay-based coding
  page_number?: number | null;
  rects?: AnnotationRect[] | null;
  created_at: string;
} 