import AnimateIn from './AnimateIn';

interface Feature {
  icon: string;
  name: string;
  desc: string;
}

const features: Feature[] = [
  {
    icon: '⬇',
    name: 'Free, with Gemini or a local model',
    desc: 'Install Vybe Tutor free from the VS Code Marketplace. Gemini is the default and needs your own API key. Or use a local model in Ollama, which needs no key.',
  },
  {
    icon: '⤷',
    name: 'Explain the code you select',
    desc: 'Select code and choose Explain from the hover link, the Command Palette, or the prompt above a large pasted block. A plain-language explanation and its key concepts appear in the sidebar.',
  },
  {
    icon: '?',
    name: 'Comprehension quizzes',
    desc: 'Every explanation comes with a multiple-choice question about the code you selected. With a local model, answers about Python code that can run on its own are checked by running it. Want another? Ask for the next challenge.',
  },
  {
    icon: '★',
    name: 'XP, levels & streaks',
    desc: '5 XP for every answer, 10 more when it\u2019s correct, and 5 more when you get it right after a miss. Every 100 XP is a new level, up to level 10, plus a daily streak.',
  },
  {
    icon: '↻',
    name: 'Adaptive difficulty',
    desc: 'Miss a question? The next one gets easier. Recover, and Vybe walks you back up to where you were. Two right in a row, and the questions get harder.',
  },
  {
    icon: '{ }',
    name: 'Any language',
    desc: 'Works on code you select in any language. Links to the official docs are Python only.',
  },
  {
    icon: '⌘',
    name: 'Progress stored locally',
    desc: 'Your XP, level and streak are stored locally in VS Code and never synced. With Gemini, the code you select is sent to Google, and only when you ask for an explanation. With a local model, it stays on your computer, unless you pick an Ollama cloud model.',
  },
];

export default function Features() {
  return (
    <section id="features" className="py-20 md:py-28 bg-cream">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <AnimateIn>
          <p className="text-gold-500 font-mono text-sm tracking-wide uppercase mb-3">
            What&apos;s inside
          </p>
          <h2 className="font-display text-4xl md:text-5xl text-green-900 mb-3 font-bold leading-tight">
            Everything you need to{' '}
            <em className="text-gold-500">actually</em> understand the code.
          </h2>
          <p className="text-gray-500 text-lg max-w-lg mb-14">
            The core loop — explain → check → adapt — runs inside your editor. Your progress is stored locally. The code you select goes to Google with Gemini, or stays on your computer with a local model, unless you pick an Ollama cloud model.
          </p>
        </AnimateIn>

        <div className="space-y-5">
          {features.map((f, i) => (
            <AnimateIn key={f.name} delay={i * 80}>
              <div className="bg-white rounded-2xl shadow-card p-7 hover:shadow-card-hover transition-all hover:-translate-y-0.5 border border-green-900/5">
                <div className="w-12 h-12 rounded-xl bg-green-900/5 flex items-center justify-center text-green-900 text-xl mb-4 font-display font-bold">
                  {f.icon}
                </div>
                <h3 className="text-green-900 font-display font-bold text-xl mb-2">{f.name}</h3>
                <p className="text-gray-500 text-base leading-relaxed">{f.desc}</p>
              </div>
            </AnimateIn>
          ))}
        </div>
      </div>
    </section>
  );
}
