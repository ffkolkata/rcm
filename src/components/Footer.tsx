export function Footer() {
  return (
    <footer className="site-footer mt-12 bg-slate-900 text-slate-400">
      <div className="max-w-5xl mx-auto px-4 py-8 text-center text-sm">
        <div className="footer-links flex flex-wrap justify-center gap-x-6 gap-y-2 mb-4 font-medium">
          <a href="#/" className="hover:text-yellow-400 transition">About Us</a>
          <a href="#/" className="hover:text-yellow-400 transition">Contact Us</a>
          <a href="#/" className="hover:text-yellow-400 transition">Privacy Policy</a>
          <a href="#/" className="hover:text-yellow-400 transition">Terms of Service</a>
          <a href="#/" className="hover:text-yellow-400 transition">Disclaimer</a>
        </div>
        <p className="text-xs leading-relaxed max-w-2xl mx-auto">
          This game is based on luck and number guessing. Results shown are for informational purposes only.
          We are not responsible for any losses. Play responsibly.
        </p>
        <p className="text-xs mt-4 text-slate-500">
          © {new Date().getFullYear()} ROYAL CLUB MEMBERS. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
