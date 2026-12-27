import { useState } from 'react';
import AnimateIn from './AnimateIn';

const faqs = [
  {
    q: 'Is this just another AI chatbot in a sidebar?',
    a: 'No. Vybe Tutor is a teaching tool, not a code generator. It explains your code, tests your understanding with quizzes, and adapts to your skill level. Think of it as a tutor that lives in your editor.',
  },
  {
    q: 'Will my professor know if I use it?',
    a: 'Vybe doesn\u2019t report usage to anyone. Your progress, streak and XP are stored locally. With Gemini, the code you select is sent to Google. With a local model, it stays on your computer, unless you pick an Ollama cloud model. Check your course\u2019s AI policy before you use it.',
  },
  {
    q: 'What languages are supported?',
    a: 'It works on code you select in any language. Links to the official docs are Python only.',
  },
  {
    q: 'How does adaptive difficulty work?',
    a: 'Vybe tracks your answers locally and adjusts question difficulty automatically, from Very Easy to Challenge. Get two right in a row? Questions get harder. Miss one? You get a hint and an easier question, and Vybe walks you back up as you recover.',
  },
  {
    q: 'Does my code get sent anywhere?',
    a: 'Only the code you select, and only when you ask for an explanation. With Gemini, the default, it is sent to Google using your own API key. With a local model in Ollama, it stays on your computer, unless you pick an Ollama cloud model. Your other files are not sent, and your progress is stored locally. On Gemini\u2019s unpaid tier, Google may use what you send to improve its products, and human reviewers may read it, so do not select passwords or private code.',
  },
  {
    q: 'What happens to my streak if I skip a day?',
    a: 'Your streak resets, but your XP and level never go down. Streaks are meant to encourage daily practice, not punish you. Jump back in anytime.',
  },
  {
    q: 'Will Vybe write code for me?',
    a: 'No. Vybe Tutor is designed to help you understand code, not write it for you. It explains what code does, why it works, and quizzes you on the concepts. You write the code \u2014 Vybe makes sure you learn from it.',
  },
  {
    q: 'Is it free?',
    a: 'Yes, the extension is free. Gemini is the default and needs your own API key from Google. Any limits or costs on that key are set by Google, which requires Gemini API users to be 18 or older. A local model in Ollama needs no key.',
  },
];

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section id="faq" className="py-20 md:py-28 bg-cream">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <AnimateIn>
          <div className="text-center mb-14">
            <p className="text-gold-500 font-mono text-sm tracking-wide uppercase mb-3">
              FAQ
            </p>
            <h2 className="font-display text-4xl md:text-5xl text-green-900 mb-3 font-bold">
              Questions students ask us.
            </h2>
          </div>
        </AnimateIn>

        <AnimateIn delay={100}>
          <div className="space-y-3">
            {faqs.map((faq, i) => {
              const isOpen = openIndex === i;
              return (
                <div key={i} className="bg-white rounded-xl border border-green-900/5 overflow-hidden">
                  <button
                    onClick={() => setOpenIndex(isOpen ? null : i)}
                    className="w-full flex items-center justify-between p-5 text-left group"
                    aria-expanded={isOpen}
                  >
                    <span className="text-green-900 font-semibold pr-4 group-hover:text-green-700 transition-colors">
                      {faq.q}
                    </span>
                    <span className={`text-green-700 text-xl font-light shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-45' : ''}`}>
                      +
                    </span>
                  </button>
                  <div className="faq-answer" data-open={isOpen}>
                    <div>
                      <p className="text-gray-500 text-sm leading-relaxed px-5 pb-5">
                        {faq.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </AnimateIn>
      </div>
    </section>
  );
}
