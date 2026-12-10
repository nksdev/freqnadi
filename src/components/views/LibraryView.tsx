import { ArrowUpRight } from 'lucide-react';
import { ILLUSTRATIONS, RESEARCH_ARTICLES, SOCIAL_LINKS } from '../../lib/presets';
import { CreatorLinks } from '../CreatorLinks';
import { IllustrationFrame } from '../IllustrationFrame';

export function LibraryView() {
  return (
    <div className="space-y-8">
      {/* Banner */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-3">
            <p className="text-xs font-medium text-teal-700 dark:text-teal-300">
              Evidence · Transparency · Safety · About
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100">
              Knowledge &amp; Evidence Library
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              FreqNadi presents cultural traditions alongside peer-reviewed research so you always
              know what is established physics, what is preliminary or mixed evidence, and what is
              purely personal or contemplative practice.
            </p>
          </div>
          <div className="lg:col-span-6 flex">
            <IllustrationFrame
              src={ILLUSTRATIONS.labCymatics}
              alt="Chladni standing-wave nodal pattern and harmonic acoustic diagram"
              title="Acoustic Standing Waves"
              aspectClass="aspect-[16/9] lg:aspect-auto lg:h-full w-full min-h-[190px]"
            />
          </div>
        </div>
      </section>

      {/* Evidence Articles */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {RESEARCH_ARTICLES.map((article) => (
          <article
            key={article.id}
            className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-5 sm:p-6 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                {article.evidenceLevel}
              </div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {article.title}
              </h3>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {article.summary}
              </p>
            </div>
            {article.url && (
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                <a
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-300 hover:underline"
                >
                  <span>Read external source</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Internet required for link only
                </span>
              </div>
            )}
          </article>
        ))}
      </section>

      {/* About Application, Limits & Safety */}
      <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111824] p-6 sm:p-8 space-y-5">
        <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          About namanmic FreqNadi · Limits &amp; Privacy
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          <div className="space-y-2">
            <h4 className="font-semibold text-slate-900 dark:text-slate-100">
              100% Local Processing
            </h4>
            <p>
              No AI models, no analytics trackers, no cloud storage, and no account sign-in are
              required. All audio synthesis, FFT spectrum calculations, microphone recordings, WAV
              rendering, and journal data stay inside your browser. Export JSON backups regularly if
              you clear browser storage.
            </p>
          </div>
          <div className="space-y-2">
            <h4 className="font-semibold text-slate-900 dark:text-slate-100">
              Scientific Boundaries
            </h4>
            <p>
              FreqNadi is not a medical or clinical instrument. Personal preference is not proof of
              biological resonance. Nature and instrument presets are procedural Web Audio
              approximations, peak extraction is not full voice synthesis, and digital gain is not a
              calibrated dB SPL meter.
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 space-y-3">
          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Created by {SOCIAL_LINKS.creatorHandle}
          </div>
          <CreatorLinks />
        </div>
      </section>
    </div>
  );
}
