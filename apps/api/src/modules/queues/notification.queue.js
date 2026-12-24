import { getQueue } from "./queues.js";
import { QUEUE_NAMES } from "./queue.constants.js";

export const getNotificationQueue = () => getQueue(QUEUE_NAMES.NOTIFICATION);
