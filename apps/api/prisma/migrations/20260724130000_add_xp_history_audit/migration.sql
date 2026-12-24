-- AlterTable: add XP columns to users
ALTER TABLE "users" ADD COLUMN "xp" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "total_xp_earned" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "xp_last_awarded_at" TIMESTAMP(3);

-- CreateTable: XP ledger
CREATE TABLE "x_p_ledger" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "delta" INTEGER NOT NULL,
    "reason" VARCHAR(50) NOT NULL,
    "source" VARCHAR(50) NOT NULL,
    "session_id" TEXT,
    "question_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "x_p_ledger_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "x_p_ledger_user_id_reason_source_session_id_question_id_key" ON "x_p_ledger"("user_id", "reason", "source", "session_id", "question_id");
CREATE INDEX "x_p_ledger_user_id_idx" ON "x_p_ledger"("user_id");
CREATE INDEX "x_p_ledger_created_at_idx" ON "x_p_ledger"("created_at");
ALTER TABLE "x_p_ledger" ADD CONSTRAINT "x_p_ledger_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: test history
CREATE TABLE "test_history" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "total_questions" INTEGER NOT NULL,
    "correct_answers" INTEGER NOT NULL,
    "wrong_answers" INTEGER NOT NULL,
    "accuracy" DOUBLE PRECISION NOT NULL,
    "time_taken" INTEGER NOT NULL,
    "completed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "test_history_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "test_history_session_id_key" ON "test_history"("session_id");
CREATE INDEX "test_history_user_id_idx" ON "test_history"("user_id");
ALTER TABLE "test_history" ADD CONSTRAINT "test_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: audit logs
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "entity_type" VARCHAR(50) NOT NULL,
    "entity_id" TEXT NOT NULL,
    "action" VARCHAR(50) NOT NULL,
    "previous_version" TEXT,
    "new_version" TEXT,
    "changed_by_id" TEXT,
    "changes_summary" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "audit_logs"("entity_type", "entity_id");
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- CreateTable: leaderboard snapshots
CREATE TABLE "leaderboard_snapshots" (
    "id" TEXT NOT NULL,
    "period" VARCHAR(20) NOT NULL,
    "snapshot_key" VARCHAR(100) NOT NULL,
    "score_delta" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "user_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "leaderboard_snapshots_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "leaderboard_snapshots_period_created_at_idx" ON "leaderboard_snapshots"("period", "created_at");

-- Indexes for query patterns
CREATE INDEX "practice_sessions_user_id_mode_completed_idx" ON "practice_sessions"("user_id", "mode", "completed");
CREATE INDEX "discussions_created_at_idx" ON "discussions"("created_at");
