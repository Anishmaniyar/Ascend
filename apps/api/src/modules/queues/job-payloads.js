// Job payload contracts. Keep these small and explicit so every queue consumer
// knows exactly what it receives.

const requireString = (value, field) => {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`Invalid job payload: "${field}" must be a non-empty string`);
  }
  return value.trim();
};

export const validateBadgePayload = (data = {}) => ({
  userId: requireString(data.userId, "userId"),
});

export const validateEmailPayload = (data = {}) => ({
  to: requireString(data.to, "to"),
  subject: requireString(data.subject, "subject"),
  template: requireString(data.template, "template"),
  context: data.context && typeof data.context === "object" ? data.context : {},
});

export const validateNotificationPayload = (data = {}) => ({
  userId: requireString(data.userId, "userId"),
  type: requireString(data.type, "type"),
  data: data.data && typeof data.data === "object" ? data.data : {},
});
