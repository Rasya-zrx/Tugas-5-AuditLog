-- Script SQL Tugas 5: Validasi, Error Handling & Audit Log
-- Menjamin tabel AUDIT_LOGS bersifat append-only (tidak dapat diubah atau dihapus)

IF OBJECT_ID('dbo.AUDIT_LOGS', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.AUDIT_LOGS (
    id INT IDENTITY(1,1) PRIMARY KEY,
    user_id INT NOT NULL REFERENCES dbo.USERS(id),
    action NVARCHAR(50) NOT NULL,
    target_table NVARCHAR(50) NOT NULL,
    target_id INT NOT NULL,
    metadata NVARCHAR(MAX) NULL,
    created_at DATETIME2 NOT NULL CONSTRAINT DF_AUDIT_LOGS_created_at DEFAULT SYSUTCDATETIME()
  );
END;
GO

CREATE OR ALTER TRIGGER dbo.TR_AUDIT_LOGS_AppendOnly
ON dbo.AUDIT_LOGS
INSTEAD OF UPDATE, DELETE
AS
BEGIN
  SET NOCOUNT ON;
  THROW 50010, 'AUDIT_LOGS bersifat append-only.', 1;
END;
GO
