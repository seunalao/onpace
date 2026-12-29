"use client";
import { useSearchParams } from "next/navigation";

export default function Reason() {
  const reason = useSearchParams().get("reason");
  if (!reason) return null;
  return <p className="mt-3 rounded-2xl bg-offtrack/10 px-4 py-3 text-sm text-offtrack">{reason}</p>;
}
