import Styles from "./RecognitionSection.module.scss";

const recognition = [
  { period: "2024–26", title: "Engineering impact", detail: "Recognized for engineering performance & AI adoption" },
  { period: "2023", title: "JPMC Gremmy Award", detail: "Fastest and most successful project go-live" },
  { period: "2023", title: "AWS DeepRacer India", detail: "2nd rank · represented JPMC at AWS Global Summit" },
  { period: "2022", title: "JPMC Code for Good", detail: "Winner · team leader" },
  { period: "2022", title: "Walmart Converge", detail: "Top 3 finalist" },
  { period: "2022", title: "IIT Guwahati TechExpo", detail: "Top 20 finalist" },
  { period: "2022", title: "TechGig Code Gladiator", detail: "Top finalist" },
  { period: "Global", title: "InterviewBit", detail: "Leaderboard rank 460" },
];

export default function RecognitionSection() {
  return (
    <section id="recognition" className={`recognition-section section-shell mx-auto ${Styles.section}`} aria-label="Recognition">
      <p className="eyebrow section-kicker" data-reveal><span>04</span> HONORS & MILESTONES</p>
      <header className={Styles.intro} data-reveal>
        <h2 className={Styles.heading}>Recognition for the work and the wins along the way.</h2>
        <p className={Styles.summary}>A few milestones across engineering, team competitions, and global rankings.</p>
      </header>
      <div className={Styles.achievementList}>
        {recognition.map((item) => (
          <article className={Styles.achievement} data-reveal key={`${item.period}-${item.title}`}>
            <p className={Styles.period}>{item.period}</p>
            <div className={Styles.achievementCopy}>
              <h3 className={Styles.title}>{item.title}</h3>
              <p className={Styles.detail}>{item.detail}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
