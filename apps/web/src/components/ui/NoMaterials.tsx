import Link from "next/link";
import EmptyState from "@/components/ui/EmptyState";

export default function NoMaterials({ roomId }: { roomId: string }) {
  return (
    <EmptyState mascot="upload-pdf" title="Add a file first" action={<Link href={`/subjects/${roomId}`} className="btn btn-primary">Go to files</Link>}>
      You can start once a file has been read. No file? Switch to pasted text.
    </EmptyState>
  );
}
