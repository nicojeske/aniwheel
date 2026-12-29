import Link from "next/link";

const Footer = () => (
    <footer className="gutter flex flex-wrap items-center gap-x-6 gap-y-2 py-8 text-sm text-muted">
        <span>&copy; {new Date().getFullYear()} Nico Jeske</span>
        <a href="https://github.com/nicojeske/aniwheel" className="py-2 hover:underline">Github</a>
        <Link href="/impressum" className="py-2 hover:underline">Impressum</Link>
    </footer>
);

export default Footer;
