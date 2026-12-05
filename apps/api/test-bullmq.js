import("bullmq").then((bullmq) => {
  console.log("BullMQ loaded successfully");
  console.log("Keys:", Object.keys(bullmq));
}).catch((err) => {
  console.error("Failed to load BullMQ", err);
});