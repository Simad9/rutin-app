/**
 * Kolom wajib untuk setiap baris yang ikut sinkron ke Supabase dan backup.
 * Pasangan di Postgres: id uuid, user_id uuid (RLS), updated_at timestamptz, deleted boolean.
 */
export interface SyncedRow {
  /** UUID dibuat di perangkat (crypto.randomUUID). */
  id: string
  /** Diisi saat sinkron dari sesi anonim Supabase. Null selama belum pernah sinkron. */
  user_id: string | null
  /** ISO string. Konflik: updated_at terbaru menang. */
  updated_at: string
  /** Soft delete. Baris tidak dihapus fisik supaya penghapusan ikut tersinkron. */
  deleted: boolean
  /** Jam server saat baris diterima (diisi trigger). Dipakai untuk tarik data. */
  server_updated_at?: string
}

/** Antrian perubahan lokal yang belum dikirim ke server (outbox pattern). */
export interface OutboxItem {
  seq?: number
  table: string
  row_id: string
  created_at: string
  attempts: number
}

/** Key-value lokal (misal waktu tarik terakhir per tabel). Tidak disinkron. */
export interface MetaItem {
  key: string
  value: unknown
}

/**
 * Catatan error lokal. Tidak disinkron dan tidak ikut backup.
 * Hanya pesan dan stack trace, jangan simpan teks jurnal atau nominal.
 */
export interface ErrorLogItem {
  id?: number
  /** ISO string. */
  at: string
  /** Asal error, misal 'sync', 'window', 'promise'. */
  source: string
  message: string
  stack?: string
}

/** Skema Dexie: nama tabel -> string index. Kolom pertama = primary key. */
export type TableSchema = Record<string, string>
