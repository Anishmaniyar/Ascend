-- CreateTable
CREATE TABLE "contest_questions" (
    "id" TEXT NOT NULL,
    "contest_id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contest_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contest_attempts" (
    "id" TEXT NOT NULL,
    "contest_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "selected_option_id" TEXT NOT NULL,
    "is_correct" BOOLEAN NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contest_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contest_results" (
    "id" TEXT NOT NULL,
    "contest_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "correct_answers" INTEGER NOT NULL,
    "wrong_answers" INTEGER NOT NULL,
    "accuracy" DOUBLE PRECISION NOT NULL,
    "rank" INTEGER NOT NULL,
    "time_taken" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contest_results_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "contest_questions_contest_id_question_id_key" ON "contest_questions"("contest_id", "question_id");
CREATE INDEX "contest_questions_contest_id_idx" ON "contest_questions"("contest_id");
CREATE INDEX "contest_questions_question_id_idx" ON "contest_questions"("question_id");
CREATE UNIQUE INDEX "contest_attempts_contest_id_user_id_question_id_key" ON "contest_attempts"("contest_id", "user_id", "question_id");
CREATE INDEX "contest_attempts_contest_id_idx" ON "contest_attempts"("contest_id");
CREATE INDEX "contest_attempts_user_id_idx" ON "contest_attempts"("user_id");
CREATE UNIQUE INDEX "contest_results_contest_id_user_id_key" ON "contest_results"("contest_id", "user_id");
CREATE INDEX "contest_results_contest_id_idx" ON "contest_results"("contest_id");

-- AddForeignKey
ALTER TABLE "contest_questions" ADD CONSTRAINT "contest_questions_contest_id_fkey" FOREIGN KEY ("contest_id") REFERENCES "contests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "contest_questions" ADD CONSTRAINT "contest_questions_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "contest_attempts" ADD CONSTRAINT "contest_attempts_contest_id_fkey" FOREIGN KEY ("contest_id") REFERENCES "contests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "contest_attempts" ADD CONSTRAINT "contest_attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "contest_attempts" ADD CONSTRAINT "contest_attempts_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "contest_attempts" ADD CONSTRAINT "contest_attempts_selected_option_id_fkey" FOREIGN KEY ("selected_option_id") REFERENCES "options"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "contest_results" ADD CONSTRAINT "contest_results_contest_id_fkey" FOREIGN KEY ("contest_id") REFERENCES "contests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "contest_results" ADD CONSTRAINT "contest_results_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Integrity: unique topic titles and subtopic titles per topic
CREATE UNIQUE INDEX "topics_title_key" ON "topics"("title");
CREATE UNIQUE INDEX "subtopics_topic_id_title_key" ON "subtopics"("topic_id", "title");
