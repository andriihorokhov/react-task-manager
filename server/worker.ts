import { breakIntoSubtasks } from './model.ts';
import {
  claimJobPrisma,
  completeJobWithSubtasksPrisma,
  failJobPrisma,
} from './tasks.ts';

const LIMIT_REACHED = 'The daily model limit is reached';
const MODEL_TIMEOUT = 'The model took too long';
const MODEL_INVALID = 'The model response could not be saved';
const JOB_FAILED = 'The job failed';

type GenerateSubtasks = typeof breakIntoSubtasks;

const isTimeout = (error: unknown) =>
  (error instanceof DOMException || error instanceof Error) &&
  error.name === 'TimeoutError';

const isDailyLimit = (error: unknown) =>
  typeof error === 'object' &&
  error !== null &&
  'status' in error &&
  (error as { status: unknown }).status === 429;

const failMessage = (error: unknown) => {
  if (isDailyLimit(error)) {
    return LIMIT_REACHED;
  }
  if (isTimeout(error)) {
    return MODEL_TIMEOUT;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return JOB_FAILED;
};
const runSubtasksJob = async (
  jobId: number,
  generate: GenerateSubtasks = breakIntoSubtasks,
) => {
  const job = await claimJobPrisma(jobId);
  if (!job) {
    return;
  }
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const subtasks = await generate(job.task.name);
      if (!subtasks) {
        await failJobPrisma(jobId, MODEL_INVALID);
        return;
      }
      await completeJobWithSubtasksPrisma(
        jobId,
        job.task.id,
        subtasks.map((subtask) => subtask.name),
      );
      return;
    } catch (error) {
      if (isDailyLimit(error) || attempt === 1) {
        await failJobPrisma(jobId, failMessage(error));
        return;
      }
    }
  }
};
const enqueueSubtasksJob = (jobId: number) => {
  if (process.env.NODE_TEST_CONTEXT) {
    return;
  }
  setImmediate(() => {
    void runSubtasksJob(jobId);
  });
};

export { enqueueSubtasksJob, runSubtasksJob, LIMIT_REACHED, MODEL_TIMEOUT };
