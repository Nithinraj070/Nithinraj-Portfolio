import { CustomCursor } from "@/components/CustomCursor";
import { World } from "@/components/scene/World";
import { WorldExperience } from "@/components/WorldExperience";

export default function Home() {
  return (
    <>
      <World />
      <CustomCursor />
      <WorldExperience />
    </>
  );
}
