CREATE TABLE "TaskCompletion" (
    "taskId" TEXT NOT NULL,
    "completedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY ("taskId", "completedAt"),
    CONSTRAINT "TaskCompletion_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- Earlier versions kept only the current status. The last update is the best
-- available timestamp for tasks which were already complete at upgrade time.
INSERT INTO "TaskCompletion" ("taskId", "completedAt")
SELECT "id", "updatedAt" FROM "Task" WHERE "status" = 'done';

ALTER TABLE "Notification" ADD COLUMN "dedupKey" TEXT;
-- Preserve historical notifications, including duplicates and malformed JSON.
UPDATE "Notification" SET "dedupKey" = json_extract("payload", '$.key')
WHERE rowid IN (
  SELECT MAX(rowid) FROM "Notification"
  WHERE json_valid("payload")
  GROUP BY "userId", json_extract("payload", '$.key')
);
CREATE UNIQUE INDEX "Notification_userId_dedupKey_key" ON "Notification"("userId", "dedupKey");

-- Keep the latest registration for each device.
DELETE FROM "PushSubscription" WHERE rowid NOT IN (
  SELECT MAX(rowid) FROM "PushSubscription" GROUP BY "userId", "endpoint"
);
DROP INDEX "PushSubscription_userId_idx";
CREATE UNIQUE INDEX "PushSubscription_userId_endpoint_key" ON "PushSubscription"("userId", "endpoint");
