-- ====================================================================
-- MIGRASI AMAN FITUR MEKANIK & GAJI / KOMISI KARYAWAN (MD GARAGE)
-- Catatan: TIDAK menghapus atau mengubah data yang sudah ada!
-- Jalankan di Supabase Dashboard -> SQL Editor
-- ====================================================================

CREATE TABLE IF NOT EXISTS mechanics (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    phone VARCHAR(50) DEFAULT '',
    daily_wage NUMERIC(12,2) NOT NULL DEFAULT 0,
    commission_rate NUMERIC(5,2) NOT NULL DEFAULT 50,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE mechanics
    ADD COLUMN IF NOT EXISTS daily_wage NUMERIC(12,2) NOT NULL DEFAULT 0;

ALTER TABLE transaction_items
    ADD COLUMN IF NOT EXISTS mechanic_id INTEGER,
    ADD COLUMN IF NOT EXISTS mechanic_name VARCHAR(100),
    ADD COLUMN IF NOT EXISTS mechanic_rate NUMERIC(5,2);

-- Pastikan role Supabase memiliki akses penuh ke tabel baru
GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO postgres, anon, authenticated, service_role;
