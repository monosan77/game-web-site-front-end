"use client";

import { PageError } from "@/components/common/PageError";

export default function ContentListError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  return <PageError error={error} retry={unstable_retry} />;
}
