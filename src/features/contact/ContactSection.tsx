import { rewardAction } from "../explorer/rewardAction";
import { useState } from "react";
import { ArrowUpRight, Check, Copy, Github, Linkedin, Mail } from "lucide-react";
import Styles from "./ContactSection.module.scss";

const email = "namanbansal7274@gmail.com";
const subject = "Let's connect";
const body = "Hi Naman,\n\nI came across your portfolio and would love to connect about [a project, opportunity, or idea].\n\nBest,\n[Your name]";
const mailtoHref = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

export default function ContactSection() {
  const [copyStatus, setCopyStatus] = useState("");
  return (
    <section className={`contact-section section-shell mx-auto ${Styles.section}`} id="contact" aria-labelledby="contact-title">
      <div className={Styles.topline}><span>06 / THE NEXT CHAPTER</span><span>LET'S CONNECT <ArrowUpRight aria-hidden="true" /></span></div>
      <div className={Styles.layout}>
        <div className={Styles.copy} data-reveal>
          <p className={Styles.eyebrow}>HAVE SOMETHING IN MIND?</p>
          <h2 id="contact-title">Let’s make<br /><span>it happen.</span></h2>
          <p className={Styles.description}>A project, an opportunity, or an interesting problem — I’d love to hear about it.</p>
          <a className={`${Styles.primary} ${Styles.desktopPrimary}`} href={gmailHref} target="_blank" rel="noopener noreferrer" aria-label="Start a conversation in Gmail (opens in a new tab)"><Mail aria-hidden="true" /> Start a conversation <ArrowUpRight aria-hidden="true" /></a>
          <a className={`${Styles.primary} ${Styles.mobilePrimary}`} href={mailtoHref} aria-label="Start a conversation by email"><Mail aria-hidden="true" /> Start a conversation <ArrowUpRight aria-hidden="true" /></a>
        </div>
        <div className={Styles.contactPanel}>
          <div className={Styles.panelHeading}><span>DIRECT CHANNEL</span><span>01 / 03</span></div>
          <p>EMAIL ME AT</p>
          <a className={Styles.email} href={`mailto:${email}`}>{email}<ArrowUpRight aria-hidden="true" /></a>
          <button className={Styles.copyEmail} type="button" onClick={async () => {
            try { await navigator.clipboard.writeText(email); setCopyStatus("Email copied"); rewardAction("copy"); }
            catch { setCopyStatus("Could not copy. Please select the email above."); }
          }}>{copyStatus === "Email copied" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} Copy email</button>
          <span className={Styles.copyStatus} role="status">{copyStatus}</span>
          <div className={Styles.socials}>
            <a href="https://www.linkedin.com/in/namanbansa1" target="_blank" rel="noreferrer"><Linkedin aria-hidden="true" /> LinkedIn <ArrowUpRight aria-hidden="true" /></a>
            <a href="https://github.com/This-is-NB" target="_blank" rel="noreferrer"><Github aria-hidden="true" /> GitHub <ArrowUpRight aria-hidden="true" /></a>
            <a href="tel:+917657972048">Phone <span>+91 76579 72048</span></a>
          </div>
          <div className={Styles.location}><span>BASED IN</span> Bengaluru, India</div>
        </div>
      </div>
    </section>
  );
}
