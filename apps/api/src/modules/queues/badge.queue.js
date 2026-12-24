import { getQueue } from "./queues.js";
import { QUEUE_NAMES } from "./queue.constants.js";

export const getBadgeQueue = () => getQueue(QUEUE_NAMES.BADGE);
