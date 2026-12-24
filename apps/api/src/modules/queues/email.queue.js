import { getQueue } from "./queues.js";
import { QUEUE_NAMES } from "./queue.constants.js";

export const getEmailQueue = () => getQueue(QUEUE_NAMES.EMAIL);
