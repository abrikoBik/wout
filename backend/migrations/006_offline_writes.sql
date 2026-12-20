-- Store only the acknowledgement, never the request (which may include photos).
CREATE TABLE IF NOT EXISTS offline_writes (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    operation_id UUID NOT NULL,
    request_hash BYTEA NOT NULL,
    resource_id TEXT NOT NULL DEFAULT '',
    PRIMARY KEY (user_id, operation_id)
);
