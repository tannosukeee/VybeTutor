import AnimateIn from './AnimateIn';

const steps = [
  {
    number: '01',
    title: 'You select code (or AI writes it)',
    description: 'Select code and choose Explain from the hover link or the Command Palette. Paste a large block or accept a big AI suggestion, and an "Explain this" prompt appears above it.',
    icon: '✍️',
  },
  {
    number: '02',
    title: 'Vybe explains what it does',
    description: 'The code you selected goes to Google\'s Gemini API, or to a model in Ollama if you choose one. A short, plain-language explanation appears in the sidebar with its key concepts.',
    icon: '💡',
  },
  {
    number: '03',
    title: 'A quick check follows',
    description: 'A multiple-choice question about that code tests whether you understood the key concept. No trick questions — just honest checks.',
    icon: '✅',
  },
  {
    number: '04',
    title: 'You earn XP & level up',
    description: 'Every answer earns XP, and correct ones earn more. Streaks build momentum. The difficulty adapts so you\'re always in the learning zone.',
    icon: '🏆',
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="py-20 md:py-28 bg-cream">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <AnimateIn>
          <div className="text-center mb-16">
            <span className="text-gold-500 font-mono text-sm tracking-wider uppercase">How it works</span>
            <h2 className="font-display text-4xl md:text-5xl text-green-900 font-bold mt-3 mb-4">
              Four steps. Zero context-switching.
            </h2>
            <p className="text-gray-500 text-lg max-w-2xl mx-auto">
              Vybe Tutor fits into the flow you already have. No new tabs, no separate apps — just learning woven into coding.
            </p>
          </div>
        </AnimateIn>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 stagger-children">
          {steps.map((step, i) => (
            <AnimateIn key={step.number} delay={i * 100}>
              <div className="bg-white rounded-2xl p-6 shadow-card hover:shadow-card-hover transition-shadow h-full relative overflow-hidden group">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-4xl">{step.icon}</span>
                </div>
                <div className="text-green-900/20 font-display text-6xl font-bold absolute -top-2 -right-1 group-hover:text-green-900/10 transition-colors">{step.number}</div>
                <h3 className="font-display text-xl text-green-900 font-bold mb-2 relative z-10">{step.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed relative z-10">{step.description}</p>
              </div>
            </AnimateIn>
          ))}
        </div>
      </div>
    </section>
  );
}
