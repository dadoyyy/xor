import { requireProfile } from "@/services/authService";
import { getUserProgressData } from "@/services/progressService";
import ProgressClient from "@/features/progress/components/ProgressClient";

export const metadata = {
  title: "xor",
};

export default async function ProgressPage() {
  const { user } = await requireProfile();
  const progressData = await getUserProgressData(user.id);

  return <ProgressClient data={progressData} />;
}
