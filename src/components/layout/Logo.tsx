import Image from "next/image";
import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2.5">
      <span
        className="flex size-9 shrink-0 items-center justify-center rounded-2xl shadow-[0_4px_3px_rgba(0,0,0,0.1),0_2px_2px_rgba(0,0,0,0.1)]"
        style={{
          backgroundImage:
            "linear-gradient(135deg, rgb(43, 127, 255) 0%, rgb(79, 57, 246) 100%)",
        }}
      >
        <Image src="/images/home/logo-mark.svg" alt="" width={18} height={18} />
      </span>
      <span className="text-lg font-bold tracking-[-0.45px] text-foreground">
        PlayHub
      </span>
    </Link>
  );
}
