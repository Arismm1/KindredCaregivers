import { Link } from 'react-router-dom'
import { HeartHandshake, LockKeyhole, Stethoscope, UserRoundX, type LucideIcon } from 'lucide-react'
import { PageHeader } from '@/components/ui'

const RULES: { icon: LucideIcon; title: string; text: string; tone: { bg: string; fg: string } }[] = [
  {
    icon: Stethoscope,
    title: 'No specific medical advice',
    text: 'Share what you lived through, not what someone else should take or do. Never recommend medicines, doses, or treatments, and please do not diagnose.',
    tone: { bg: 'var(--sky-soft)', fg: 'var(--sky)' },
  },
  {
    icon: UserRoundX,
    title: 'Always consult a doctor',
    text: 'Anything here is peer support, never a substitute for professional care. For any health question, talk to your loved one’s doctor, nurse, or pharmacist.',
    tone: { bg: 'var(--plum-soft)', fg: 'var(--plum)' },
  },
  {
    icon: LockKeyhole,
    title: 'Protect patient privacy',
    text: 'Use anonymous display names. Do not post real names, addresses, phone numbers, photos, test results, or anything that could identify the person you care for.',
    tone: { bg: 'var(--sage-soft)', fg: 'var(--sage)' },
  },
  {
    icon: HeartHandshake,
    title: 'Be kind',
    text: 'Every caregiver here is tired and trying their best. Listen first, avoid judgment, and remember that every family and culture does things differently.',
    tone: { bg: 'var(--clay-soft)', fg: 'var(--clay)' },
  },
]

export default function Rules() {
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Community rules" subtitle="Four simple promises that keep this a safe, warm place for everyone." />
      <ol className="space-y-3">
        {RULES.map(({ icon: Icon, title, text, tone }, i) => (
          <li key={title} className="card flex gap-4 p-5">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl" style={{ background: tone.bg }}>
              <Icon className="size-5" style={{ color: tone.fg }} />
            </span>
            <div>
              <h2 className="display text-lg font-bold">
                <span className="mr-2 tabular-nums" style={{ color: tone.fg }}>
                  {i + 1}.
                </span>
                {title}
              </h2>
              <p className="mt-1 text-sm leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                {text}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <section className="card mt-6 p-5">
        <h2 className="display text-lg font-bold">About tips</h2>
        <p className="mt-1 text-sm leading-relaxed" style={{ color: 'var(--ink-2)' }}>
          Readers can thank helpful caregivers with a small testnet USDC tip of 0.1, 0.5 or 1 USDC. Tips go straight to the member's wallet, are recorded
          publicly onchain, and cannot be reversed. Tips are a thank-you, never a payment for advice.
        </p>
      </section>

      <p className="mt-6 text-center text-sm" style={{ color: 'var(--muted)' }}>
        If someone is in immediate danger, contact your local emergency services right away.
      </p>
      <div className="mt-4 text-center">
        <Link to="/new" className="btn btn-primary">
          Start a thread
        </Link>
      </div>
    </div>
  )
}
