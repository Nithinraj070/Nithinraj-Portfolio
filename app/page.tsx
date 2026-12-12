import { AchievementsSection } from "@/components/AchievementsSection";
import { ContactHorizon } from "@/components/ContactHorizon";
import { CustomCursor } from "@/components/CustomCursor";
import { HeroSection } from "@/components/HeroSection";
import { JourneySection } from "@/components/JourneySection";
import { ProjectUniverse } from "@/components/ProjectUniverse";
import { SkillsMatrix } from "@/components/SkillsMatrix";
import { Story } from "@/components/Story";
import { World } from "@/components/scene/World";

export default function Home() {
  return (
    <>
      <World />
      <CustomCursor />
      <Story />
      <main className="universe-main">
        <HeroSection />
        <JourneySection />
        <ProjectUniverse />
        <SkillsMatrix />
        <AchievementsSection />
      </main>
      <ContactHorizon />
    </>
  );
}
