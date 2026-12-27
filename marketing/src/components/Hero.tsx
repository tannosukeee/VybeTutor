import { useState, useEffect } from 'react';
import IDEMockup from './IDEMockup';

export default function Hero() {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { const t = setTimeout(() => setLoaded(true), 100); return () => clearTimeout(t); }, []);

  return (
    <section className="pt-28 pb-16 md:pt-36 md:pb-24 bg-cream overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <div>
            <p className={`text-gold-500 font-mono text-sm tracking-wide uppercase mb-4 transition-all duration-700 ${loaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>Built at KiroHacks 2026 by Naomi, Brian, Tan and Valerie</p>
            <h1 className={`font-display text-5xl md:text-6xl lg:text-[4.25rem] text-green-900 leading-[1.08] mb-6 font-extrabold transition-all duration-700 delay-100 ${loaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
              Stop vibe-coding.{' '}
              <span className="block">Start{' '}
                <span className="relative inline-block">
                  <span className="relative z-10 italic">vybe-learning.</span>
                  <span className={`absolute bottom-1 left-0 h-3 bg-gold-300/50 -z-0 rounded-sm transition-all duration-700 delay-500 ${loaded ? 'w-full' : 'w-0'}`} aria-hidden="true" />
                </span>
              </span>
            </h1>
            <p className={`text-gray-600 text-lg leading-relaxed mb-8 max-w-lg transition-all duration-700 delay-200 ${loaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
              Vybe Tutor lives inside VS Code. Select code in any language and it explains what's happening in plain English, asks a quick check on the key idea, and adapts the questions to <em>your</em> level — so you actually understand the code you (and your AI) just shipped.
            </p>
            <div className={`flex flex-wrap gap-3 mb-8 transition-all duration-700 delay-300 ${loaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
              <a href="https://marketplace.visualstudio.com/items?itemName=vybe-team.vybe-tutor" target="_blank" rel="noopener noreferrer" className="bg-green-900 text-white font-semibold rounded-full px-8 py-4 hover:bg-green-800 transition-colors shadow-md hover:shadow-lg inline-flex items-center gap-2">
                <span>🛡</span> Add to VS Code — Free
              </a>
              <button onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })} className="border-2 border-green-900/20 text-green-900 font-semibold rounded-full px-8 py-4 hover:bg-green-900 hover:text-white transition-all">
                See how it works →
              </button>
            </div>
            <div className={`flex flex-wrap items-center gap-x-4 gap-y-2 transition-all duration-700 delay-400 ${loaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
              <span className="text-gray-500 text-sm"><strong>Free</strong> · use your own <strong>Gemini</strong> API key or a local model</span>
              <span className="text-gray-300">·</span>
              <span className="text-gray-500 text-sm">Progress stored locally</span>
              <span className="text-gray-300">·</span>
              <span className="text-gray-500 text-sm">With Gemini, selected code is sent to Google</span>
            </div>
          </div>
          <div className={`flex justify-center lg:justify-end transition-all duration-1000 delay-300 ${loaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
            <div className="animate-float"><IDEMockup variant="hero" /></div>
          </div>
        </div>
      </div>
    </section>
  );
}
