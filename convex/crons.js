import { cronJobs, makeFunctionReference } from 'convex/server';

const crons = cronJobs();

crons.interval(
  'cleanup expired bebepoly rooms',
  { hours: 6 },
  makeFunctionReference('rooms:cleanupExpiredRooms')
);

export default crons;
