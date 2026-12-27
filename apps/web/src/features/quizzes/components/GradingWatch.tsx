"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { resumeGrading } from "../services/quizService";

/** Shows the score as soon as it is ready, and picks the grading up again if it was cut off. */
export default function GradingWatch({ attemptId }: { attemptId: string }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(async () => {
      const status = await resumeGrading(attemptId).then((r) => r.status, () => "failed");
      if (status !== "grading") router.refresh();
    }, 5000);
    return () => clearInterval(t);
  }, [attemptId, router]);
  return null;
}
