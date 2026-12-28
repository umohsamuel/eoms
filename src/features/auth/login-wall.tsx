import Image from "next/image";
import london from "./london.webp";

/** A picture of the live map, made by `scripts/build-images.mjs`. */
export function LoginWall() {
  return (
    <Image
      src={london}
      alt=""
      fill
      loading="eager"
      placeholder="blur"
      sizes="(min-width: 64rem) 58vw, 100vw"
      className="object-cover"
    />
  );
}
