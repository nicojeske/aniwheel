import Link from 'next/link';
import Footer from "@/app/components/Layout/Footer";
import Header from "@/app/components/Layout/Header";

export default function Impressum() {
    return (
        <>
            <div className="bg-field text-on-field">
                <Header/>
                <div className="gutter pb-10 pt-4">
                    <h1 className="font-display text-4xl sm:text-5xl">Impressum</h1>
                    <p className="mt-3 text-lg">The following information (Impressum) is required under German law.</p>
                </div>
            </div>
            <main className="gutter pb-10">
                <div className="max-w-[68ch]">
                <section>
                    <h2 className="mb-3 mt-10 font-display text-xl">Contact Information</h2>
                    <ul>
                        <li>Nico Jeske</li>
                        <li>Nico Jeske IT</li>
                        <li>Grenzstr. 162A, 44534 Lünen, Germany</li>
                        <li>
                            <a
                                href="mailto:nico.jeske@gmail.com"
                                className="text-link"
                            >
                                nico.jeske@gmail.com
                            </a>
                        </li>
                    </ul>
                </section>

                <section>
                    <h2 className="mb-3 mt-10 font-display text-xl">
                        Online Dispute Resolution (ODR)
                    </h2>
                    <p className="mb-4">
                        To facilitate out-of-court dispute resolution, the European Commission provides the Online Dispute Resolution Website:
                        <a
                            href="https://ec.europa.eu/consumers/odr"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-link ml-1"
                        >
                            ec.europa.eu/consumers/odr
                        </a>
                    </p>
                </section>

                <section>
                    <h2 className="mb-3 mt-10 font-display text-xl">Legal Disclaimer</h2>
                    <p className="mb-4">
                        The contents of these pages have been prepared with the utmost care. However, we cannot guarantee the accuracy, completeness, or timeliness of the information provided.
                    </p>
                    <p className="mb-4">
                        Our website contains links to external websites. As the content of these third-party websites is beyond our control, we assume no liability for them. Responsibility for the content of the linked pages lies solely with the respective providers or operators.
                    </p>
                </section>

                <section>
                    <h2 className="mb-3 mt-10 font-display text-xl">Data Protection</h2>
                    <p className="mb-4">
                        In general, no personal data are stored when visiting the AniWheel website. Data will not be shared with third parties without your consent. Please note that unsecured data transmission over the internet (e.g., via email) may be subject to unauthorized access by third parties.
                    </p>
                    <p className="mb-4">
                        If you use a shared room, our server looks up the AniList username you enter at AniList and keeps the name and its public list in memory so that everyone in the room sees the same shows. Other people in the room, and anyone with its link, can see your username. This data is not written to disk and is deleted when the room ends, at the latest three hours after the last activity. We only record how many people took part and how often the wheel was spun, without names. So that a reload does not remove you from the room, your browser stores a room key until you close the tab.
                    </p>
                    <p className="mb-4">
                        We use Sentry, an error tracking and performance monitoring service, to improve the stability and performance of our website. Sentry may collect certain technical data about your browser, device, and interactions with our site in the event of an error or performance issue. This data is used solely for debugging and improving the user experience. No personally identifiable information is intentionally collected or stored by Sentry.
                    </p>

                    <p className="mb-4">
                        The data collected by Sentry may include:
                    </p>
                    <ul className="mb-4 list-disc pl-5">
                            <li>Browser type and version</li>
                            <li>Operating system</li>
                            <li>Device type</li>
                            <li>Anonymized IP address</li>
                            <li>Stack traces and error messages</li>
                            <li>Performance metrics</li>
                        </ul>
                    <p className="mb-4">
                        We have configured Sentry to respect user privacy and minimize data collection. All data sent to Sentry is encrypted in transit and stored securely. The information collected is used only for the purpose of identifying and resolving technical issues to enhance the overall quality of our service.
                    </p>
                    <p className="mb-4">
                        For more information about Sentry&#39;s privacy practices, please refer to the <a href="https://sentry.io/privacy/" className="text-link">Sentry Privacy Policy</a>.
                    </p>

                </section>

                <p className="mt-10 text-sm text-muted">
                    <Link href="https://language-boutique.de/muster-impressum" className="hover:underline">
                        Source: Language Boutique.de / Muster-Impressum
                    </Link>
                </p>
                <Link href="/" className="btn-accent mt-8">Back to Home</Link>
                </div>
            </main>
            <Footer/>
        </>
    );
}
