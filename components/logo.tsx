import Image from "next/image"

/** Real “C + flores” mark. Transparent PNG, sized for the cream header. */
export function Logo() {
  return (
    <Image
      src="/brand/logo.png"
      alt="Cátia Sofia Rituais"
      width={234}
      height={305}
      priority
      className="h-11 w-auto sm:h-14"
    />
  )
}
