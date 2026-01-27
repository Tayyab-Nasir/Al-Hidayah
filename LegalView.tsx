
import React from 'react';

interface LegalViewProps {
  type: 'terms' | 'privacy';
  onBack: () => void;
}

const LegalView: React.FC<LegalViewProps> = ({ type, onBack }) => {
  const isTerms = type === 'terms';

  return (
    <div className="p-6 md:p-12 lg:p-24 animate-fadeIn max-w-4xl mx-auto w-full pb-40">
      <button 
        onClick={onBack} 
        className="text-[10px] font-black uppercase tracking-widest text-slate-300 hover:text-emerald-950 transition-all flex items-center gap-2 group mb-12"
      >
        <span className="group-hover:-translate-x-1 transition-transform">←</span> Back to Archive
      </button>

      <div className="space-y-12">
        <div className="text-center space-y-4">
          <h2 className="text-5xl md:text-8xl font-amiri text-emerald-950 tracking-tighter">
            {isTerms ? "Terms of Amanah" : "Privacy Policy"}
          </h2>
          <p className="text-emerald-600 font-black uppercase tracking-[0.4em] text-xs">
            {isTerms ? "The Sacred Trust of Knowledge" : "Safeguarding the Seeker's Journey"}
          </p>
        </div>

        <div className="prose prose-emerald max-w-none text-slate-700 font-serif text-lg leading-relaxed">
          {isTerms ? (
            <div className="space-y-8">
              <section>
                <h3 className="text-2xl font-bold text-emerald-900 border-b border-emerald-50 pb-2">1. The Nature of the Trust (Amanah)</h3>
                <p>
                  Accessing Al Hidayah is a commitment to the pursuit of truth. By entering these digital archives, you agree to treat the knowledge contained herein with the reverence it deserves. This platform is an instrument of study, intended to facilitate reflection (Tadabbur) and understanding.
                </p>
              </section>

              <section>
                <h3 className="text-2xl font-bold text-emerald-900 border-b border-emerald-50 pb-2">2. AI as a Scholarly Assistant, Not a Mufti</h3>
                <p>
                  Al Hidayah utilizes advanced Artificial Intelligence to synthesize classical scholarly works. While we strive for the highest level of accuracy, the AI is a <strong>supplemental tool</strong>. It does not possess the authority to issue Fatwas (legal rulings). For complex legal matters, seekers are urged to consult qualified human scholars and local authorities.
                </p>
              </section>

              <section>
                <h3 className="text-2xl font-bold text-emerald-900 border-b border-emerald-50 pb-2">3. Ethical Conduct</h3>
                <p>
                  Seekers agree not to use the platform for the purpose of sowing discord (Fitnah), spreading misinformation, or engaging in defamatory speech. The "AI Ask" feature is designed for sincere inquiry; any attempt to manipulate the technology to produce blasphemous or harmful content is a breach of this Amanah.
                </p>
              </section>

              <section>
                <h3 className="text-2xl font-bold text-emerald-900 border-b border-emerald-50 pb-2">4. Digital Scrolls (Intellectual Property)</h3>
                <p>
                  The interface, branding, and synthesised content are the intellectual property of Al Hidayah. While the Qur'an itself is a gift to all humanity, the specific methods of presentation and AI synthesis provided here are protected works intended for personal, non-commercial spiritual growth.
                </p>
              </section>
            </div>
          ) : (
            <div className="space-y-8">
              <section>
                <h3 className="text-2xl font-bold text-emerald-900 border-b border-emerald-50 pb-2">1. Information We Gather</h3>
                <p>
                  To personalize your spiritual curriculum, Al Hidayah collects minimal data including your Scholar Name, your learning preferences, and your study activity (such as memorized verses and recent searches). This data is stored securely using Firebase cloud services.
                </p>
              </section>

              <section>
                <h3 className="text-2xl font-bold text-emerald-900 border-b border-emerald-50 pb-2">2. The Purpose of Memory</h3>
                <p>
                  Your study history is used exclusively to power features like the "Hifz Planner" and "Spiritual Prescriptions." We do not sell your data. In the spirit of brotherhood, your privacy is treated as a sacred right.
                </p>
              </section>

              <section>
                <h3 className="text-2xl font-bold text-emerald-900 border-b border-emerald-50 pb-2">3. Third-Party Scholars (Services)</h3>
                <p>
                  We utilize Google Gemini for AI synthesis and Firebase for account authentication and storage. These services have their own rigorous privacy standards. When you use the "Tajwid Lab," audio data is processed in real-time to provide feedback but is not permanently archived on our servers.
                </p>
              </section>

              <section>
                <h3 className="text-2xl font-bold text-emerald-900 border-b border-emerald-50 pb-2">4. Your Right to Erasure</h3>
                <p>
                  Any seeker may choose to leave the archive at any time. Upon request, or through account deletion, your scholarly profile and all associated activity records will be permanently removed from our scrolls.
                </p>
              </section>
            </div>
          )}
        </div>

        <div className="pt-12 text-center">
          <button 
            onClick={onBack}
            className="bg-emerald-950 text-white px-12 py-5 rounded-full font-black uppercase tracking-widest text-xs hover:bg-emerald-900 transition-all shadow-2xl active:scale-95"
          >
            I Acknowledge
          </button>
        </div>
      </div>
    </div>
  );
};

export default LegalView;
