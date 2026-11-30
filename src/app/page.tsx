import Image from 'next/image'
import Link from 'next/link'
import type { ReactElement } from 'react'
import { changelogPosts } from '@/components/blog/changelogPosts'
import HeroActions from '@/components/landing/heroActions'
import SampleRecord from '@/components/landing/sampleRecord'
import Footer from '@/components/shared/footer'
import StaticHeader from '@/components/shared/staticHeader'

const yearNotes = [
  {
    title: 'Separate bleeds from prophy',
    body: 'Prophy, preventative doses, and bleeds stay in separate counts. Filter by year when you want one stretch of time.',
  },
  {
    title: 'See which joints take the most hits',
    body: 'Hemolog counts the joints and causes that show up most often, so you know where the problems are.',
  },
  {
    title: 'Hand first responders your emergency card',
    body: 'In an accident, the card links to a page with your recent treatment logs. The page says the record is self-reported, and to call 911 first.',
  },
]

export default function Landing(): ReactElement {
  const latestPost = changelogPosts[0]

  return (
    <div className='page'>
      <StaticHeader />
      <main className='flex-1 px-6 pt-6 pb-8 sm:pt-10 sm:pb-10'>
        <div className='grid items-start gap-12 lg:grid-cols-2 lg:gap-16'>
          <div className='max-w-xl'>
            <p className='mb-4 text-[13px] font-medium tracking-[0.16em] text-primary-700 uppercase'>
              A treatment log
            </p>
            <h1 className='text-4xl leading-[1.02] text-ink sm:text-6xl'>
              Insights that matter.
            </h1>
            <p className='mt-6 max-w-md text-base leading-relaxed text-slate'>
              Hemolog is a treatment log for hemophilia. Write down the date,
              the units, and why, and it turns your entries into insights you
              can act on: your bleeds, your prophy, and the joints that need the
              most attention.
            </p>
            <HeroActions />
          </div>
          <SampleRecord />
        </div>

        <section
          className='mt-20 grid gap-12 sm:mt-24 lg:grid-cols-2 lg:items-end lg:gap-16'
          aria-labelledby='year-heading'
        >
          <div className='lg:max-w-xl'>
            <h2
              id='year-heading'
              className='font-sans text-xl font-medium tracking-tight text-ink'
            >
              What you'll see when you log
            </h2>
            <dl className='mt-6 border-t border-line'>
              {yearNotes.map((note) => (
                <div
                  key={note.title}
                  className='grid gap-1.5 border-b border-line py-5 sm:grid-cols-[14rem_1fr] sm:items-baseline sm:gap-8 lg:grid-cols-1 lg:gap-1.5'
                >
                  <dt className='text-base font-medium text-ink'>
                    {note.title}
                  </dt>
                  <dd className='text-sm leading-relaxed text-slate'>
                    {note.body}
                  </dd>
                </div>
              ))}
            </dl>
            <p className='mt-7 max-w-xl text-sm leading-relaxed text-slate'>
              Free to use. No sponsors and no ads. Hemolog did die. It's back,
              rebuilt to make your treatment history easy to log and easy to
              understand. The{' '}
              <a
                href='https://github.com/michaelwschultz/hemolog.com'
                className='text-ink underline decoration-primary-500 decoration-2 underline-offset-2'
              >
                code is on GitHub.
              </a>
            </p>
          </div>
          <figure className='mx-auto w-full max-w-[280px] sm:max-w-[320px] lg:max-w-[400px]'>
            <Image
              alt='Someone logging an infusion at the table, with a vial, gauze, and a sharps bin'
              src='/images/logging-infusion-illustration.png'
              width={815}
              height={917}
              sizes='(min-width: 1024px) 400px, (min-width: 640px) 320px, 280px'
              className='h-auto w-full object-contain dark:hidden'
            />
            <Image
              alt='Someone logging an infusion at the table, with a vial, gauze, and a sharps bin'
              src='/images/logging-infusion-illustration-dark.png'
              width={815}
              height={917}
              sizes='(min-width: 1024px) 400px, (min-width: 640px) 320px, 280px'
              className='hidden h-auto w-full object-contain dark:block'
            />
          </figure>
        </section>

        {latestPost && (
          <section
            className='mt-16 border-t border-line pt-12 sm:mt-20 sm:pt-16'
            aria-labelledby='latest-post-heading'
          >
            <div className='flex items-baseline justify-between gap-4'>
              <h2
                id='latest-post-heading'
                className='font-sans text-xl font-medium tracking-tight text-ink'
              >
                Latest from the blog
              </h2>
              <Link
                href='/changelog'
                className='shrink-0 text-sm font-medium text-ink underline decoration-primary-500 decoration-2 underline-offset-4'
              >
                All updates
              </Link>
            </div>
            <div className='mt-8 grid items-center gap-8 lg:grid-cols-2 lg:gap-16'>
              <div className='lg:max-w-xl'>
                <p className='font-mono text-[11px] tracking-[0.14em] text-primary-700 uppercase'>
                  Update {latestPost.number}
                </p>
                <h3 className='mt-2 font-sans text-2xl font-medium tracking-tight text-ink sm:text-3xl'>
                  <Link
                    href={`/changelog/${latestPost.slug}`}
                    className='underline decoration-transparent underline-offset-4 hover:decoration-primary-500'
                  >
                    {latestPost.title}
                  </Link>
                </h3>
                <p className='mt-3 text-base leading-relaxed text-slate'>
                  {latestPost.subtitle}
                </p>
                <Link
                  href={`/changelog/${latestPost.slug}`}
                  className='mt-5 inline-block text-sm font-medium text-ink underline decoration-primary-500 decoration-2 underline-offset-4'
                >
                  Continue reading
                </Link>
              </div>
              <Link
                href={`/changelog/${latestPost.slug}`}
                className='block overflow-hidden rounded-2xl border border-line bg-surface'
              >
                {latestPost.image.darkSrc ? (
                  <>
                    <Image
                      src={latestPost.image.src}
                      alt={latestPost.image.alt}
                      width={latestPost.image.width}
                      height={latestPost.image.height}
                      sizes='(min-width: 1024px) 520px, 100vw'
                      className='h-auto w-full dark:hidden'
                    />
                    <Image
                      src={latestPost.image.darkSrc}
                      alt={latestPost.image.alt}
                      width={latestPost.image.width}
                      height={latestPost.image.height}
                      sizes='(min-width: 1024px) 520px, 100vw'
                      className='hidden h-auto w-full dark:block'
                    />
                  </>
                ) : (
                  <Image
                    src={latestPost.image.src}
                    alt={latestPost.image.alt}
                    width={latestPost.image.width}
                    height={latestPost.image.height}
                    sizes='(min-width: 1024px) 520px, 100vw'
                    className='h-auto w-full'
                  />
                )}
              </Link>
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  )
}
