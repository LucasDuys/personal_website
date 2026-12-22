/*
  THESIS: A career told as scenes, then read as a record. The film carries the headline figures;
  a talk that turns its back and a working demo say what I do now; the record proves the rest.
  OWN-WORLD: Black Cut. Pure black ground, warm-white ink, one cobalt signal, Geist with mono
  figures, sharp corners, real photography.
  STORY: Ten thousand points stand as a crowd and two light up (Antler), the dust gathers into
  the spotlight ring (2nd of 70) and rises along the trajectory (Cape, 500x). Then it becomes a
  photograph of a real stage, and that photograph becomes the same man from behind: building in
  stealth, and that is all the page says about it. Then Recall, which the visitor plays instead
  of reads. Then the record, and the ask.
  RULE: the company in stealth is not named here, nor what it does, who for, or with whom.
*/

import Image from 'next/image';
import BookCal from './BookCal';
import Recall from './Recall';
import Turn from './Turn';
import FilmHero from './FilmHero';

export default function Home() {
  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>

      <header className="site-header frame">
        <a className="monogram" href="#top" aria-label="LD, Lucas Duys home">LD</a>
        <nav className="primary-nav" aria-label="Primary navigation">
          <a href="#now">Now</a>
          <a href="#recall">Recall</a>
          <a href="#experience">Record</a>
          <a href="#contact">Contact</a>
        </nav>
        <a className="header-contact" href="mailto:lucas.duys@gmail.com">Email</a>
      </header>

      <main id="main-content">
        <FilmHero />

        {/* The film's payoff: its dust becomes a real stage, and then a turned back. */}
        <Turn />

        <Recall />

        {/* One record. Every venture appears here exactly once, with its role,
            its evidence, and its imagery together; the film above carries the
            headlines, so no entry repeats them. */}
        <section className="experience" id="experience" aria-labelledby="record-title">
          <div className="frame">
            <h2 id="record-title" className="section-title">The record</h2>

            <ol className="experience-list">
              <li>
                <p className="period">2026</p>
                <div className="role">
                  <h3>Founder</h3>
                  <p>In stealth</p>
                </div>
                <div className="role-detail">
                  <p className="impact-statement">Backed by Antler.</p>
                  <dl className="figures" aria-label="Antler ONE, September 2026 cohort">
                    <div>
                      <dt>2 of 10,000</dt>
                      <dd>applicants backed this cohort: my co-founder and me</dd>
                    </div>
                  </dl>
                </div>
              </li>

              <li>
                <p className="period">2026</p>
                <div className="role">
                  <h3>AI engineering intern</h3>
                  <p><a href="https://cape.io">Cape.io <span aria-hidden="true">↗</span></a></p>
                </div>
                <div className="role-detail">
                  <p className="impact-statement">Rebuilt agent pipelines around measurable speed, cost, accuracy, and permission boundaries.</p>
                  <dl className="figures" aria-label="Cape engineering outcomes">
                    <div>
                      <dt>190k <span aria-hidden="true">→</span> 1.2k</dt>
                      <dd>tokens per run, more than 99 percent less</dd>
                    </div>
                    <div>
                      <dt>20 <span aria-hidden="true">→</span> 10,000</dt>
                      <dd>inputs per run, from 55 seconds to about 8, at 98 percent accuracy</dd>
                    </div>
                  </dl>
                  <div className="entry-media">
                    <Image
                      src="/images/projects/cape-live.jpg"
                      alt="Cape.io website"
                      width={1538}
                      height={784}
                      sizes="(max-width: 880px) 100vw, 55vw"
                    />
                  </div>
                  <p className="working-set">Python, TypeScript, agents, LangSmith</p>
                </div>
              </li>

              <li>
                <p className="period">2026</p>
                <div className="role">
                  <h3>Co-founder</h3>
                  <p><a href="https://stacklink.nl">Stacklink <span aria-hidden="true">↗</span></a></p>
                </div>
                <div className="role-detail">
                  <p className="impact-statement">Built an EU-sovereign, permission-aware knowledge layer for governed AI agents.</p>
                  <p className="role-context">Designed for customer-owned infrastructure and air-gapped deployment.</p>
                  <dl className="figures" aria-label="Stacklink awards">
                    <div>
                      <dt>€3,000</dt>
                      <dd>First Runner-Up at the <a href="https://tuecontest.nl/">TU/e Contest</a></dd>
                    </div>
                    <div>
                      <dt>€2,500</dt>
                      <dd><a href="https://thegate.tech/">The Gate</a> grant at <a href="https://www.kickoffehv.nl/">Kickoff EHV</a></dd>
                    </div>
                  </dl>
                  <div className="entry-media">
                    <Image
                      src="/images/projects/sl-hero.png"
                      alt="Stacklink product interface"
                      width={1600}
                      height={952}
                      sizes="(max-width: 880px) 100vw, 55vw"
                    />
                    <div className="entry-gallery" aria-label="Stacklink product views">
                      <Image src="/images/projects/sl-cited.png" alt="Stacklink answer with cited sources" width={1600} height={884} sizes="(max-width: 880px) 50vw, 27vw" />
                      <Image src="/images/projects/sl-file.png" alt="Stacklink file knowledge view" width={1600} height={889} sizes="(max-width: 880px) 50vw, 27vw" />
                      <Image src="/images/projects/sl-sql.png" alt="Stacklink SQL connector view" width={1600} height={884} sizes="(max-width: 880px) 50vw, 27vw" />
                      <Image src="/images/projects/sl-watch.png" alt="Stacklink agent activity view" width={1600} height={889} sizes="(max-width: 880px) 50vw, 27vw" />
                    </div>
                    <Image
                      src="/images/me/award.jpg"
                      alt="Lucas receiving the TU/e Contest First Runner-Up award on stage"
                      width={2048}
                      height={1152}
                      sizes="(max-width: 880px) 100vw, 55vw"
                    />
                  </div>
                  <p className="working-set">TypeScript, Go, Postgres, RAG, ACLs</p>
                </div>
              </li>

              <li>
                <p className="period">2026</p>
                <div className="role">
                  <h3>Hackathon builder</h3>
                  <p>Paris and Amsterdam</p>
                </div>
                <div className="role-detail">
                  <p className="impact-statement">Two working AI products, built in 24 hours and in 6.</p>
                  <div className="entry-pair">
                    <article>
                      <Image
                        src="/images/projects/pitchr-live.jpg"
                        alt="Pitchr.live AI pitch coach"
                        width={1538}
                        height={784}
                        sizes="(max-width: 880px) 100vw, 27vw"
                      />
                      <h4>Pitchr.live</h4>
                      <p>Rubric scoring, rewritten scripts, and mock investor Q&amp;A in one AI pitch coach. Built from zero in 24 hours at Station F, Paris.</p>
                      <a href="https://pitchr.live">Visit Pitchr.live <span aria-hidden="true">↗</span></a>
                    </article>
                    <article>
                      <Image
                        src="/images/me/ai-house-pitch.jpg"
                        alt="Lucas pitching Weekly Shop Agent on stage at AI House Amsterdam"
                        width={1330}
                        height={748}
                        sizes="(max-width: 880px) 100vw, 27vw"
                      />
                      <h4>Weekly Shop Agent</h4>
                      <p>Five agents negotiate meals, dietary needs, and budget into a weekly grocery order. Six hours in Amsterdam, selected to pitch from 80 builders.</p>
                      <a href="https://github.com/LucasDuys/hackaway-grocery-agent">View the code <span aria-hidden="true">↗</span></a>
                    </article>
                  </div>
                  <p className="working-set">Next.js, Claude, ElevenLabs, multi-agent systems</p>
                </div>
              </li>

              <li>
                <p className="period">2024 to now</p>
                <div className="role">
                  <h3>BSc Computer Science &amp; Engineering</h3>
                  <p>TU Eindhoven</p>
                </div>
                <div className="role-detail">
                  <p className="impact-statement">Building production AI systems alongside a full-time computer science degree.</p>
                </div>
              </li>
            </ol>
          </div>
        </section>

        {/* The ask, once the record has made its case: the person, the address,
            and the calendar in one place. */}
        <section className="contact" id="contact" aria-labelledby="contact-title">
          <div className="frame contact-grid">
            <div className="contact-copy">
              <figure className="contact-portrait">
                <Image
                  src="/images/me/portrait.jpg"
                  alt="Lucas Duys"
                  width={800}
                  height={800}
                  sizes="(max-width: 880px) 40vw, 16vw"
                />
              </figure>
              <h2 id="contact-title">Let&apos;s talk.</h2>
              <p className="contact-lede">
                Thirty minutes on a video call, for hiring conversations, founder questions,
                and hard technical problems. Pick a time, or write.
              </p>
              <a className="contact-email" href="mailto:lucas.duys@gmail.com">
                lucas.duys@gmail.com <span aria-hidden="true">↗</span>
              </a>
              <nav aria-label="Profiles">
                <a href="https://www.linkedin.com/in/lucas-duys/">LinkedIn <span aria-hidden="true">↗</span></a>
                <a href="https://github.com/LucasDuys">GitHub <span aria-hidden="true">↗</span></a>
                <a href="https://cal.com/lucas-duys/30min?overlayCalendar=true">Cal.com <span aria-hidden="true">↗</span></a>
              </nav>
            </div>
            <div className="book-cal">
              <p className="cal-loading" aria-hidden="true">Loading the calendar…</p>
              <BookCal />
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
