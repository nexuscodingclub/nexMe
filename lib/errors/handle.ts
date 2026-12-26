import { ZodError } from "zod";
import { AppError } from "./app-error";

type RouteHandler<TContext = unknown> = (
  request: Request,
  context: TContext,
) => Promise<Response>;

function formatZodFields(error: ZodError): Record<string, string[]> {
  const fields: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_root";
    if (!fields[key]) {
      fields[key] = [];
    }
    fields[key].push(issue.message);
  }
  return fields;
}

/**
 * Wraps an App Router handler so expected errors (`AppError`, `ZodError`)
 * and unexpected failures return the standard JSON error shape without leaking internals.
 */
export function handle<TContext = unknown>(
  handler: RouteHandler<TContext>,
): RouteHandler<TContext> {
  return async (request, context) => {
    try {
      return await handler(request, context);
    } catch (error) {
      if (error instanceof AppError) {
        const headers = new Headers();
        if (error.retryAfterSeconds !== undefined) {
          headers.set("Retry-After", String(error.retryAfterSeconds));
        }
        return Response.json(
          {
            error: {
              code: error.code,
              message: error.message,
              ...(error.fields ? { fields: error.fields } : {}),
            },
          },
          { status: error.status, headers },
        );
      }

      if (error instanceof ZodError) {
        return Response.json(
          {
            error: {
              code: "VALIDATION_FAILED",
              message: "Please check the highlighted fields and try again.",
              fields: formatZodFields(error),
            },
          },
          { status: 400 },
        );
      }

      // Log only error metadata, never request bodies, emails, codes, or cookies.
      console.error("[api] unhandled error", {
        name: error instanceof Error ? error.name : "UnknownError",
        message: error instanceof Error ? error.message : String(error),
      });

      return Response.json(
        {
          error: {
            code: "INTERNAL",
            message: "Something went wrong. Please try again.",
          },
        },
        { status: 500 },
      );
    }
  };
}
